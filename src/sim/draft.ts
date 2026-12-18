import type { Track } from '../track/track.ts'
import type { CarState, SimEvent } from './types.ts'
import { TUNING as T } from './tuning.ts'

const SIDE_MAX_DX = 3.5

// Sets draft, draftBonus, slingshot and draftLeader for every car. Run before each car's stepCar.
// A pure function of car state: the previous tick's draft/draftLeader is the only memory.
export function updateDraft(cars: CarState[], track: Track, dt: number, events: SimEvent[]): void {
  const half = track.length / 2
  // signed forward distance from a to b along the track, in (-length/2, length/2]
  const fwd = (a: CarState, b: CarState): number => {
    const d = track.wrap(b.s - a.s)
    return d > half ? d - track.length : d
  }

  for (const car of cars) {
    let leader: CarState | null = null
    let leaderGap = Infinity
    let tandem = false
    let sideDrafted = false

    for (const o of cars) {
      if (o === car) continue
      const d = fwd(car, o)
      const dx = Math.abs(o.x - car.x)
      const gap = Math.abs(d) - T.CAR_LEN // nose-to-tail
      if (d > 0 && gap >= 0 && gap <= T.DRAFT_RANGE && dx < T.DRAFT_LANE && gap < leaderGap) {
        leader = o
        leaderGap = gap
      }
      if (d < 0 && gap >= 0 && gap <= T.TANDEM_RANGE && dx < T.DRAFT_LANE) tandem = true
      if (Math.abs(d) < T.SIDE_DRAFT_RANGE && dx > T.CAR_W && dx < SIDE_MAX_DX) sideDrafted = true
    }

    // slingshot: had a full meter behind a leader last tick and has now pulled out of its lane
    let fired = false
    if (car.draft === 1 && car.draftLeader >= 0 && !leader) {
      const prev = cars.find(c => c.id === car.draftLeader)
      if (prev && prev !== car && fwd(car, prev) > 0 && Math.abs(prev.x - car.x) > T.SLINGSHOT_PULLOUT) {
        fired = true
        events.push({ kind: 'slingshot', a: car.id, b: prev.id })
      }
    }

    if (fired) car.slingshot = T.SLINGSHOT_TIME
    else car.slingshot = Math.max(0, car.slingshot - dt)

    car.draft = leader
      ? Math.min(1, car.draft + T.DRAFT_FILL * dt)
      : Math.max(0, car.draft - T.DRAFT_DRAIN * dt)
    car.draftLeader = leader ? leader.id : -1

    car.draftBonus =
      T.DRAFT_MAX_BONUS * car.draft +
      (car.slingshot > 0 ? T.SLINGSHOT_BONUS : 0) +
      (tandem ? T.TANDEM_BONUS : 0) -
      (sideDrafted ? T.SIDE_DRAFT_PENALTY : 0)
  }
}
