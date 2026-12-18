import type { Track } from '../track/track.ts'
import type { CarState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'
import { fwd } from './draft.ts'

const addDamage = (car: CarState, amount: number): void => {
  car.damage = Math.min(1, car.damage + amount)
}

export function applyCrash(car: CarState, track: Track): void {
  car.spin = T.SPIN_TIME
  car.v = T.CRASH_SPEED * track.def.topSpeed
  addDamage(car, T.CRASH_DAMAGE)
}

function shiftS(car: CarState, ds: number, track: Track): void {
  car.s += ds
  if (car.s < 0) { car.s += track.length; car.lap-- }
  else if (car.s >= track.length) { car.s -= track.length; car.lap++ }
}

function shiftX(car: CarState, dx: number, track: Track): void {
  const def = track.def
  const lo = -(def.halfWidth + def.apronWidth) + T.CAR_W / 2
  const hi = def.halfWidth - T.CAR_W / 2
  car.x = Math.max(lo, Math.min(hi, car.x + dx))
}

function swipe(car: CarState): void {
  car.v *= 1 - T.SWIPE_LOSS
  addDamage(car, T.SWIPE_DAMAGE)
}

type Seen = { d: number; touched: boolean }

export function createContactTracker(): { resolve(cars: CarState[], track: Track, events: SimEvent[]): void } {
  // last tick's signed gap per pair, keyed by car ids
  const last = new Map<string, Seen>()

  function resolvePair(a: CarState, b: CarState, track: Track, events: SimEvent[]): void {
    const d = fwd(track, a, b) // > 0: b is ahead of a
    const dx = b.x - a.x
    const rear = Math.abs(d) / T.CAR_LEN > Math.abs(dx) / T.CAR_W

    if (a.spin > 0 || b.spin > 0) {
      // R4: a spinning car cannot be crashed again; separation plus a speed loss for the other car
      separate(a, b, d, dx, rear, track)
      if (a.spin > 0 && b.spin > 0) return
      const other = a.spin > 0 ? b : a
      other.v *= 1 - T.SWIPE_LOSS
      events.push({ kind: 'sideswipe', a: a.id, b: b.id })
      return
    }

    if (rear) {
      const leader = d > 0 ? b : a
      const follower = d > 0 ? a : b
      const closing = follower.v - leader.v
      const turn = track.curvature(leader.s) >= T.STRAIGHT_KAPPA
      separate(a, b, d, dx, true, track)
      if (closing <= 0) return
      if (closing >= T.CRASH_DV || (closing >= T.BUMP_DV && turn)) {
        const leaderV = leader.v
        applyCrash(leader, track)
        follower.v = Math.min(follower.v, leaderV) // R3: a rammer does not bulldoze through
        addDamage(follower, T.REAR_HIT_DAMAGE)
        events.push({ kind: 'crash', a: leader.id, b: follower.id })
      } else if (closing < T.BUMP_DV && !turn) {
        leader.v += 0.5 * closing
        follower.v -= 0.5 * closing
        events.push({ kind: 'bumpDraft', a: leader.id, b: follower.id })
      } else {
        swipe(leader)
        swipe(follower)
        events.push({ kind: 'sideswipe', a: leader.id, b: follower.id })
      }
      return
    }

    // side contact: velocity of each car toward the other
    const low = dx >= 0 ? a : b // lower x
    const high = low === a ? b : a
    const lowToward = low.vx
    const highToward = -high.vx
    const closingX = lowToward + highToward
    separate(a, b, d, dx, false, track)
    if (closingX >= T.SIDE_CRASH_DVX) {
      const victim = lowToward <= highToward ? low : high
      const hitter = victim === low ? high : low
      applyCrash(victim, track)
      events.push({ kind: 'crash', a: victim.id, b: hitter.id })
    } else {
      swipe(a)
      swipe(b)
      events.push({ kind: 'sideswipe', a: a.id, b: b.id })
    }
  }

  // move each car half the overlap apart along the contact axis
  function separate(a: CarState, b: CarState, d: number, dx: number, rear: boolean, track: Track): void {
    if (rear) {
      const half = (T.CAR_LEN - Math.abs(d)) / 2
      const sgn = d >= 0 ? 1 : -1 // b ahead of a when d >= 0
      shiftS(b, sgn * half, track)
      shiftS(a, -sgn * half, track)
    } else {
      const half = (T.CAR_W - Math.abs(dx)) / 2
      const sgn = dx > 0 || (dx === 0 && b.id > a.id) ? 1 : -1
      shiftX(b, sgn * half, track)
      shiftX(a, -sgn * half, track)
    }
  }

  return {
    resolve(cars, track, events) {
      for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
          const a = cars[i], b = cars[j]
          const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`
          const prev = last.get(key)
          const d = fwd(track, a, b)
          const dx = Math.abs(b.x - a.x)
          const overlap = Math.abs(d) < T.CAR_LEN && dx < T.CAR_W
          if (overlap) resolvePair(a, b, track, events)
          if (
            prev && !overlap && !prev.touched &&
            Math.abs(d) < T.CAR_LEN && Math.abs(prev.d) < T.CAR_LEN &&
            dx >= T.CAR_W && dx <= T.CAR_W + T.NEAR_MISS_BAND
          ) {
            if (prev.d > 0 && d <= 0) events.push({ kind: 'nearMiss', a: a.id, b: b.id }) // a passed b
            else if (prev.d < 0 && d >= 0) events.push({ kind: 'nearMiss', a: b.id, b: a.id })
          }
          last.set(key, { d: fwd(track, a, b), touched: overlap })
        }
      }
    },
  }
}
