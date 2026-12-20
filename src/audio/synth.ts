import { SCENES, type Recording, type Slice } from './manifest.ts'

// Each broadcast has its own tempo, tonic, bass progression and bell figure.
// Offsets are semitones relative to A1. The quiet semitone in the bell is intentional.
const scores: [string, number, number, number[], number[]][] = [
  ['Dead Air Drive-In', 100, 0, [0, -4, 3, -2], [0, 7, 12, 13, 12, 7, 3, 7]],
  ['Graveyard Shift', 108, -2, [0, 0, 5, 3], [7, 12, 3, 7, 10, 7, 3, 0]],
  ['Midnight Service', 96, 2, [0, 3, -2, -4], [12, 10, 7, 3, 7, 0, 3, 10]],
  ['Bumper Harvest', 138, -1, [0, 1, 0, -2], [0, 0, 7, 6, 0, 7, 12, 3]],
  ['Last Lane Standing', 146, 2, [0, -2, 0, 1], [0, 7, 6, 7, 12, 7, 6, 1]],
  ['King of the Wrecks', 144, -2, [0, 0, 1, -2], [0, 6, 7, 1, 12, 6, 3, 1]],
  ['Checkered Dawn', 122, 3, [0, 5, 7, 0], [0, 4, 7, 12, 16, 14, 12, 7]],
  ['Deadlight 500', 128, 0, [0, 3, -4, -2], [0, 7, 10, 7, 12, 10, 7, 3]],
  ['Snake Eyes', 134, 1, [0, 5, 3, 1], [3, 7, 12, 7, 13, 12, 7, 3]],
  ['The Long Blacktop', 132, 3, [0, -2, -4, -2], [12, 10, 7, 0, 3, 7, 10, 7]],
  ['Queen of Spades', 126, -1, [0, 3, 5, 1], [7, 0, 12, 7, 10, 3, 7, 6]],
  ['Brickyard Séance', 124, 0, [0, 1, 5, -2], [0, 12, 3, 10, 7, 1, 3, 7]],
  ['Paint the Wall', 136, 2, [0, -4, -2, 1], [3, 0, 7, 3, 10, 7, 6, 0]],
  ['Coffin Bowl', 148, -2, [0, 1, 0, 3], [0, 3, 7, 0, 1, 6, 7, 12]],
]
const cues = ['Warm intro', 'Main motif', 'Full groove', 'Variation', 'Drop', 'Breakdown', 'Final lift']
export const THEMES: Recording[] = SCENES.map((slot, i) => {
  const [title, bpm] = scores[i]
  const durationSec = 32 * 60 / bpm
  return {
    id: 'synth-' + slot.replaceAll('_', '-'), slot, file: '', title, bpm, artist: 'Night Crash Inn', source: 'synth',
    slices: cues.map((label, k) => ({
      index: k + 1, label, startSec: k * durationSec, durationSec, energy: [1, 1, 2, 2, 3, 2, 3][k],
    })),
  }
})

export function createSynth(c: AudioContext, out: AudioNode, noise: AudioBuffer) {
  const envelopes: AudioParam[] = []
  const pitches: AudioParam[] = []
  function envelope(source: AudioNode, cutoff?: number) {
    const level = c.createGain()
    level.gain.value = 0
    envelopes.push(level.gain)
    if (cutoff) {
      const filter = c.createBiquadFilter()
      filter.type = cutoff > 0 ? 'lowpass' : 'highpass'
      filter.frequency.value = Math.abs(cutoff)
      source.connect(filter)
      source = filter
    }
    source.connect(level)
    level.connect(out)
    return (time: number, amplitude: number, length: number, attack = .003) => {
      level.gain.setValueAtTime(0, time)
      level.gain.linearRampToValueAtTime(amplitude, time + attack)
      level.gain.exponentialRampToValueAtTime(.0001, time + length)
      level.gain.setValueAtTime(0, time + length + .001)
    }
  }
  function voice(type: OscillatorType, cutoff?: number) {
    const osc = c.createOscillator()
    pitches.push(osc.frequency)
    osc.type = type
    const hit = envelope(osc, cutoff)
    osc.start()
    return (t: number, freq: number, amp: number, duration: number, attack?: number, bend?: number) => {
      osc.frequency.setValueAtTime(freq, t)
      if (bend) osc.frequency.exponentialRampToValueAtTime(bend, t + duration * .35)
      hit(t, amp, duration, attack)
    }
  }

  // Six reusable voices per deck, including percussion. No per-note nodes.
  const bass = voice('sawtooth', 440)
  const lead = voice('triangle', 1900)
  const halo = voice('sine')
  const pad = voice('triangle', 680)
  const kick = voice('sine')
  const hiss = c.createBufferSource()
  hiss.buffer = noise
  hiss.loop = true
  const drum = envelope(hiss, -3200)
  hiss.start()
  let clock: ReturnType<typeof setInterval> | undefined
  let pumpNotes: (() => void) | undefined

  function stop() {
    clearInterval(clock)
    pumpNotes = undefined
    for (const param of pitches) param.cancelScheduledValues(c.currentTime)
    for (const param of envelopes) {
      param.cancelScheduledValues(c.currentTime)
      param.setTargetAtTime(0, c.currentTime, .004)
    }
  }
  function play(theme: Recording, cue: Slice, offset: number, ended: () => void) {
    const [, bpm, key, chords, riff] = scores[SCENES.indexOf(theme.slot)]
    const step = 15 / bpm
    const origin = c.currentTime - offset
    const energy = cue.energy
    const lift = energy === 3
    const sparse = cue.index === 1 || cue.index === 6
    let tick = Math.ceil(offset / step)
    function pump() {
      const now = c.currentTime
      if (now >= origin + cue.durationSec) { stop(); ended(); return }
      // Skip missed beats after a stall. Only music uses this lookahead.
      tick = Math.max(tick, Math.floor((now - origin) / step))
      while (tick < 128 && origin + tick * step < now + .15) {
        const t = Math.max(now, origin + tick * step)
        const bar = Math.floor(tick / 16)
        const n = tick % 16
        const root = 55 * 2 ** ((key + chords[bar % 4]) / 12)
        const offbeat = n % 4 === 2
        const note = riff[(Math.floor(n / 2) + (cue.index === 4 ? 3 : 0) + (bar >= 4 ? 2 : 0)) % 8]
        const pitch = root * 4 * 2 ** (note / 12)
        if (!n) pad(t, root * 3.006, .108, 15 * step, step * 1.4)
        if (n % 4 === 0 || (offbeat && !sparse && (lift || n === 6 || n === 14))) {
          bass(t, root * (offbeat ? 2 : 1), offbeat ? .115 : .225, step * 1.96, .009)
        }
        if (n % 4 === 0 || (offbeat && !sparse) || (lift && n === 15)) {
          lead(t, pitch * (cue.index === 7 && bar >= 4 ? 2 : 1), offbeat ? .122 : .17, step * (sparse ? 3.9 : .96))
        }
        if (n % 4 === 1) halo(t, pitch * 2.005, .061, step * 3.9, .02)
        if (n % (energy === 1 ? 8 : 4) === 0 || (lift && n === 10)) kick(t, 157, .33, step * 1.94, .002, 43)
        if (n % 8 === 4) drum(t, sparse ? .065 : .155, step * .98)
        else if (offbeat || (lift && n % 2)) drum(t, offbeat ? .062 : .026, step * (offbeat ? .6 : .28))
        tick++
      }
    }
    pumpNotes = pump
    hold(false)
  }
  // The context freezes its clock on suspension. Keep the scheduled notes
  // and beat position, but don't run a timer in a hidden tab.
  function hold(on: boolean) {
    clearInterval(clock)
    if (!on && pumpNotes) {
      clock = setInterval(pumpNotes, 50)
      pumpNotes()
    }
  }
  return { play, stop, hold }
}
