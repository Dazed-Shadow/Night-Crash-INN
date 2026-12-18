import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar, stepCar } from '../src/sim/car.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'
import { applyCrash } from '../src/sim/contact.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120, TOP = 66
const look = { number: 1, primary: '#fff', secondary: '#000', sponsor: '', label: '' }
const GAS = { steer: 0, throttle: 1, brake: false }
const worldOf = (...specs) => createWorld(t, specs.map(([s, x, v], i) => Object.assign(newCar(i, s, x, look), { v })))

test('a gentle push from behind on a straight is a bump-draft that helps the leader', () => {
  const w = worldOf([50, 0, 55], [50 - 5.1, 0, 57])
  stepWorld(w, [GAS, GAS], DT)
  assert(w.events.some(e => e.kind === 'bumpDraft'))
  assert(w.cars[0].v > 55 && w.cars[0].spin === 0 && w.cars[0].damage === 0)
})

test('a hard hit from behind, or any shove in a turn, spins the leader', () => {
  const w = worldOf([50, 0, 50], [50 - 5.1, 0, 58]); stepWorld(w, [GAS, GAS], DT)
  assert(w.events.some(e => e.kind === 'crash') && w.cars[0].spin > 0)
  const u = worldOf([200, 0, 50], [200 - 5.1, 0, 54]); stepWorld(u, [GAS, GAS], DT)   // s=200 is in turn 1
  assert(u.cars[0].spin > 0)
})

test('side contact: slow is a sideswipe, fast is a crash', () => {
  const a = worldOf([50, -0.9, 60], [50, 0.9, 60]); a.cars[0].vx = 1; a.cars[1].vx = -1
  stepWorld(a, [GAS, GAS], DT)
  assert(a.events.some(e => e.kind === 'sideswipe') && a.cars.every(c => c.spin === 0 && c.damage > 0))
  const b = worldOf([50, -0.9, 60], [50, 0.9, 60]); b.cars[0].vx = 5; b.cars[1].vx = 0
  stepWorld(b, [GAS, GAS], DT)
  assert(b.cars[1].spin > 0 && b.cars[0].spin === 0)
})

test('passing close without touching is a near-miss for the passer', () => {
  const w = worldOf([50, 2.5, 60], [49.9, 0, 66]); const seen = []
  for (let i = 0; i < 60; i++) { stepWorld(w, [GAS, GAS], DT); seen.push(...w.events) }
  assert(seen.some(e => e.kind === 'nearMiss' && e.a === 1 && e.b === 0))
  assert(!seen.some(e => e.kind === 'sideswipe' || e.kind === 'crash'))
})

test('after a crash the car is controllable and back to 40% of top within 3 s', () => {
  const w = worldOf([50, 0, 60]); applyCrash(w.cars[0], t)
  const c = w.cars[0]
  assert(c.spin > 0 && c.v < 0.4 * TOP && c.damage >= 0.2)
  for (let i = 0; i < 3 / DT; i++) stepWorld(w, [GAS], DT)
  assert(c.spin === 0 && c.v >= 0.4 * TOP, `v=${c.v}`)
})

test('R3: a hard rear hit also slows and damages the hitter', () => {
  const w = worldOf([50, 0, 50], [50 - 5.1, 0, 58])
  stepWorld(w, [GAS, GAS], DT)
  assert(w.events.some(e => e.kind === 'crash'))
  assert(w.cars[1].v <= 50.5, `follower v=${w.cars[1].v}`)   // leader's pre-crash v (50 plus one tick of accel)
  assert(w.cars[1].damage >= 0.05)
})

test('R4: a spinning car rear-ended keeps its spin, no crash event', () => {
  const w = worldOf([50, 0, 50], [50 - 5.1, 0, 58])
  w.cars[0].spin = 0.5
  stepWorld(w, [GAS, GAS], DT)
  assert(!w.events.some(e => e.kind === 'crash'))
  assert(w.events.every(e => e.kind === 'sideswipe'))
  assert(w.cars[0].spin < 0.5 && w.cars[0].spin > 0.4)   // only decremented by the tick, not reset to 1.2
  assert(w.cars[0].damage === 0)
})

test('v is clamped before s moves: braking at a standstill keeps s in [0, length)', () => {
  const c = newCar(0, 0, 0, look)
  for (let i = 0; i < 120; i++) stepCar(c, { steer: 0, throttle: 0, brake: true }, t, DT, [])
  assert(c.s >= 0 && c.s < t.length && c.v === 0, `s=${c.s}`)
})

test('damage is capped at 1 on the wall', () => {
  const c = newCar(0, 50, 0, look); c.v = 60
  const ev = []
  for (let i = 0; i < 200 * 120; i++) stepCar(c, { steer: 1, throttle: 1, brake: false }, t, DT, ev)
  assert(c.onWall && c.damage <= 1 && c.damage > 0.99, `damage=${c.damage}`)
})

test('damage is capped at 1 from contact', () => {
  const w = worldOf([50, -0.9, 60], [50, 0.9, 60]); w.cars[0].damage = 0.99; w.cars[1].damage = 0.99
  w.cars[0].vx = 5
  stepWorld(w, [GAS, GAS], DT)
  assert(w.cars.every(c => c.damage <= 1))
})

const FLOOR = 0.4 * TOP
const run = (w, inputs, secs, seen = []) => { for (let i = 0; i < secs / DT; i++) { stepWorld(w, inputs, DT); seen.push(...w.events) } return seen }

test('a 2 s side squeeze costs one sideswipe, stays above the floor', () => {
  const w = worldOf([50, -0.9, 60], [50, 0.9, 60])
  const seen = run(w, [{ ...GAS, steer: 1 }, { ...GAS, steer: -1 }], 2)
  assert(seen.filter(e => e.kind === 'sideswipe').length <= 1)
  assert(w.cars.every(c => c.v >= FLOOR && c.damage <= 0.05 + 1e-9), w.cars.map(c => `${c.v}/${c.damage}`).join())
})

test('driving into a spinning car for 2 s stays above the floor with at most one event', () => {
  const w = worldOf([50, 0, 30], [50 - 5.1, 0, 66]); w.cars[0].spin = 5
  const seen = run(w, [GAS, GAS], 2)
  assert(seen.length <= 1)
  assert(w.cars[1].v >= FLOOR, `v=${w.cars[1].v}`)
})

test('contact edge re-arms after the cars separate', () => {
  const w = worldOf([50, -0.9, 60], [50, 0.9, 60])
  assert.equal(run(w, [GAS, GAS], 0.1).filter(e => e.kind === 'sideswipe').length, 1)
  w.cars[0].x = -3; w.cars[1].x = 3; run(w, [GAS, GAS], 0.1)
  w.cars[0].x = -0.9; w.cars[1].x = 0.9; w.cars[0].vx = w.cars[1].vx = 0
  assert.equal(run(w, [GAS, GAS], 0.05).filter(e => e.kind === 'sideswipe').length, 1)
})

test('applyCrash never raises speed: a slow car stays slow, a fast car drops to the crash speed', () => {
  const slow = newCar(0, 50, 0, look); slow.v = 5
  applyCrash(slow, t)
  assert.equal(slow.v, 5)
  assert(slow.spin > 0)
  const fast = newCar(1, 50, 0, look); fast.v = TOP
  applyCrash(fast, t)
  assert(fast.v < TOP && fast.v > 5)
})
