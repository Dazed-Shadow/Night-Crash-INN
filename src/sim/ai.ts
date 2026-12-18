import type { CarState, InputState } from './types.ts'
import type { World } from './world.ts'
import { TUNING as T } from './tuning.ts'
import { centrifugalPush, effectiveTop } from './car.ts'
import { fwd } from './draft.ts'

const LOOKAHEAD = 140 // m, how far ahead the AI watches for traffic
const LANE_BAND = 2.4 // |dx| within which another car shares a lane
const PASS_GAP = 12 // m nose-to-tail
const CLEAR_AHEAD = 8 // m ahead of the passer the target lane must be clear
const CLEAR_BEHIND = T.CAR_LEN // one car length behind

function nearestLane(world: World, x: number): number {
  const lanes = world.track.def.lanes
  let best = 0
  for (let i = 1; i < lanes.length; i++) if (Math.abs(lanes[i] - x) < Math.abs(lanes[best] - x)) best = i
  return best
}

function laneClear(world: World, car: CarState, laneX: number): boolean {
  for (const o of world.cars) {
    if (o === car) continue
    if (Math.abs(o.x - laneX) >= LANE_BAND) continue
    const d = fwd(world.track, car, o)
    if (d < CLEAR_AHEAD && d > -CLEAR_BEHIND) return false
  }
  return true
}

// `pace` (0.97..1) is a target-speed fraction: throttle is on while v is below pace * effective top.
export function aiInput(car: CarState, world: World, rng: () => number, pace: number): InputState {
  const { track } = world
  const lanes = track.def.lanes
  const st = world.ai[car.id]

  // nearest car ahead in my lane, and nearest car ahead within draft range in another lane
  let ahead: CarState | null = null, aheadGap = Infinity
  let draftCar: CarState | null = null, draftGap = Infinity
  for (const o of world.cars) {
    if (o === car) continue
    const d = fwd(track, car, o)
    if (d <= 0 || d > LOOKAHEAD) continue
    const gap = d - T.CAR_LEN
    if (Math.abs(o.x - car.x) < LANE_BAND) {
      if (gap < aheadGap) { ahead = o; aheadGap = gap }
    } else if (gap >= 0 && gap <= T.DRAFT_RANGE && gap < draftGap) { draftCar = o; draftGap = gap }
  }

  // lane choice (rate limited)
  if (world.time >= st.nextChange) {
    let want = -1
    if (ahead && aheadGap < PASS_GAP) {
      // pass: try the other lanes, nearest first
      for (let i = 0; i < lanes.length; i++) {
        if (i !== st.lane && laneClear(world, car, lanes[i])) { want = i; break }
      }
    } else if (!ahead && draftCar && car.draft < 1) {
      const i = nearestLane(world, draftCar.x)
      if (i !== st.lane && laneClear(world, car, lanes[i])) want = i
    }
    if (want >= 0) { st.lane = want; st.nextChange = world.time + 1.5 + rng() * 2 }
  }

  const steer = Math.max(-1, Math.min(1, (lanes[st.lane] - car.x) * 0.8 - car.vx * 0.1 - centrifugalPush(car, track) / T.STEER_MAX))

  // brake when closing on the car ahead faster than a bump, with room to stop the speed difference
  let brake = false
  if (ahead) {
    const closing = car.v - ahead.v
    if (closing > T.BUMP_DV && aheadGap < (closing * closing) / (2 * T.BRAKE * 0.8) + 3) brake = true
  }
  const throttle = !brake && car.v < pace * effectiveTop(car, track) ? 1 : 0
  // one reused object per car: valid until this car's next aiInput call
  const out = st.input
  out.steer = steer
  out.throttle = throttle
  out.brake = brake
  return out
}
