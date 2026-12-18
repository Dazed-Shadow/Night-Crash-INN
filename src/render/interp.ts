// Render interpolation helpers (pure). The sim ticks at 120 Hz; the display draws between ticks.

// Linear interpolation of a looping coordinate (track distance s) along the shorter way round:
// if the step is more than half a lap it must have crossed the line, so go the other way.
export function lerpWrap(prev: number, cur: number, alpha: number, length: number): number {
  let d = cur - prev
  if (d > length / 2) d -= length
  else if (d < -length / 2) d += length
  return prev + d * alpha
}

export function lerp(prev: number, cur: number, alpha: number): number {
  return prev + (cur - prev) * alpha
}
