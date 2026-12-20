// Shared by the offline builder, hosted catalog and folder importer.
export const SCENES = [
  'menu', 'garage', 'pit_road', 'brawl', 'showdown', 'boss', 'victory',
  'track_daytona', 'track_vegas', 'track_talladega', 'track_charlotte',
  'track_indy', 'track_darlington', 'track_bristol',
]
export const MANIFEST = 'tracks.manifest.json'
export type Slice = { index: number; label: string; startSec: number; durationSec: number; energy: number }
export type Recording = {
  id: string; file: string; title: string; artist: string; source: string
  bpm: number; slot: string; slices: Slice[]
}

function fields(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Expected a manifest object')
  return input as Record<string, unknown>
}
function label(input: unknown, key: string) {
  if (typeof input !== 'string' || !input.trim()) throw Error('Missing ' + key)
  return input.trim()
}
function numeric(input: unknown, key: string) {
  if (typeof input !== 'number' || !Number.isFinite(input)) throw Error('Invalid ' + key)
  return input
}

function readSlice(input: unknown): Slice {
  const s = fields(input)
  const index = numeric(s.index, 'index')
  const energy = numeric(s.energy, 'energy')
  const startSec = numeric(s.startSec, 'startSec')
  const durationSec = numeric(s.durationSec, 'durationSec')
  if (!Number.isInteger(index) || index < 1 || index > 7 || ![1, 2, 3].includes(energy)
    || startSec < 0 || durationSec <= 0 || !Number.isFinite(startSec + durationSec)) throw Error('Invalid slice ' + index)
  return { index, energy, startSec, durationSec, label: label(s.label, 'slice label') }
}

export function parseManifest(input: unknown): Recording[] {
  const { tracks } = fields(input)
  if (!Array.isArray(tracks)) throw Error('Missing tracks array')
  const ids = new Set<string>()
  return tracks.map(value => {
    const t = fields(value)
    const id = label(t.id, 'track ID')
    const slot = label(t.slot, 'slot')
    const file = label(t.file, 'audio file')
    const bpm = numeric(t.bpm, 'bpm')
    if (!/^[A-Za-z0-9_-]+$/.test(id) || ids.has(id)) throw Error('Invalid or duplicate track ID ' + id)
    ids.add(id)
    // Keep paths under after-hours on Windows too, including when copying into dist.
    if (!/\.(?:m4a|mp3|ogg|webm)$/i.test(file) || /[\\:<>"|?*\u0000-\u001f]/.test(file)
      || file.split('/').some(part => !part || /[. ]$/.test(part))) throw Error('Invalid audio file ' + file)
    if (!SCENES.includes(slot) && slot !== 'playlist') throw Error('Unknown slot ' + slot)
    if (bpm <= 0 || !Array.isArray(t.slices) || !t.slices.length || t.slices.length > 7) throw Error('Check BPM and slices for ' + id)
    const slices = t.slices.map(readSlice).sort((a, b) => a.index - b.index)
    if (new Set(slices.map(s => s.index)).size !== slices.length) throw Error('Duplicate slice for ' + id)
    return { id, file, slot, bpm, slices, title: label(t.title, 'title'), artist: label(t.artist, 'artist'), source: label(t.source, 'source') }
  })
}

// Start on the first matching cue, then cycle through the variations at that energy.
// Partial cuts (for example, a short victory sting) may only have one energy.
export function selectSlice(slices: Slice[], energy: number, after = 0): Slice {
  const distance = Math.min(...slices.map(s => Math.abs(s.energy - energy)))
  const choices = slices.filter(s => Math.abs(s.energy - energy) === distance)
  return choices.find(s => s.index > after) ?? choices[0]
}
