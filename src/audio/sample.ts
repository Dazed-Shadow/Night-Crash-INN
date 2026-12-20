// Original short mono samples, rendered once per cue. One layered sound costs
// one Web Audio source in traffic. This sample rate also caps memory on phones.
export const FX_RATE = 24000
const TAU = 2 * Math.PI
const tick = (s: number) => Math.round(s * FX_RATE)

export function sample() {
  let pcm = new Float32Array(0)
  let used = 0
  let seed = 76
  function extend(at: number, duration: number) {
    const n = tick(duration)
    used = Math.max(used, tick(at) + n)
    if (used > pcm.length) {
      const next = new Float32Array(Math.max(8192, used, pcm.length * 2))
      next.set(pcm)
      pcm = next
    }
    return n
  }

  // Exponential pitch bend, a short rounded attack and a polynomial decay.
  function tone(at: number, duration: number, from: number, to: number, gain: number,
                attack = .003, decay = 2, grit = 0) {
    const n = extend(at, duration), a = tick(attack), offset = tick(at)
    const bend = Math.pow(to / from, 1 / n)
    let step = TAU * from / FX_RATE, phase = 0
    for (let i = 0; i < n; i++) {
      const env = i < a ? i / a : Math.pow((n - 1 - i) / (n - a), decay)
      // Asymmetric upper harmonics keep low hits audible on small speakers.
      const s = Math.sin(phase)
      pcm[offset + i] += gain * env * (s + grit * (Math.sin(2 * phase) + .48 * Math.sin(3 * phase)))
      phase += step
      step *= bend
    }
  }

  // Swept, damped bandpass. Update coefficients once per 32 samples.
  function noise(at: number, duration: number, from: number, to: number, gain: number,
                 attack = .002, q = .85, decay = 2) {
    const n = extend(at, duration), a = tick(attack), offset = tick(at)
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b = 0, c = 0, d = 0
    for (let i = 0; i < n; i++) {
      if (!(i % 32)) {
        const w = TAU * from * Math.pow(to / from, i / n) / FX_RATE
        const alpha = Math.sin(w) / (2 * q)
        b = alpha / (1 + alpha)
        c = 2 * Math.cos(w) / (1 + alpha)
        d = (1 - alpha) / (1 + alpha)
      }
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      const x = seed / 2147483648
      const y = b * (x - x2) + c * y1 - d * y2
      x2 = x1; x1 = x; y2 = y1; y1 = y
      const env = i < a ? i / a : Math.pow((n - 1 - i) / (n - a), decay)
      pcm[offset + i] += gain * env * y
    }
  }

  function bell(at: number, length: number, hz: number, gain: number, metal = 2.01) {
    tone(at, length, hz * 1.012, hz, gain)
    tone(at, length * .55, hz * metal, hz * metal * .99, gain * .42)
    tone(at, length * .25, hz * 3.96, hz * 3.96, gain * .16)
  }

  function thump(at: number, hz: number, length: number, gain = 1) {
    tone(at, .034, hz * 3, hz, gain * .62, .001, 3, .32)
    tone(at, length, hz, hz * .34, gain, .005, 2.4, .43)
    noise(at, length * .6, 2600, 260, gain * 1.6)
  }

  function finish(peak: number) {
    const data = pcm.subarray(0, used)
    let max = .0001
    for (let i = 0; i < used; i++) {
      const x = data[i]
      data[i] = x / (1 + Math.abs(x) * .8)
      max = Math.max(max, Math.abs(data[i]))
    }
    const gain = peak / max
    for (let i = 0; i < used; i++) data[i] *= gain
    return data
  }

  return { tone, noise, bell, thump, finish }
}
export type Sample = ReturnType<typeof sample>
