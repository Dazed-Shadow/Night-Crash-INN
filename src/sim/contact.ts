import type { Track } from '../track/track.ts'
import type { CarState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'
import { fwd } from './draft.ts'
import type { World } from './world.ts'
import { hazardContact, hit, sideHit, slow, tag, wreck } from './takedown.ts'
import { signature, vulnerable } from './patches.ts'
import { LIMITS } from './modulators.ts'

const addDamage = (car: CarState, amount: number): void => {
  car.damage = Math.min(1, car.damage + amount)
}

export function applyCrash(car: CarState, track: Track): void {
  car.spin = T.SPIN_TIME
  car.recovery = T.RECOVERY_TIME
  car.boost = car.charge = car.chargeTime = 0
  car.v = Math.min(car.v, T.CRASH_SPEED * track.def.topSpeed) // a crash never speeds a slow car up
  addDamage(car, T.CRASH_DAMAGE)
}

function crashContact(victim: CarState, hitter: CarState, track: Track, events: SimEvent[]): void {
  if (victim.guard > 0) {
    victim.guard = 0
    events.push({ kind: 'block', a: victim.id, b: hitter.id })
  } else if (victim.recovery <= 0) {
    applyCrash(victim, track)
    events.push({ kind: 'crash', a: victim.id, b: hitter.id })
  }
}

function shiftS(car: CarState, ds: number, track: Track): void {
  car.s += ds
  if (car.s < 0) { car.s += track.length; car.lap-- }
  else if (car.s >= track.length) { car.s -= track.length; car.lap++ }
}

function shiftX(car: CarState, dx: number, track: Track): void {
  const def = track.def
  const half = (car.mc.stats?.width ?? T.CAR_W) / 2
  const lo = -(def.halfWidth + def.apronWidth) + half
  const hi = def.halfWidth - half
  car.x = Math.max(lo, Math.min(hi, car.x + dx))
}

// non-crash contact never takes a car below the floor (unless it was already below it)
function loseSpeed(car: CarState, track: Track, v: number): void {
  const floor = (car.mc.stats ? LIMITS.floor : T.FLOOR) * track.def.topSpeed
  car.v = Math.max(v, Math.min(floor, car.v))
}

function swipe(car: CarState, track: Track): void {
  loseSpeed(car, track, car.v * (1 - T.SWIPE_LOSS))
  addDamage(car, T.SWIPE_DAMAGE)
}

const SIDE = 1, REAR = 2
const CLEARANCE = 0.001

// A shallow corner clip should let the passer slide by. Once alongside, keep
// that normal until clear, even as the rear corners cross the bumper plane.
function rearContact(d: number, dx: number, width: number, prevD: number, axis: number): boolean {
  if (axis === SIDE || dx > width * 0.72) return false
  if (axis === REAR) return true
  if (dx > width * 0.45 && (prevD < T.CAR_LEN - 1e-6 || d < T.CAR_LEN * 0.88)) return false
  return d / T.CAR_LEN > dx / width
}

function insideCar(a: CarState, b: CarState): CarState {
  return a.x < b.x || (a.x === b.x && a.id < b.id) ? a : b
}

// Project along the contact normal. A pinned car's share of the correction
// goes back to its neighbour, so even a wide chassis fits against the rail.
function project(track: Track, a: CarState, b: CarState, d: number, width: number, rear: boolean): void {
  const ma = a.mc.stats!.mass, mb = b.mc.stats!.mass
  const share = mb / (ma + mb)
  if (rear) {
    const shift = (d >= 0 ? 1 : -1) * (T.CAR_LEN - Math.abs(d) + CLEARANCE)
    shiftS(a, -shift * share, track)
    shiftS(b, shift * (1 - share), track)
    return
  }
  const low = insideCar(a, b)
  const high = low === a ? b : a
  const gap = width - (high.x - low.x) + CLEARANCE
  const inside = low.x + track.def.halfWidth + track.def.apronWidth - low.mc.stats!.width / 2
  const outside = track.def.halfWidth - high.mc.stats!.width / 2 - high.x
  const move = Math.min(inside, Math.max(gap - outside, gap * (low === a ? share : 1 - share)))
  low.x -= move
  high.x += gap - move
}

function bump(w: World, follower: CarState, leader: CarState, fresh: boolean, offset: number, gap: number): void {
  const closing = follower.v - leader.v
  if (closing <= 0) return
  const pit = follower.boost > 0 && closing >= T.BUMP_DV && offset >= 0.55
  if (fresh && gap > T.CAR_LEN * 0.85 && (pit || closing >= T.CRASH_DV * 1.65)) {
    if (wreck(w, leader, follower, pit ? 'BOOST PIT' : 'RAM', 30 * Math.max(1, follower.mc.stats!.shunt))) {
      slow(w, follower, pit ? 0.02 : 0.06)
    } else {
      // A shielded bumper stops the ram without moving the protected car.
      loseSpeed(follower, w.track, leader.v - 0.15 * closing)
    }
    return
  }
  const mf = follower.mc.stats!.mass, ml = leader.mc.stats!.mass
  const exchange = closing * (fresh ? 1.16 : 1) / (mf + ml)
  leader.v += exchange * mf
  loseSpeed(follower, w.track, follower.v - exchange * ml)
  if (fresh) {
    tag(w, leader, follower)
    w.events.push({ kind: 'bumpDraft', a: leader.id, b: follower.id })
  }
}

function rub(w: World, low: CarState, high: CarState, fresh: boolean): void {
  const lowDash = low.mc.shunt > 0 ? low.mc.direction * T.SHUNT_SPEED : 0
  const highDash = high.mc.shunt > 0 ? high.mc.direction * T.SHUNT_SPEED : 0
  const lowIn = low.vx + lowDash, highIn = -high.vx - highDash
  const closing = lowIn + highIn
  if (closing <= 0) return
  const ml = low.mc.stats!.mass, mh = high.mc.stats!.mass
  // An inward dash is spent by sideHit, so it can only break a rub once.
  if (fresh || lowDash > 0 || highDash < 0) {
    const lowHits = lowIn * ml >= highIn * mh
    sideHit(w, lowHits ? low : high, lowHits ? high : low, closing, lowHits ? 1 : -1)
    return
  }
  // Cancel compression, then let pressed doors drag against each other.
  // Exchange momentum along the track without reversing slip or paying twice.
  low.vx -= closing * mh / (ml + mh)
  high.vx += closing * ml / (ml + mh)
  const load = Math.min(1, closing / .65)
  if (load > Math.abs(low.doorLoad)) low.doorLoad = load
  if (load > Math.abs(high.doorLoad)) high.doorLoad = -load
  const slip = low.v - high.v
  const transfer = Math.sign(slip) * Math.min(Math.abs(slip), 12 * load * w.dt)
  low.v -= transfer * mh / (ml + mh)
  high.v += transfer * ml / (ml + mh)
  slow(w, low, .035 * load * w.dt / ml)
  slow(w, high, .035 * load * w.dt / mh)
  low.roll += (.052 * load - low.roll) * Math.min(1, w.dt * 10)
  high.roll += (-.052 * load - high.roll) * Math.min(1, w.dt * 10)
  if (signature(low, 'sawtooth-bubba') && !high.guard) hit(w, high, 7 * w.dt, low, false)
  if (signature(high, 'sawtooth-bubba') && !low.guard && vulnerable(high)) hit(w, low, 7 * w.dt, high, false)
}

export function createContactTracker(): { resolve(cars: CarState[], track: Track, events: SimEvent[], world?: World): void } {
  // last tick's state per pair (i < j), flat arrays indexed i * n + j; grown only if the field size changes
  let n = 0
  let lastD = new Float64Array(0)
  let seen = new Uint8Array(0) // 1 once the pair has been recorded
  let touchedBefore = new Uint8Array(0) // 0 clear, 1 side (or legacy), 2 rear
  let deflected = new Uint8Array(0)

  function resolveLegacy(a: CarState, b: CarState, track: Track, events: SimEvent[], fresh: boolean, width: number): void {
    const d = fwd(track, a, b) // > 0: b is ahead of a
    const dx = b.x - a.x
    const rear = Math.abs(d) / T.CAR_LEN > Math.abs(dx) / width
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
        crashContact(leader, follower, track, events)
        loseSpeed(follower, track, Math.min(follower.v, leaderV))
        addDamage(follower, T.REAR_HIT_DAMAGE)
      } else if (closing < T.BUMP_DV && !turn) {
        leader.v += 0.5 * closing
        loseSpeed(follower, track, follower.v - 0.5 * closing)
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
    const lowToward = low.vx + (low.mc.shunt ? low.mc.direction * T.SHUNT_SPEED : 0)
    const highToward = -high.vx - (high.mc.shunt ? high.mc.direction * T.SHUNT_SPEED : 0)
    const closingX = lowToward + highToward
    separate(a, b, d, dx, false, track)
    if (closingX >= T.SIDE_CRASH_DVX) {
      const victim = lowToward <= highToward ? low : high
      const hitter = victim === low ? high : low
      crashContact(victim, hitter, track, events)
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
      const width = a.mc.stats && b.mc.stats ? (a.mc.stats.width + b.mc.stats.width) / 2 : T.CAR_W
      const half = (width - Math.abs(dx)) / 2
      const sgn = dx > 0 || (dx === 0 && b.id > a.id) ? 1 : -1
      shiftX(b, sgn * half, track)
      shiftX(a, -sgn * half, track)
    }
  }

  return {
    resolve(cars, track, events, world) {
      const w = world?.mc.config ? world : undefined
      for (const c of cars) c.doorLoad = 0
      if (cars.length !== n) {
        n = cars.length
        lastD = new Float64Array(n * n)
        seen = new Uint8Array(n * n)
        touchedBefore = new Uint8Array(n * n)
        deflected = new Uint8Array(n * n)
      }
      let projected = false
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const a = cars[i], b = cars[j]
          const k = i * n + j
          const hadPrev = seen[k] === 1
          const prevD = lastD[k]
          const prevTouched = touchedBefore[k] !== 0
          const d = fwd(track, a, b)
          const dx = Math.abs(b.x - a.x)
          const width = w ? (a.mc.stats!.width + b.mc.stats!.width) / 2 : T.CAR_W
          const overlap = Math.abs(d) < T.CAR_LEN && dx < width
          if (w) {
            // A Shield blocks a sustained blade/tumble encounter once, until
            // separation. Re-testing it every tick would make the block useless.
            if (deflected[k]) {
              if (Math.abs(d) < T.CAR_LEN && dx < width + 3) {
                if (overlap && vulnerable(a) && vulnerable(b)) projected = true
                continue
              }
              deflected[k] = 0
            }
            if (Math.abs(d) < T.CAR_LEN) {
              const before = events.length
              if (hazardContact(w, a, b, Math.abs(d), dx, width)) {
                if (events[before]?.kind === 'block') {
                  deflected[k] = 1
                  if (overlap) projected = true
                }
                seen[k] = touchedBefore[k] = 0
                continue
              }
            }
          }
          if (overlap && w) {
            const rear = rearContact(Math.abs(d), dx, width, hadPrev ? Math.abs(prevD) : T.CAR_LEN, touchedBefore[k])
            project(track, a, b, d, width, rear)
            projected = true
            touchedBefore[k] = rear ? REAR : SIDE
            if (rear) bump(w, d > 0 ? a : b, d > 0 ? b : a, !prevTouched, dx, Math.abs(d))
            else {
              const low = insideCar(a, b)
              rub(w, low, low === a ? b : a, !prevTouched)
            }
          } else if (overlap) resolveLegacy(a, b, track, events, !(hadPrev && prevTouched), width)
          if (
            hadPrev && !overlap && !prevTouched &&
            Math.abs(d) < T.CAR_LEN && Math.abs(prevD) < T.CAR_LEN &&
            dx >= width && dx <= width + T.NEAR_MISS_BAND
          ) {
            if (prevD > 0 && d <= 0) events.push({ kind: 'nearMiss', a: a.id, b: b.id }) // a passed b
            else if (prevD < 0 && d >= 0) events.push({ kind: 'nearMiss', a: b.id, b: a.id })
          }
          // touched keeps a small margin so a pair resting on the contact boundary stays "in contact"
          const margin = w ? 0.35 : T.CONTACT_MARGIN
          const near = Math.abs(d) < T.CAR_LEN + margin && dx < width + margin
          lastD[k] = fwd(track, a, b)
          seen[k] = 1
          if (!w) touchedBefore[k] = overlap || near ? 1 : 0
          else if (!near) touchedBefore[k] = 0
        }
      }
      // A third car can undo an earlier separation. Relax positions only,
      // with a fixed bound and no extra hit, reward or RNG evaluations.
      for (let pass = 0; projected && pass < 10; pass++) {
        projected = false
        for (let i = n - 2; i >= 0; i--) {
          const a = cars[i]
          if (!vulnerable(a)) continue
          for (let j = n - 1; j > i; j--) {
            const b = cars[j]
            const dx = Math.abs(b.x - a.x)
            const width = (a.mc.stats!.width + b.mc.stats!.width) / 2
            if (dx >= width || !vulnerable(b)) continue
            const d = fwd(track, a, b)
            if (Math.abs(d) >= T.CAR_LEN) continue
            const k = i * n + j
            project(track, a, b, d, width, rearContact(Math.abs(d), dx, width, Math.abs(lastD[k]), touchedBefore[k]))
            projected = true
          }
        }
      }
    },
  }
}
