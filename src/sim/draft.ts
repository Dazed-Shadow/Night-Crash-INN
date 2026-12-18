import type { Track } from '../track/track.ts'
import type { CarState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'

// signed forward distance from a to b along the track, in (-length/2, length/2]
export function fwd(track: Track, a: CarState, b: CarState): number {
  const d = track.wrap(b.s - a.s)
  return d > track.length / 2 ? d - track.length : d
}

// Sets draft, draftBonus, slingshot and draftLeader for every car. Run before each car's stepCar.
// A pure function of car state: the previous tick's draft/draftLeader is the only memory.
export function updateDraft(cars: CarState[], track: Track, dt: number, events: SimEvent[]): void {
  for (const car of cars) {
    let leader: CarState | null = null
    let leaderGap = Infinity
    let tandem = false
    let sideDrafted = false

    for (const o of cars) {
      if (o === car) continue
      const d = fwd(track, car, o)
      const dx = Math.abs(o.x - car.x)
      const gap = Math.abs(d) - T.CAR_LEN // nose-to-tail
      if (d > 0 && gap >= 0 && gap <= T.DRAFT_RANGE && dx < T.DRAFT_LANE && gap < leaderGap) {
        leader = o
        leaderGap = gap
      }
      if (d < 0 && gap >= 0 && gap <= T.TANDEM_RANGE && dx < T.DRAFT_LANE) tandem = true
      if (Math.abs(d) < T.SIDE_DRAFT_RANGE && dx > T.CAR_W && dx < T.SIDE_DRAFT_MAX_DX) sideDrafted = true
    }

    // Pull-out latch: a full meter behind L is remembered while the car moves out of line but is
    // still within PULLOUT of L (meter held, no drain). The slingshot fires once |dx| to L exceeds
    // PULLOUT. If L drops out of DRAFT_RANGE (or behind) first, the latch is dropped without firing.
    let fired = false
    let latched: CarState | null = null
    if (!leader && car.draft === 1 && car.draftLeader >= 0) {
      const prev = cars.find(c => c.id === car.draftLeader)
      if (prev && prev !== car) {
        const d = fwd(track, car, prev)
        if (d > 0 && d - T.CAR_LEN <= T.DRAFT_RANGE) {
          if (Math.abs(prev.x - car.x) > T.SLINGSHOT_PULLOUT) {
            fired = true
            events.push({ kind: 'slingshot', a: car.id, b: prev.id })
          } else latched = prev
        }
      }
    }

    if (fired) car.slingshot = T.SLINGSHOT_TIME
    else car.slingshot = Math.max(0, car.slingshot - dt)

    if (leader) car.draft = Math.min(1, car.draft + T.DRAFT_FILL * dt)
    else if (!latched) car.draft = Math.max(0, car.draft - T.DRAFT_DRAIN * dt)
    car.draftLeader = leader ? leader.id : latched ? latched.id : -1

    car.draftBonus =
      T.DRAFT_MAX_BONUS * car.draft +
      (car.slingshot > 0 ? T.SLINGSHOT_BONUS : 0) +
      (tandem ? T.TANDEM_BONUS : 0) -
      (sideDrafted ? T.SIDE_DRAFT_PENALTY : 0)
  }
}
