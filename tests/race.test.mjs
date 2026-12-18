import test from 'node:test'
import assert from 'node:assert/strict'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { ROSTER, PLAYER_LOOK } from '../src/race/roster.ts'
import { createRace } from '../src/race/race.ts'

const DT = 1 / 120
const hold = car => ({ steer: Math.max(-1, Math.min(1, (-3 - car.x) * 0.8 - car.vx * 0.1)), throttle: 1, brake: false })
const runRace = (seed, maxSecs = 400) => {
  const r = createRace({ track: SHORT_TRACK, seed, playerGrid: 12, playerLook: PLAYER_LOOK })
  let t = 0; while (r.phase !== 'finished' && t < maxSecs) { r.step(DT, hold(r.world.cars[r.playerId])); t += DT }
  return { r, t }
}

test('roster is the 15 spec drivers with their numbers', () => {
  assert.deepEqual(ROSTER.map(d => d.number), [3, 43, 24, 88, 48, 17, 9, 14, 5, 20, 11, 12, 45, 19, 22])
})

test('16 cars, player starts 12th, nobody moves during the countdown', () => {
  const r = createRace({ track: SHORT_TRACK, seed: 1, playerGrid: 12, playerLook: PLAYER_LOOK })
  assert.equal(r.world.cars.length, 16)
  assert.equal(r.standings().indexOf(r.playerId), 11)
  const s0 = r.world.cars.map(c => c.s); for (let i = 0; i < 2 / DT; i++) r.step(DT, hold(r.world.cars[r.playerId]))
  assert.deepEqual(r.world.cars.map(c => c.s), s0)
  assert.equal(r.phase, 'countdown')
})

test('a 10-lap race finishes in under 3 minutes and classifies everyone', () => {
  const { r, t } = runRace(7)
  assert.equal(r.phase, 'finished'); assert(t < 3 + 180, `race took ${t.toFixed(1)} s`)
  const res = r.results(); assert.equal(res.length, 16)
  assert.deepEqual(res.map(x => x.position), Array.from({ length: 16 }, (_, i) => i + 1))
})

test('the pack keeps racing: no AI car stays below 40% of top for more than 3 s', () => {
  const r = createRace({ track: SHORT_TRACK, seed: 3, playerGrid: 12, playerLook: PLAYER_LOOK })
  const slow = new Map(); let worst = 0
  for (let i = 0; i < 90 / DT; i++) {
    r.step(DT, hold(r.world.cars[r.playerId]))
    if (r.phase !== 'green') continue
    for (const c of r.world.cars) if (c.id !== r.playerId) {
      const n = c.v < 0.4 * 66 ? (slow.get(c.id) ?? 0) + DT : 0; slow.set(c.id, n); worst = Math.max(worst, n)
    }
  }
  assert(worst <= 3, `an AI car was stuck ${worst.toFixed(2)} s`)
})

test('the same seed and inputs replay identically', () => {
  const a = runRace(11).r.results(), b = runRace(11).r.results()
  assert.deepEqual(a, b)
})
