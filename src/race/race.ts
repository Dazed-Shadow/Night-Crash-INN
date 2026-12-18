import { buildTrack } from '../track/track.ts'
import type { TrackDef } from '../track/track.ts'
import type { CarLook, CarState, InputState } from '../sim/types.ts'
import { createWorld, stepWorld } from '../sim/world.ts'
import type { World } from '../sim/world.ts'
import { newCar } from '../sim/car.ts'
import { aiInput } from '../sim/ai.ts'
import { makeRng, rngRange } from '../core/rng.ts'
import { ROSTER } from './roster.ts'

export type RaceResult = { id: number; position: number; laps: number }

export type Race = {
  world: World
  phase: 'countdown' | 'green' | 'finished'
  countdown: number
  playerId: number
  step(dt: number, player: InputState): void
  standings(): number[]
  results(): RaceResult[]
}

const ROW_GAP = 8
const GRID_BACK = 30 // first row sits this far behind the line
const COUNTDOWN = 3

export function createRace(opts: { track: TrackDef; seed: number; playerGrid: number; playerLook: CarLook }): Race {
  const track = buildTrack(opts.track)
  const rng = makeRng(opts.seed)
  const lanes = opts.track.lanes
  const playerSlot = opts.playerGrid - 1
  const total = ROSTER.length + 1

  // AI grid order: roster shuffled by the seed (Fisher-Yates)
  const order = ROSTER.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  // car id === grid slot === index in world.cars. Lap -1: the green-flag line crossing makes lap 0.
  const cars: CarState[] = []
  const pace: number[] = []
  let ai = 0
  for (let slot = 0; slot < total; slot++) {
    const row = Math.floor(slot / 2)
    const s = track.length - GRID_BACK - row * ROW_GAP
    const x = lanes[slot % 2]
    let look: CarLook
    if (slot === playerSlot) look = opts.playerLook
    else {
      const d = ROSTER[order[ai++]]
      look = { number: d.number, primary: d.primary, secondary: d.secondary, sponsor: d.sponsor, label: d.short }
    }
    const car = newCar(slot, s, x, look)
    car.lap = -1
    cars.push(car)
    pace.push(slot === playerSlot ? 1 : rngRange(rng, 0.97, 1.0))
  }
  const world = createWorld(track, cars)
  // seeded starting lane preference for each AI car (it moves over before the first contact range)
  for (const c of cars) if (c.id !== playerSlot) world.ai[c.id].lane = Math.floor(rng() * lanes.length)

  const distance = (i: number) => cars[i].lap * track.length + cars[i].s
  const live = (): number[] => cars.map(c => c.id).sort((a, b) => distance(b) - distance(a) || a - b)
  // leader id without allocating (called every tick); ties break to the lowest id like live()
  const leaderId = (): number => {
    let best = 0
    for (let i = 1; i < cars.length; i++) if (distance(i) > distance(best)) best = i
    return best
  }
  const inputs: InputState[] = new Array(cars.length)
  let frozen: number[] | null = null
  let frozenLaps: number[] = []

  const race: Race = {
    world,
    phase: 'countdown',
    countdown: COUNTDOWN,
    playerId: playerSlot,
    step(dt, player) {
      if (race.phase === 'finished') return
      if (race.phase === 'countdown') {
        race.countdown = Math.max(0, race.countdown - dt)
        if (race.countdown > 0) return
        race.phase = 'green'
        return
      }
      for (let i = 0; i < cars.length; i++) inputs[i] = i === playerSlot ? player : aiInput(cars[i], world, rng, pace[i])
      stepWorld(world, inputs, dt)
      if (cars[leaderId()].lap >= opts.track.laps) {
        frozen = live()
        frozenLaps = cars.map(c => Math.max(0, c.lap))
        race.phase = 'finished'
      }
    },
    standings() {
      return frozen ? frozen.slice() : live()
    },
    results() {
      const order2 = race.standings()
      return order2.map((id, i) => ({ id, position: i + 1, laps: frozen ? frozenLaps[id] : Math.max(0, cars[id].lap) }))
    },
  }
  return race
}
