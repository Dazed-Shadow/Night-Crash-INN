import test from 'node:test'
import assert from 'node:assert/strict'
import { leanBytes } from '../build.mjs'
import { parseManifest, selectSlice, SCENES } from '../src/audio/manifest.ts'
import { decodeRecording, loadLibrary, readFolder } from '../src/audio/library.ts'
import { createRadio } from '../src/audio/radio.ts'
import { THEMES } from '../src/audio/synth.ts'

const song = {
  ...THEMES[7], id: 'rt-after-daytona', title: 'Deadlight 500', artist: 'Night Crash Inn After Hours',
  source: 'bundled', slot: 'track_daytona', file: 'track_daytona.m4a',
}

test('manifest accepts all four file formats, named slots and additional playlist tracks', () => {
  const tracks = [...SCENES, 'playlist'].map((slot, i) => ({
    ...song, id: 'recording-' + i, slot, file: 'Set 1/Side A.' + ['m4a', 'mp3', 'ogg', 'webm'][i % 4],
  }))
  assert.deepEqual(parseManifest({ tracks }), tracks)
  assert.deepEqual(parseManifest({ tracks: [song] }), [song])
  assert.equal(THEMES.length, 14)
  assert.equal(new Set(THEMES.map(t => t.title)).size, 14)
  assert(THEMES.every(t => t.slices.length === 7))
})

test('bad metadata and paths are rejected before any storage or payload writes', () => {
  const intro = song.slices[0]
  const bad = [
    { id: 'name"></script>' }, { id: '' }, { title: 42 }, { source: null }, { bpm: Infinity },
    { slot: 'unknown' }, { file: 'D:/escape.mp3' }, { file: '../escape.ogg' }, { file: 'sub/../escape.webm' },
    { file: '/escape.mp3' }, { file: '..\\escape.mp3' }, { file: 'song.exe' },
    { slices: [] }, { slices: [intro, intro] },
    ...[{ durationSec: 0 }, { startSec: -1 }, { index: 8 }, { energy: 0 }, { label: null }].map(b => ({ slices: [{ ...intro, ...b }] })),
  ]
  for (const patch of bad) assert.throws(() => parseManifest({ tracks: [{ ...song, ...patch }] }))
  assert.throws(() => parseManifest({ tracks: [song, song] }), /duplicate/)
  assert.throws(() => parseManifest({}))
})

test('energy variation cycles through the matching slices in index order', () => {
  const { slices } = parseManifest({ tracks: [{ ...song, slices: song.slices.toReversed() }] })[0]
  for (const [energy, cycle] of [[1, [1, 2, 1]], [2, [3, 4, 6, 3]], [3, [5, 7, 5]]]) {
    let previous = 0
    for (const index of cycle) {
      previous = selectSlice(slices, energy, previous).index
      assert.equal(previous, index)
    }
  }
  assert.equal(selectSlice(slices.slice(0, 3), 3).index, 3)
})

test('folder import matches relative paths and rejects missing files without committing a partial set', async () => {
  const file = (name, path, content) => Object.assign(new File([content], name), { webkitRelativePath: path })
  const metadata = file('tracks.manifest.json', 'music/tracks.manifest.json', JSON.stringify({ tracks: [song] }))
  const right = file(song.file, 'music/' + song.file, 'data')
  const other = file(song.file, 'music/other/' + song.file, 'alt')
  assert.equal((await readFolder([metadata, other, right]))[0].file, right)
  await assert.rejects(readFolder([metadata, other]), /Missing/)
  await assert.rejects(readFolder([metadata, file(song.file, right.webkitRelativePath, '')]), /empty/)
  await assert.rejects(readFolder([right]), /manifest/)
})

test('scene, playlist and hybrid transport handle missing IDs, changing scenes and empty queues', async () => {
  const r = createRadio()
  await r.ready
  const [a, b] = [THEMES[3].id, THEMES[4].id]
  r.bindSave({ radioQueue: ['missing', a, b], settings: { radioMode: 'playlist' } })
  assert.equal(r.selectedId, a)
  r.setMusic('track_daytona', 2)
  assert.equal(r.selectedId, a)
  r.prev()
  assert.equal(r.selectedId, b)
  r.next()
  assert.equal(r.selectedId, a)
  r.setMode('hybrid')
  assert.equal(r.current.slot, 'track_daytona')
  assert.equal(r.slice.index, 3)
  r.next()
  assert.equal(r.selectedId, a)
  r.setMusic('boss', 3)
  r.next()
  assert.equal(r.current.slot, 'boss')
  r.next()
  assert.equal(r.selectedId, b)
  r.setQueue([])
  assert.equal(r.current.slot, 'boss')
  r.setMode('playlist')
  assert.equal(r.current.slot, 'boss')
  r.setQueue([a])
  assert.equal(r.selectedId, a)
  r.pause()
  r.hold(true)
  r.hold(false)
  assert.equal(r.playing, false)
  r.play()
  assert(r.playing)
})

test('a complete pack retires the stock synth catalog and remaps old queues by slot', async t => {
  const pack = THEMES.map(theme => ({ ...theme, id: 'treblo-' + theme.slot, file: theme.slot + '.mp3' }))
  const custom = { ...song, id: 'custom-daytona' }
  const inn = { ...song, id: 'treblo-pattern-recognition', slot: 'playlist' }
  const tracks = [custom, ...pack, inn]
  const doc = { getElementById: id => id === 'after-hours-manifest' ? { textContent: JSON.stringify({ tracks }) } : null }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', { configurable: true, value: doc })
  t.after(() => previous ? Object.defineProperty(globalThis, 'document', previous) : delete globalThis.document)
  const r = createRadio()
  const profile = {
    radioQueue: ['synth-track-daytona', 'missing', custom.id, 'treblo-track_daytona', 'synth-menu'],
    settings: { radioMode: 'playlist' },
  }
  r.bindSave(profile)
  await r.ready
  assert.deepEqual(r.library.map(t => t.id), tracks.map(t => t.id))
  assert.deepEqual(r.queue, ['treblo-track_daytona', 'missing', custom.id, 'treblo-menu'])
  assert.deepEqual(profile.radioQueue, r.queue)
  assert.equal(r.selectedId, 'treblo-track_daytona')
  r.next()
  assert.equal(r.selectedId, custom.id)
  r.setMusic('grounds', 1)
  assert.equal(r.selectedId, custom.id)
  r.setMode('default')
  assert.equal(r.selectedId, inn.id)
  r.setMusic('track_daytona', 2)
  assert.equal(r.selectedId, custom.id)
  r.select('synth-menu')
  assert.equal(r.selectedId, custom.id)
  r.setQueue(THEMES.map(t => t.id))
  assert.deepEqual(r.queue, pack.map(t => t.id))
  r.bindSave({ radioQueue: ['synth-boss'], settings: { radioMode: 'playlist' } })
  assert.equal(r.selectedId, 'treblo-boss')
})

test('hosted asset lookup URL-encodes paths and falls back on bad data or offline protocols', async t => {
  const restore = (key, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  const track = { ...song, file: 'Set #1/Deadlight 500.mp3' }
  const urls = []
  restore('document', { getElementById: () => null })
  restore('location', { protocol: 'https:' })
  restore('fetch', async url => {
    urls.push(url)
    return url.endsWith('.json') ? Response.json({ tracks: [track] }) : new Response(new Uint8Array([42]))
  })
  const { bundled } = await loadLibrary()
  assert.deepEqual(bundled, [track])
  const c = { decodeAudioData: async bytes => ({ duration: new Uint8Array(bytes)[0] }) }
  const result = await decodeRecording(c, undefined, track)
  assert.equal(result.source, 'Hosted')
  assert.deepEqual(urls, ['./assets/after-hours/tracks.manifest.json', './assets/after-hours/Set%20%231/Deadlight%20500.mp3'])
  assert.equal(await decodeRecording({ decodeAudioData: async () => { throw Error('bad codec') } }, undefined, track), null)
  location.protocol = 'file:'
  urls.length = 0
  assert.equal(await decodeRecording(c, undefined, track), null)
  assert.deepEqual(urls, [])
})

test('portable budget is strictly less than 4,500,000 UTF-8 bytes', () => {
  const html = 'é'.repeat(2_249_999)
  assert.equal(leanBytes(html + 'a'), 4_499_999)
  assert.throws(() => leanBytes(html + 'é'), /budget/)
})
