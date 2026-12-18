import type { CarState, SimEvent } from '../sim/types.ts'
import type { Track } from '../track/track.ts'
import { fwd } from '../sim/draft.ts'

// Pure: engine pitch for a speed ratio (0..1). 55 Hz idle up to 220 Hz at top speed.
export function engineFreq(speedRatio: number): number {
  const r = Math.min(1, Math.max(0, speedRatio))
  return 55 + 165 * Math.pow(r, 0.8)
}

export type Audio = {
  unlock(): void
  setEngine(speedRatio: number, draft: number): void
  setScrape(on: boolean): void
  onEvents(events: SimEvent[], playerId: number, cars: CarState[], track: Track): void
  setEnabled(on: boolean): void
  suspend(): void
  resume(): void
}

const MASTER = 0.5
const HEARING_RANGE = 30 // metres: other cars' events are audible within this
const FAR_VOLUME = 0.6 // volume scale for a non-player event at zero distance
const MAX_ONE_SHOTS = 4
const SMOOTH = 0.06 // setTargetAtTime time constant, seconds

export function createAudio(): Audio {
  let ctx: AudioContext | null = null
  let master: GainNode
  let engineOsc: OscillatorNode[] = []
  let engineFilter: BiquadFilterNode
  let engineGain: GainNode
  let scrapeGain: GainNode
  let noise: AudioBuffer
  let enabled = true
  let paused = false
  let oneShots = 0

  const running = (): boolean => !!ctx && enabled && !paused && ctx.state === 'running'

  function build(c: AudioContext): void {
    master = c.createGain()
    master.gain.value = enabled ? MASTER : 0 // initial value before anything is audible
    master.connect(c.destination)

    // one second of white noise, shared by the scrape loop and every one-shot
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

    engineFilter = c.createBiquadFilter()
    engineFilter.type = 'lowpass'
    engineFilter.frequency.value = 500
    engineGain = c.createGain()
    engineGain.gain.value = 0.05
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
    engineGain.connect(master)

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
    scrapeGain.connect(master)
    src.start()
  }

  // noise through a filter and envelope, freed when it ends; capped so a pile-up stays cheap
  function noiseShot(c: AudioContext, vol: number, dur: number, filterType: BiquadFilterType, freq: number): void {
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
    g.connect(master)
    oneShots++
    src.onended = () => { oneShots--; src.disconnect(); f.disconnect(); g.disconnect() }
    src.start(t, Math.random() * 0.5, dur)
  }

  function thump(c: AudioContext, vol: number): void {
    const o = c.createOscillator()
    o.type = 'sine'
    const g = c.createGain()
    const t = c.currentTime
    o.frequency.setValueAtTime(90, t)
    o.frequency.exponentialRampToValueAtTime(35, t + 0.25)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
    o.connect(g)
    g.connect(master)
    oneShots++
    o.onended = () => { oneShots--; o.disconnect(); g.disconnect() }
    o.start(t)
    o.stop(t + 0.32)
  }

  function play(kind: SimEvent['kind'], vol: number): void {
    const c = ctx!
    if (oneShots >= MAX_ONE_SHOTS) return
    if (kind === 'crash') {
      noiseShot(c, 0.9 * vol, 0.35, 'lowpass', 1400)
      thump(c, 1.0 * vol)
    } else if (kind === 'sideswipe') {
      noiseShot(c, 0.5 * vol, 0.25, 'bandpass', 2600)
    }
  }

  return {
    unlock() {
      if (typeof AudioContext === 'undefined') return
      if (!ctx) {
        try {
          ctx = new AudioContext()
          build(ctx)
        } catch {
          ctx = null
          return
        }
      }
      if (paused) { void ctx.suspend().catch(() => {}); return }
      void ctx.resume().catch(() => {})
    },
    setEngine(speedRatio, draft) {
      if (!ctx) return
      const t = ctx.currentTime
      const r = Math.min(1, Math.max(0, speedRatio))
      const dr = Math.min(1, Math.max(0, draft))
      for (const o of engineOsc) o.frequency.setTargetAtTime(engineFreq(r), t, SMOOTH)
      engineFilter.frequency.setTargetAtTime(380 + 700 * r + 900 * dr, t, SMOOTH)
      engineGain.gain.setTargetAtTime(0.05 + 0.1 * r, t, SMOOTH)
    },
    setScrape(on) {
      if (!ctx) return
      scrapeGain.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.03)
    },
    onEvents(events, playerId, cars, track) {
      if (!running() || events.length === 0) return
      const me = cars[playerId]
      for (const e of events) {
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
    setEnabled(on) {
      enabled = on
      if (!ctx) return
      master.gain.setTargetAtTime(on ? MASTER : 0, ctx.currentTime, 0.05)
      if (on && !paused) void ctx.resume().catch(() => {})
    },
    suspend() {
      paused = true
      if (ctx) void ctx.suspend().catch(() => {})
    },
    resume() {
      paused = false
      if (ctx && enabled) void ctx.resume().catch(() => {})
    },
  }
}
