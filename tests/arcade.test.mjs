import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { createRace } from '../src/race/race.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'
import { newCar } from '../src/sim/car.ts'
import { applyCrash } from '../src/sim/contact.ts'
import { gateS } from '../src/sim/arcade.ts'

const track = buildTrack(SHORT_TRACK)
const dt = 1 / 120
const coast = { throttle: 0, steer: 0, brake: false }
const use = { ...coast, useItem: true }
const brake = { ...coast, brake: true }
const gas = { ...coast, throttle: 1 }
const setup = (...specs) => createWorld(track, specs.map(([s, x, v = 60], id) =>
  Object.assign(newCar(id, s, x, PLAYER_LOOK), { v })), 37)
function run(w, ticks, ...inputs) {
  const events = []
  for (let i = 0; i < ticks; i++) {
    stepWorld(w, inputs, dt)
    events.push(...w.events)
  }
  return events.map(e => e.kind)
}

test('the grid carries Surge, every press consumes only one item, and a held input cannot spend a new one', () => {
  const w = setup([30, 0])
  const [c] = w.cars
  assert.equal(c.item, 'surge')
  assert.deepEqual(run(w, 3, use), ['surge'])
  assert.equal(c.item, null)
  assert(c.v > 64 && c.boost > 1)
  c.item = 'guard'
  assert.deepEqual(run(w, 2, use), [])
  run(w, 1, coast)
  assert.deepEqual(run(w, 1, use), ['guard'])
  assert.equal(c.guard, 3)
  run(w, 361, coast)
  assert.equal(c.guard, 0)
})

test('one seeded high gate per lap, independent for each driver and unable to replace a held item', () => {
  const cross = () => {
    const s = gateS(track) - 0.1
    assert.equal(gateS(track), track.length * 0.52)
    const w = setup([s, 1], [s, 5], [s, -3])
    for (const c of w.cars) c.item = null
    assert.deepEqual(run(w, 1, gas, gas, gas), ['pickup', 'pickup'])
    const items = w.cars.map(c => c.item)
    assert(items[0] && items[1] && items[2] === null)
    for (const c of w.cars) { c.s = s; c.item = null }
    assert.deepEqual(run(w, 1, gas, gas, gas), [])
    for (const c of w.cars) { c.s = s; c.lap++ }
    w.cars[0].item = 'guard'
    assert.deepEqual(run(w, 1, gas, gas, gas), ['pickup'])
    assert.equal(w.cars[0].item, 'guard')
    return items
  }
  assert.deepEqual(cross(), cross())
})

test('a corner release grants two distinct impulses, once per bend. Braking on a straight stays immediate', () => {
  for (const [ticks, impulse] of [[10, 0], [42, 2.5], [90, 5], [105, 0]]) {
    const w = setup([160, 0])
    const [c] = w.cars
    run(w, ticks, brake)
    const v = c.v
    const events = run(w, 1, coast)
    assert.equal(events.includes('kick'), !!impulse)
    assert(Math.abs((c.v - v) - impulse) < 0.02)
    assert.equal(c.charge, 0)
    if (impulse) {
      run(w, 60, brake)
      assert(!run(w, 1, coast).includes('kick'))
    }
  }
  const straight = setup([0, 0])
  run(straight, 60, brake)
  assert(Math.abs(straight.cars[0].v - 50) < 1e-8)
  assert.equal(straight.cars[0].charge, 0)
})

test('cancelling the brake or crashing never triggers a release boost', () => {
  for (const crash of [false, true]) {
    const w = setup([160, 0])
    const [c] = w.cars
    run(w, 80, brake)
    assert(c.charge > 0.8)
    if (crash) applyCrash(c, track)
    run(w, 1, { ...use, cancelled: !crash })
    assert.equal(c.charge, 0)
    assert.equal(c.boost, 0)
    assert.equal(c.item, 'surge')
  }
})

test('Pulse requires an aligned target, warns for 0.8 s, and supports both last-tick guard and lane dodge', () => {
  for (const mode of ['block', 'hit', 'dodge']) {
    const w = setup([5, 0], [22, 3])
    const [a, b] = w.cars
    a.item = 'pulse'
    b.item = 'guard'
    run(w, 1, use, coast)
    assert.equal(a.item, 'pulse')
    b.x = 0
    run(w, 1, coast, coast)
    assert.deepEqual(run(w, 1, use, coast), ['pulse'])
    assert.equal(a.item, null)
    assert.equal(b.incoming, 0.8)
    if (mode === 'dodge') b.x = 3
    run(w, 95, coast, coast)
    assert(b.incoming > 0)
    const events = run(w, 1, coast, mode === 'block' ? use : coast)
    assert(events.includes(mode))
    assert.equal(b.incoming, 0)
    assert.equal(b.guard, 0)
    assert.equal(b.v, mode === 'hit' ? 60 * 0.92 : 60)
    if (mode !== 'dodge') {
      a.item = 'pulse'
      run(w, 1, use, coast)
      assert.equal(a.item, 'pulse')
    }
  }
})

test('Pulse respects the start line, never exceeds the speed loss floor and never raises a slow car', () => {
  for (const v of [27, 20]) {
    const w = setup([track.length - 1, 0, v], [15, 0, v])
    const [a, b] = w.cars
    a.item = 'pulse'
    const events = run(w, 97, use, coast)
    assert(events.includes('hit'))
    assert.equal(b.v, Math.min(v, 0.4 * track.def.topSpeed))
  }
})

test('Guard stops one contact spin. Recovery prevents a second crash immediately after the spin', () => {
  for (const guarded of [false, true]) {
    const w = setup([40, 0, 40], [35, 0, 60])
    const [a] = w.cars
    if (guarded) a.item = 'guard'
    else {
      applyCrash(a, track)
      a.spin = 0
    }
    const events = run(w, 1, guarded ? use : gas, gas)
    assert.equal(a.spin, 0)
    assert.equal(a.guard, 0)
    assert(!events.includes('crash'))
    assert.equal(events.includes('block'), guarded)
  }
})

test('a clean near pass pays the passer only once per rival per lap', () => {
  const w = setup([50, 2.5, 60], [49.9, 0, 66])
  const [a, b] = w.cars
  assert(run(w, 5, gas, gas).includes('clean'))
  assert(b.boost > 0 && a.boost === 0)
  b.s = a.s - 0.1
  run(w, 1, gas, gas) // a passes b in the opposite direction
  assert(!run(w, 4, gas, gas).includes('clean'))
  b.s = a.s - 0.1
  b.lap++
  run(w, 1, gas, gas)
  assert(run(w, 4, gas, gas).includes('clean'))
})

test('outside lane, seeds 6 and 8: AI spends at most 3 consecutive seconds below 40% across full races', () => {
  for (const seed of [6, 8]) {
    const race = createRace({ seed, track: SHORT_TRACK, playerGrid: 12, playerLook: PLAYER_LOOK })
    const p = race.world.cars[race.playerId]
    const slow = new Uint16Array(race.world.cars.length)
    const used = new Set()
    let worst = 0
    for (let i = 0; i < 183 / dt && race.phase !== 'finished'; i++) {
      const steer = Math.max(-1, Math.min(1, (3 - p.x) * 0.8 - p.vx * 0.1))
      race.step(dt, { ...gas, steer })
      if (!race.world.time) continue
      for (const c of race.world.cars) if (c !== p) {
        slow[c.id] = c.v < 0.4 * SHORT_TRACK.topSpeed ? slow[c.id] + 1 : 0
        worst = Math.max(worst, slow[c.id])
      }
      for (const e of race.world.events) if (e.a !== p.id) used.add(e.kind)
    }
    assert.equal(race.phase, 'finished')
    assert(worst <= 360, `seed ${seed}: ${worst} slow ticks`)
    assert(used.has('surge') && used.has('pickup'))
  }
})
