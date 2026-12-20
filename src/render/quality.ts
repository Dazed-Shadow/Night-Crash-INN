// Frame-time quality governor. Level 0 is best; higher levels are cheaper.
// Pure logic (no three, no DOM) so it can be unit-tested under node.

export type QualityOptions = {
  levels?: number // number of levels (default 4)
  downMs?: number // step down after a window averaging above this (default 18)
  // Step up after three consecutive windows averaging at most this (default 17.5 ms). The plan said 12 ms, but a
  // 60 Hz display never frames faster than 16.7 ms, so 12 could never be met; 17.5 means "holding vsync".
  upMs?: number
  window?: number // frames per window (default 90)
  startLevel?: number
}

export type QualityGovernor = {
  sample(frameMs: number): void
  readonly level: number
}

// The governor can reach every profile on any device. Only presentation
// varies here. Race rules, controls and the simulation clock stay shared.
export const QUALITY_PROFILES = [
  { name: 'High',       pixelCap: 2,    shadows: true,  particleDensity: 1 },
  { name: 'Balanced',   pixelCap: 1.25, shadows: false, particleDensity: 1 },
  { name: 'Reduced',    pixelCap: 1,    shadows: false, particleDensity: .5 },
  { name: 'Minimum',    pixelCap: .7,   shadows: false, particleDensity: .25 },
] as const

const UP_WINDOWS = 3
const BACKOFF_WINDOWS = 2 // a step-down this soon after a step-up means the step-up was a mistake
const BACKOFF_MS = 30000 // ...and step-ups are then blocked for this long

function defaultStartLevel(): number {
  const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  return coarse ? 1 : 0
}

export function createQualityGovernor(opts: QualityOptions = {}): QualityGovernor {
  const levels = opts.levels ?? QUALITY_PROFILES.length
  const downMs = opts.downMs ?? 18
  const upMs = opts.upMs ?? 17.5
  const win = opts.window ?? 90
  let level = Math.max(0, Math.min(levels - 1, opts.startLevel ?? defaultStartLevel()))
  let sum = 0
  let count = 0
  let slowFrames = 0
  let goodWindows = 0
  let clock = 0 // total sampled time, ms
  let blockUntil = 0
  let sinceUp = -1 // windows completed since the last step-up, -1 when not tracking

  return {
    sample(frameMs: number) {
      sum += frameMs
      clock += frameMs
      // React within a second to sustained sub-30 fps, even on a slow GPU.
      // Keep the long recovery window to avoid oscillating after one slow lap.
      slowFrames = frameMs > 32 ? slowFrames + 1 : 0
      if (++count < win && (slowFrames < 16 || level === levels - 1)) return
      slowFrames = 0
      const avg = sum / count
      sum = 0
      count = 0
      if (sinceUp >= 0 && ++sinceUp > BACKOFF_WINDOWS) sinceUp = -1
      if (avg > downMs) {
        goodWindows = 0
        if (sinceUp >= 0) { blockUntil = clock + BACKOFF_MS; sinceUp = -1 }
        if (level < levels - 1) level++
      } else if (avg <= upMs) {
        if (++goodWindows >= UP_WINDOWS && clock >= blockUntil) {
          goodWindows = 0
          if (level > 0) { level--; sinceUp = 0 }
        }
      } else goodWindows = 0
    },
    get level() {
      return level
    },
  }
}
