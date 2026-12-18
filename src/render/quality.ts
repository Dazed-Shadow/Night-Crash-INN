// Frame-time quality governor. Level 0 is best; higher levels are cheaper.
// Pure logic (no three, no DOM) so it can be unit-tested under node.

export type QualityOptions = {
  levels?: number // number of levels (default 4)
  downMs?: number // step down after a window averaging above this (default 18)
  upMs?: number // step up after three windows averaging below this (default 12)
  window?: number // frames per window (default 90)
  startLevel?: number
}

export type QualityGovernor = {
  sample(frameMs: number): void
  readonly level: number
}

// Particle density per level (fx.setDensity).
export const QUALITY_DENSITY = [1, 1, 0.5, 0.25]

const UP_WINDOWS = 3

function defaultStartLevel(): number {
  const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  return coarse ? 1 : 0
}

export function createQualityGovernor(opts: QualityOptions = {}): QualityGovernor {
  const levels = opts.levels ?? 4
  const downMs = opts.downMs ?? 18
  const upMs = opts.upMs ?? 12
  const win = opts.window ?? 90
  let level = Math.max(0, Math.min(levels - 1, opts.startLevel ?? defaultStartLevel()))
  let sum = 0
  let count = 0
  let goodWindows = 0

  return {
    sample(frameMs: number) {
      sum += frameMs
      if (++count < win) return
      const avg = sum / count
      sum = 0
      count = 0
      if (avg > downMs) {
        goodWindows = 0
        if (level < levels - 1) level++
      } else if (avg < upMs) {
        if (++goodWindows >= UP_WINDOWS) {
          goodWindows = 0
          if (level > 0) level--
        }
      } else goodWindows = 0
    },
    get level() {
      return level
    },
  }
}
