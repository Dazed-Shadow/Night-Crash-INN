import { ITEMS, ITEM_MODES } from '../data/items.ts'
import { makeRng } from '../core/rng.ts'
import { fwd } from './draft.ts'
import { itemTarget, targetAhead } from './targeting.ts'
import { active, addPatch, agePickup, collect, distance, fill, gapTo, has, signature, spill, vulnerable } from './patches.ts'
import { blocked, hit, impulse, slow, stopBoost, tag, wreck } from './takedown.ts'
import type { CarState, InputState, Pickup } from './types.ts'
import type { World } from './world.ts'

const SPIKE_RADIUS = 1.8

function place(w: World, c: CarState): number {
  const here = distance(w, c)
  let rank = 1
  for (const o of w.cars) {
    if (o === c || o.mc.eliminated) continue
    const there = distance(w, o)
    if (there > here || (there === here && o.id < c.id)) rank++
  }
  return rank
}

export function drawItem(c: CarState, position: number, rng: () => number): string {
  const m = c.mc
  const band = position <= 4 ? 0 : position <= 10 ? 1 : 2
  const weights = ITEMS.map((item, i) => {
    if ((i >= 6 && !m.loadout.items.includes(item.id)) || (item.id === 'shield' && m.loadout.pact === 'blood-draft')) return 0
    return item.weights[band] * (item.rarity > 1 ? m.stats!.luck : 1)
  })
  const total = weights.reduce((a, b) => a + b, 0)
  const roll = () => {
    let r = rng() * total
    return ITEMS[weights.findIndex(weight => (r -= weight) < 0)]
  }
  const first = roll(), second = has(c, 'loaded-dice') ? roll() : first
  return (second.rarity > first.rarity ? second : first).id
}

function gate(w: World, p: Pickup): void {
  for (const c of w.cars) {
    const m = c.mc
    if (!active(c) || c.lap < 0 || m.gateVisits[p.index] === c.lap || Math.abs(c.x - p.x) > 2.1) continue
    if (c.s < p.s || w.prevDistance[c.id] >= c.lap * w.track.length + p.s) continue
    m.gateVisits[p.index] = c.lap
    m.gates++
    const rng = makeRng(w.seed ^ Math.imul(c.id + 1, 0x9e3779b1) ^ Math.imul(c.lap + 1, 0x85ebca6b) ^ p.index)
    if (signature(c, 'jack-lantern')) addPatch(w, c)
    if (p.risk) {
      if (rng() < 0.35) {
        if (!m.stats!.offroad && !m.trapImmune && !m.phase) wreck(w, c, undefined, 'AMBUSH')
        w.events.push({ kind: 'warning', a: c.id, text: 'ROULETTE AMBUSH' })
        continue
      }
      addPatch(w, c)
      addPatch(w, c)
    } else if (w.track.def.id === 'vegas') addPatch(w, c)
    if (m.queue.length >= m.stats!.slots) continue
    const id = drawItem(c, place(w, c), rng)
    m.queue.push(id)
    w.events.push({ kind: 'pickup', a: c.id, text: ITEMS.find(i => i.id === id)!.name.toUpperCase() })
  }
}

function delay(c: CarState, time: number): number {
  return c.mc.loadout.mods.includes('short-fuse') ? 0.75 * time : time
}

export function pulse(w: World, c: CarState, target = targetAhead(w, c, false), reflected = false): boolean {
  if (!target) return false
  target.incoming = delay(c, 0.75)
  target.pulseFrom = c.id
  target.pulseX = reflected ? target.x : c.x
  target.mc.reflected = reflected
  w.events.push({ kind: 'pulse', a: c.id, b: target.id, text: reflected ? 'REFLECTED' : 'PHANTOM PULSE' })
  return true
}

function resolvePulse(w: World, c: CarState): void {
  const from = w.cars[c.pulseFrom]
  c.pulseFrom = -1
  c.incoming = 0
  if (!vulnerable(c) || Math.abs(c.x - c.pulseX) > 1.8) {
    w.events.push({ kind: 'dodge', a: c.id, b: from.id })
    return
  }
  c.pulseImmune = 2
  if (blocked(w, c, from.id)) {
    if (!c.mc.reflected && vulnerable(from)) pulse(w, c, from, true)
    return
  }
  const power = from.mc.stats!.itemPower
  slow(w, c, 0.1 * power)
  hit(w, c, 15 * power, from)
  w.events.push({ kind: 'hit', a: c.id, b: from.id, text: 'PULSE HIT' })
}

function bomb(w: World, c: CarState, rear: boolean, offset = 0): void {
  const fuse = delay(c, 0.55)
  // The shell travels with the car's launch momentum plus 22 m of overtake.
  const p: Pickup = { kind: 'bomb', owner: c.id, index: 0, x: c.x + offset, age: 0, power: c.mc.stats!.itemPower,
    s: w.track.wrap(c.s - (rear ? 4 : 0)), ttl: 12, fuse, vs: rear ? 0 : c.v + 22 / fuse }
  w.mc.pickups.push(p)
  const player = w.cars[w.mc.player]
  const approach = fwd(w.track, c, player) + player.v * fuse
  const landing = rear ? -4 : c.v * fuse + 22
  if (!offset && (player === c || (Math.abs(approach - landing) < 12 && Math.abs(player.x - c.x) < 6))) {
    w.events.push({ kind: 'warning', a: player.id, b: c.id, text: 'PUMPKIN BOMB' })
  }
}

function use(w: World, c: CarState, input: InputState): boolean {
  const m = c.mc
  const power = m.stats!.itemPower
  const item = m.queue[0]
  const alt = !!input.altItem && !!ITEM_MODES[item]?.alt
  if (!input.useItem && !alt) return false
  switch (item) {
    case 'nitro':
      impulse(c, 6 * power, 1.5 * power)
      w.events.push({ kind: 'surge', a: c.id, text: 'NITRO SKULL' })
      break
    case 'shield':
      c.guard = 3.5 * power
      w.events.push({ kind: 'guard', a: c.id, text: 'WRAITH SHIELD' })
      break
    case 'oil':
    case 'spikes': {
      // Space the wide row one hit diameter apart and shift it inward at the walls.
      const spacing = alt ? 2 * SPIKE_RADIUS * power : 1.4
      const limit = w.track.def.halfWidth - 1 - spacing
      const center = alt ? Math.max(-limit - w.track.def.apronWidth, Math.min(limit, c.x)) : c.x
      for (let i = 0; i < (item === 'oil' ? 1 : 3); i++) {
        w.mc.pickups.push({ kind: item, index: i, owner: c.id, s: w.track.wrap(c.s - (alt ? 8 : 4 + 5 * i)),
          x: center + (i === 0 ? 0 : i === 1 ? -spacing : spacing), age: 0, ttl: 18 * power, power })
      }
      break
    }
    case 'bomb': {
      const rear = alt || input.brake
      bomb(w, c, rear)
      if (m.soul === 'jack-lantern') { bomb(w, c, rear, -4); bomb(w, c, rear, 4) }
      break
    }
    case 'pulse':
    case 'hook': {
      const target = itemTarget(w, c, item, alt)
      if (!target) return false
      if (item === 'pulse') return pulse(w, c, target)
      if (blocked(w, target, c.id)) break
      if (alt) {
        stopBoost(target)
        slow(w, target, 0.12 * power)
        tag(w, target, c, true)
        w.events.push({ kind: 'hit', a: target.id, b: c.id, text: 'REAR HOOK' })
        break
      }
      impulse(c, 8 * power, 1.5)
      c.slingshot = 1.5
      c.vx = Math.sign(target.x - c.x) * Math.min(9, Math.abs(target.x - c.x) * 3)
      target.vx = Math.sign(target.x - c.x || 1) * 9 * power
      target.mc.lastHit = c.id
      target.mc.wallWindow = 0.6
      hit(w, target, 10 * power, c)
      w.events.push({ kind: 'hit', a: target.id, b: c.id, text: 'CHAIN HOOK' })
      break
    }
    case 'magnet': m.magnet = 5 * power; break
    case 'scythe': m.scythe = 4.5 * power; break
    case 'thunder':
      w.mc.thunder.push({ owner: c.id, delay: 1, power })
      w.events.push({ kind: 'warning', a: c.id, text: 'MIDNIGHT THUNDER' })
      break
    default: return false
  }
  return true
}

export function itemsBeforeDrive(w: World, inputs: InputState[], dt: number): void {
  // Defensive input is simultaneous, including on the last warning tick.
  for (let pass = 0; pass < 2; pass++) for (const c of w.cars) {
    const m = c.mc, input = inputs[c.id]
    if (pass === 0) {
      if (active(c) && !input.cancelled && input.swap && !m.swapDown && m.queue.length === 2) m.queue.reverse()
      m.swapDown = !!input.swap
    }
    // Both triggers share one latch so a held shot cannot spend the next slot.
    const down = !!(input.useItem || input.altItem)
    if ((m.queue[0] === 'shield') === (pass === 0) && active(c) && down && !input.cancelled && !c.itemDown) {
      if (use(w, c, input)) {
        m.queue.shift()
        if (has(c, 'overclocked-crate')) fill(c, 0.15)
      }
      c.itemDown = true
    }
    if (pass === 1) c.itemDown = down
  }
  for (const c of w.cars) if (c.pulseFrom >= 0 && c.incoming <= 1e-9) resolvePulse(w, c)
  for (let i = w.mc.thunder.length - 1; i >= 0; i--) {
    const strike = w.mc.thunder[i]
    if ((strike.delay -= dt) > 1e-9) continue
    const from = w.cars[strike.owner]
    for (const c of w.cars) {
      if (c === from || place(w, c) >= 8 || blocked(w, c, from.id)) continue
      slow(w, c, 0.18 * strike.power)
      tag(w, c, from, true)
      spill(w, c, 1)
      w.events.push({ kind: 'hit', a: c.id, b: from.id, text: 'THUNDER' })
    }
    from.mc.cap = Math.max(2, from.mc.cap)
    from.mc.tank = Math.max(2, from.mc.tank)
    w.mc.thunder.splice(i, 1)
  }
}

function trap(w: World, p: Pickup): boolean {
  const owner = w.cars[p.owner!]
  const power = p.power ?? 1
  const bomb = p.kind === 'bomb'
  if (bomb && p.age < p.fuse!) return false
  const radius = (bomb ? 3.5 : p.kind === 'oil' ? 2.3 : SPIKE_RADIUS) * power
  let triggered = bomb && !!p.vs
  for (const c of w.cars) {
    if (c === owner || !vulnerable(c) || c.mc.phase || c.mc.trapImmune || (!bomb && c.mc.stats!.offroad)) continue
    const d = gapTo(w, c, p)
    if (d * d + (c.x - p.x) ** 2 > radius * radius) continue
    triggered = true
    if (p.kind === 'spikes') {
      if (!blocked(w, c, owner.id)) {
        slow(w, c, 0.2 * power)
        stopBoost(c)
        hit(w, c, 12 * power, owner)
        w.events.push({ kind: 'hit', a: c.id, b: owner.id, text: 'SPIKES' })
      }
    } else wreck(w, c, owner, bomb ? 'BOMB' : 'OIL', 30 * power)
    if (!bomb) break
  }
  return triggered
}

export function pickupsAfterDrive(w: World, dt: number): void {
  const list = w.mc.pickups
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]
    if (p.kind === 'bomb') {
      p.s = w.track.wrap(p.s + p.vs! * Math.max(0, Math.min(dt, p.fuse! - p.age)))
      p.age += dt
    } else agePickup(w, p, dt)
    if (p.kind === 'gate') { gate(w, p); continue }
    const expired = (p.ttl !== undefined && p.age >= p.ttl) || (p.lap !== undefined && p.lap < w.mc.lap)
    const hazard = p.kind === 'bomb' || p.kind === 'oil' || p.kind === 'spikes'
    if (expired || (hazard ? trap(w, p) : collect(w, p))) list.splice(i, 1)
  }
}
