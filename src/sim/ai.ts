import type { CarState, InputState } from './types.ts'
import type { World } from './world.ts'
import { TUNING as T } from './tuning.ts'
import { centrifugalPush, effectiveTop } from './car.ts'
import { fwd } from './draft.ts'
import { gateS } from './arcade.ts'
import { AI } from '../data/modulators.ts'
import { active, distance, gapTo, signature, vulnerable } from './patches.ts'
import { targetAhead } from './targeting.ts'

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
    if (o === car || o.mc.eliminated) continue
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
  if (world.mc.config) return raceInput(car, world, rng)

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
  const dodge = car.incoming > 0 && car.incoming < T.PULSE_DELAY - 0.25 && car.guard <= 0 &&
    car.item !== 'guard' && Math.abs(lanes[st.lane] - car.pulseX) <= T.PULSE_HALF_WIDTH
  if (world.time >= st.nextChange || dodge) {
    let want = -1
    const approach = gateS(track) - car.s
    if (dodge || (ahead && aheadGap < PASS_GAP)) {
      // pass: try the other lanes, nearest first
      for (let i = 0; i < lanes.length; i++) {
        if (i !== st.lane && laneClear(world, car, lanes[i])) { want = i; break }
      }
    } else if (!car.item && approach > 40 && approach < 115 && (car.id + car.lap) % 3 === 0) {
      const high = nearestLane(world, T.GATE_X)
      if (high !== st.lane && laneClear(world, car, lanes[high])) want = high
    } else if (!ahead && draftCar && car.draft < 1) {
      const i = nearestLane(world, draftCar.x)
      if (i !== st.lane && laneClear(world, car, lanes[i])) want = i
    }
    if (want >= 0) { st.lane = want; st.nextChange = world.time + 1.5 + rng() * 2 }
  }

  const steer = Math.max(-1, Math.min(1, (lanes[st.lane] - car.x) * 0.8 - car.vx * 0.1 - centrifugalPush(car, track) / T.STEER_MAX))

  // brake when closing on the car ahead faster than a bump, with room to stop the speed difference
  let brake = false
  if (ahead && car.v > (T.FLOOR + 0.03) * track.def.topSpeed && car.recovery <= 0) {
    const closing = car.v - ahead.v
    if (closing > T.BUMP_DV && aheadGap < (closing * closing) / (2 * T.BRAKE * 0.8) + 3) brake = true
  }
  const throttle = !brake && car.v < pace * effectiveTop(car, track) ? 1 : 0
  // one reused object per car: valid until this car's next aiInput call
  const out = st.input
  out.steer = steer
  out.throttle = throttle
  out.brake = brake
  out.hardBrake = brake
  out.useItem = car.spin <= 0 && !brake && (
    car.item === 'guard' ? (car.incoming > 0 && car.incoming < 0.55) || aheadGap < 6 :
    car.item === 'pulse' ? aheadGap < T.PULSE_RANGE - T.CAR_LEN && !car.itemDown :
    car.item === 'surge' && world.time > 3.5 + (car.id % 5) * 0.5 && aheadGap > 12
  )
  return out
}

function raceInput(c: CarState, w: World, rng: () => number): InputState {
  const { track, mc, time } = w
  const st = w.ai[c.id], out = st.input, m = c.mc
  const player = w.cars[mc.player]
  const hunter = m.hunting || player.mc.loadout.pact === 'bounty-crown'
  const fighter = m.personality === 'brawler' || m.fury || m.hunting
  const assassin = m.personality === 'assassin'
  const scavenger = m.personality === 'scavenger'
  const drafter = m.personality === 'drafter'
  const lanes = track.def.lanes
  const behind = distance(w, w.cars[mc.leader]) - distance(w, c)
  m.assist = (behind > AI.catchupGap ? AI.catchup : 0) + (m.fury ? AI.fury : 0)
  if (player.mc.loadout.pact === 'bounty-crown' && distance(w, player) > distance(w, c)) m.assist += AI.bounty
  let ahead: CarState | undefined, gap = Infinity, alongside: CarState | undefined
  let tow: CarState | undefined, towGap = Infinity, behindMe = false
  for (const o of w.cars) {
    if (o === c || !active(o)) continue
    const d = fwd(track, c, o)
    const dx = Math.abs(c.x - o.x)
    if (d > 0 && dx < 2 && d < gap) { gap = d; ahead = o }
    if (d < 0 && d > -24 && dx < 3) behindMe = true
    if (Math.abs(d) < 3.6 && dx < 4.2 && vulnerable(o) && (!alongside || o === player)) alongside = o
    if (d > 8 && d < towGap && d < m.stats!.draftRange + T.CAR_LEN) { tow = o; towGap = d }
  }
  const dodge = c.incoming > 0 && c.incoming < 0.5 && !c.guard && m.queue[0] !== 'shield'
  if (time >= st.nextChange || (dodge && Math.abs(st.target - c.pulseX) < 2)) {
    let target = lanes[st.lane]
    const playerGap = fwd(track, c, player)
    const chase = (hunter || (assassin && player.mc.cap >= 3)) && playerGap > -4 && playerGap < 45
    const pass = gap < (drafter && c.draft < 1 ? 8 : 14) || (drafter && c.draft === 1)
    if (dodge || (pass && !fighter)) {
      for (const x of lanes) if (Math.abs(c.x - x) > 2 && laneClear(w, c, x)) { target = x; break }
    } else if (chase) target = player.x
    else if (fighter && tow) target = tow.x
    else if (tow && c.draft < 1 && !ahead) target = tow.x
    else if (drafter && !tow && laneClear(w, c, lanes[0])) target = lanes[0]
    if (!dodge && !chase && (!alongside || scavenger)) {
      let best = Infinity
      for (const p of mc.pickups) {
        const d = gapTo(w, c, p)
        if (d < 8 || d > 125) continue
        if (p.kind === 'oil' || p.kind === 'spikes' || p.kind === 'bomb') {
          if (d < 65 && Math.abs(target - p.x) < 2 && !m.stats!.offroad) { target = p.x > 0 ? -3 : 3; break }
          continue
        }
        if (p.kind === 'gate' && m.queue.length >= m.stats!.slots) continue
        if (p.kind === 'scrap' && !scavenger) continue
        if (p.kind !== 'gate' && !scavenger && Math.abs(p.x - c.x) > 2.5) continue
        const priority = d * (p.kind === 'crypt' || p.kind === 'part' ? 0.35 : 1)
        if (priority < best && (scavenger || laneClear(w, c, p.x))) { best = priority; target = p.x }
      }
    }
    st.lane = nearestLane(w, target)
    st.target = Math.max(2 - track.def.halfWidth, Math.min(track.def.halfWidth - 2, target))
    st.nextChange = time + (0.48 + rng() * 0.72) / mc.skill
  }
  const laneSpeed = fighter || dodge ? 0.85 : 0.43
  const correction = Math.max(-laneSpeed, Math.min(laneSpeed, (st.target - c.x) * 0.56 - c.vx * 0.08))
  out.steer = Math.max(-1, Math.min(1, correction - centrifugalPush(c, track) / T.STEER_MAX))
  out.shunt = false
  if (alongside && active(c) && time >= st.attackAt && !m.shuntCooldown) {
    const odds = fighter || (hunter && alongside === player) ? 0.85 : assassin ? 0.32 : 0.12
    out.shunt = rng() < odds * mc.skill
    if (out.shunt) out.steer = Math.sign(alongside.x - c.x)
    st.attackAt = time + AI.shuntCooldown / mc.skill / (mc.feral ? AI.feralShunts : 1)
  }
  const closing = ahead ? c.v - ahead.v : 0
  out.hardBrake = !fighter && closing > 4 && gap < 8 + closing ** 2 / (2 * T.BRAKE) && c.v > track.def.topSpeed * 0.65
  out.brake = out.hardBrake || (signature(c, 'stitch-rev') && !c.chargeSpent && c.charge < 1 &&
    !c.onWall && !c.onApron && c.v >= track.def.topSpeed * 0.6 && track.curvature(c.s) >= T.STRAIGHT_KAPPA)
  out.throttle = out.hardBrake ? 0 : 1
  out.boost = (m.burning || m.tank >= (m.finalLap ? 0.25 : 0.75)) && (gap > 10 || fighter) &&
    (fighter || m.finalLap || c.slingshot > 0 || !track.curvature(c.s))
  const item = m.queue[0]
  const ready = !!item && !c.itemDown && active(c) && time >= st.useAt
  const aimed = item === 'hook' || item === 'pulse'
  const target = ready && aimed ? targetAhead(w, c, item === 'hook') : ahead
  const priority = target && (target.id === mc.leader || (target === player && target.mc.cap >= 3))
  const save = assassin && !priority && !m.finalLap && !hunter
  out.useItem = ready && (
    item === 'shield' ? !!(c.incoming || alongside || behindMe) :
    aimed ? !save && !!target :
    item === 'bomb' ? !save && ((gap > 16 && gap < 27) || behindMe && out.brake) :
    item === 'oil' || item === 'spikes' ? behindMe :
    item === 'scythe' ? !!alongside || !!tow :
    item !== 'nitro' || (time > 3.5 + (c.id % 5) * 0.5 && (gap > 12 || fighter)))
  if (out.useItem) st.useAt = time + AI.itemDelay / mc.skill
  return out
}
