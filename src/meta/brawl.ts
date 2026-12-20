import { makeRng } from '../core/rng.ts'
import { activateBoss, finalLap, type World } from '../sim/world.ts'
import { distance, gates } from '../sim/patches.ts'
import { eliminate, stopBoost } from '../sim/takedown.ts'
import { createContactTracker } from '../sim/contact.ts'
import { centerWheel } from '../sim/handling.ts'
import type { RaceConfig } from '../sim/types.ts'

export const EVENTS = ['Patch Rain', 'Bounty Hunter', 'Drive-In Fog', 'Big One Frenzy']
export const TWISTS = ['Drag Shootout', 'Takedown Derby', 'Elimination Lap', 'Boss Ambush']

// The caller can pass the regular Circuit distance or an already expanded
// schedule. Brawl and custom lap totals are always authoritative.
export const CIRCUIT_LAPS = [0, 2, 3, 3, 3, 4]

export function raceLaps(laps: number, config?: RaceConfig): number {
  if (config?.mode !== 'circuit' || !config.mods.includes('midnight-overtime')) return laps
  return laps === CIRCUIT_LAPS[config.heat] ? laps + 1 : laps
}

export function schedule(seed: number, config?: RaceConfig) {
  // Independent of the grid, item rolls, AI decisions and the number of wrecks.
  const roll = makeRng(seed ^ 0x2c136b)
  const brawl = config?.mode === 'brawl'
  const overtime = config?.mode === 'circuit' && config.mods.includes('midnight-overtime')
  return { event: brawl ? EVENTS[Math.floor(roll() * EVENTS.length)] : '',
    twist: brawl || overtime ? TWISTS[Math.floor(roll() * TWISTS.length)] : '', overtime }
}

function rain(w: World): void {
  const { mc, track } = w
  const rng = mc.rng
  let s = track.wrap(w.cars[mc.player].s + 55 + rng() * 180)
  for (let i = 0; i < 60 && !track.curvature(s); i++) s = track.wrap(s + 15)
  mc.pickups.push({ kind: 'patch', s, x: (rng() * 2 - 1) * (track.def.halfWidth - 2),
    index: Math.floor(6 * rng()), age: 0, ttl: 14 })
  mc.rain++
}

export function midRace(w: World, event: string): void {
  const { mc, track } = w
  if (!event || mc.twist) return
  if (!mc.eventDone && distance(w, w.cars[mc.leader]) >= track.def.laps * track.length / 2) {
    mc.eventDone = true
    mc.event = event
    mc.eventTime = event === 'Patch Rain' ? 10 : event === 'Bounty Hunter' ? Infinity : 20
    if (event === 'Bounty Hunter') mc.bounty = mc.leader
    if (event === 'Drive-In Fog') mc.fog = true
    w.events.push({ kind: 'warning', a: mc.player, text: event.toUpperCase() })
  }
  if (!mc.event) return
  if (mc.event === 'Patch Rain' && mc.rain < 18 && (10 - mc.eventTime) >= mc.rain * 10 / 18) rain(w)
  mc.eventTime -= w.dt
  if (mc.eventTime <= 0 || (mc.event === 'Bounty Hunter' && mc.bounty === -1)) {
    mc.event = ''
    mc.fog = mc.config!.mods.includes('blood-moon-fog')
  }
}

export function startShowdown(w: World, twist: string, order: number[], ambush: number): void {
  const { mc, track } = w
  mc.event = ''
  mc.fog = mc.config!.mods.includes('blood-moon-fog') || mc.config!.pact === 'blackout-night'
  mc.bounty = -1
  mc.twist = twist
  mc.regroup = 2
  mc.twistTime = 0
  w.contacts = createContactTracker()
  w.passLap.fill(-2)
  mc.thunder.length = 0
  mc.pickups = mc.pickups.filter(p => p.kind === 'crypt' || p.kind === 'gate' || p.lap === mc.lap)
  if (twist === 'Drag Shootout') {
    mc.pickups = mc.pickups.filter(p => p.kind !== 'gate')
    gates(w, true)
  }
  if (twist === 'Boss Ambush' && ambush >= 0 && !w.cars[ambush].mc.eliminated) {
    activateBoss(w, w.cars[ambush])
    order.splice(order.indexOf(ambush), 1)
    order.unshift(ambush)
  }
  mc.leader = order[0]
  for (const [slot, id] of order.entries()) {
    const c = w.cars[id], m = c.mc
    if (m.eliminated) continue
    c.lap = track.def.laps - 2
    centerWheel(c)
    c.v = track.def.topSpeed * 0.68
    c.s = track.length - c.v * 2 - Math.floor(slot / 2) * 7 - slot * 0.05
    c.x = track.def.lanes[slot % 2]
    c.vx = c.spin = c.charge = c.chargeTime = c.incoming = c.draft = c.draftBonus = 0
    c.onApron = c.onWall = c.chargeSpent = false
    c.pulseFrom = c.draftLeader = -1
    stopBoost(c)
    if (m.breakdown) m.hull = m.maxHull
    m.breakdown = false
    m.respawn = m.aftertouch = m.shunt = m.wallWindow = m.chainTime = m.brakeTime = 0
    m.derbyStart = m.takedowns
    m.gateVisits.length = 0
    w.ai[id].target = c.x
    w.ai[id].nextChange = w.time + 2.35
  }
  w.events.push({ kind: 'warning', a: mc.player, text: 'GREEN-WHITE-CHECKERED!' })
}

export function rollingGrid(w: World, dt: number): void {
  const { mc, track } = w
  w.events.length = 0
  w.time += dt
  mc.regroup = Math.max(0, mc.regroup - dt)
  if (mc.regroup < 1e-9) mc.regroup = 0
  for (const c of w.cars) {
    if (c.mc.eliminated) continue
    c.s += dt * c.v
    if (c.s >= track.length - 1e-8) { c.s = Math.max(0, c.s - track.length); c.lap++ }
    if (!mc.regroup) finalLap(w, c)
  }
  if (!mc.regroup) w.events.push({ kind: 'warning', a: mc.player, text: mc.twist.toUpperCase() })
}

export function showdownOver(w: World, standings: () => number[]): boolean {
  const { mc, cars } = w
  mc.twistTime += w.dt
  if (mc.twist === 'Elimination Lap' && mc.twistTime + 1e-9 >= mc.nextCut) {
    mc.nextCut += 8
    const running = standings().filter(id => !cars[id].mc.eliminated)
    for (let i = 0; i < 3 && running.length > 1; i++) {
      const id = running.pop()!
      eliminate(w, cars[id])
      w.events.push({ kind: 'wreck', a: id, text: 'ELIMINATED' })
    }
    if (running.length === 1 || cars[mc.player].mc.eliminated) return true
  }
  return mc.twist === 'Takedown Derby' && mc.twistTime + 1e-9 >= 35
}

export function derbyOrder(w: World, order: number[]): number[] {
  const points = w.cars.map(c => (c.mc.takedowns - c.mc.derbyStart) * 5 - order.indexOf(c.id))
  return order.sort((a, b) => w.cars[a].mc.outPlace - w.cars[b].mc.outPlace || points[b] - points[a])
}
