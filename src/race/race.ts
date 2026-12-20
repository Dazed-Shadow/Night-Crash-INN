import { buildTrack, type TrackDef } from '../track/track.ts'
import type { CarLook, CarState, HeatResult, InputState, RaceConfig } from '../sim/types.ts'
import { createWorld, stepWorld, activateBoss, type World } from '../sim/world.ts'
import { newCar } from '../sim/car.ts'
import { aiInput } from '../sim/ai.ts'
import { makeRng, rngRange } from '../core/rng.ts'
import { AI } from '../data/modulators.ts'
import { DRIVERS } from '../data/drivers.ts'
import { bossLook, ROSTER } from './roster.ts'
import { derbyOrder, midRace, raceLaps, rollingGrid, schedule, showdownOver, startShowdown } from '../meta/brawl.ts'

export type RaceResult = { id: number; position: number; laps: number }
export type Race = {
  world: World
  phase: 'countdown' | 'green' | 'finished'
  countdown: number
  playerId: number
  step(dt: number, player: InputState): void
  standings(): number[]
  results(): RaceResult[]
  summary(): HeatResult
}

export function skillGoal(track: string, c: CarState): boolean {
  const m = c.mc
  switch (track) {
    case 'daytona': return m.slings >= 2
    case 'vegas': return m.gates >= 3
    case 'talladega': return m.bigOne >= 2
    case 'charlotte': return m.patchCount >= 6
    case 'indy': return m.bricks >= 1
    case 'darlington': return m.stripe >= 5 - 1e-9
    case 'bristol': return m.takedowns >= 3
    default: return m.clean >= 3
  }
}

export function createRace(opts: { track: TrackDef; seed: number; playerGrid: number; playerLook: CarLook; config?: RaceConfig }): Race {
  const { config } = opts
  const plan = schedule(opts.seed, config)
  const laps = raceLaps(opts.track.laps, config)
  const track = buildTrack(laps === opts.track.laps ? opts.track : { ...opts.track, laps })
  const rng = makeRng(opts.seed)
  const lanes = track.def.lanes
  const total = ROSTER.length + 1
  const playerSlot = config?.mods.includes('no-mercy-grid') ? total - 1 : config?.pact === 'bounty-crown' ? 0 : opts.playerGrid - 1
  const finale = config?.mode === 'circuit' && config.heat === 5
  const bossCount = config?.mode === 'circuit' && config.mods.includes('rival-swarm') ? 2 : finale ? 1 : 0
  const named = bossCount || (plan.twist === 'Boss Ambush' ? 1 : 0)
  const bossSlots: number[] = []
  const order = ROSTER.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  // Indices stay stable through the rolling regroup. A future ambush driver is
  // on the original grid so the same mesh and livery work through the finale.
  const cars: CarState[] = []
  const pace: number[] = []
  let ai = 0
  for (let slot = 0; slot < total; slot++) {
    const row = Math.floor(slot / 2)
    const s = track.length - 30 - row * 8
    const x = lanes[slot % 2]
    const mine = slot === playerSlot
    const rival = ROSTER[order[ai]]
    let look: CarLook
    if (mine) look = config ? { ...opts.playerLook, driverId: config.driverId, chassisId: config.chassisId } : opts.playerLook
    else {
      if (ai < named) {
        const other = DRIVERS.find(d => d.id !== config!.bossId && d.id !== config!.driverId)!
        look = bossLook(ai === 0 ? config!.bossId || other.id : other.id)
        bossSlots.push(slot)
      } else {
        look = { number: rival.number, primary: rival.primary, secondary: rival.secondary, sponsor: rival.sponsor,
          label: rival.short, pilot: order[ai] % 8, chassisId: 'classic-stock' }
      }
      ai++
    }
    const car = newCar(slot, s, x, look)
    car.lap = -1
    if (!mine) {
      car.mc.personality = rival.personality
      if (config) car.mc.pace = rngRange(rng, AI.minPace, AI.maxPace)
    }
    cars.push(car)
    pace.push(mine || config ? 1 : rngRange(rng, 0.97, 1))
  }
  const world = createWorld(track, cars, opts.seed, config, playerSlot)
  const { mc } = world
  const playerCar = cars[playerSlot]
  for (let i = 0; i < bossCount; i++) activateBoss(world, cars[bossSlots[i]])
  for (const c of cars) if (c.id !== playerSlot) world.ai[c.id].lane = Math.floor(rng() * lanes.length)

  const distance = (i: number) => cars[i].lap * track.length + cars[i].s
  // A pack car can finish while the Feature or Ambush is still undecided.
  const flagOrder = new Uint8Array(total).fill(total)
  let flagged = 0
  const live = (): number[] => cars.map(c => c.id).sort((a, b) =>
    cars[a].mc.outPlace - cars[b].mc.outPlace || flagOrder[a] - flagOrder[b] || distance(b) - distance(a) || a - b)
  const inputs: InputState[] = new Array(cars.length)
  let frozen: number[] | null = null
  let frozenLaps: number[] = []
  let beatBoss = false

  function finish(): void {
    frozen = live()
    beatBoss = mc.boss >= 0 && !playerCar.mc.eliminated &&
      ((!finale && mc.ambushWin) || cars[mc.boss].mc.eliminated || frozen.indexOf(playerSlot) < frozen.indexOf(mc.boss))
    if (mc.twist === 'Takedown Derby') frozen = derbyOrder(world, frozen)
    frozenLaps = cars.map(c => Math.max(0, Math.min(laps, c.lap)))
    race.phase = 'finished'
  }

  const race: Race = {
    world,
    phase: 'countdown',
    countdown: 3,
    playerId: playerSlot,
    step(dt, player) {
      if (race.phase === 'finished') return
      if (race.phase === 'countdown') {
        race.countdown = Math.max(0, race.countdown - dt)
        if (race.countdown <= 0) race.phase = 'green'
        return
      }
      if (mc.regroup > 0) { rollingGrid(world, dt); return }
      for (let i = 0; i < cars.length; i++) inputs[i] = i === playerSlot ? player : aiInput(cars[i], world, rng, pace[i])
      stepWorld(world, inputs, dt)
      if (!config) {
        if (cars.some(c => c.lap >= track.def.laps)) finish()
        return
      }
      if (playerCar.mc.eliminated) { finish(); return }
      const leader = cars[mc.leader]
      const duel = finale || mc.twist === 'Boss Ambush'
      if (duel && leader.lap >= laps && cars.some(c => c.lap >= laps && flagOrder[c.id] === total)) {
        for (const id of live()) {
          if (cars[id].lap >= laps && flagOrder[id] === total) flagOrder[id] = flagged++
        }
      }
      // Resolve any pending Last Chance before a flag or regroup can save a broken chassis.
      if (playerCar.mc.breakdown && config.mode === 'circuit') return
      if (finale && cars[mc.boss].mc.eliminated) { finish(); return }
      midRace(world, plan.event)
      if (mc.twist && showdownOver(world, live)) { finish(); return }
      if (mc.twist === 'Takedown Derby') return
      if (duel ? flagOrder[playerSlot] < total || flagOrder[mc.boss] < total : leader.lap >= laps) { finish(); return }
      if (plan.twist && !mc.twist && !playerCar.mc.breakdown && leader.lap >= track.def.laps - 1) {
        startShowdown(world, plan.twist, live(), bossSlots[0] ?? -1)
      }
    },
    standings() { return frozen ? frozen.slice() : live() },
    results() {
      return race.standings().map((id, i) => ({ id, position: i + 1, laps: frozen ? frozenLaps[id] : Math.max(0, cars[id].lap) }))
    },
    summary() {
      const m = playerCar.mc
      const position = race.standings().indexOf(playerSlot) + 1
      const completed = !!frozen && !m.eliminated
      return {
        position, completed, bossWin: beatBoss, score: m.score + (completed ? (total + 1 - position) * 100 : 0),
        scrap: Math.round(m.scrap), takedowns: m.takedowns, bigOne: m.bigOne, aftertouch: m.aftertouchKOs,
        clean: m.clean, kicks: m.kicks, skill: skillGoal(track.def.id, playerCar), hull: m.hull / m.maxHull,
        patches: [...m.patches], spare: m.loadout.spare, pact: m.loadout.pact, crypt: m.crypt,
      }
    },
  }
  return race
}
