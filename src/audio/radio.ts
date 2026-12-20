import type { SaveData } from '../core/storage.ts'
import { decodeRecording, importFolder, loadLibrary, type Decoded } from './library.ts'
import { SCENES, selectSlice, type Recording, type Slice } from './manifest.ts'
import { createSynth, THEMES } from './synth.ts'

type Mode = SaveData['settings']['radioMode']
type Route = 'scene' | 'queue' | 'preview'

const CROSSFADE = 2.5
const RELEASE = .025
const SETTLE = .08

function createDeck(c: AudioContext, output: AudioNode, noise: AudioBuffer) {
  const bus = c.createGain()
  bus.gain.value = 0
  bus.connect(output)
  let synth: ReturnType<typeof createSynth> | undefined
  let player: AudioBufferSourceNode | undefined
  let choice: Recording | undefined, recording: Decoded | null = null
  let cue = 0, origin = 0, end = 0, release = Infinity

  function start(song: Recording, track: Recording, slice: Slice, audio: Decoded | null,
                 offset: number, now: number, finish: () => void) {
    choice = song
    recording = audio
    cue = slice.index
    const duration = audio ? Math.min(slice.durationSec, audio.buffer.duration - slice.startSec) : slice.durationSec
    if (offset >= duration) offset = 0
    origin = now - offset
    end = origin + duration
    if (audio) {
      const node = player = c.createBufferSource()
      node.buffer = audio.buffer
      node.connect(bus)
      node.onended = () => { if (player === node) finish() }
      node.start(now, slice.startSec + offset, duration - offset)
    } else {
      synth ??= createSynth(c, bus, noise)
      synth.play(track, slice, offset, finish)
    }
  }

  // Piecewise sine/cosine keeps the combined power steady. Unlike an
  // AudioParam value curve these ramps can be redirected mid-fade.
  function fade(incoming: boolean, now: number, seconds: number, fresh = false) {
    const gain = bus.gain
    const from = fresh ? 0 : Math.max(0, Math.min(1, gain.value))
    const angle = Math.asin(from)
    const target = incoming ? Math.PI / 2 : 0
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(from, now)
    const steps = seconds > .1 ? 32 : 1
    for (let i = 1; i <= steps; i++) {
      gain.linearRampToValueAtTime(Math.sin(angle + (target - angle) * i / steps), now + seconds * i / steps)
    }
    release = incoming ? Infinity : now + seconds
    if (incoming) {
      // Also soften the natural boundary of an arbitrary imported cue.
      gain.setValueAtTime(1, Math.max(now + seconds, end - .01))
      gain.linearRampToValueAtTime(0, end)
    }
  }

  function clear() {
    if (player) {
      player.onended = null
      if (c.currentTime < end) player.stop()
      player.disconnect()
      player = undefined
    } else synth?.stop()
    choice = undefined
    recording = null
    release = Infinity
  }

  return {
    start, fade, clear,
    hold(on: boolean) { synth?.hold(on) },
    get choice() { return choice },
    get recording() { return recording },
    get cue() { return cue },
    get origin() { return origin },
    get end() { return end },
    get release() { return release },
    get level() { return bus.gain.value },
  }
}
type Deck = ReturnType<typeof createDeck>

export function createRadio() {
  let scene = 'menu', energy = 1
  let mode: Mode = 'default'
  let route: Route = 'scene'
  let queue: string[] = [], cursor = 0
  let imported: Recording[] = [], bundled: Recording[] = []
  let library = THEMES
  let profile: SaveData | undefined
  const replacements = new Map<string, string>()
  let selected = THEMES[0], track = selected, slice = track.slices[0]
  let source = 'Live synth'
  let c: AudioContext | undefined, live: Deck | undefined
  let decks: Deck[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  let decoded: Decoded | null = null
  let loading: Promise<Decoded | null> | undefined
  let prepared: { song: Recording; result: Promise<Decoded | null> } | undefined
  const failed = new Set<string>()
  let paused = false, held = false, pending = true, restart = false, offset = 0
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach(fn => fn())
  const lookUp = (id: string) => library.find(t => t.id === id)
  const rotation = () => queue.map(lookUp).filter((t): t is Recording => !!t)
  const theme = (slot: string) => THEMES.find(t => t.slot === (slot === 'grounds' ? 'garage' : slot)) ?? THEMES[0]
  let finishCount = 0
  function sceneTrack() {
    if (scene === 'grounds') {
      return lookUp('treblo-pattern-recognition') ?? library.find(t => t.slot === 'garage') ?? theme('grounds')
    }
    const song = library.find(t => t.slot === scene) ?? theme(scene)
    if (scene === 'victory' && finishCount % 2 === 0 && song.id === 'treblo-winners-circle-male') {
      return lookUp('treblo-winners-circle-female') ?? song
    }
    return song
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

  // Automatic transitions between titles can overlap. Consecutive slices
  // in the same song play to their natural cue boundaries.
  function followingSong() {
    if (route !== 'scene' && track.slices.some(s => s.index > slice.index)) return selected
    const songs = rotation()
    if (mode === 'default' || !songs.length) return route === 'preview' ? sceneTrack() : selected
    if (mode === 'hybrid' && route === 'queue') return sceneTrack()
    return songs[route === 'queue' ? (cursor + 1) % songs.length : cursor]
  }

  function chooseCue(cue?: number) {
    const fallback = failed.has(selected.id)
    track = fallback ? theme(selected.slot === 'playlist' ? scene : selected.slot) : decoded?.track ?? selected
    source = fallback ? 'Synth fallback' : decoded?.source ?? (track.file ? 'Recording' : 'Live synth')
    slice = track.slices.find(s => s.index === cue) ?? (route === 'scene' ? selectSlice(track.slices, energy) : track.slices[0])
  }

  function prepare(ctx: AudioContext, song: Recording) {
    if (prepared?.song !== song) {
      const result = decodeRecording(ctx, imported.find(t => t.id === song.id), bundled.find(t => t.id === song.id))
      prepared = { song, result }
    }
    return prepared.result
  }
  function load(ctx: AudioContext) {
    source = 'Tuning'
    if (loading) return
    const task = loading = prepare(ctx, selected)
    prepared = undefined
    void task.then(result => {
      if (loading !== task) return
      loading = undefined
      decoded = result
      if (!result) failed.add(selected.id)
      chooseCue(!result && route === 'scene' ? undefined : slice.index)
      update()
    })
  }

  function finish(deck: Deck) {
    const current = live === deck
    if (current) live = undefined
    deck.clear()
    if (current && !pending && !paused) ended()
    else mix()
  }

  function transition(now: number) {
    const returning = !restart && live && decks.find(d => d.choice === selected && d.cue === slice.index &&
      (d === live || d.end > now + CROSSFADE))
    const next = returning || decks.find(d => !d.choice)
    if (!next) {
      // A third request arrived during an overlap. Keep the louder side,
      // gracefully release the other and start only the latest request.
      if (!live) return
      const other = decks.find(d => d !== live)!
      if (other.release <= now + SETTLE) return
      const [keep, drop] = other.level > live.level ? [other, live] : [live, other]
      drop.fade(false, now, SETTLE)
      keep.fade(true, now, Math.min(SETTLE, (keep.end - now) / 2))
      live = keep
      return
    }
    if (next !== live) {
      if (!returning) next.start(selected, track, slice, decoded, offset, now, () => finish(next))
      const seconds = Math.min(live ? CROSSFADE : RELEASE, (next.end - now) / 2, live ? live.end - now : Infinity)
      live?.fade(false, now, seconds)
      next.fade(true, now, seconds, !returning)
      live = next
    }
    pending = restart = false
    offset = 0
  }

  // Selection can lead playback while a large file decodes. Neither the
  // audible deck nor its gain is touched until the replacement is playable.
  function mix() {
    clearTimeout(timer)
    if (!c || held) return
    const now = c.currentTime
    for (const deck of decks) {
      if (deck.release <= now || (deck !== live && deck.choice && deck.end <= now)) deck.clear()
    }
    if (live && live.end <= now) { finish(live); return }
    if (!paused && pending) {
      if (track.file && !decoded) load(c)
      else transition(now)
    }

    // Timers only wake the control thread. All fades use the context clock,
    // which also stops while the game is suspended or the tab is hidden.
    let wake = Math.min(...decks.map(d => d.release))
    const next = live && !pending ? followingSong() : undefined
    if (prepared?.song !== next) prepared = undefined
    if (live && next && next !== selected) {
      const overlap = Math.min(CROSSFADE, (live.end - live.origin) / 2, next.slices[0].durationSec / 2)
      const handoff = live.end - overlap
      if (handoff <= now) { ended(); return }
      // Give the next full-length recording a head start without advancing
      // the visible title, queue or playback position during the decode.
      const preload = handoff - 2
      if (next.file && !failed.has(next.id) && preload <= now) prepare(c, next)
      wake = Math.min(wake, next.file && preload > now ? preload : handoff)
    }
    if (Number.isFinite(wake)) timer = setTimeout(mix, Math.max(10, (wake - now) * 1000))
  }
  function update() {
    mix()
    notify()
  }

  function tune(choice: Recording, nextRoute: Route, cue?: number) {
    route = nextRoute
    if (choice !== selected || cue !== undefined) {
      if (choice !== selected) {
        loading = undefined
        decoded = decks.find(d => d.choice === choice)?.recording ?? null
      }
      selected = choice
      chooseCue(cue)
      offset = 0
      restart = cue !== undefined
      pending = true
    } else if (!live && !pending) {
      // A one-song queue or a preview can naturally return to the same title.
      chooseCue()
      pending = true
    }
    update()
  }
  function followScene(cue?: number) {
    tune(sceneTrack(), 'scene', cue)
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

  function setIds(ids: string[]) {
    queue = [...new Set(ids.map(id => replacements.get(id) ?? id))]
    if (profile) profile.radioQueue = [...queue]
  }
  function refresh() {
    const ids = new Set(imported.map(t => t.id))
    const recordings = [...imported, ...bundled.filter(t => !ids.has(t.id))]
    // A complete pack replaces the stock catalog, including saved picks.
    // Keep unrelated imports and missing custom IDs in the user's queue.
    replacements.clear()
    if (SCENES.every(slot => recordings.some(t => t.slot === slot))) {
      library = recordings
      for (const synth of THEMES) {
        const matches = recordings.filter(t => t.slot === synth.slot)
        const replacement = matches.find(t => t.id.startsWith('treblo-')) ?? matches[0]
        if (!lookUp(synth.id)) replacements.set(synth.id, replacement.id)
      }
      setIds(queue)
    } else library = [...recordings, ...THEMES]
    const id = replacements.get(selected.id) ?? selected.id
    if (route === 'queue') cursor = Math.max(0, rotation().findIndex(t => t.id === id))
    if (route === 'scene' && mode === 'playlist' && rotation().length) followMode()
    else if (route === 'scene' && sceneTrack() !== selected) followScene()
    else if (lookUp(id) !== selected) tune(lookUp(id) ?? sceneTrack(), route)
    else update()
  }
  const ready = loadLibrary().then(catalog => {
    imported = catalog.imports
    bundled = catalog.bundled
    refresh()
  })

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
      decks = [createDeck(ctx, out, whiteNoise), createDeck(ctx, out, whiteNoise)]
      update()
    },
    hold(on: boolean) {
      if (held === on) return
      held = on
      for (const deck of decks) deck.hold(on)
      update()
    },
    bindSave(save: SaveData) {
      profile = save
      setIds(save.radioQueue)
      mode = save.settings.radioMode
      followMode()
    },
    setMusic(slot: string, level: number) {
      const next = slot === 'grounds' || SCENES.includes(slot) ? slot : 'menu'
      const intensity = level >= 3 ? 3 : level >= 2 ? 2 : 1
      // Keep the playhead on the same song. A new energy applies at the
      // next natural cue, and an active playlist owns its own transport.
      energy = intensity
      if (scene === next) return
      scene = next
      if (next === 'victory') finishCount++
      if (route === 'queue' || (mode === 'playlist' && rotation().length)) {
        if (mode === 'hybrid') mix() // The song after this queued pick may have changed.
        return
      }
      followScene()
    },
    setMode(next: Mode) {
      mode = next
      followMode()
    },
    setQueue(ids: string[]) {
      setIds(ids)
      const songs = rotation()
      const index = songs.findIndex(t => t.id === selected.id)
      if ((route === 'queue' && index < 0) || (mode === 'playlist' && route !== 'queue' && songs.length)) followMode()
      else {
        cursor = index >= 0 ? index : cursor % (songs.length || 1)
        update()
      }
    },
    play() { if (paused) { paused = false; update() } },
    pause() {
      if (paused) return
      paused = true
      if (c && live) {
        const now = c.currentTime
        if (!pending) offset = Math.max(0, now - live.origin)
        for (const deck of decks) if (deck.choice) deck.fade(false, now, RELEASE)
        live = undefined
        pending = true
      }
      update()
    },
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
      failed.clear()
      refresh()
      return result.count
    },
  }
}
