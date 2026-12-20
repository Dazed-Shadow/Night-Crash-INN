import type { Track } from '../track/track.ts'
import type { World } from './world.ts'
import type { CarState, CrewItem, InputState, SimEvent } from './types.ts'
import { makeRng } from '../core/rng.ts'
import { fwd } from './draft.ts'
import { TUNING as T } from './tuning.ts'
import { active, fill, has, signature, spill } from './patches.ts'
import { itemsBeforeDrive, pickupsAfterDrive, pulse } from './arsenal.ts'
import { impulse, shockwave, tickCombat } from './takedown.ts'
import { collectRows, tickForm } from './forms.ts'

export const gateS = (track: Track): number => track.length * 0.52

function kick(car: CarState, top: number, impulse: number, seconds: number): void {
  car.v = Math.max(car.v, Math.min(top * (1 + T.COMBINED_BONUS_CAP), car.v + impulse))
  car.boost = Math.max(car.boost, seconds)
}

// Two release levels. A long hold returns to ordinary braking, without a delayed kick.
export function brakeForce(car: CarState, input: InputState, curvature: number, top: number, dt: number, events: SimEvent[]): number {
  const turn = curvature >= T.STRAIGHT_KAPPA
  if (!turn) car.chargeSpent = false
  const interrupted = input.cancelled || input.hardBrake || car.spin > 0 || car.onWall || car.onApron
  const m = car.mc, stats = m.stats
  if (stats) {
    m.brakeTime = input.brake && !input.cancelled && !input.hardBrake ? m.brakeTime + dt : 0
    if (!input.hardBrake && m.brakeTime > 0 && m.brakeTime < 0.18) return 0
  }
  if (input.brake && !interrupted && turn && !car.chargeSpent && car.v >= 0.6 * top) {
    car.chargeTime = stats ? m.brakeTime * stats.charge : car.chargeTime + dt
    if ((stats ? m.brakeTime : car.chargeTime) <= T.CHARGE_LIMIT + 1e-9) {
      car.charge = Math.min(1, car.chargeTime / T.CHARGE_FULL)
      return T.CHARGE_BRAKE
    }
    car.chargeSpent = true
  }
  if (!input.brake && !interrupted && car.chargeTime >= T.CHARGE_FIRST - 1e-9) {
    const full = car.chargeTime >= T.CHARGE_FULL - 1e-9
    if (stats) {
      impulse(car, (full ? 5 : 2.5) * stats.kick, 0.5)
      fill(car, full ? 0.24 : 0.12)
      m.kicks++
      m.score += full ? 100 : 50
      if (has(car, 'tire-shredder')) m.trapImmune = 1.5
    } else kick(car, top, full ? 5 : 2.5, full ? 1.2 : 0.6)
    car.chargeSpent = turn
    events.push({ kind: 'kick', a: car.id, tier: full ? 2 : 1, text: full ? 'TIER 2' : 'TIER 1' })
  }
  car.charge = car.chargeTime = 0
  return m.loadout.pact === 'dead-mans-throttle' ? 0 : T.BRAKE
}

function useItem(w: World, car: CarState): void {
  const kind = car.item
  if (!kind || car.spin > 0) return
  if (kind === 'pulse') {
    let target: CarState | undefined
    let range = Infinity
    for (const rival of w.cars) {
      if (rival === car || rival.pulseFrom >= 0 || rival.pulseImmune > 0 || rival.spin > 0) continue
      const d = fwd(w.track, car, rival)
      if (d >= 6 && d <= T.PULSE_RANGE && d < range && Math.abs(car.x - rival.x) <= T.PULSE_HALF_WIDTH) {
        target = rival
        range = d
      }
    }
    if (!target) return // a missed press costs nothing
    target.incoming = T.PULSE_DELAY
    target.pulseFrom = car.id
    target.pulseX = car.x // fix the lane at launch
    w.events.push({ kind, a: car.id, b: target.id })
  } else {
    if (kind === 'surge') kick(car, w.track.def.topSpeed, 5, T.SURGE_TIME)
    else car.guard = T.GUARD_TIME
    w.events.push({ kind, a: car.id })
  }
  car.item = null
}

function resolvePulse(w: World, car: CarState): void {
  const from = w.cars[car.pulseFrom]
  car.pulseFrom = -1
  const d = fwd(w.track, from, car)
  let kind: SimEvent['kind'] = 'dodge'
  if (d > 0 && d <= T.PULSE_RANGE && Math.abs(car.x - car.pulseX) <= T.PULSE_HALF_WIDTH && car.spin <= 0) {
    if (car.guard > 0) {
      car.guard = 0
      kind = 'block'
    } else {
      const floor = T.FLOOR * w.track.def.topSpeed
      car.v = Math.max(car.v * (1 - T.PULSE_LOSS), Math.min(floor, car.v))
      kind = 'hit'
    }
    car.pulseImmune = T.PULSE_IMMUNITY
  }
  w.events.push({ kind, a: car.id, b: from.id })
}

export function beforeDrive(w: World, inputs: InputState[], dt: number): void {
  for (const c of w.cars) {
    w.prevDistance[c.id] = c.lap * w.track.length + c.s
    c.boost = Math.max(0, c.boost - dt)
    c.guard = Math.max(0, c.guard - dt)
    c.pulseImmune = Math.max(0, c.pulseImmune - dt)
    c.incoming = Math.max(0, c.incoming - dt)
  }
  // Apply all inputs before resolving impacts, so even a last-tick guard works.
  if (w.mc.config) {
    for (const c of w.cars) {
      tickCombat(w, c, inputs[c.id], dt)
      tickForm(w,c,inputs[c.id],dt)
    }
    itemsBeforeDrive(w, inputs, dt)
    return
  }
  for (const c of w.cars) {
    const input = inputs[c.id]
    if (input.useItem && !input.cancelled && !c.itemDown) useItem(w, c)
    c.itemDown = !!input.useItem
  }
  for (const c of w.cars) {
    if (c.pulseFrom >= 0 && c.incoming <= 1e-9) {
      c.incoming = 0
      resolvePulse(w, c)
    }
  }
}

function drawItem(w: World, c: CarState): CrewItem {
  let place = 1
  const distance = c.lap * w.track.length + c.s
  for (const o of w.cars) {
    const other = o.lap * w.track.length + o.s
    if (other > distance || (other === distance && o.id < c.id)) place++
  }
  // A missed gate never advances the AI or another driver's random stream.
  const roll = makeRng(w.seed ^ Math.imul(c.id + 1, 0x9e3779b1) ^ Math.imul(c.lap + 1, 0x85ebca6b))()
  const surge = place <= 4 ? 0.20 : place <= 12 ? 0.35 : 0.60
  const guard = place <= 4 ? 0.60 : place <= 12 ? 0.35 : 0.25
  return roll < surge ? 'surge' : roll < surge + guard ? 'guard' : 'pulse'
}

export function afterDrive(w: World): void {
  const gate = gateS(w.track)
  if (w.mc.config) {
    collectRows(w)
    pickupsAfterDrive(w,w.dt)
  }
  else for (const c of w.cars) {
    if (c.lap <= c.gateLap || c.s < gate || w.prevDistance[c.id] >= c.lap * w.track.length + gate) continue
    c.gateLap = c.lap
    if (c.item || c.spin > 0 || Math.abs(c.x - T.GATE_X) > T.GATE_HALF_WIDTH) continue
    c.item = drawItem(w, c)
    w.events.push({ kind: 'pickup', a: c.id })
  }
  for (const e of w.events) {
    if (w.mc.config) {
      const car = w.cars[e.a]
      if (e.kind === 'kick' && e.tier === 2) {
        if (signature(car, 'stitch-rev')) shockwave(w, car, 7, 9)
        if (has(car, 'arc-lightning')) pulse(w, car)
      }
      if (e.kind === 'slingshot') {
        car.mc.slings++
        if (has(car, 'slingshot-nova') && e.b !== undefined) spill(w, w.cars[e.b], 1)
      }
    }
    if (e.kind !== 'nearMiss' || e.b === undefined) continue
    const c = w.cars[e.a]
    const pair = e.a * w.cars.length + e.b
    if (w.passLap[pair] >= c.lap || c.spin > 0 || w.cars[e.b].spin > 0 || c.v < w.track.def.topSpeed * 0.5) continue
    if (w.events.some(x => (x.kind === 'sideswipe' || x.kind === 'crash' || x.kind === 'wall') &&
      (x.a === e.a || x.b === e.a))) continue
    w.passLap[pair] = c.lap
    if (w.mc.config) {
      if (!active(c) || !active(w.cars[e.b])) continue
      impulse(c, 1.5, 0.5)
      fill(c, 0.15)
      c.mc.clean++
      c.mc.score += 75
      if (has(c, 'ghost-engine') && c.mc.clean % 3 === 0) c.guard = 3.5
      if (c.mc.stats!.dragoon) pulse(w, c)
    } else kick(c, w.track.def.topSpeed, 1.5, 0.6)
    w.events.push({ kind: 'clean', a: c.id, b: e.b })
  }
}
