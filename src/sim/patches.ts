import { LEGENDS, PATCHES } from '../data/patches.ts'
import { FORM_COST } from '../data/forms.ts'
import { refreshStats } from './modulators.ts'
import type { CarState, Pickup } from './types.ts'
import type { World } from './world.ts'

export const has = (c: CarState, perk: string) => c.mc.loadout.perks.includes(perk)
export const signature = (c: CarState, driver: string) => c.mc.loadout.driverId === driver || c.mc.soul === driver
export const active = (c: CarState) => !c.mc.eliminated && !c.mc.respawn && !c.spin
export const vulnerable = (c: CarState) => active(c) && !c.mc.ghost
export const distance = (w: World, c: CarState) => c.lap * w.track.length + c.s
export const fill = (c: CarState, units: number) => {
  c.mc.tank = Math.min(c.mc.cap, c.mc.tank + units * c.mc.stats!.fill)
}
export const heal = (c: CarState, fraction: number) => {
  if (!c.mc.breakdown) c.mc.hull = Math.min(c.mc.maxHull, c.mc.hull + fraction * c.mc.maxHull)
}
export const award = (c: CarState, scrap: number, score: number) => {
  c.mc.scrap += scrap * c.mc.stats!.scrap
  c.mc.score += score
}

export function addPatch(w: World, c: CarState, index = Math.floor(w.mc.rng() * 6), quiet = false): void {
  const m = c.mc
  if (index === 4) heal(c, 0.15)
  m.patches[index] = Math.min(12, m.patches[index] + 1)
  refreshStats(c, w.track)
  if (quiet) return
  m.patchCount++
  const formReady = !m.form.active && m.form.bank === FORM_COST - 1
  if(!m.form.active){
    if(m.form.chips.length===FORM_COST)m.form.chips.shift()
    m.form.bank=m.form.chips.push(index)
  }
  m.score += 25
  w.events.push({ kind: 'patch', a: c.id, patchIndex:index, formReady, text: '+' + PATCHES[index].tag })
}

export function addPart(w: World, c: CarState, crate: boolean): void {
  const m = c.mc
  if (m.parts >= 3) return
  if (crate) m.crypt++
  m.parts++
  m.score += 150
  refreshStats(c, w.track)
  const text = m.parts < 3 ? 'CURSED RIDE ' + m.parts + '/3' : LEGENDS.find(l => l.id === m.legend)!.name.toUpperCase()
  w.events.push({ kind: 'patch', a: c.id, text })
}

export function scatter(w: World, c: CarState, kind: 'part' | 'patch' | 'scrap', index = 0): void {
  const rng = w.mc.rng
  w.mc.pickups.push({ kind, s: c.s, x: c.x, age: 0, index, owner: c.id,
    vs: 32 + 54 * rng(), vx: 32 * rng() - 16, ttl: 14 })
}

export function spill(w: World, c: CarState, count: number, wreck = false): void {
  const m = c.mc
  for (let n = 0; n < count; n++) {
    let index = Math.floor(w.mc.rng() * 6)
    // Select from the remaining stacks. Empty cars still scatter bonus drops.
    const total = m.patches.reduce((sum, value) => sum + value, 0)
    if (total > 0) {
      let roll = w.mc.rng() * total
      index = m.patches.findIndex(value => (roll -= value) < 0)
      m.patches[index]--
    }
    scatter(w, c, 'patch', index)
  }
  if (wreck && m.parts > 0 && m.parts < 3) {
    m.parts--
    scatter(w, c, 'part')
  }
  refreshStats(c, w.track)
}

export const GATE_REACH = 2.1
export function gates(w: World, drag = false): void {
  const { length, def } = w.track
  const vegas = def.id === 'vegas'
  const lines = vegas ? [0.24, 0.71] : [0.19, 0.5, 0.8]
  if (drag) for (let i = 0; i < 12; i++) lines.push((i + 0.5) / 12)
  for (const [index, f] of lines.entries()) {
    const x = vegas ? -3 : index === 0 ? def.halfWidth - 2.7 : index === 1 ? 1.5 : index === 2 ? -4.7 : (index % 3 - 1) * 3
    w.mc.pickups.push({ kind: 'gate', s: f * length, x, index, age: 0 })
    if (vegas) w.mc.pickups.push({ kind: 'gate', s: f * length, x: 4, index, age: 0, risk: true })
  }
}

export function spawnLap(w: World, lap: number): void {
  const { mc, track } = w
  const rng = mc.rng
  const config = mc.config!
  const count = 8 + (track.def.id === 'charlotte' ? lap * 4 : 0)
  const span = track.def.halfWidth - 2
  for (let i = 0; i < count; i++) {
    const s = track.length * (i + 0.3 + rng() * 0.4) / count
    mc.pickups.push({ kind: 'patch', index: Math.floor(6 * rng()), s, x: (rng() * 2 - 1) * span, age: 0, lap })
  }
  if (config.mode === 'circuit' ? config.heat < 3 : lap < 1) return
  const sense = config.ranks['crypt-sense'] ?? 0
  for (let i = 0; i < 3; i++) {
    if (i > 0 && rng() > 0.48 + 0.16 * sense) continue
    mc.pickups.push({ kind: 'crypt', s: track.length * (0.13 + 0.31 * i + rng() * 0.11),
      x: (rng() < 0.5 ? -1 : 1) * span, age: 0, index: i, lap })
  }
}

// Signed centreline gap, valid for stationary loot and moving hazards at the seam.
export function gapTo(w: World, c: CarState, p: Pickup): number {
  const d = p.s - c.s
  const length = w.track.length
  return d < -length / 2 ? d + length : d > length / 2 ? d - length : d
}

export function collect(w: World, p: Pickup): boolean {
  // Debris can be intercepted after the first half of the scatter arc.
  if (p.vs !== undefined && p.age < 0.2) return false
  let nearest: CarState | undefined
  let best = Infinity
  for (const c of w.cars) {
    if (!active(c) || (p.owner === c.id && p.age < 1)) continue
    if (p.lap !== undefined && c.lap < p.lap) continue
    if (p.kind !== 'patch' && p.kind !== 'scrap' && c.mc.parts >= 3) continue
    const stats=c.mc.stats!
    const reach=p.kind==='patch'?stats.patchReach:stats.magnet
    const radius = p.kind === 'crypt' ? 2.1 : Math.max(reach, c.mc.magnet > 0 ? 14 * stats.itemPower : 0)
    const d = gapTo(w, c, p)
    const squared = d * d + (c.x - p.x) ** 2
    if (squared < best && squared <= radius * radius) { nearest = c; best = squared }
  }
  if (!nearest) return false
  if (p.kind === 'patch') {
    addPatch(w, nearest, p.index)
    if (p.owner !== undefined && nearest.mc.soul === 'grave-magnet') addPatch(w, nearest, p.index)
  } else if (p.kind === 'scrap') {
    award(nearest, 8, 40)
    w.events.push({ kind: 'pickup', a: nearest.id, text: 'SCRAP' })
  } else addPart(w, nearest, p.kind === 'crypt')
  return true
}

export function agePickup(w: World, p: Pickup, dt: number): void {
  if (p.vs !== undefined && p.age < 0.4) {
    const t = Math.min(dt, 0.4 - p.age) * (1 - p.age / 0.4)
    p.s = w.track.wrap(p.s + p.vs * t)
    const bound = w.track.def.halfWidth - 1
    p.x = Math.max(-bound, Math.min(bound, p.x + p.vx! * t))
  }
  p.age += dt
}
