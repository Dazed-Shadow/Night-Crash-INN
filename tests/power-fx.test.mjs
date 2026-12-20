import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS } from '../src/data/items.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { newCar } from '../src/sim/car.ts'
import { createWorld } from '../src/sim/world.ts'
import { itemsBeforeDrive, pickupsAfterDrive, pulse } from '../src/sim/arsenal.ts'
import { wreck } from '../src/sim/takedown.ts'
import { buildTrack } from '../src/track/track.ts'
import { itemGlyph, shapes } from '../src/render/powerArt.ts'

const track = buildTrack(TRACKS[0].track)
const dt = 1 / 120
const rest = { steer: 0, throttle: 0, brake: false }
function setup(id) {
  const cars = [23, 3, -17].map((s, index) =>
    Object.assign(newCar(index, track.wrap(s), 0, PLAYER_LOOK), { v: 60, lap: 0 }))
  const world = createWorld(track, cars, 12, {
    mode: 'brawl', heat: 0, driverId: 'jason-vance', chassisId: 'classic-stock', ranks: { 'twin-rack': 1 },
    patches: [], perks: [], items: ITEMS.map(i => i.id), mods: [], hull: 1, spare: false, pact: '', bossId: '', startPatches: 0,
  }, 1)
  world.mc.pickups.length = 0
  cars[1].mc.queue = id ? [id] : []
  return world
}
function shoot(w, action = { useItem: true }) {
  itemsBeforeDrive(w, [rest, { ...rest, ...action }, rest], dt)
  return w.events.filter(e => e.power?.phase === 'launch')
}

test('every pocket has a unique silhouette and exactly one successful primary launch', () => {
  assert.equal(new Set(Object.values(shapes)).size, ITEMS.length)
  for (const { id, color } of ITEMS) {
    assert(itemGlyph(id).includes(color) && itemGlyph(id).includes(shapes[id]))
    const w = setup(id)
    const events = shoot(w)
    assert.equal(events.length, 1, id)
    assert.equal(events[0].a, 1)
    assert.equal(events[0].power.id, id)
    assert.equal(events[0].power.source, 'pocket')
    assert.equal(w.cars[1].mc.queue.length, 0)
  }
})

test('rear locks across the seam, reflected shots and free pulses preserve their actual owners', () => {
  const w = setup('pulse')
  w.cars[1].mc.loadout.mods = ['short-fuse']
  const [launch] = shoot(w, { altItem: true })
  assert.deepEqual([launch.a, launch.b, launch.power.mode, launch.power.duration], [1, 2, 'rear', .5625])
  w.cars[2].incoming = 0
  w.cars[2].guard = 1
  w.events.length = 0
  const [reply] = shoot(w, {})
  assert.deepEqual([reply.a, reply.b, reply.power.mode, reply.power.source], [2, 1, 'front', 'reflect'])
  assert.deepEqual(w.events.map(e => e.power.phase), ['block', 'launch'])
  pulse(w, w.cars[1], w.cars[0])
  assert.equal(w.events.at(-1).power.source, 'free')
})

test('invalid input, failed locks, immunity and dodges do not report a hit', () => {
  const w = setup('hook')
  w.cars[2].mc.ghost = 2
  assert.deepEqual(shoot(w, { altItem: true }), [])
  assert.deepEqual(shoot(setup('nitro'), { altItem: true }), [])
  assert.deepEqual(shoot(setup('shield'), { useItem: true, cancelled: true }), [])
  const shot = setup('pulse')
  shoot(shot)
  shot.cars[0].incoming = 0
  shot.cars[0].x = 5
  shoot(shot, {})
  assert.deepEqual(shot.events.map(e => e.power.phase), ['launch', 'dodge'])
})

test('gate acquisition snapshots the correct slot, while full pockets and scrap never signal a gate', () => {
  const w = setup('hook')
  const gate = { kind: 'gate', s: 3, x: 1, index: 0, age: 0 }
  w.mc.pickups.push(gate)
  pickupsAfterDrive(w, dt)
  const event = w.events.find(e => e.a === 1 && e.power)
  assert.deepEqual(event.power, { phase: 'pickup', id: w.cars[1].mc.queue[1], slot: 1, at: { s: 3, x: 1 } })
  gate.index = 1
  gate.x = 2
  assert.equal(event.power.at.x, 1)
  w.events.length = 0
  w.mc.pickups.push({ kind: 'scrap', s: 3, x: 0, index: 0, age: 2 })
  pickupsAfterDrive(w, dt)
  assert(!w.events.some(e => e.a === 1 && e.power))
})

test('brake and alt mines, wide rows, and empty blasts remain distinct from confirmed hits', () => {
  for (const action of [{ altItem: true }, { useItem: true, brake: true }]) {
    const w = setup('bomb')
    const [event] = shoot(w, action)
    assert.equal(event.power.mode, 'rear')
    assert.deepEqual(event.power.drops, [{ s: track.wrap(-1), x: 0 }])
  }
  const row = setup('spikes')
  const [spikes] = shoot(row, { altItem: true })
  assert.equal(spikes.power.mode, 'wide')
  assert.deepEqual(spikes.power.drops.map(p => p.x), [0, -3.6, 3.6])
  const bomb = setup('bomb')
  shoot(bomb)
  pickupsAfterDrive(bomb, .55)
  assert.deepEqual(bomb.events.filter(e => e.power).map(e => e.power.phase), ['launch', 'detonate'])
})

test('traps report the actual victim and distinguish a shield, a wreck and a magnet collection', () => {
  for (const guard of [0, 1]) {
    const w = setup('oil')
    shoot(w)
    const target = w.cars[2]
    target.s = track.wrap(-1)
    target.guard = guard
    pickupsAfterDrive(w, dt)
    const event = w.events.find(e => e.power?.phase === (guard ? 'block' : 'hit'))
    assert.deepEqual([event.a, event.b, event.power.id], [2, 1, 'oil'])
  }
  const w = setup('magnet')
  shoot(w)
  w.mc.pickups.push({ kind: 'scrap', s: 10, x: 0, index: 0, age: 2 })
  pickupsAfterDrive(w, dt)
  const e = w.events.find(e => e.power?.phase === 'pull')
  assert.equal(e.a, 1)
  assert.deepEqual(e.power.at, { s: 10, x: 0 })
})

test('Thunder telegraphs before impact and resolves only eligible recipients', () => {
  const w = setup('thunder')
  w.cars[0].guard = 2
  shoot(w)
  for (let i = 0; i < 118; i++) shoot(w, {})
  assert.deepEqual(w.events.map(e => e.power.phase), ['launch'])
  shoot(w, {})
  assert.deepEqual(w.events.map(e => [e.power.phase, e.a, e.b]), [
    ['launch', 1, undefined], ['block', 0, 1], ['hit', 2, 1],
  ])
})

test('Scythe feedback identifies the victim and attacker independently of the bounty caption', () => {
  const w = setup('scythe')
  assert(wreck(w,w.cars[0],w.cars[1],'SCYTHE'))
  const e = w.events.find(e=>e.kind==='wreck')
  assert.deepEqual([e.a,e.b,e.power],[0,1,{phase:'hit',id:'scythe'}])
})

test('a rival Thunder launch marks a top-seven player as threatened even outside earshot', () => {
  const w = setup()
  w.cars[0].s = 200
  w.cars[0].mc.queue = ['thunder']
  itemsBeforeDrive(w, [{ ...rest, useItem:true }, rest, rest], dt)
  assert.equal(w.events.find(e=>e.power?.id==='thunder').threatensPlayer,true)
  const own=setup('thunder')
  assert.equal(shoot(own)[0].threatensPlayer,false)
})
