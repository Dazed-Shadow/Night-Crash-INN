import type { Track } from '../track/track.ts'
import type { CarState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'
import { fwd } from './draft.ts'

const addDamage = (car: CarState, amount: number): void => {
  car.damage = Math.min(1, car.damage + amount)
}

export function applyCrash(car: CarState, track: Track): void {
  car.spin = T.SPIN_TIME
  car.v = Math.min(car.v, T.CRASH_SPEED * track.def.topSpeed) // a crash never speeds a slow car up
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

// non-crash contact never takes a car below the floor (unless it was already below it)
function loseSpeed(car: CarState, track: Track, v: number): void {
  const floor = T.FLOOR * track.def.topSpeed
  car.v = Math.max(v, Math.min(floor, car.v))
}

function swipe(car: CarState, track: Track): void {
  loseSpeed(car, track, car.v * (1 - T.SWIPE_LOSS))
  addDamage(car, T.SWIPE_DAMAGE)
}

export function createContactTracker(): { resolve(cars: CarState[], track: Track, events: SimEvent[]): void } {
  // last tick's state per pair (i < j), flat arrays indexed i * n + j; grown only if the field size changes
  let n = 0
  let lastD = new Float64Array(0)
  let seen = new Uint8Array(0) // 1 once the pair has been recorded
  let touchedBefore = new Uint8Array(0)

  function resolvePair(a: CarState, b: CarState, track: Track, events: SimEvent[], fresh: boolean): void {
    const d = fwd(track, a, b) // > 0: b is ahead of a
    const dx = b.x - a.x
    const rear = Math.abs(d) / T.CAR_LEN > Math.abs(dx) / T.CAR_W

    if (!fresh) {
      // sustained contact: separate and remove the closing velocity only; no penalty, no event
      separate(a, b, d, dx, rear, track)
      if (rear) {
        const leader = d > 0 ? b : a
        const follower = d > 0 ? a : b
        loseSpeed(follower, track, Math.min(follower.v, leader.v))
      } else {
        const low = dx >= 0 ? a : b
        const high = low === a ? b : a
        low.vx = Math.min(low.vx, 0)
        high.vx = Math.max(high.vx, 0)
      }
      return
    }

    if (a.spin > 0 || b.spin > 0) {
      // R4: a spinning car cannot be crashed again; separation plus a speed loss for the other car
      separate(a, b, d, dx, rear, track)
      if (a.spin > 0 && b.spin > 0) return
      const other = a.spin > 0 ? b : a
      loseSpeed(other, track, other.v * (1 - T.SWIPE_LOSS))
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
        swipe(leader, track)
        swipe(follower, track)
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
      swipe(a, track)
      swipe(b, track)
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
      if (cars.length !== n) {
        n = cars.length
        lastD = new Float64Array(n * n)
        seen = new Uint8Array(n * n)
        touchedBefore = new Uint8Array(n * n)
      }
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const a = cars[i], b = cars[j]
          const k = i * n + j
          const hadPrev = seen[k] === 1
          const prevD = lastD[k]
          const prevTouched = touchedBefore[k] === 1
          const d = fwd(track, a, b)
          const dx = Math.abs(b.x - a.x)
          const overlap = Math.abs(d) < T.CAR_LEN && dx < T.CAR_W
          if (overlap) resolvePair(a, b, track, events, !(hadPrev && prevTouched))
          if (
            hadPrev && !overlap && !prevTouched &&
            Math.abs(d) < T.CAR_LEN && Math.abs(prevD) < T.CAR_LEN &&
            dx >= T.CAR_W && dx <= T.CAR_W + T.NEAR_MISS_BAND
          ) {
            if (prevD > 0 && d <= 0) events.push({ kind: 'nearMiss', a: a.id, b: b.id }) // a passed b
            else if (prevD < 0 && d >= 0) events.push({ kind: 'nearMiss', a: b.id, b: a.id })
          }
          // touched keeps a small margin so a pair resting on the contact boundary stays "in contact"
          const near = Math.abs(d) < T.CAR_LEN + T.CONTACT_MARGIN && dx < T.CAR_W + T.CONTACT_MARGIN
          lastD[k] = fwd(track, a, b)
          seen[k] = 1
          touchedBefore[k] = overlap || near ? 1 : 0
        }
      }
    },
  }
}
