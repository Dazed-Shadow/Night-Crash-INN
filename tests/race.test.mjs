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

test('horror grid has 15 distinct rivals and all four pack personalities', () => {
  assert.equal(ROSTER.length, 15)
  assert.equal(new Set(ROSTER.map(d => d.number)).size, 15)
  assert.equal(new Set(ROSTER.map(d => d.name)).size, 15)
  assert.deepEqual([...new Set(ROSTER.map(d => d.personality))].sort(), ['assassin','brawler','drafter','scavenger'])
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

// longest stretch any AI car spends below 40% of top over `secs` of racing
const worstSlow = (seed, secs) => {
  const r = createRace({ track: SHORT_TRACK, seed, playerGrid: 12, playerLook: PLAYER_LOOK })
  const slow = new Map(); let worst = 0
  for (let i = 0; i < secs / DT; i++) {
    r.step(DT, hold(r.world.cars[r.playerId]))
    if (r.phase !== 'green') continue
    for (const c of r.world.cars) if (c.id !== r.playerId) {
      const n = c.v < 0.4 * SHORT_TRACK.topSpeed ? (slow.get(c.id) ?? 0) + DT : 0; slow.set(c.id, n); worst = Math.max(worst, n)
    }
  }
  return worst
}

test('the pack keeps racing: no AI car stays below 40% of top for more than 3 s', () => {
  const worst = worstSlow(3, 90)
  assert(worst <= 3, `an AI car was stuck ${worst.toFixed(2)} s`)
})

test('the pack keeps racing across seeds 1-12: no AI car below 40% of top for more than 3 s', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const worst = worstSlow(seed, 90)
    assert(worst <= 3, `seed ${seed}: an AI car was stuck ${worst.toFixed(2)} s`)
  }
})

const snap = r => r.world.cars.map(c => [c.s, c.x, c.v, c.lap])
const stateAt30 = seed => {
  const r = createRace({ track: SHORT_TRACK, seed, playerGrid: 12, playerLook: PLAYER_LOOK })
  for (let i = 0; i < 30 / DT; i++) r.step(DT, hold(r.world.cars[r.playerId]))
  return snap(r)
}

test('the same seed and inputs replay identically; different seeds differ', () => {
  assert.deepEqual(stateAt30(11), stateAt30(11))
  assert.notDeepEqual(stateAt30(11), stateAt30(12))
  const a = runRace(11).r, b = runRace(11).r
  assert.deepEqual(snap(a), snap(b))
  assert.deepEqual(a.results(), b.results())
})

test('the pack actually races: finishing orders differ from the grid and positions change', () => {
  let differs = false
  for (let seed = 1; seed <= 5; seed++) {
    const r = createRace({ track: SHORT_TRACK, seed, playerGrid: 12, playerLook: PLAYER_LOOK })
    const grid = r.standings().filter(id => id !== r.playerId)
    let t = 0; while (r.phase !== 'finished' && t < 400) { r.step(DT, hold(r.world.cars[r.playerId])); t += DT }
    const fin = r.standings().filter(id => id !== r.playerId)
    if (fin.join() !== grid.join()) differs = true
  }
  assert(differs, 'every seed finished in grid order')

  // seed 7: count pairwise order swaps among AI cars between consecutive green-flag seconds
  const r = createRace({ track: SHORT_TRACK, seed: 7, playerGrid: 12, playerLook: PLAYER_LOOK })
  const aiOrder = () => r.standings().filter(id => id !== r.playerId)
  let prev = null, changes = 0, ticks = 0
  while (r.phase !== 'finished' && ticks < 400 * 120) {
    r.step(DT, hold(r.world.cars[r.playerId])); ticks++
    if (r.phase !== 'green' || ticks % 120) continue
    const cur = aiOrder()
    if (prev) {
      const rank = new Map(prev.map((id, i) => [id, i]))
      for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) if (rank.get(cur[i]) > rank.get(cur[j])) changes++
    }
    prev = cur
  }
  assert(changes >= 3, `only ${changes} position changes`)
})

test('R6: cars at exactly equal standings distance sort by grid slot ascending', () => {
  const r = createRace({ track: SHORT_TRACK, seed: 3, playerGrid: 12, playerLook: PLAYER_LOOK })
  for (const id of [9, 4, 12]) { r.world.cars[id].lap = 5; r.world.cars[id].s = 100 }
  assert.deepEqual(r.standings().slice(0, 3), [4, 9, 12])
})
