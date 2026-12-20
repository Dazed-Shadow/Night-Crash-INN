import { makeRng } from '../core/rng.ts'
import { AI, bloodHeat, MODS } from '../data/modulators.ts'
import { LEGENDS } from '../data/patches.ts'
import type { Track } from '../track/track.ts'
import type { CarState, InputState, Pickup, RaceConfig, SimEvent } from './types.ts'
import { stepCar } from './car.ts'
import { centerWheel } from './handling.ts'
import { updateDraft } from './draft.ts'
import { createContactTracker } from './contact.ts'
import { beforeDrive, afterDrive } from './arcade.ts'
import { LIMITS, pureArcade, refreshStats } from './modulators.ts'
import { active, addPatch, award, distance, fill, gates, signature, spawnLap } from './patches.ts'
import { stepWreck, wallContact } from './takedown.ts'

export type AiState = {
  lane: number; nextChange: number; input: InputState; target: number; attackAt: number; useAt: number
}

function midnight(seed: number, player: number, config?: RaceConfig) {
  const rng = makeRng(seed ^ 0x573100f9)
  const heat = config ? bloodHeat(config.mods, config.mode) : 0
  const stage = Math.max(0, (config?.heat ?? 0) - 1)
  const feral = config?.mods.includes('feral-pack')
  return {
    config, player, rng, pickups: [] as Pickup[], thunder: [] as { owner: number; delay: number; power: number }[],
    legend: LEGENDS[Math.floor(rng() * LEGENDS.length)].id, boss: -1, bosses: [] as number[], ambushWin: false,
    event: '', eventDone: false, eventTime: 0, rain: 0, twist: '', twistTime: 0, regroup: 0, nextCut: 8,
    bounty: -1, lap: 0, leader: 0, fog: !!config?.mods.includes('blood-moon-fog') || config?.pact === 'blackout-night',
    pace: 1 + stage * AI.heatPace + heat * AI.bloodPace + (feral ? AI.feralPace : 0),
    skill: 1 + stage * AI.heatSkill + heat * AI.bloodSkill, feral,
  }
}

export type World = {
  track: Track
  cars: CarState[]
  time: number
  dt: number
  events: SimEvent[]
  contacts: ReturnType<typeof createContactTracker>
  seed: number
  prevDistance: Float64Array
  passLap: Int32Array
  ai: AiState[]
  mc: ReturnType<typeof midnight>
}

export function createWorld(track: Track, cars: CarState[], seed = 0, config?: RaceConfig, player = 0): World {
  const lanes = track.def.lanes
  const ai = cars.map(c => {
    let lane = 0
    for (let i = 1; i < lanes.length; i++) if (Math.abs(lanes[i] - c.x) < Math.abs(lanes[lane] - c.x)) lane = i
    return { lane, nextChange: config ? 2 + c.id * 0.08 : 0, input: { steer: 0, throttle: 0, brake: false },
      target: c.x, attackAt: 3 + c.id * 0.12, useAt: 3 }
  })
  if (config) {
    const pure = pureArcade(config)
    config = { ...config, ranks: pure ? {} : config.ranks, patches: pure ? [] : config.patches,
      startPatches: pure ? 0 : config.startPatches,
      mods: MODS.filter(m => m.modes.includes(config!.mode) && config!.mods.includes(m.id)).map(m => m.id) }
  }
  const mc = midnight(seed, player, config)
  const world: World = { track, cars, time: 0, dt: 1 / 120, events: [], contacts: createContactTracker(), ai, seed, mc,
    prevDistance: new Float64Array(cars.length), passLap: new Int32Array(cars.length ** 2).fill(-2) }
  if (config) {
    for (const c of cars) {
      const m = c.mc
      c.item = null
      m.legend = mc.legend
      m.queue = ['nitro']
      if (c.id === player) {
        const item=config.gridItem
        if(item && config.items.includes(item) && item!=='thunder' && !(item==='shield'&&config.pact==='blood-draft')){
          m.queue[0]=item
        }
        m.loadout = { ...config }
        m.patches = m.patches.map((_, i) => Math.max(0, Math.min(12, config!.patches[i] ?? 0)))
        if (config.pact === 'cursed-cargo') m.parts = 1
      } else {
        // Stagger offensive items so the pack can launch before the first volley.
        if(config.mode==='brawl'){
          const kit=['shield','nitro','pulse','hook','nitro','bomb','shield','oil']
          m.queue[0]=kit[(c.id+(seed>>>0))%kit.length]
          if(m.queue[0]!=='nitro'&&m.queue[0]!=='shield')ai[c.id].useAt=5+(c.id*7%16)*.48
        }
        m.loadout = { ...m.loadout, mode: config.mode, mods: config.mods, heat: config.heat, items: config.items, cupClears:config.cupClears,
          driverId: c.look.driverId ?? '', chassisId: c.look.chassisId ?? 'classic-stock' }
        m.pace *= mc.pace
      }
      refreshStats(c, track)
      m.hull = m.maxHull * m.loadout.hull
      m.cap = m.stats!.cap
      m.tank = m.stats!.startTank
      const count = m.loadout.startPatches + (m.loadout.pact === 'cursed-cargo' ? 2 : 0)
      for (let i = 0; i < count; i++) addPatch(world, c, undefined, true)
    }
    gates(world)
    spawnLap(world, 0)
  }
  return world
}

export function activateBoss(w: World, car: CarState): void {
  if (!car.mc.boss) {
    car.mc.boss = true
    w.mc.bosses.push(car.id)
    if (w.mc.boss < 0) w.mc.boss = car.id
    refreshStats(car, w.track)
    car.mc.hull = car.mc.maxHull
  }
  car.guard = 3.5
}

export function finalLap(w: World, car: CarState): void {
  const m = car.mc
  if (m.finalLap) return
  m.finalLap = true
  if (signature(car, 'carrie-clutch')) {
    car.guard = 3.5
    w.events.push({ kind: 'guard', a: car.id, text: 'FINAL GIRL' })
  }
  refreshStats(car, w.track)
}

function crossedLine(w: World, c: CarState): void {
  const m = c.mc
  if (c.lap > 0 && w.track.def.id === 'indy' && (c.boost || m.shunt)) {
    m.bricks++
    fill(c, 0.25)
    award(c, 20, 150)
    w.events.push({ kind: 'pickup', a: c.id, text: 'CURSED BRICKS' })
  }
  const regular = m.loadout.mode === 'circuit' && !m.loadout.mods.includes('midnight-overtime')
  if (regular && c.lap === w.track.def.laps - 1) finalLap(w, c)
  else refreshStats(c, w.track)
}

export function stepWorld(world: World, inputs: InputState[], dt: number): void {
  const { cars, track, mc, events } = world
  events.length = 0
  world.dt = dt
  updateDraft(cars, track, dt, events, mc.event === 'Drive-In Fog')
  beforeDrive(world, inputs, dt)
  for (const c of cars) {
    const input = inputs[c.id]
    const wall = c.onWall
    if (mc.config && !active(c)) {
      centerWheel(c)
      stepWreck(world, c, input, dt)
      continue
    }
    stepCar(c, input, track, dt, events)
    if (!mc.config) continue
    wallContact(world, c, dt, !wall && c.onWall)
  }
  world.contacts.resolve(cars, track, events, world)
  afterDrive(world)
  if (mc.config) {
    let lead = -Infinity
    for (const c of cars) {
      // Rear contact can push a car across the line or back behind it.
      if (world.prevDistance[c.id] < c.lap * track.length) crossedLine(world, c)
      c.damage = 1 - c.mc.hull / c.mc.maxHull
      c.v = Math.min(c.v, track.def.topSpeed * (c.boost || c.slingshot || c.mc.burning ? LIMITS.burst : LIMITS.sustained))
      c.vx = Math.max(-LIMITS.lateral, Math.min(LIMITS.lateral, c.vx))
      if (!c.mc.eliminated && distance(world, c) > lead) { lead = distance(world, c); mc.leader = c.id }
    }
    const lap = cars[mc.leader].lap
    if (lap > mc.lap && lap < track.def.laps) { mc.lap = lap; spawnLap(world, lap) }
  }
  world.time += dt
}
