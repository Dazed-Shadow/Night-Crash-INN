import type { CarState, SimEvent } from '../sim/types.ts'
import type { Track } from '../track/track.ts'
import { createMotor } from './motor.ts'
import { raceSounds, type Strike } from './raceSounds.ts'
import { renderSound, type Sound } from './signatures.ts'
import { FX_RATE } from './sample.ts'
import type { SaveData } from '../core/storage.ts'
import { createRadio } from './radio.ts'

export { engineFreq } from './motor.ts'

export type Audio = {
  unlock(): void
  readonly running: boolean // the context exists and is running (gesture unlock succeeded)
  setEngine(speedRatio: number, draft: number, active?: boolean, car?: CarState | string): void
  setScrape(on: boolean, slip?:number, pressure?:number): void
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
const MAX_ONE_SHOTS = 4
const DUCK = 10 ** (-8 / 20)
const OPEN = 20000
// Volume, start pitch and end pitch. Only audible driver cues claim a voice.
const CHIMES: Partial<Record<SimEvent['kind'], [number, number, number, OscillatorType?]>> = {
  pickup: [.18, 660, 1320],
  clean: [.18, 660, 1320],
  patch: [.23, 988, 1480, 'triangle'],
  guard: [.2, 392, 784],
  kick: [.25, 147, 587],
  surge: [.25, 147, 587],
  slingshot: [.25, 147, 587],
  pulse: [.18, 880, 110],
  hit: [.4, 220, 54, 'triangle'],
}

type Opts = { makeContext?: () => AudioContext }

export function createAudio(opts: Opts = {}): Audio {
  let ctx: AudioContext | null = null
  let master: GainNode
  let sfxGain: GainNode, musicGain: GainNode, duckGain: GainNode
  let musicFilter: BiquadFilterNode
  let sfxVolume = 1, musicVolume = .7, duckUntil = 0
  const radio = createRadio()
  let motor: ReturnType<typeof createMotor>
  let transformed = false
  const samples = new Map<Sound, AudioBuffer>()
  const nextCue = new Map<string, number>()
  let enabled = true
  let paused = false
  let hidden = typeof document !== 'undefined' && document.hidden
  const shots = new Map<AudioScheduledSourceNode, number>()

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

    const noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    motor = createMotor(c, sfxGain, noise)
    radio.hold(!enabled || paused || hidden)
    radio.connect(c, musicFilter, noise)
  }

  function duck(seconds: number, wreck = false, gentle = false) {
    const now = ctx!.currentTime
    if (!sfxVolume || (gentle && now < duckUntil)) return
    duckUntil = Math.max(duckUntil, now + seconds)
    duckGain.gain.cancelScheduledValues(now)
    duckGain.gain.setTargetAtTime(gentle ? .79 : DUCK, now, .008)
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

  // Back-to-back frames can describe one collision, an entire salvo or the
  // same bomb hitting several cars. Gate repeated cues on the audio clock.
  const strike: Strike = (key, rank, level=1, pan=0, delay=0, rate=1) => {
    if (level <= .018 || !sfxVolume) return
    const c = ctx!, t = c.currentTime
    const group = rank === 0 ? 'pack' : key.startsWith('chip:') ? 'chip' : key
    if (t < (nextCue.get(group) ?? 0) || !reserve(1, rank)) return
    nextCue.set(group, t + (rank === 0 ? .18 : rank <= 1 ? .115 : .065))

    let buffer = samples.get(key)
    if (!buffer) {
      const data = renderSound(key)
      buffer = c.createBuffer(1, data.length, FX_RATE)
      buffer.getChannelData(0).set(data)
      samples.set(key, buffer)
    }
    const src = c.createBufferSource(), g = c.createGain()
    src.buffer = buffer
    if (rate !== 1) src.playbackRate.value = rate
    g.gain.value = level
    src.connect(g)
    const space = pan && c.createStereoPanner ? c.createStereoPanner() : null
    if (space) {
      space.pan.value = pan
      g.connect(space)
      space.connect(sfxGain)
    } else g.connect(sfxGain)
    shots.set(src, rank)
    src.onended = () => { shots.delete(src); src.disconnect(); g.disconnect(); space?.disconnect() }
    src.start(t + delay)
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

  function setMix(sfx: number, music: number) {
    const clamp = (x: number) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0
    sfxVolume = clamp(sfx)
    musicVolume = clamp(music)
    if (!ctx) return
    if (!sfxVolume) unduck()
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
      motor.silence()
      transformed = false
      nextCue.clear()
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
    setEngine(speedRatio, draft, active = true, car) {
      if (!ctx || !enabled || paused || hidden) return
      const form = active && typeof car === 'object' && !!car.mc.form?.active
      if (active && transformed && !form) strike('return', 2)
      transformed = form
      motor.update(speedRatio, draft, active, car)
    },
    setScrape(on, slip=0, pressure=0) {
      if (ctx && enabled && !paused && !hidden) motor.scrape(on, slip, pressure)
    },
    onEvents(events, playerId, cars, track) {
      if (!running() || !events.length || !sfxVolume) return
      raceSounds(events, playerId, cars, track, strike, duck, () => {
        unduck()
        if (reserve(2, 5)) {
          sweep(ctx!, .33, 196, 784, 5)
          sweep(ctx!, .21, 294, 1176, 5)
        }
      }, kind => {
        const cue = CHIMES[kind]
        if (cue && reserve(1, 1)) sweep(ctx!, cue[0], cue[1], cue[2], 1, cue[3])
      })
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
