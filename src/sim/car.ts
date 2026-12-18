import type { Track } from '../track/track.ts'
import type { CarLook, CarState, InputState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'

const G = 9.81
const DEG = Math.PI / 180
const HALF_W = T.CAR_W / 2

export function newCar(id: number, s: number, x: number, look: CarLook): CarState {
  return {
    id, s, x, v: 0, vx: 0, lap: 0, draft: 0, draftBonus: 0, slingshot: 0, draftLeader: -1, spin: 0, damage: 0,
    onWall: false, onApron: false, edgeWarn: false, look,
  }
}

export function effectiveTop(car: CarState, track: Track): number {
  return track.def.topSpeed * (1 - T.DAMAGE_TOP_LOSS * car.damage) * (1 + car.draftBonus)
}

// Lateral push (m/s) from curvature not cancelled by banking; stepCar applies exactly this.
export function centrifugalPush(car: CarState, track: Track): number {
  const kappa = track.curvature(car.s)
  const bankTan = Math.tan(track.bank(car.s) * DEG)
  return T.CENTRIFUGAL_K * Math.max(0, car.v * car.v * kappa - G * bankTan)
}

export function stepCar(car: CarState, input: InputState, track: Track, dt: number, events: SimEvent[]): void {
  const def = track.def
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
  if (throttle > 0) v += T.ACCEL * (1 - v / top) * throttle * dt
  if (brake) v -= T.BRAKE * dt
  v *= 1 - T.SCRUB * Math.abs(steer) * dt

  // lateral: first-order response toward steer target, plus centrifugal push
  car.vx += (steer * T.STEER_MAX - car.vx) * (1 - Math.exp(-dt / T.STEER_RESPONSE))
  const kappa = track.curvature(car.s)
  const push = centrifugalPush(car, track)

  v = Math.max(0, v)
  // path length of the car's line: the outside (x > 0) is longer, the inside shorter
  car.s += (v * dt) / (1 + car.x * kappa)
  car.x += (car.vx + push) * dt

  // wall / apron clamps
  const floor = T.FLOOR * def.topSpeed
  const wallLimit = def.halfWidth - HALF_W
  const apronLimit = -(def.halfWidth + def.apronWidth) + HALF_W
  const wasOnWall = car.onWall
  car.onWall = false
  car.onApron = false
  if (car.x >= wallLimit) {
    car.x = wallLimit
    if (car.vx > 0) car.vx = 0
    car.onWall = true
    v *= 1 - T.WALL_DRAG * dt
    car.damage = Math.min(1, car.damage + T.WALL_DAMAGE * dt)
    if (!wasOnWall) events.push({ kind: 'wall', a: car.id })
  } else if (car.x - HALF_W < -def.halfWidth) {
    car.onApron = true
    if (car.x <= apronLimit) {
      car.x = apronLimit
      if (car.vx < 0) car.vx = 0
    }
    v *= 1 - T.APRON_DRAG * dt
  }
  // wall/apron (with scrub) never push a car below the floor, nor raise one already under it
  if (car.onWall || car.onApron) v = Math.max(v, Math.min(floor, v0))
  car.edgeWarn =
    (!car.onWall && car.x + HALF_W >= def.halfWidth - T.EDGE_WARN) ||
    (!car.onApron && car.x - HALF_W < -def.halfWidth + T.EDGE_WARN)

  car.v = Math.max(0, v)

  // lap wrap
  if (car.s >= track.length) {
    car.s -= track.length
    car.lap++
  }
}
