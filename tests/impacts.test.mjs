import test from 'node:test'
import assert from 'node:assert/strict'
import { newCar } from '../src/sim/car.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'
import { buildTrack } from '../src/track/track.ts'
import { TOUR } from '../src/track/tour.ts'

const track = buildTrack(TOUR.find(t => t.id === 'daytona').track)
const coast = { steer: 0, throttle: 0, brake: false }
const dash = { ...coast, steer: 1, shunt: true }
const close = (x, y) => assert(Math.abs(x - y) < 1e-7, `${x} != ${y}`)

function grid(...positions) {
  const cars = positions.map(([s, x, v = 60, chassisId = 'classic-stock'], id) =>
    Object.assign(newCar(id, s, x, { chassisId, driverId: '' }), { v }))
  const w = createWorld(track, cars, 93, { ...cars[0].mc.loadout, chassisId: cars[0].look.chassisId })
  w.mc.pickups.length = 0
  return w
}

function resolve(w) {
  w.events.length = 0
  w.contacts.resolve(w.cars, track, w.events, w)
}

function drive(w, ticks, ...controls) {
  const inputs = w.cars.map(c => controls[c.id] ?? coast)
  const events = []
  for (let i = 0; i < ticks; i++) {
    stepWorld(w, inputs, 1 / 120)
    events.push(...w.events)
  }
  return events
}

test('rear bump transfers momentum by mass and opens a gap across the lap seam', () => {
  for (const chassis of ['hearse-bruiser', 'phantom-coupe']) {
    const w = grid([track.length - 5, 0, 64, chassis], [0.1, 0])
    const [a, b] = w.cars
    const mass = a.mc.stats.mass
    resolve(w)
    close(mass * a.v + b.v, mass * 64 + 60)
    assert(b.v > a.v && a.v > 60)
    assert.equal(b.v - 60 > 64 - a.v, mass > 1)
    assert.equal(w.events[0].kind, 'bumpDraft')
    assert(track.length + b.s - a.s >= 5.2)
  }
})

test('side impact has visible recoil, carries lateral momentum and preserves passing speed', () => {
  const w = grid([100, 0, 70, 'hearse-bruiser'], [101, 1.9, 55])
  const [a, b] = w.cars
  a.vx = 2
  resolve(w)
  assert(a.vx < -0.25 && b.vx > 2)
  close(a.mc.stats.mass * a.vx + b.vx, 2 * a.mc.stats.mass)
  assert(a.v - b.v >= 14 && !b.spin)
  drive(w, 12)
  assert(b.x - a.x > 2.2)
})

test('a boosted rear corner brush slides past without a PIT, rear shove or re-hit', () => {
  const w = grid([100, 0, 72], [105.21, 1.93])
  const [a, b] = w.cars
  a.boost = 1
  a.vx = 2
  const events = drive(w, 70)
  assert(a.s > b.s && a.v - b.v > 10)
  assert.equal(events.filter(e => e.kind === 'sideswipe').length, 1)
  assert(!events.some(e => ['takedown', 'bumpDraft', 'clean'].includes(e.kind)))
  assert.equal(b.mc.hull, b.mc.maxHull)
})

test('boost with almost no closing speed is still a bump draft', () => {
  const w = grid([100, 0, 60.3], [105.19, 1])
  w.cars[0].boost = 1
  assert(drive(w, 2).some(e => e.kind === 'bumpDraft'))
  assert.equal(w.cars[1].spin, 0)
})

test('a shielded rear-quarter target holds its line and the boosted attacker falls back', () => {
  const w = grid([100, 0], [105.2, 1])
  const [a, b] = w.cars
  b.mc.queue = ['shield']
  const use = { ...coast, useItem: true }
  const events = drive(w, 30, use, use)
  assert.equal(events.filter(e => e.kind === 'block').length, 1)
  assert(a.v < b.v && b.s - a.s > 5.2)
  close(b.v, 60)
  assert.equal(b.mc.hull, 100)
  assert.equal(a.mc.takedowns, 0)
})

test('continued opposite steering cannot farm side hits or squeeze through a rival', () => {
  const w = grid([100, 0], [100, 2.04])
  const [a, b] = w.cars
  a.vx = 2
  const controls = [{ ...coast, steer: 1 }, { ...coast, steer: -1 }]
  const events = []
  for (let i = 0; i < 180; i++) {
    stepWorld(w, controls, 1 / 120)
    events.push(...w.events)
    assert(b.x - a.x >= 2)
  }
  assert.equal(events.filter(e => e.kind === 'sideswipe').length, 1)
  assert.equal(a.mc.scrap, 2)
  assert(b.mc.hull > 98 && b.mc.hull < 100)
})

test('sustained pressure removes only closing velocity and pays for one hit until clear', () => {
  const w = grid([100, 0], [100, 1.99])
  const [a, b] = w.cars
  a.vx = 2
  resolve(w)
  const hull = b.mc.hull, scrap = a.mc.scrap
  assert(hull < 100 && scrap > 0)
  for (let i = 0; i < 120; i++) {
    b.x = a.x + (i % 2 ? 1.98 : 2.09)
    a.vx = 3
    b.vx = 1
    resolve(w)
    if (i % 2) { close(a.vx, 2); close(b.vx, 2) }
    assert.equal(w.events.length, 0)
    assert(b.x - a.x >= 2)
    close(b.mc.hull, hull)
    close(a.mc.scrap, scrap)
  }
  b.x = a.x + 3
  resolve(w)
  b.x = a.x + 1.98
  a.vx = 4
  resolve(w)
  assert(b.mc.hull < hull && a.mc.scrap > scrap)
})

test('stationary or opening contact at a rail neither spends a Shield nor arms a wall kill', () => {
  for (const vx of [0, -3]) {
    const w = grid([100, 7.2], [100, 9])
    const [a, b] = w.cars
    a.vx = vx
    b.onWall = true
    b.guard = 2
    resolve(w)
    assert.equal(w.events.length, 0)
    assert(b.x - a.x >= 2 && b.x <= 9)
    assert.equal(b.guard, 2)
    assert.equal(b.mc.wallWindow, 0)
    assert.equal(a.mc.takedowns, 0)
  }
})

test('three cars including a wide rig separate against either rail without damage', () => {
  for (const sign of [-1, 1]) {
    const edge = sign > 0 ? 9 : -9 - track.def.apronWidth
    const w = grid([100, edge - sign * 3.95], [100, edge - sign * 2, 60, 'grave-rig'], [100, edge])
    resolve(w)
    const [a, b, c] = w.cars
    assert(sign * (b.x - a.x) >= 2.225 && sign * (c.x - b.x) >= 2.225)
    assert(sign * (c.x - edge) <= 0)
    assert.equal(w.events.length, 0)
  }
})

test('a last-tick Shield repels the dash and leaves no delayed wall credit', () => {
  const w = grid([100, 6.9], [100, 8.91])
  const [a, b] = w.cars
  b.mc.queue = ['shield']
  const events = drive(w, 1, dash, { ...coast, useItem: true })
  assert.equal(events.filter(e => e.kind === 'block').length, 1)
  assert(a.vx < -1 && !a.mc.shunt && !b.guard)
  assert.equal(b.mc.wallWindow, 0)
  assert.equal(a.mc.scrap, 0)
  b.x = 9
  drive(w, 2)
  assert(!b.spin && !a.mc.takedowns)
})

test('recovering from an outward hit cancels wall credit before the timer expires', () => {
  const w = grid([100, 5.7], [100, 7.68])
  const [a, b] = w.cars
  a.vx = 2
  drive(w, 1)
  assert(b.mc.wallWindow > 0)
  drive(w, 20, coast, { ...coast, steer: -1 })
  assert(b.vx < 0 && !b.mc.wallWindow)
  b.x = 9
  b.vx = 2
  drive(w, 1)
  assert(b.onWall && !b.spin && !a.mc.takedowns)
})

test('matching counter-shunts repel both cars, and a new aimed dash can break a rub', () => {
  const w = grid([100, 0], [100, 2.01])
  drive(w, 1, dash, { ...dash, steer: -1 })
  const [a, b] = w.cars
  assert(a.vx < 0 && b.vx > 0)
  assert(w.cars.every(c => !c.spin && !c.mc.shunt && !c.mc.scrap && c.mc.hull === 100))
  const rub = grid([100, 0], [100, 1.99])
  drive(rub, 1)
  assert(drive(rub, 1, dash).some(e => e.text === 'SHUNT TAKEDOWN!'))
})
