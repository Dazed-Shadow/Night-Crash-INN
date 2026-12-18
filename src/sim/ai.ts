import type { CarState, InputState } from './types.ts'
import type { World } from './world.ts'
import { TUNING as T } from './tuning.ts'
import { effectiveTop } from './car.ts'
import { fwd } from './draft.ts'

const LOOKAHEAD = 140 // m, how far ahead the AI watches for traffic
const LANE_BAND = 2.4 // |dx| within which another car shares a lane
const PASS_GAP = 12 // m nose-to-tail
const CLEAR = 8 // m, centre-to-centre, that the target lane must be clear

type AiState = { lane: number; nextChange: number }
const states = new WeakMap<CarState, AiState>()

function nearestLane(world: World, x: number): number {
  const lanes = world.track.def.lanes
  let best = 0
  for (let i = 1; i < lanes.length; i++) if (Math.abs(lanes[i] - x) < Math.abs(lanes[best] - x)) best = i
  return best
}

function laneClear(world: World, car: CarState, laneX: number): boolean {
  for (const o of world.cars) {
    if (o === car) continue
    if (Math.abs(o.x - laneX) < LANE_BAND && Math.abs(fwd(world.track, car, o)) < CLEAR) return false
  }
  return true
}

// `pace` (0.985..1) is a target-speed fraction: throttle is on while v is below pace * effective top.
export function aiInput(car: CarState, world: World, rng: () => number, pace: number): InputState {
  const { track } = world
  const lanes = track.def.lanes
  let st = states.get(car)
  if (!st) { st = { lane: nearestLane(world, car.x), nextChange: 0 }; states.set(car, st) }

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

  const steer = Math.max(-1, Math.min(1, (lanes[st.lane] - car.x) * 0.8 - car.vx * 0.1))

  // brake when closing on the car ahead faster than a bump, with room to stop the speed difference
  let brake = false
  if (ahead) {
    const closing = car.v - ahead.v
    if (closing > T.BUMP_DV && aheadGap < (closing * closing) / (2 * T.BRAKE * 0.8) + 3) brake = true
  }
  const throttle = !brake && car.v < pace * effectiveTop(car, track) ? 1 : 0
  return { steer, throttle, brake }
}
