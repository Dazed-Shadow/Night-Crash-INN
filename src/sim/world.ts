import type { Track } from '../track/track.ts'
import type { CarState, InputState, SimEvent } from './types.ts'
import { stepCar } from './car.ts'
import { updateDraft } from './draft.ts'
import { createContactTracker } from './contact.ts'

export type World = {
  track: Track
  cars: CarState[]
  time: number
  events: SimEvent[]
  contacts: ReturnType<typeof createContactTracker>
}

export function createWorld(track: Track, cars: CarState[]): World {
  return { track, cars, time: 0, events: [], contacts: createContactTracker() }
}

// inputs[i] belongs to cars[i]
export function stepWorld(world: World, inputs: InputState[], dt: number): void {
  world.events.length = 0
  updateDraft(world.cars, world.track, dt, world.events)
  for (let i = 0; i < world.cars.length; i++) stepCar(world.cars[i], inputs[i], world.track, dt, world.events)
  world.contacts.resolve(world.cars, world.track, world.events)
  world.time += dt
}
