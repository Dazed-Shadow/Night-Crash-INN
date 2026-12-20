import type { CarState, SimEvent } from '../sim/types.ts'
import type { Track } from '../track/track.ts'
import { fwd } from '../sim/draft.ts'
import type { SaveData } from '../core/storage.ts'
import { createRadio } from './radio.ts'

// Pure: engine pitch for a speed ratio (0..1). 55 Hz idle up to 220 Hz at top speed.
export function engineFreq(speedRatio: number): number {
  const r = Math.min(1, Math.max(0, speedRatio))
  return 55 + 165 * Math.pow(r, 0.8)
}

export type Audio = {
  unlock(): void
  readonly running: boolean // the context exists and is running (gesture unlock succeeded)
  setEngine(speedRatio: number, draft: number, active?: boolean): void
  setScrape(on: boolean, slip?:number): void
  onEvents(events: SimEvent[], playerId: number, cars: CarState[], track: Track): void
  setEnabled(on: boolean): void
  setMix(sfxVolume: number, musicVolume: number): void
  setMusic(slot: string, energy: number): void
  discovery(pitch:number):void
  bindSave(save: SaveData): void
  readonly radio: ReturnType<typeof createRadio>
  suspend(): void
  resume(): void
}

const MASTER = 0.5
const HEARING_RANGE = 30 // metres: other cars' events are audible within this
const FAR_VOLUME = 0.6 // volume scale for a non-player event at zero distance
const MAX_ONE_SHOTS = 4
const SMOOTH = 0.06 // setTargetAtTime time constant, seconds
const DUCK = 10 ** (-8 / 20)
const OPEN = 20000
// Volume, start pitch and end pitch. Only audible driver cues claim a voice.
const CHIMES: Partial<Record<SimEvent['kind'], [number, number, number, OscillatorType?]>> = {
  pickup: [.18, 660, 1320],
  clean: [.18, 660, 1320],
  patch: [.23, 988, 1480, 'triangle'],
  guard: [.2, 392, 784],
  block: [.2, 392, 784],
  kick: [.25, 147, 587],
  surge: [.25, 147, 587],
  slingshot: [.25, 147, 587],
  pulse: [.18, 880, 110],
  hit: [.4, 220, 54, 'triangle'],
  dodge: [.12, 494, 988],
}

type Opts = { makeContext?: () => AudioContext }

// Skip a param update when the change is tiny, unless it has been quiet for STALE seconds.
const STALE = 0.5
type Guard = { v: number; t: number }

export function createAudio(opts: Opts = {}): Audio {
  let ctx: AudioContext | null = null
  let master: GainNode
  let sfxGain: GainNode, musicGain: GainNode, duckGain: GainNode
  let musicFilter: BiquadFilterNode
  let sfxVolume = 1, musicVolume = .7, duckUntil = 0
  const radio = createRadio()
  let engineOsc: OscillatorNode[] = []
  let engineFilter: BiquadFilterNode
  let engineGain: GainNode
  let scrapeGain: GainNode
  let noise: AudioBuffer
  let enabled = true
  let paused = false
  let hidden = typeof document !== 'undefined' && document.hidden
  const shots = new Map<AudioScheduledSourceNode, number>()
  let scrapeLevel = 0
  const gFreq: Guard = { v: NaN, t: -1 }
  const gFilter: Guard = { v: NaN, t: -1 }
  const gGain: Guard = { v: NaN, t: -1 }

  // true when the value should be sent now; records it
  const due = (g: Guard, v: number, eps: number, now: number): boolean => {
    if (Math.abs(v - g.v) < eps && now - g.t < STALE) return false
    g.v = v
    g.t = now
    return true
  }

  const running = (): boolean => !!ctx && enabled && !paused && !hidden && ctx.state === 'running'

  function build(c: AudioContext): void {
    master = c.createGain()
    master.gain.value = enabled ? MASTER : 0 // initial value before anything is audible
    master.connect(c.destination)
    sfxGain = c.createGain()
    sfxGain.gain.value = sfxVolume
    sfxGain.connect(master)
    musicGain = c.createGain()
    musicGain.gain.value = musicVolume
    musicGain.connect(master)
    duckGain = c.createGain()
    duckGain.gain.value = 1
    duckGain.connect(musicGain)
    musicFilter = c.createBiquadFilter()
    musicFilter.type = 'lowpass'
    musicFilter.frequency.value = OPEN
    musicFilter.Q.value = -3
    musicFilter.connect(duckGain)

    // one second of white noise, shared by the scrape loop and every one-shot
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

    engineFilter = c.createBiquadFilter()
    engineFilter.type = 'lowpass'
    engineFilter.frequency.value = 500
    engineGain = c.createGain()
    engineGain.gain.value = 0
    engineOsc = [0, 1].map((i) => {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = 55
      o.detune.value = i === 0 ? -9 : 9
      o.connect(engineFilter)
      o.start()
      return o
    })
    engineFilter.connect(engineGain)
    engineGain.connect(sfxGain)

    const src = c.createBufferSource()
    src.buffer = noise
    src.loop = true
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2200
    band.Q.value = 0.8
    scrapeGain = c.createGain()
    scrapeGain.gain.value = 0
    src.connect(band)
    band.connect(scrapeGain)
    scrapeGain.connect(sfxGain)
    src.start()
    radio.hold(!enabled || paused || hidden)
    radio.connect(c, musicFilter, noise)
  }

  function duck(seconds: number, wreck = false) {
    const now = ctx!.currentTime
    duckUntil = Math.max(duckUntil, now + seconds)
    duckGain.gain.cancelScheduledValues(now)
    duckGain.gain.setTargetAtTime(DUCK, now, .008)
    duckGain.gain.setTargetAtTime(1, duckUntil, .16)
    if (wreck) {
      musicFilter.frequency.cancelScheduledValues(now)
      musicFilter.frequency.setTargetAtTime(530, now, .078)
      musicFilter.frequency.setTargetAtTime(OPEN, duckUntil, .22)
    }
  }

  function unduck() {
    const t = ctx!.currentTime
    duckUntil = 0
    for (const param of [duckGain.gain, musicFilter.frequency]) {
      param.cancelScheduledValues(t)
      param.setTargetAtTime(param === duckGain.gain ? 1 : OPEN, t, .055)
    }
  }

  function cut(node: AudioScheduledSourceNode) {
    shots.delete(node)
    node.stop()
    node.disconnect()
  }
  // Reserve the four one-shot slots for the most useful cues during a pile-up.
  function reserve(count: number, priority: number) {
    while (shots.size + count > MAX_ONE_SHOTS) {
      let lowest = priority
      let victim: AudioScheduledSourceNode | undefined
      for (const [node, rank] of shots) if (rank < lowest) { victim = node; lowest = rank }
      if (!victim) return false
      cut(victim)
    }
    return true
  }

  // noise through a filter and envelope, freed when it ends; capped so a pile-up stays cheap
  function noiseShot(c: AudioContext, vol: number, dur: number, filterType: BiquadFilterType, freq: number, priority = 0): void {
    const src = c.createBufferSource()
    src.buffer = noise
    const f = c.createBiquadFilter()
    f.type = filterType
    f.frequency.value = freq
    const g = c.createGain()
    const t = c.currentTime
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(f)
    f.connect(g)
    g.connect(sfxGain)
    shots.set(src, priority)
    src.onended = () => { shots.delete(src); src.disconnect(); f.disconnect(); g.disconnect() }
    src.start(t, Math.random() * 0.5, dur)
  }

  function sweep(c: AudioContext, vol: number, start=90, end=35, priority=0, wave: OscillatorType='sine'): void {
    const o = c.createOscillator()
    o.type = wave
    const g = c.createGain()
    const t = c.currentTime
    o.frequency.setValueAtTime(start, t)
    o.frequency.exponentialRampToValueAtTime(end, t + 0.25)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
    o.connect(g)
    g.connect(sfxGain)
    shots.set(o, priority)
    o.onended = () => { shots.delete(o); o.disconnect(); g.disconnect() }
    o.start(t)
    o.stop(t + 0.32)
  }

  function play(kind: SimEvent['kind'], vol: number): void {
    const c = ctx!
    if (!reserve(kind === 'crash' ? 2 : 1, 0)) return
    if (kind === 'crash') {
      noiseShot(c, 0.9 * vol, 0.35, 'lowpass', 1400)
      sweep(c, vol)
    } else if (kind === 'sideswipe') {
      noiseShot(c, 0.5 * vol, 0.25, 'bandpass', 2600)
    }
  }

  function setMix(sfx: number, music: number) {
    const clamp = (x: number) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0
    sfxVolume = clamp(sfx)
    musicVolume = clamp(music)
    if (!ctx) return
    sfxGain.gain.setTargetAtTime(sfxVolume, ctx.currentTime, .02)
    musicGain.gain.setTargetAtTime(musicVolume, ctx.currentTime, .02)
  }

  function sync() {
    if (!ctx) return
    const hold = paused || hidden || !enabled
    radio.hold(hold)
    if (hold) {
      for (const node of shots.keys()) cut(node)
      unduck()
      engineGain.gain.setValueAtTime(0, ctx.currentTime)
      gGain.v = NaN
      scrapeGain.gain.setValueAtTime(0, ctx.currentTime)
      scrapeLevel = 0
      void ctx.suspend().catch(() => {})
    } else void ctx.resume().catch(() => {})
  }
  function setEnabled(on: boolean) {
    enabled = on
    if (ctx) master.gain.setTargetAtTime(on ? MASTER : 0, ctx.currentTime, .03)
    sync()
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
    hidden = document.hidden
    sync()
  })

  return {
    radio, setMix, setEnabled, setMusic: radio.setMusic,
    discovery(pitch){
      if(!ctx||!enabled||!reserve(1,1))return
      sweep(ctx,.17,pitch,pitch*(pitch<150?.6:1.52),1,'sine')
    },
    bindSave(save) {
      setMix(save.settings.sfxVolume, save.settings.musicVolume)
      radio.bindSave(save)
      setEnabled(save.settings.sound)
    },
    unlock() {
      if (!opts.makeContext && typeof AudioContext === 'undefined') return
      if (!ctx) {
        try {
          ctx = opts.makeContext ? opts.makeContext() : new AudioContext()
          build(ctx)
        } catch {
          ctx = null
          return
        }
      }
      sync()
    },
    get running() { return !!ctx && ctx.state === 'running' },
    setEngine(speedRatio, draft, active = true) {
      if (!ctx || !enabled || paused || hidden) return
      const t = ctx.currentTime
      const r = Math.min(1, Math.max(0, speedRatio))
      const dr = Math.min(1, Math.max(0, draft))
      const f = engineFreq(r)
      if (due(gFreq, f, 0.5, t)) for (const o of engineOsc) o.frequency.setTargetAtTime(f, t, SMOOTH)
      const flt = 380 + 700 * r + 900 * dr
      if (due(gFilter, flt, 20, t)) engineFilter.frequency.setTargetAtTime(flt, t, SMOOTH)
      const g = active ? 0.05 + 0.1 * r : 0
      if (due(gGain, g, 0.005, t)) engineGain.gain.setTargetAtTime(g, t, SMOOTH)
    },
    setScrape(on, slip=0) {
      if (!ctx || !enabled || paused || hidden) return
      const amount=on ? .35 : Math.min(.16,Math.max(0,Math.abs(slip)-3)*.025)
      if(amount===scrapeLevel || (amount && Math.abs(amount-scrapeLevel)<.01))return
      scrapeLevel=amount
      scrapeGain.gain.setTargetAtTime(amount, ctx.currentTime, 0.04)
    },
    onEvents(events, playerId, cars, track) {
      if (!running() || events.length === 0) return
      const me = cars[playerId]
      for (const e of events) {
        const local = e.a === playerId
        const target = e.b === playerId
        const c = ctx!
        if ((e.kind === 'pulse' && target) || (e.kind === 'warning' && (local || target))) {
          duck(.45)
          if (reserve(1, 4)) sweep(c, .34, 1160, 320, 4, 'triangle')
        } else if ((e.kind === 'wreck' && local) || (e.kind === 'takedown' && (local || target))) {
          const wreck = e.kind === 'wreck'
          duck(wreck ? me?.mc?.aftertouch || 1.8 : .55, wreck)
          const rank = wreck ? 3 : 2
          if (reserve(2, rank)) {
            noiseShot(c, .83, .48, 'lowpass', wreck ? 860 : 1840, rank)
            sweep(c, .8, wreck ? 166 : 126, 30, rank, 'triangle')
          }
        } else if (local && e.kind === 'soul') {
          unduck()
          if (reserve(2, 3)) {
            sweep(c, .33, 196, 784, 3)
            sweep(c, .21, 294, 1176, 3)
          }
        } else if ((local||target) && e.kind === 'bumpDraft') {
          if (reserve(1,1)) sweep(c,.28,114,40,1,'triangle')
        } else if (local && e.kind === 'shunt') {
          if (reserve(1, 1)) noiseShot(c, .62, .18, 'bandpass', 650, 1)
        } else if (local) {
          const cue = CHIMES[e.kind]
          if (cue && reserve(1, 1)) sweep(c, cue[0], cue[1], cue[2], 1, cue[3])
        }
        if (e.kind !== 'crash' && e.kind !== 'sideswipe') continue
        let vol = 1
        if (e.a !== playerId && e.b !== playerId) {
          let d = Infinity
          for (const id of e.b === undefined ? [e.a] : [e.a, e.b]) {
            const other = cars[id]
            if (me && other) d = Math.min(d, Math.abs(fwd(track, me, other)))
          }
          if (d > HEARING_RANGE) continue
          vol = FAR_VOLUME * (1 - d / HEARING_RANGE)
        }
        play(e.kind, vol)
      }
    },
    suspend() {
      paused = true
      sync()
    },
    resume() {
      paused = false
      sync()
    },
  }
}
