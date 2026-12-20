import type { SaveData } from '../core/storage.ts'
import { decodeRecording, importFolder, loadLibrary, type Decoded } from './library.ts'
import { SCENES, selectSlice, type Recording } from './manifest.ts'
import { createSynth, THEMES } from './synth.ts'

type Mode = SaveData['settings']['radioMode']
type Route = 'scene' | 'queue' | 'preview'

export function createRadio() {
  let scene = 'menu', energy = 1
  let mode: Mode = 'default'
  let route: Route = 'scene'
  let queue: string[] = [], cursor = 0
  let imported: Recording[] = [], bundled: Recording[] = []
  let library = THEMES
  let selected = THEMES[0], track = selected, slice = track.slices[0]
  let source = 'Live synth'
  let c: AudioContext | undefined, output: AudioNode, noise: AudioBuffer
  let synth: ReturnType<typeof createSynth> | undefined
  let player: AudioBufferSourceNode | undefined
  let decoded: Decoded | null = null
  let loading: { id: string; promise: Promise<Decoded | null> } | undefined
  const failed = new Set<string>()
  let paused = false, held = false, version = 0
  let origin: number | undefined, offset = 0
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach(fn => fn())
  const lookUp = (id: string) => library.find(t => t.id === id)
  const rotation = () => queue.map(lookUp).filter((t): t is Recording => !!t)
  const theme = (slot: string) => THEMES.find(t => t.slot === slot) ?? THEMES[0]

  function stop() {
    version++
    if (player) {
      player.onended = null
      player.stop()
      player.disconnect()
      player = undefined
    }
    synth?.stop()
    origin = undefined
  }

  function ended() {
    if (route !== 'scene') {
      const next = track.slices.find(s => s.index > slice.index)
      if (next) { tune(selected, route, next.index); return }
    }
    if (route === 'queue' || (mode !== 'default' && rotation().length)) skip(1)
    else if (route === 'preview') followScene()
    else followScene(selectSlice(track.slices, energy, slice.index).index)
  }

  function start() {
    if (!c || paused || held) { notify(); return }
    const token = version
    const finish = () => { if (token === version) ended() }
    if (track.file) {
      if (!decoded || decoded.track.id !== track.id) {
        source = 'Tuning'
        notify()
        if (loading?.id !== track.id) {
          loading = { id: track.id, promise: decodeRecording(c, imported.find(t => t.id === track.id),
            bundled.find(t => t.id === track.id)) }
        }
        void loading.promise.then(result => {
          if (token !== version) return
          loading = undefined
          decoded = result
          if (!result) failed.add(selected.id)
          // A failed recording can have a different cue sheet from its fallback.
          tune(selected, route, !result && route === 'scene' ? undefined : slice.index, offset)
        })
        return
      }
      const duration = Math.min(slice.durationSec, decoded.buffer.duration - slice.startSec)
      if (offset >= duration) offset = 0
      const node = c.createBufferSource()
      player = node
      node.buffer = decoded.buffer
      node.connect(output)
      node.onended = finish
      node.start(c.currentTime, slice.startSec + offset, duration - offset)
    } else {
      synth ??= createSynth(c, output, noise)
      synth.play(track, slice, offset, finish)
    }
    origin = c.currentTime - offset
    notify()
  }

  function tune(choice: Recording, nextRoute: Route, cue?: number, at = 0) {
    stop()
    route = nextRoute
    selected = choice
    const fallback = failed.has(choice.id)
    const loaded = decoded?.track.id === choice.id ? decoded : null
    track = fallback ? theme(choice.slot === 'playlist' ? scene : choice.slot) : loaded?.track ?? choice
    source = fallback ? 'Synth fallback' : loaded?.source ?? (track.file ? 'Recording' : 'Live synth')
    slice = track.slices.find(s => s.index === cue) ?? (route === 'scene' ? selectSlice(track.slices, energy) : track.slices[0])
    offset = at
    start()
  }
  function followScene(cue?: number) {
    tune(library.find(t => t.slot === scene) ?? theme(scene), 'scene', cue)
  }
  function followMode() {
    const songs = rotation()
    cursor = 0
    if (mode === 'playlist' && songs.length) tune(songs[0], 'queue')
    else followScene()
  }
  function skip(direction: number) {
    const songs = rotation()
    if (mode === 'default' || !songs.length) {
      const index = library.findIndex(t => t.id === selected.id)
      tune(library[(index + direction + library.length) % library.length], 'preview')
    } else if (mode === 'hybrid' && route === 'queue') {
      if (direction > 0) cursor = (cursor + 1) % songs.length
      followScene()
    } else {
      if (direction < 0 || route === 'queue') cursor = (cursor + direction + songs.length) % songs.length
      tune(songs[cursor], 'queue')
    }
  }

  function refresh() {
    const ids = new Set(imported.map(t => t.id))
    library = [...imported, ...bundled.filter(t => !ids.has(t.id)), ...THEMES]
    if (route === 'queue') cursor = Math.max(0, rotation().findIndex(t => t.id === selected.id))
    if (route === 'scene' && mode === 'playlist' && rotation().length) followMode()
    else if (route === 'scene' && library.find(t => t.slot === scene) !== selected) followScene()
    else if (lookUp(selected.id) !== selected) tune(lookUp(selected.id) ?? theme(scene), route)
    else notify()
  }
  const ready = loadLibrary().then(catalog => {
    imported = catalog.imports
    bundled = catalog.bundled
    refresh()
  })

  function transport() {
    if (held || paused) {
      if (origin !== undefined && c) offset = Math.max(0, c.currentTime - origin) % slice.durationSec
      stop()
      notify()
    } else start()
  }

  return {
    ready,
    get title() { return track.title },
    get current() { return track },
    get selectedId() { return selected.id },
    get source() { return source },
    get slice() { return slice },
    get library() { return library },
    get mode() { return mode },
    get queue() { return queue },
    get playing() { return !paused && !held },
    subscribe(fn: () => void) { listeners.add(fn); return () => listeners.delete(fn) },
    connect(ctx: AudioContext, out: AudioNode, whiteNoise: AudioBuffer) {
      c = ctx
      output = out
      noise = whiteNoise
      start()
    },
    hold(on: boolean) {
      if (held !== on) { held = on; transport() }
    },
    bindSave(save: SaveData) {
      queue = [...save.radioQueue]
      mode = save.settings.radioMode
      followMode()
    },
    setMusic(slot: string, level: number) {
      const next = SCENES.includes(slot) ? slot : 'menu'
      const intensity = level >= 3 ? 3 : level >= 2 ? 2 : 1
      if (scene === next && energy === intensity) return
      scene = next
      energy = intensity
      if (route !== 'queue' && mode === 'playlist' && rotation().length) skip(1)
      else if (route !== 'queue') followScene()
    },
    setMode(next: Mode) {
      mode = next
      followMode()
    },
    setQueue(ids: string[]) {
      queue = [...new Set(ids)]
      const songs = rotation()
      const index = songs.findIndex(t => t.id === selected.id)
      if ((route === 'queue' && index < 0) || (mode === 'playlist' && route !== 'queue' && songs.length)) followMode()
      else {
        cursor = index >= 0 ? index : cursor % (songs.length || 1)
        notify()
      }
    },
    play() { if (paused) { paused = false; transport() } },
    pause() { if (!paused) { paused = true; transport() } },
    next() { skip(1) },
    prev() { skip(-1) },
    cue(index: number) {
      if (track.slices.some(s => s.index === index)) tune(selected, route, index)
    },
    select(id: string) {
      const choice = lookUp(id)
      if (!choice) return
      const index = rotation().indexOf(choice)
      if (mode !== 'default' && index >= 0) { cursor = index; tune(choice, 'queue') }
      else tune(choice, 'preview')
    },
    async importFolder(files: File[]) {
      await ready
      const result = await importFolder(files)
      imported = result.catalog
      decoded = null
      loading = undefined
      failed.clear()
      refresh()
      return result.count
    },
  }
}
