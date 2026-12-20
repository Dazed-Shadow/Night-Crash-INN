import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS, ITEM_MODES } from '../src/data/items.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { newCar } from '../src/sim/car.ts'
import { itemTarget, targetAhead } from '../src/sim/targeting.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'
import { buildTrack } from '../src/track/track.ts'

const track = buildTrack(TRACKS.find(t => t.id === 'daytona').track)
const coast = { steer: 0, throttle: 0, brake: false }
const fire = { ...coast, useItem: true }
const alt = { ...coast, altItem: true }
const both = { ...fire, altItem: true }

function setup(item, ...positions) {
  const cars = positions.map(([s, x = 0], id) =>
    Object.assign(newCar(id, track.wrap(s), x, { ...PLAYER_LOOK, driverId: '' }), { v: 60 }))
  const w = createWorld(track, cars, 93, {
    mode: 'brawl', heat: 0, driverId: 'jason-vance', chassisId: 'classic-stock', ranks: { 'twin-rack': 1 },
    patches: [], perks: [], items: ITEMS.map(i => i.id), mods: [], hull: 1, spare: false, pact: '', bossId: '', startPatches: 0,
  })
  w.mc.pickups.length = 0
  cars[0].mc.queue = [item]
  return w
}

function run(w, ticks, ...inputs) {
  const controls = w.cars.map(c => inputs[c.id] ?? coast)
  for (let n = 0; n < ticks; n++) stepWorld(w, controls, 1 / 120)
}

test('every item has short HUD actions and alternate-only presses leave primary-only items alone', () => {
  assert.deepEqual(Object.keys(ITEM_MODES).sort(), ITEMS.map(i => i.id).sort())
  for (const { id } of ITEMS) {
    const modes = ITEM_MODES[id]
    assert(modes.primary)
    for (const label of Object.values(modes)) assert(label.trim() && label.length <= 16)
    if (modes.alt) continue
    const w = setup(id, [100])
    run(w, 1, alt)
    assert.deepEqual(w.cars[0].mc.queue, [id])
  }
})

test('rear Pulse crosses the seam, skips invalid locks and uses the HUD target even with both buttons', () => {
  const w = setup('pulse', [5], [20], [-3, 2], [-9], [-15], [-21], [-28, 1.8], [-35])
  const [a, ahead, , ghost, immune, busy, rear] = w.cars
  ghost.mc.ghost = 1
  immune.pulseImmune = 1
  busy.pulseFrom = 1
  busy.incoming = 0.5
  assert.equal(itemTarget(w, a, 'pulse', false), ahead)
  assert.equal(targetAhead(w, a, false), ahead)
  assert.equal(itemTarget(w, a, 'pulse', true), rear)
  assert.equal(itemTarget(w, a, 'bomb', true), undefined)
  run(w, 1, both)
  assert.equal(rear.pulseFrom, a.id)
  assert.equal(rear.incoming, 0.75)
  assert.equal(ahead.pulseFrom, -1)
  assert.equal(a.mc.queue.length, 0)
})

test('rear Pulse still allows a dodge or last-tick Shield reflection', () => {
  for (const reflect of [true, false]) {
    const w = setup('pulse', [100], [80])
    const [a, b] = w.cars
    b.mc.queue = ['shield']
    run(w, 1, alt)
    if (!reflect) b.x = 4
    run(w, 89)
    run(w, 1, coast, reflect ? fire : coast)
    assert.equal(b.mc.hull, 100)
    assert(w.events.some(e => e.kind === (reflect ? 'block' : 'dodge')))
    assert.equal(a.pulseFrom, reflect ? b.id : -1)
  }
})

test('rear locks include both range limits and exclude cars just outside them', () => {
  for (const [item, min, max] of [['pulse', 6, 40], ['hook', 1, 24]]) {
    const w = setup(item, [100], [80])
    const [a, b] = w.cars
    for (const gap of [min - 0.1, min, max, max + 0.1]) {
      b.s = a.s - gap
      assert.equal(itemTarget(w, a, item, true), gap === min || gap === max ? b : undefined)
    }
  }
})

test('missed rear locks never fall back to front fire or retry until both triggers are released', () => {
  for (const item of ['pulse', 'hook']) {
    const w = setup(item, [100], [117])
    const [a, b] = w.cars
    a.mc.queue.push('bomb')
    run(w, 1, both)
    assert.deepEqual(a.mc.queue, [item, 'bomb'])
    b.s = 80
    run(w, 2, alt)
    assert.deepEqual(a.mc.queue, [item, 'bomb'])
    run(w, 1)
    run(w, 1, alt)
    run(w, 2, fire)
    assert.deepEqual(a.mc.queue, ['bomb'])
    run(w, 1)
    run(w, 1, { ...alt, cancelled: true })
    assert.deepEqual(a.mc.queue, ['bomb'])
    run(w, 1)
    run(w, 1, alt)
    assert.equal(a.mc.queue.length, 0)
  }
})

test('rear Hook cuts boost only within its narrower lock and respects simultaneous Shield', () => {
  for (const shield of [false, true]) {
    const w = setup('hook', [100], [138, 6], [90, 3.1], [76, 3])
    const [a, ahead, wide, rear] = w.cars
    rear.mc.queue = ['shield']
    rear.boost = rear.slingshot = 1
    rear.mc.burning = true
    rear.mc.tank = 1
    assert.equal(itemTarget(w, a, 'hook', false), ahead)
    assert.equal(targetAhead(w, a, true), ahead)
    assert.equal(itemTarget(w, a, 'hook', true), rear)
    run(w, 1, alt, coast, coast, { ...(shield ? fire : coast), boost: true })
    assert.equal(a.mc.queue.length, 0)
    assert.equal(a.v, 60)
    assert.equal(wide.v, 60)
    assert.equal(rear.guard, 0)
    assert.equal(rear.mc.hull, 100)
    assert.equal(rear.mc.burning, shield)
    assert.equal(rear.boost > 0, shield)
    assert.equal(rear.slingshot > 0, shield)
    assert.equal(rear.v, shield ? 60 : 60 * 0.88)
  }
})

test('alt Bomb drops the same armed mine as brake + fire without needing to brake', () => {
  for (const input of [alt, { ...fire, brake: true }]) {
    const w = setup('bomb', [2], [-38])
    run(w, 1, input)
    const [mine] = w.mc.pickups
    assert.equal(mine.s, track.wrap(-2))
    assert.equal(mine.vs, 0)
    assert.equal(mine.fuse, 0.55)
    run(w, 72)
    assert(w.cars[1].spin > 0)
  }
  const w = setup('bomb', [100], [122])
  run(w, 1, fire)
  assert(w.mc.pickups[0].vs > w.cars[0].v)
  run(w, 66)
  assert(w.cars[1].spin > 0)
})

test('swapping into alt Bomb preserves Short Fuse and all three Jack Lantern mines', () => {
  const w = setup('shield', [100])
  const a = w.cars[0]
  a.mc.queue.push('bomb')
  a.mc.soul = 'jack-lantern'
  a.mc.loadout.mods = ['short-fuse']
  run(w, 1, { ...alt, swap: true })
  assert.deepEqual(a.mc.queue, ['shield'])
  assert.deepEqual(w.mc.pickups.map(p => p.x).sort((a, b) => a - b), [-4, 0, 4])
  assert(w.mc.pickups.every(p => p.s === 96 && p.vs === 0 && p.fuse === 0.55 * 0.75))
})

test('wide Spikes trade trail depth for three separate lanes and stay inside the walls', () => {
  const w = setup('spikes', [100], [82, -3.6], [82], [82, 3.6])
  run(w, 1, alt)
  assert.deepEqual(w.mc.pickups.map(p => p.s), [92, 92, 92])
  run(w, 20)
  assert.deepEqual(w.cars.map(c => c.mc.hull), [100, 88, 88, 88])
  for (const x of [-13, 9]) {
    const edge = setup('spikes', [100, x])
    run(edge, 1, alt)
    assert.equal(new Set(edge.mc.pickups.map(p => p.x)).size, 3)
    assert(edge.mc.pickups.every(p => p.x >= -13 && p.x <= 9))
  }
  const trail = setup('spikes', [100])
  run(trail, 1, fire)
  assert.deepEqual(trail.mc.pickups.map(p => p.s), [96, 91, 86])
})
