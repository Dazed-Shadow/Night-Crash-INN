import { fwd } from './draft.ts'
import { active, vulnerable } from './patches.ts'
import type { CarState } from './types.ts'
import type { World } from './world.ts'

// HUD, AI and launches share the same nearest eligible lock, including across the finish line.
export function itemTarget(w: World, c: CarState, id: string, alt: boolean): CarState | undefined {
  if ((id !== 'pulse' && id !== 'hook') || !active(c)) return undefined
  const hook = id === 'hook'
  const min = hook ? 1 : 6
  const max = hook ? (alt ? 24 : 38) : 40
  const reach = hook ? (alt ? 3 : Infinity) : 1.8
  let result: CarState | undefined, best = Infinity
  for (const target of w.cars) {
    if (target === c || !vulnerable(target) || Math.abs(target.x - c.x) > reach) continue
    if (!hook && (target.pulseFrom >= 0 || target.pulseImmune > 0)) continue
    const d = fwd(w.track, c, target) * (alt ? -1 : 1)
    if (d >= min && d <= max && d < best) { best = d; result = target }
  }
  return result
}

export function targetAhead(w: World, c: CarState, hook: boolean): CarState | undefined {
  return itemTarget(w, c, hook ? 'hook' : 'pulse', false)
}
