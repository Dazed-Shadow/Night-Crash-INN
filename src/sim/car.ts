import type { Track } from '../track/track.ts'
import type { CarLook, CarState, InputState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'
import { brakeForce } from './arcade.ts'
import { LIMITS, newCombat } from './modulators.ts'
import { steerCar, settleSuspension } from './handling.ts'

const G = 9.81
const DEG = Math.PI / 180
const HALF_W = T.CAR_W / 2

export function newCar(id: number, s: number, x: number, look: CarLook): CarState {
  return {
    id, s, x, mc: newCombat(), v: 0, vx: 0, lap: 0, draft: 0, draftBonus: 0, slingshot: 0, draftLeader: -1, spin: 0, damage: 0,
    steering: 0, yaw: 0, roll: 0, pitch: 0, tireSlip: 0, doorLoad: 0,
    onWall: false, onApron: false, edgeWarn: false, look,
    item: 'surge', itemDown: false, gateLap: -1, charge: 0, chargeTime: 0, chargeSpent: false,
    boost: 0, guard: 0, incoming: 0, pulseFrom: -1, pulseX: 0, pulseImmune: 0, recovery: 0,
  }
}

export function effectiveTop(car: CarState, track: Track): number {
  const stats = car.mc.stats
  if (stats) {
    const firing = car.boost > 0 || car.mc.burning
    const limit = firing || car.slingshot > 0 ? stats.burst : track.def.topSpeed * LIMITS.sustained
    const base = stats.topSpeed / (car.mc.loadout.chassisId === 'rat-rod' && track.curvature(car.s) ? 0.96 : 1)
    return Math.min(limit, base * (1 + car.mc.assist + car.draftBonus + (firing ? stats.thrust : 0)))
  }
  const bonus = Math.min(T.COMBINED_BONUS_CAP, car.draftBonus + (car.boost > 0 ? T.BOOST_BONUS : 0))
  return track.def.topSpeed * (1 - T.DAMAGE_TOP_LOSS * car.damage) * (1 + bonus)
}

// Lateral push (m/s) from curvature not cancelled by banking; stepCar applies exactly this.
export function centrifugalPush(car: CarState, track: Track): number {
  const kappa = track.curvature(car.s)
  const bankTan = Math.tan(track.bank(car.s) * DEG)
  return T.CENTRIFUGAL_K * (car.mc.stats?.grip ?? 1) * Math.max(0, car.v * car.v * kappa - G * bankTan)
}

export function stepCar(car: CarState, input: InputState, track: Track, dt: number, events: SimEvent[]): void {
  const def = track.def
  const stats = car.mc.stats
  const halfWidth = stats ? stats.width / 2 : HALF_W
  const kappa = track.curvature(car.s)
  const brakeDecel = brakeForce(car, input, kappa, def.topSpeed, dt, events)
  car.recovery = Math.max(0, car.recovery - dt)
  const top = effectiveTop(car, track)

  // spin: car coasts, input ignored
  let steer = input.steer, throttle = input.throttle, brake = input.brake
  if (car.spin > 0) {
    steer = 0; throttle = 0; brake = false
    car.spin = Math.max(0, car.spin - dt)
  }
  steer = Math.max(-1, Math.min(1, steer))
  throttle = Math.max(0, Math.min(1, throttle))

  // longitudinal
  const v0 = car.v
  let v = v0
  if (throttle > 0) v += (stats?.accel ?? T.ACCEL) * (1 - v / top) * throttle * dt
  if (brake) v -= brakeDecel * dt
  v *= 1 - T.SCRUB * Math.abs(steer) * dt
  // Tighter arcs load the tires more. Only apply at racing speed.
  if (kappa && v > 0.6 * def.topSpeed) {
    const highLane = def.lanes[def.lanes.length - 1]
    v -= (stats?.grip ?? 1) * T.LOW_SCRUB * T.ACCEL * Math.max(0, highLane - car.x) * kappa * dt
  }

  const vx0 = car.vx
  if (stats) steerCar(car, steer, brake && brakeDecel > 0, kappa, dt)
  else car.vx += (steer * T.STEER_MAX - car.vx) * (1 - Math.exp(-dt / T.STEER_RESPONSE))
  const push = centrifugalPush(car, track)
  const lateral = Math.max(-LIMITS.lateral, Math.min(LIMITS.lateral, car.vx + push))
  const dash = car.mc.shunt > 0 ? T.SHUNT_SPEED * car.mc.direction : 0

  v = Math.max(0, Math.min(v, stats?.burst ?? Infinity))
  // path length of the car's line: the outside (x > 0) is longer, the inside shorter
  const forward = stats ? v * Math.cos(car.yaw) : v
  car.s += (forward * dt) / (1 + car.x * kappa)
  car.x += (lateral + dash) * dt

  // wall / apron clamps
  const floor = (stats ? LIMITS.floor : T.FLOOR) * def.topSpeed
  const wallLimit = def.halfWidth - halfWidth
  const apronLimit = -(def.halfWidth + def.apronWidth) + halfWidth
  const wasOnWall = car.onWall
  car.onWall = false
  car.onApron = false
  if (car.x >= wallLimit) {
    car.x = wallLimit
    const impact = lateral + Math.max(0, dash)
    if (dash > 0) {
      car.mc.shunt = 0
      if (!stats?.dragoon) {
        v *= 1 - T.SHUNT_MISS
        events.push({kind:'warning',a:car.id,text:'SHUNT · RAIL'})
      }
    }
    if (stats && (!wasOnWall || dash > 0) && impact > 4 && !stats.dragoon) {
      // A square hit kicks the nose off the wall. A light rub lets the
      // player ride the barrier, without repeatedly bouncing or losing hull.
      car.vx = -Math.min(4.8, impact * .4)
      car.yaw = -.055
      car.steering = 0
      v *= 1 - .004 * impact
    } else if (car.vx > 0) car.vx = 0
    if (stats) car.yaw = Math.min(0, car.yaw)
    car.onWall = true
    if (!stats?.dragoon) car.boost = 0
    if (stats && car.mc.loadout.perks.includes('pinball-chaos')) {
      car.vx = -9
      if (!wasOnWall && !stats.dragoon) v *= 0.85
    } else v *= 1 - T.WALL_DRAG * (stats?.wallDrag ?? 1) * dt
    if (!stats) car.damage = Math.min(1, car.damage + T.WALL_DAMAGE * dt)
    if (!wasOnWall) events.push({ kind: 'wall', a: car.id })
  } else if (car.x - halfWidth < -def.halfWidth) {
    car.onApron = true
    if (car.x <= apronLimit) {
      car.x = apronLimit
      if (car.vx < 0) car.vx = 0
      if (stats) car.yaw = Math.max(car.yaw, 0)
    }
    v *= 1 - T.APRON_DRAG * (stats?.apronDrag ?? 1) * dt
  }
  // wall/apron (with scrub) never push a car below the floor, nor raise one already under it
  if (car.onWall || car.onApron) v = Math.max(v, Math.min(floor, v0))
  car.edgeWarn =
    (!car.onWall && car.x + halfWidth >= def.halfWidth - T.EDGE_WARN) ||
    (!car.onApron && car.x - halfWidth < -def.halfWidth + T.EDGE_WARN)

  car.v = stats ? Math.min(v, car.boost || car.slingshot || car.mc.burning ? stats.burst : def.topSpeed * LIMITS.sustained) : Math.max(0, v)
  if (stats) settleSuspension(car, (car.vx - vx0) / dt, (car.v - v0) / dt, kappa, dt)

  // lap wrap
  if (car.s >= track.length) {
    car.s -= track.length
    car.lap++
  }
}
