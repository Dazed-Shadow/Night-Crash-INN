import type { CarState } from '../sim/types.ts'

const unit = (x: number) => Math.min(1, Math.max(0, x || 0))

export function engineFreq(speedRatio: number): number {
  return 55 + 165 * Math.pow(unit(speedRatio), .8)
}

// Pitch scales firing rate. Cutoff and resonance (dB) shape the exhaust.
// Trim the rough, resonant voices down to keep room for the soundtrack.
const stock = { pitch: 1, cutoff: 740, resonance: -2, grit: 2, gain: .164, gear: 2.46, whine: .022 }
const voices: Record<string, typeof stock> = {
  'classic-stock':      stock,
  'hearse-bruiser':     { pitch: .76,  cutoff: 390,  resonance:  1, grit: 2.5, gain: .15,  gear: 1.46, whine: .014 },
  'phantom-coupe':      { pitch: 1.28, cutoff: 870,  resonance: -5, grit: .65, gain: .18,  gear: 2.69, whine: .038 },
  'rat-rod':            { pitch: .91,  cutoff: 1260, resonance:  3, grit: 3.2, gain: .13,  gear: 1.81, whine: .017 },
  'cursed-interceptor': { pitch: 1.1,  cutoff: 980,  resonance: -1, grit: 1.4, gain: .15,  gear: 3.86, whine: .046 },
  'grave-rig':          { pitch: .58,  cutoff: 550,  resonance:  4, grit: 4.5, gain: .128, gear: 2.72, whine: .028 },
}

// Eight exhaust pulses per cycle. Unequal header lengths stagger the two
// banks. Sum their Fourier components once, rolling off sub-bass and fizz.
function combustion(c: AudioContext): PeriodicWave {
  const arrival = [0, 1.06, 2.19, 3.02, 4.25, 5.14, 5.94, 7.21]
  const pressure = [1, .75, .45, 1, .44, .32, .93, .55]
  const real = new Float32Array(65), imag = new Float32Array(65)
  for (let h = 1; h < real.length; h++) {
    const weight = Math.min(1, h / 4) ** 2 / (1 + (h / 17) ** 2)
    for (let i = 0; i < arrival.length; i++) {
      const phase = 2 * Math.PI * h * arrival[i] / 8
      real[h] -= pressure[i] * weight * Math.sin(phase)
      imag[h] += pressure[i] * weight * Math.cos(phase)
    }
  }
  return c.createPeriodicWave(real, imag)
}

// Each control owns its automation. Always release the last bit of gain,
// even when a small change would otherwise fall inside the deadband.
function control(param: AudioParam, initial: number, epsilon: number, seconds: number) {
  param.value = initial
  let last = initial
  return (value: number, now: number, ramp = seconds) => {
    if (value === last || (value !== 0 && Math.abs(value - last) < epsilon)) return
    param.setTargetAtTime(value, now, ramp)
    last = value
  }
}

export function createMotor(c: AudioContext, output: AudioNode, noise: AudioBuffer) {
  function filter(input: AudioNode, type: BiquadFilterType, hz: number, q: number) {
    const node = c.createBiquadFilter()
    node.type = type
    node.frequency.value = hz
    node.Q.value = q
    input.connect(node)
    return node
  }
  function level(input: AudioNode, seconds: number) {
    const gain = c.createGain()
    const set = control(gain.gain, 0, .001, seconds)
    input.connect(gain)
    gain.connect(output)
    return set
  }

  const crank = c.createOscillator(), gears = c.createOscillator()
  const custom = typeof c.createPeriodicWave === 'function' && typeof crank.setPeriodicWave === 'function'
  if (custom) {
    crank.setPeriodicWave(combustion(c))
    // The fourth partial carries the whine, flanked by quieter shaft orders.
    const partials = new Float32Array([0, .18, .09, -.14, 1, .16, 0, -.04, .26, .06, 0, 0, .09])
    gears.setPeriodicWave(c.createPeriodicWave(new Float32Array(partials.length), partials))
  } else {
    crank.type = 'sawtooth'
    gears.type = 'triangle'
  }
  const pulses = custom ? 8 : 1, teeth = custom ? 4 : 1
  const fire = control(crank.frequency, 55 / pulses, .32 / pulses, .037)
  const spool = control(gears.frequency, 55 * stock.gear / teeth, 1 / teeth, .084)

  const loop = c.createBufferSource()
  loop.buffer = noise
  loop.loop = true
  // Keep the power per Hz of filtered white noise consistent across devices.
  const road = c.createGain()
  road.gain.value = Math.sqrt(c.sampleRate / 48000)
  loop.connect(road)
  // Wind follows road speed across gear changes. Duck it in a tow or wreck.
  const wind = level(filter(road, 'bandpass', 540, -4), .007)
  // A little shared, low-frequency RPM variation keeps a held rev alive.
  const flutter = c.createGain()
  flutter.gain.value = 1200
  filter(road, 'lowpass', 48, -3).connect(flutter)
  flutter.connect(crank.detune)
  flutter.connect(gears.detune)

  // Modulate each pressure pulse with turbulence before the exhaust filters.
  // This gives rougher motors more crackle without a steady bed of hiss.
  const pulse = c.createGain(), turbulence = c.createGain()
  const grit = control(turbulence.gain, stock.grit, .06, .05)
  road.connect(turbulence)
  turbulence.connect(pulse.gain)
  crank.connect(pulse)
  const exhaust = filter(filter(pulse, 'highpass', 46, -3), 'lowpass', 300, -2)
  const cutoff = control(exhaust.frequency, 300, 9, .046)
  const resonance = control(exhaust.Q, -2, .1, .05)
  const growl = level(exhaust, .022), whine = level(gears, .033)

  const rubber = filter(road, 'bandpass', 900, 20)
  const squealPitch = control(rubber.frequency, 900, 15, .032)
  const squeal = level(rubber, .025)
  // Two ringing edges and mechanical chatter for metal against the barrier.
  const metal = filter(filter(road, 'highpass', 790, 18), 'lowpass', 2560, 16)
  const chatter = c.createGain()
  chatter.gain.value = .58
  crank.connect(chatter.gain)
  metal.connect(chatter)
  const grind = level(chatter, .015)
  crank.start()
  gears.start()
  loop.start()

  function update(ratio: number, draft: number, active: boolean, car?: CarState | string) {
    const now = c.currentTime
    const state = typeof car === 'string' ? undefined : car
    const m = state?.mc
    // Practice cars can have a custom body and the default stock loadout.
    const id = typeof car === 'string' ? car : car?.look?.chassisId ?? m?.loadout?.chassisId
    const voice = id && Object.hasOwn(voices, id) ? voices[id] : stock
    const r = active ? unit(ratio) : 0
    const tow = unit(draft)
    const air = unit(((state?.v ?? 0) - 28) / 106)
    wind(active && !state?.spin ? .115 * air * air * (1 - .48 * tow) : 0, now)
    const hz = engineFreq(r) * voice.pitch
    // Suspension pitch already tracks smoothed longitudinal acceleration.
    const load = state?.spin || m?.brakeTime ? 0 : unit(.5 + (state?.pitch ?? 0) * 36)
    const boost = m?.burning ? (m.overdrive ? 1 : .75) : state?.boost ? .75 : state?.slingshot ? .4 : 0
    const form = m?.form?.active
    const shift = form ? (form.variant ? 1.5 : 1.25) : 1

    fire(hz / pulses, now)
    spool(hz * voice.gear * shift * (1 + .23 * boost + .05 * tow) / teeth, now)
    grit(voice.grit, now)
    resonance(voice.resonance, now)
    cutoff(180 + voice.cutoff * (.18 + .82 * r) * (.56 + .8 * load + .22 * tow + .4 * boost), now)
    const power = (.34 + .66 * r) * (.91 + .18 * load)
    const lift = .01 * tow + .018 * boost + (form ? .016 : 0)
    growl(active ? voice.gain * power : 0, now)
    whine(active ? (.08 + r * r) * (voice.whine + lift * (1 - 12 * voice.whine)) : 0, now)
  }

  function scrape(on: boolean, slip: number, pressure=0) {
    const now = c.currentTime
    const slide = on ? 0 : unit((Math.abs(slip) - 3) / 7)
    if (slide) squealPitch(850 + 730 * slide, now)
    squeal(.77 * slide, now)
    grind(on ? .105 : .076 * unit(pressure), now)
  }

  function silence() {
    const now = c.currentTime
    wind(0, now, .005)
    growl(0, now, .005)
    whine(0, now, .005)
    squeal(0, now, .005)
    grind(0, now, .005)
  }
  return { update, scrape, silence }
}
