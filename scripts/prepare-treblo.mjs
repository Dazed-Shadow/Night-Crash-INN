// Run with node scripts/prepare-treblo.mjs. Set FFMPEG_PATH if ffmpeg isn't on PATH.
// Requires FFmpeg with libmp3lame. Only the generated files are replaced on reruns.
import { execFile } from 'node:child_process'
import { mkdir, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { MANIFEST, parseManifest, SCENES } from '../src/audio/manifest.ts'

const root = resolve(import.meta.dirname, '..')
const originals = join(root, 'assets/creator')
const staging = join(root, 'reports/music')
const output = join(root, 'assets/after-hours')
const run = promisify(execFile)
const ffmpeg = (...args) => run(process.env.FFMPEG_PATH || 'ffmpeg',
  ['-hide_banner', '-nostdin', '-nostats', '-xerror', ...args], { windowsHide: true })

// Slot, display title, estimated BPM, energy, optional original spelling.
// Tempos use onset autocorrelation, with half/double time chosen for the cue.
// These are display hints only. Reward Earned has a particularly weak beat.
const program = [
  ['menu', 'Tune In to the Host', 84, 1],
  ['garage', 'Home Building Decor', 90, 1],
  ['pit_road', 'Next Reward', 100, 1],
  ['brawl', 'Neon Collision', 116, 3],
  ['showdown', 'Make it or Break it', 172, 3],
  ['boss', 'Warriors of the Road', 95, 3],
  ['victory', 'Winners Circle (Male)', 84, 2, 'Winners CircleMale'],
  ['track_daytona', 'Infused Racer', 102, 2],
  ['track_vegas', 'Bet Your Bottom Dollar Down', 124, 2],
  ['track_talladega', 'Live For Now', 137, 3],
  ['track_charlotte', 'Come Alive', 95, 2],
  ['track_indy', 'Time Does Not Stop', 150, 2],
  ['track_darlington', 'Maintain the Break', 130, 2],
  ['track_bristol', 'Streets of Shakes', 170, 3],
  ['playlist', 'Pattern Recognition', 66, 1], // Haunted Grounds, by ID
  ['playlist', 'Read Between the Lines', 101, 1],
  ['playlist', 'Not Blind', 82.5, 2],
  ['playlist', 'Maker Breaker', 89, 2],
  ['playlist', 'Child-like Fire', 172, 3],
  ['playlist', 'Pepper N Flakes', 140, 3],
  ['playlist', 'Our Zone', 148, 2],
  ['playlist', 'Field My Vibes Man', 90, 1],
  ['playlist', 'This Present', 80, 1],
  ['playlist', 'The Gift of the Race', 150, 2],
  ['playlist', 'Winners Circle (Female)', 86, 2, 'Winners CircleFemale'],
  ['playlist', 'Reward Earned (SFX)', 127, 1, 'SFX-Reward Earned'],
]

const inputs = new Map()
for (const name of await readdir(originals)) {
  const match = /^NCI-Night Time Sounds Inn - NCI-(.+) - Treblo\.wav$/i.exec(name)
  if (match) inputs.set(match[1].toLowerCase(), name)
}
const songs = program.map(([slot, title, bpm, energy, original = title]) => {
  const name = inputs.get(original.toLowerCase())
  if (!name) throw Error('Missing or repeated Treblo recording: ' + original)
  inputs.delete(original.toLowerCase())
  const id = 'treblo-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
  return { name, title, id, file: id + '.mp3', bpm, energy, slot }
})
if (inputs.size) throw Error('Add to program: ' + [...inputs.values()].join(', '))
if (new Set(songs.map(s => s.id)).size !== songs.length) throw Error('Duplicate Treblo ID')
for (const slot of SCENES) {
  if (songs.filter(s => s.slot === slot).length !== 1) throw Error('Expected one recording for ' + slot)
}

async function encode({ name, title, file }) {
  // Leave headroom for lossy encoding. Preserve the original dynamics, rate and stereo image.
  await ffmpeg('-i', join(originals, name), '-map', '0:a:0', '-map_metadata', '-1',
    '-af', 'volume=-2dB', '-c:a', 'libmp3lame', '-b:a', '128k', '-compression_level', '0',
    '-metadata', 'artist=Treblo', '-metadata', 'album=Night Time Sounds Inn', '-metadata', 'title=' + title,
    '-write_xing', '1', '-y', join(staging, file))
}

// Count actual samples all the way through the decoder, excluding MP3 delay and padding.
async function inspect(path) {
  const { stderr } = await ffmpeg('-i', path, '-map', '0:a:0', '-af',
    'astats=measure_perchannel=none:measure_overall=Number_of_samples+Peak_level', '-f', 'null', '-')
  const frames = Number(stderr.match(/Number of samples: (\d+)/)?.[1])
  const peak = Number(stderr.match(/Peak level dB: ([-.\d]+)/)?.[1])
  if (!/Audio: .*48000 Hz, stereo/.test(stderr) || !frames || !Number.isFinite(peak)) {
    throw Error('Expected non-silent 48 kHz stereo: ' + path)
  }
  return { frames, peak }
}

async function verify(song) {
  const path = join(staging, song.file)
  const input = await inspect(join(originals, song.name))
  const { frames, peak } = await inspect(path)
  if (input.frames !== frames || peak >= 0) throw Error('Length mismatch or clipping: ' + song.file)
  song.durationSec = frames / 48000
  song.peak = peak
  song.bytes = (await stat(path)).size
  console.log('Verified', song.title, song.durationSec.toFixed(3) + 's')
}

await mkdir(staging, { recursive: true })
const pending = [...songs]
async function worker() {
  while (pending.length) {
    const song = pending.shift()
    await encode(song)
    await verify(song)
  }
}
await Promise.all([worker(), worker()])

const tracks = parseManifest({ tracks: songs.map(({ id, file, title, bpm, slot, energy, durationSec }) => ({
  id, file, title, artist: 'Treblo', source: 'bundled', bpm, slot,
  slices: [{ index: 1, label: 'Full track', startSec: 0, durationSec, energy }],
})) })

// Keep unfinished files away from the game. Publish the manifest last.
await writeFile(join(staging, MANIFEST), JSON.stringify({ tracks }, null, 2) + '\n')
await mkdir(output, { recursive: true })
for (const { file } of tracks) await rename(join(staging, file), join(output, file))
await rename(join(staging, MANIFEST), join(output, MANIFEST))

function clock(seconds) {
  const total = Math.round(seconds)
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0')
}
const rows = songs.map(s => [s.slot, s.title, clock(s.durationSec), s.bpm, s.id,
  s.durationSec.toFixed(6), s.bytes, s.peak, s.name])
await writeFile(join(staging, 'treblo.csv'), 'Slot,Title,Duration (m:ss),Estimated BPM,ID,Seconds,Bytes,Peak dBFS,Original\n'
  + rows.map(row => row.join(',')).join('\n') + '\n')
console.log(tracks.length, 'recordings,', clock(songs.reduce((n, s) => n + s.durationSec, 0)),
  'total,', songs.reduce((n, s) => n + s.bytes, 0), 'bytes')
