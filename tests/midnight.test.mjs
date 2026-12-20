import test from 'node:test'
import assert from 'node:assert/strict'
import { makeRng } from '../src/core/rng.ts'
import { ITEMS } from '../src/data/items.ts'
import { CHASSIS } from '../src/data/chassis.ts'
import { DRIVERS } from '../src/data/drivers.ts'
import { MODS, bloodHeat } from '../src/data/modulators.ts'
import { LEGENDS } from '../src/data/patches.ts'
import { schedule, EVENTS, TWISTS } from '../src/meta/brawl.ts'
import { createRace, skillGoal } from '../src/race/race.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { aiInput } from '../src/sim/ai.ts'
import { newCar, effectiveTop } from '../src/sim/car.ts'
import { drawItem } from '../src/sim/arsenal.ts'
import { addPart, addPatch } from '../src/sim/patches.ts'
import { patchDelta, refreshStats, resolveCarStats } from '../src/sim/modulators.ts'
import { hit, wreck } from '../src/sim/takedown.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'
import { buildTrack } from '../src/track/track.ts'
import { TOUR } from '../src/track/tour.ts'

const dt = 1 / 120
const coast = { steer: 0, throttle: 0, brake: false }
const use = { ...coast, useItem: true }
const brake = { ...coast, brake: true }
const gas = { ...coast, throttle: 1 }
const base = {
  mode: 'brawl', heat: 0, driverId: 'jason-vance', chassisId: 'classic-stock', ranks: {}, perks: [], mods: [],
  patches: [], items: ITEMS.map(i => i.id), hull: 1, spare: false, pact: '', bossId: 'count-apex', startPatches: 0,
}
const circuit = { mode: 'circuit', heat: 1 }
const venue = id => TOUR.find(t => t.id === id).track
function world(options = {}, positions = [[100, 0]], id = 'daytona') {
  const cars = positions.map(([s, x, v = 60], i) => Object.assign(newCar(i, s, x, { ...PLAYER_LOOK, driverId: '' }), { v }))
  const w = createWorld(buildTrack(venue(id)), cars, 93, { ...base, ...options })
  w.mc.pickups.length = 0
  return w
}
function run(w, ticks = 1, ...inputs) {
  const events = []
  const all = w.cars.map(c => inputs[c.id] ?? coast)
  for (let tick = 0; tick < ticks; tick++) {
    stepWorld(w, all, dt)
    events.push(...w.events)
  }
  return events
}
function race(opts = {}, seed = 17, track = venue('bristol')) {
  const r = createRace({ seed, track, config: { ...base, ...opts }, playerGrid: 12, playerLook: PLAYER_LOOK })
  r.phase = 'green'
  return r
}
function close(a, b) { assert(Math.abs(a - b) < 1e-7, a + ' != ' + b) }

test('registries, diminishing returns, mode filtering and power ceilings', () => {
  assert.equal(DRIVERS.length, 8)
  assert.equal(CHASSIS.length, 6)
  assert.equal(ITEMS.length, 10)
  assert.equal(MODS.filter(m => m.modes.includes('brawl')).length, 7)
  assert.equal(bloodHeat(MODS.map(m => m.id), 'circuit'), 12)
  close(patchDelta(7, 0.025), 0.15 + 0.025 / 1.12)
  assert.equal(patchDelta(100, 1), patchDelta(12, 1))
  const track = venue('talladega')
  for (const body of CHASSIS) for (const l of LEGENDS) {
    const build = { ...base, chassisId: body.id, ranks: { 'redline-block': 5 }, perks: ['redline-greed', 'fast-lane'] }
    const stats = resolveCarStats(track, build, { parts: 3, legend: l.id }, Array(6).fill(12))
    close(stats.topSpeed, track.topSpeed * 1.42)
    close(stats.burst, track.topSpeed * 1.55)
    assert(stats.steer <= 14.5 && stats.damage > 0 && stats.grip > 0)
  }
})

test('Pure Arcade strips ranks, preserves chassis, passives and unlocks, and leaves save input untouched', () => {
  const opts = { chassisId: 'hearse-bruiser', ranks: { 'twin-rack': 1, 'reinforced-cage': 4, 'starter-tank': 3 },
    perks: ['double-rack'], startPatches: 3 }
  const loaded = world(opts).cars[0].mc
  close(loaded.maxHull, 224)
  assert.equal(loaded.stats.slots, 2)
  assert.equal(loaded.tank, 2)
  assert.equal(loaded.patches.reduce((a,b) => a+b), 3)
  const pure = world({ ...opts, perks: [], garageLoaded: false }).cars[0].mc
  close(pure.maxHull, 140)
  close(pure.stats.shunt, 1.35 * 1.2)
  assert.equal(pure.stats.slots, 1)
  assert.deepEqual(pure.patches, [0,0,0,0,0,0])
  assert.equal(pure.loadout.items.length, 10)
  assert.equal(opts.ranks['twin-rack'], 1)
})

test('hybrid controls give a zero-brake tap, dash cooldown, charge kick and bounded tank burn', () => {
  const w = world(), c = w.cars[0]
  run(w, 20, brake)
  close(c.v, 60)
  run(w, 1, { ...coast, steer: 1 })
  close(c.mc.shunt, 0.22)
  close(c.mc.shuntCooldown, 1.2)
  const before = c.x
  run(w, 12)
  assert(c.x > before + 0.53)
  run(w, 1, { ...coast, steer: -1, shunt: true })
  assert(c.mc.direction === 1)
  const t = world({}, [[venue('daytona').segments[0].length+90, 3]]), a = t.cars[0]
  run(t, 90, brake)
  const v = a.v
  run(t)
  close(a.v - v, 5)
  close(a.mc.tank, 0.24)
  assert.equal(a.mc.kicks, 1)
  assert.equal(a.boost, 0.5)
  c.mc.tank = 1
  run(w, 120, { ...gas, boost: true })
  close(c.mc.tank, 0.62)
  assert(c.mc.burning && c.boost > 0)
  assert(effectiveTop(c,w.track) <= 1.55 * w.track.def.topSpeed)
})

test('side shunt causes a credited chain, nemesis revenge and a capped refill', () => {
  const w = world({}, [[100,0],[100,2.01],[95,2.1]])
  const [a,b,c] = w.cars
  a.mc.nemesis = b.id
  const ev = run(w, 1, { ...coast, shunt: true, steer: 1 })
  assert(b.spin > 0 && c.spin > 0)
  assert.equal(a.mc.takedowns, 2)
  assert.equal(a.mc.bigOne, 2)
  assert.equal(a.mc.nemesis, -1)
  assert(ev.some(e => e.text === 'REVENGE TAKEDOWN!'))
  assert(ev.some(e => e.text === 'THE BIG ONE ×2'))
  assert.equal(a.mc.tank, 3)
  run(w, 300)
  assert(!b.spin && b.mc.ghost > 1.9)
  assert(!b.mc.eliminated)
  run(w, 241)
  for (const rival of [b,c]) wreck(w, rival, a, 'SHUNT')
  assert.equal(a.mc.cap, 4)
  assert.equal(a.mc.tank, 4)
})

test('Scrap Collector pays per takedown, including chained KOs, only with loaded ranks', () => {
  for (const garageLoaded of [true, false]) {
    const w = world({ garageLoaded, ranks: { 'scrap-collector': 3 } }, [[100,0],[100,2.01],[95,2.1]])
    run(w, 1, { ...coast, shunt: true, steer: 1 })
    const m = w.cars[0].mc
    assert.equal(m.takedowns, 2)
    close(m.scrap, 2 + 2 * (25 + (garageLoaded ? 15 : 0)))
  }
})

test('Count Apex and Vampiric Wreck heal their advertised share of max Hull, counting base repair once', () => {
  for (const [driverId, perks, repair] of [
    ['jason-vance', [], 0.05], ['count-apex', [], 0.10],
    ['jason-vance', ['vampiric-wreck'], 0.15], ['count-apex', ['vampiric-wreck'], 0.20],
  ]) {
    const w = world({ ...circuit, hull:0.5, chassisId:'hearse-bruiser', driverId, perks }, [[100,0],[140,0]])
    const [c, rival] = w.cars
    wreck(w, rival, c, 'SHUNT')
    close(c.mc.hull, (0.5 + repair) * c.mc.maxHull)
  }
})

test('Overloaded Rack powers free Chain Reaction Nitro and Bumper Trap oil like held items', () => {
  const w = world({ ...circuit, perks:['overloaded-rack','chain-reaction','bumper-trap'] }, [[100,0],[100,2.01],[95,2.1]])
  const [c] = w.cars
  run(w, 1, { ...coast, shunt:true, steer:1 })
  assert.equal(c.mc.bigOne, 2)
  close(c.boost, 1.5 * 1.2)
  hit(w, c, 1)
  const oil = w.mc.pickups.find(p => p.kind === 'oil')
  close(oil.ttl, 18 * 1.2)
  close(oil.power, 1.2)
  assert.deepEqual(c.mc.queue, ['nitro'])
})

test('low speed squeeze into the wall credits the hitter only inside the Wall Slam window', () => {
  const w = world({}, [[100,6.88],[100,8.86]])
  w.cars[0].vx = 1
  const events = run(w, 10)
  assert(events.some(e => e.text === 'WALL SLAM TAKEDOWN!'))
  const x = world({}, [[100,0],[100,1.99]])
  x.cars[0].vx = 0.8
  run(x, 130)
  x.cars[1].x = 9
  run(x)
  assert.equal(x.cars[0].mc.takedowns, 0)
})

test('a non-wreck rear bump cannot drag a faster car through the 38% safety floor', () => {
  const w = world({}, [[100,0,33],[105.2,0,25]])
  assert(run(w).some(e => e.kind === 'bumpDraft'))
  close(w.cars[0].v, 0.38 * w.track.def.topSpeed)
})

test('Wall Whisperer charges near the outer wall on a straight without earning a Darlington turn', () => {
  const w = world({ ...circuit, perks:['wall-whisperer'] }, [[100,6.6]], 'darlington')
  run(w, 120)
  close(w.cars[0].mc.tank, 0.07)
  assert.equal(w.cars[0].mc.stripe, 0)
})

test('Hull Break soul steals all four archetypes and all named powers, active until the next break', () => {
  const roles = [['brawler','iron-juggernaut'], ['drafter','phantom-slipstream'], ['scavenger','grave-magnet'], ['assassin','cursed-overclock']]
  for (const [role, soul] of [...roles, ...DRIVERS.map(d => ['drafter', d.id])]) {
    const w = world({ ...circuit, hull: 0.1 }, [[100,0],[95,1]])
    const [a,b] = w.cars
    b.mc.personality = role
    if (DRIVERS.some(d => d.id === soul)) b.mc.loadout.driverId = soul
    a.mc.queue = []
    wreck(w, a, undefined, 'TEST')
    close(a.mc.aftertouch, 1.8)
    assert(a.mc.breakdown)
    run(w, 1, { ...coast, steer: 1 })
    assert.equal(a.mc.soul, soul)
    assert.equal(a.mc.aftertouchKOs, 1)
    close(a.mc.hull, 25)
    close(a.mc.ghost, 2.5)
    close(a.v, w.track.def.topSpeed * 0.8)
    if (soul === 'cursed-overclock') assert.equal(a.mc.queue[0], 'nitro')
    run(w, 301)
    assert.equal(a.mc.soul, soul)
    hit(w, a, 999)
    assert(!a.mc.soul && a.mc.breakdown)
  }
})

test('normal wreck, Brawl timeout, Circuit spare and permanent wreck-out have separate recoveries', () => {
  for (const options of [{}, circuit, { ...circuit, spare: true }]) {
    const w = world(options), c = w.cars[0]
    c.mc.cap = 3
    wreck(w, c, undefined, 'TEST')
    close(c.mc.aftertouch, 1.2)
    close(c.mc.hull, 70)
    assert.equal(c.mc.cap, 2)
    run(w, 390)
    hit(w, c, 500)
    run(w, 216)
    if (options.spare) {
      assert.equal(c.mc.loadout.spare, false)
      close(c.mc.hull, 35)
    } else if (options.mode) assert(c.mc.eliminated)
    else {
      close(c.mc.respawn, 1.5)
      run(w, 180)
      close(c.mc.hull, 100)
      assert.equal(c.mc.cap, 1)
    }
  }
})

test('patch scatter moves, expires, heals, spills a part and locks a completed legend', () => {
  const w = world({ hull: 0.45, pact: 'cursed-cargo' })
  const [c] = w.cars
  const hp = c.mc.hull
  addPatch(w, c, 4)
  close(c.mc.hull, hp + 15)
  addPart(w, c, true)
  wreck(w, c, undefined, 'TEST')
  assert.equal(c.mc.parts, 1)
  const p = w.mc.pickups.find(p => p.kind === 'part')
  assert.equal(w.mc.pickups.filter(p => p.kind === 'patch').length, 6)
  const start = p.s
  run(w, 49)
  assert(p.s > start && p.age > 0.4)
  const end = p.s
  run(w, 12)
  assert.equal(p.s,end)
  run(w, 14 * 120)
  assert.equal(w.mc.pickups.length, 0)
  addPart(w, c, false)
  addPart(w, c, true)
  assert(c.mc.stats.hellcat || c.mc.stats.dragoon)
  hit(w, c, 999)
  assert.equal(c.mc.parts, 3)
  assert(!w.mc.pickups.some(p => p.kind === 'part'))
})

test('draw pool respects position, Blood Draft, locked items and one press per FIFO action', () => {
  for (const position of [1,10,11]) {
    const c = world({ pact: 'blood-draft' }).cars[0]
    const rng = makeRng(16)
    const drawn = new Set(Array.from({ length: 500 }, () => drawItem(c, position, rng)))
    assert(!drawn.has('shield'))
    assert.equal(drawn.has('thunder'), position >= 11)
    c.mc.loadout.items = []
    for (let i=0; i<100; i++) {
      const id = drawItem(c, position, rng)
      assert(ITEMS.slice(0,6).some(d => d.id === id))
    }
  }
  const w = world({ ranks: { 'twin-rack': 1 } }), c = w.cars[0]
  c.mc.queue = ['nitro','shield']
  run(w, 1, { ...use, swap: true })
  close(c.guard,3.5)
  run(w, 5, use)
  assert.deepEqual(c.mc.queue,['nitro'])
  run(w)
  run(w, 1, use)
  assert.equal(c.mc.queue.length, 0)
  close(c.v,66)
  close(c.boost,1.5)
})

test('Pulse warns, hits, misses a lane change, and can be reflected with a last-tick Shield', () => {
  for (const outcome of ['hit','dodge','block']) {
    const w = world({}, [[100,0],[122,0]])
    const [a,b] = w.cars
    a.mc.queue = ['pulse']
    b.mc.queue = ['shield']
    run(w,1,use)
    close(b.incoming,0.75)
    if (outcome === 'dodge') b.x = 4
    run(w,89)
    assert(b.incoming > 0)
    const ev = run(w,1,coast,outcome === 'block' ? use : coast)
    assert(ev.some(e => e.kind === outcome))
    close(b.mc.hull,outcome === 'hit' ? 85 : 100)
    if (outcome === 'block') {
      assert(a.incoming > 0)
      run(w,90)
      close(a.mc.hull,85)
      assert.equal(a.mc.nemesis,1)
    }
  }
})

test('Oil, Spikes, rear Bomb and Grave Rig counters, plus forward Bomb interception', () => {
  for (const item of ['oil','spikes','bomb']) for (const rig of [true,false]) {
    const w = world({ chassisId: rig ? 'grave-rig' : 'classic-stock' }, [[60,0],[100,0]])
    const [target,from] = w.cars
    from.mc.queue = [item]
    run(w,1,coast,{ ...use,brake:true })
    if (item === 'spikes') assert.equal(w.mc.pickups.length,3)
    run(w,72)
    if (rig && item !== 'bomb') close(target.mc.hull,100)
    else if (item === 'spikes') assert(target.mc.hull <= 88 && !target.boost)
    else assert(target.spin && from.mc.takedowns === 1)
  }
  const w = world({mods:['short-fuse']}, [[100,0],[122,0]])
  w.cars[0].mc.queue = ['bomb']
  run(w,1,use)
  close(w.mc.pickups[0].fuse,0.55 * 0.75)
  run(w,50)
  assert(w.cars[1].spin > 0)
})

test('Hook pulls, Magnet vacuums, Scythe reaches sideways, Thunder only strikes the top seven', () => {
  const hook = world({}, [[100,0],[130,2]])
  hook.cars[0].mc.queue = ['hook']
  run(hook,1,use)
  close(hook.cars[0].v,68)
  assert(hook.cars[1].vx > 5)
  const magnet = world()
  magnet.mc.pickups.push({ kind: 'patch', x: 5, s: 112, age: 1, index: 2 })
  magnet.cars[0].mc.queue = ['magnet']
  run(magnet,1,use)
  assert.equal(magnet.cars[0].mc.patches[2],1)
  const scythe = world({}, [[100,0],[100,3.5]])
  scythe.cars[0].mc.queue = ['scythe']
  run(scythe,1,use)
  assert(scythe.cars[1].spin)
  const thunder = world({}, Array.from({length:11},(_,i)=>[30 + i * 30,0]))
  thunder.cars[0].mc.queue = ['thunder']
  run(thunder,119,use)
  close(thunder.cars[10].v,60)
  run(thunder)
  assert.equal(thunder.cars[0].mc.tank,2)
  assert.equal(thunder.cars.filter(c => c.v < 59).length,7)
})

test('Hellcat wins a sideswipe against Scythe in either grid order and still respects a Shield', () => {
  for (const id of [0, 1]) {
    const w = world({}, [[100,0],[100,1.99]])
    const master = w.cars[id], attacker = w.cars[1-id]
    master.mc.legend = 'the-hellcat-hearse'
    for (let i = 0; i < 3; i++) addPart(w, master, true)
    attacker.mc.queue = ['scythe']
    attacker.guard = 3.5
    run(w, 1, ...w.cars.map(c => c === attacker ? use : coast))
    assert.equal(attacker.guard, 0)
    assert(!master.spin && !attacker.spin)
    attacker.x = -6
    run(w)
    attacker.x = master.x + 1.99
    run(w)
    assert(!master.spin && attacker.spin > 0)
    assert.equal(master.mc.takedowns, 1)
  }
})

test('Scythe uses item power for both reach and Hull damage', () => {
  const w = world({ ...circuit, perks:['overloaded-rack'] }, [[100,0],[100,4]])
  const [a,b] = w.cars
  a.mc.queue = ['scythe']
  run(w, 1, use)
  assert(b.spin > 0)
  close(b.mc.hull, 64)
})

test('an Assassin saves Hook for a priority target within actual Hook range, independent of draft lane', () => {
  const w = world({}, [[135,0],[100,0],[111,5]])
  const [player, assassin, decoy] = w.cars
  assassin.mc.personality = 'assassin'
  assassin.mc.queue = ['hook']
  w.time = 5
  const rng = makeRng(7)
  assert.equal(aiInput(assassin, w, rng, 1).useItem, false)
  decoy.s = 155
  w.mc.leader = decoy.id
  assert.equal(aiInput(assassin, w, rng, 1).useItem, false)
  player.mc.cap = 4
  const attack = aiInput(assassin, w, rng, 1)
  assert.equal(attack.useItem, true)
  run(w, 1, coast, attack)
  close(player.mc.hull, 90)
  assert.equal(player.mc.nemesis, assassin.id)
})

test('Stitch can use his Tier 2 signature when driving as the Feature boss', () => {
  const r = race({ ...circuit, heat:5, bossId:'stitch-rev' }, 17, venue('daytona'))
  const w = r.world, boss = w.cars[w.mc.boss]
  Object.assign(boss, { lap:0, s:w.track.def.segments[0].length + 90, v:65 })
  for (let i = 0; i < 100; i++) r.step(dt, gas)
  assert.equal(boss.mc.kicks, 1)
  close(boss.mc.tank, 0.24 * boss.mc.stats.fill)
})

test('seven track quirks affect the sim and track goals are attainable', () => {
  const d = world({}, [[100,0],[114,0]])
  run(d,60)
  close(d.cars[0].draft, 0.54)
  close(d.cars[0].mc.tank, 0.054)
  const vegas = race({driverId:'jack-lantern'},7,venue('vegas')).world
  const roulette = vegas.mc.pickups.filter(p => p.kind === 'gate')
  assert.equal(roulette.length,4)
  assert.equal(roulette.filter(p => p.risk).length,2)
  const jack = vegas.cars[vegas.mc.player]
  Object.assign(jack,{lap:0,s:roulette[0].s-0.1,x:roulette[0].x,v:60})
  stepWorld(vegas,vegas.cars.map(()=>coast),dt)
  assert.equal(jack.mc.patchCount,2)
  for (const id of ['daytona','talladega']) {
    const w = world({}, [[50,0],[100,0],[101,2.6]], id)
    wreck(w,w.cars[1],w.cars[0],'TEST')
    run(w)
    assert.equal(w.cars[2].spin > 0,id === 'talladega')
  }
  const night = world({}, [[1,0]],'charlotte')
  const leader = night.cars[0], start = leader.mc.stats.topSpeed
  leader.s = night.track.length - 0.01
  run(night)
  assert(leader.mc.stats.topSpeed > start && leader.mc.stats.scrap > 1)
  assert(night.mc.pickups.filter(p=>p.kind==='patch').length > 8)
  const indy = world({}, [[1,0]],'indy')
  indy.cars[0].s = indy.track.length - 0.01
  run(indy,1,use)
  close(indy.cars[0].mc.tank,0.25)
  assert(skillGoal('indy',indy.cars[0]))
  const stripe = world({}, [[venue('darlington').segments[0].length+16,6.6]],'darlington')
  for (let i=0;i<600;i++) {
    stripe.cars[0].x = 6.6
    run(stripe)
  }
  assert(skillGoal('darlington',stripe.cars[0]))
  close(stripe.cars[0].mc.tank,0.7)
  const bowl = world({}, [[100,0],[100,1.99]],'bristol')
  run(bowl,1,{ ...coast,shunt:true,steer:1 })
  assert.equal(bowl.cars[0].mc.scrap,54)
})

test('pacts, modifiers and perks change the grid and driving rules', () => {
  assert.equal(race({ ...circuit, pact: 'bounty-crown' }).playerId,0)
  assert.equal(race({ ...circuit, pact: 'bounty-crown', mods: ['no-mercy-grid'] }).playerId,15)
  assert(race({ ...circuit, pact: 'blackout-night' }).world.mc.fog)
  assert(race({ mods: ['blood-moon-fog'] }).world.mc.fog)
  const glass = world({ ...circuit, pact: 'glass-chassis' })
  wreck(glass,glass.cars[0],undefined,'TEST')
  close(glass.cars[0].mc.hull,45)
  assert.equal(glass.cars[0].mc.loadout.pact,'')
  const mercy = world({ ...circuit, pact: 'no-mercy' }, [[100,0],[100,1.99]])
  run(mercy,1,{ ...coast,shunt:true,steer:1 })
  assert(mercy.cars[1].mc.hunting)
  assert.equal(mercy.cars[0].mc.scrap,52)
  const dead = world({ ...circuit, pact:'dead-mans-throttle' })
  run(dead,120,brake)
  close(dead.cars[0].v,60)
  const explosive = world({ mods:['explosive-walls'] },[[100,9]])
  run(explosive)
  close(explosive.cars[0].mc.hull,88)
  const cursed = world({ mods:['cursed-draft'] }, [[100,0],[100,3]])
  cursed.cars[0].mc.tank = 1
  run(cursed,60)
  close(cursed.cars[0].mc.tank,0.94)
  const perks = world({ perks:['quick-hands','thick-skin','phantom-draft','overloaded-rack','fast-lane','full-tank'] })
  const s = perks.cars[0].mc.stats
  close(s.startTank,0.25)
  close(s.cooldown,0.96)
  close(s.damage,0.9)
  close(s.itemPower,1.2)
  close(s.topSpeed,1.03 * 84)
  assert.equal(s.draftRange,40)
})

test('auto ignition, Overdrive, Count drafting, Stitch sparks and both locked rides have real effects', () => {
  const w = world({ autoBoost:true, driverId:'baron-phantom', ranks:{'overdrive-valve':2} },[[100,0],[100,4]])
  const [a,b] = w.cars
  a.mc.tank = a.mc.cap = 4
  run(w)
  assert(a.mc.overdrive && a.mc.burning && a.mc.phase > 2 && b.vx > 9)
  const count = world({ driverId:'count-apex' },[[100,0],[120,0]])
  run(count,60)
  assert(count.cars[1].v < 60 && count.cars[0].mc.tank > 0.06)
  const corner=venue('daytona').segments[0].length+90
  const stitch = world({driverId:'stitch-rev'},[[corner,2],[corner,-3]])
  run(stitch,73,brake)
  run(stitch)
  assert(stitch.cars[1].vx < -5)
  for (const [i,l] of LEGENDS.entries()) {
    const x = world({},[[100,0],[100,1.99]])
    const master = x.cars[0]
    master.mc.legend = l.id
    master.mc.parts = 3
    refreshStats(master,x.track)
    run(x)
    if (i === 0) {
      assert.equal(master.mc.takedowns,1)
      assert.equal(wreck(x,master,x.cars[1],'OIL'),false)
    } else assert(master.draftBonus > 0 && !master.mc.stats.wallDrag && !master.mc.stats.apronDrag)
  }
})

function seedFor(key, value) {
  for (let seed=0;seed<300;seed++) if (schedule(seed,base)[key] === value) return seed
  throw Error('Unreachable schedule ' + value)
}
function cross(r, laps, id = 0) {
  Object.assign(r.world.cars[id], { lap:laps-1, s:r.world.track.length-0.1, v:60 })
  r.step(dt,gas)
}
test('a bump over the white flag triggers Final Girl on the crossing tick', () => {
  const w = world({ ...circuit, driverId:'carrie-clutch' }, [[0,0],[0,0,61]])
  for (const c of w.cars) {
    c.lap = w.track.def.laps - 2
    c.s = w.track.length - 0.52 - 5.05 * c.id
  }
  const c = w.cars[0]
  run(w)
  assert.equal(c.lap, w.track.def.laps - 1)
  assert(c.mc.finalLap)
  close(c.guard, 3.5)
  close(c.mc.stats.topSpeed, w.track.def.topSpeed * 1.1)
})

test('a Brawl regroup cannot erase Last Chance or skip the missed-revive tank reset', () => {
  const r = race({ hull:0.1 }, seedFor('twist','Drag Shootout'), venue('daytona'))
  const w = r.world, c = w.cars[r.playerId]
  Object.assign(c, { s:500, lap:2, x:0, v:60 })
  c.mc.cap = c.mc.tank = 4
  wreck(w, c, undefined, 'TEST')
  cross(r, 3)
  assert(c.mc.aftertouch > 0 && !w.mc.regroup)
  for (let i = 1; i < 396; i++) r.step(dt, coast)
  close(w.mc.regroup, 2)
  assert.equal(c.mc.cap, 1)
  assert.equal(c.mc.tank, 0)
  assert.equal(c.mc.hull, c.mc.maxHull)
})

test('each mid-race event starts at half distance and every twist regroups all 16 in two seconds', () => {
  for (const event of EVENTS) {
    const r = race({},seedFor('event',event),venue('daytona'))
    cross(r,2)
    assert.equal(r.world.mc.event,event)
    if (event === 'Bounty Hunter') assert.equal(r.world.mc.bounty,0)
    if (event === 'Drive-In Fog') assert(r.world.mc.fog)
    if (event === 'Patch Rain') {
      for (let i=0;i<1200;i++) r.step(dt,gas)
      assert.equal(r.world.mc.rain,18)
    }
  }
  for (const twist of TWISTS) {
    const r = race({driverId:'carrie-clutch',patches:[1,2,3,4,5,6]},seedFor('twist',twist),venue('daytona'))
    const w = r.world, c = w.cars[r.playerId]
    cross(r,3)
    assert.equal(w.mc.twist,twist)
    close(w.mc.regroup,2)
    for (let i=0;i<240;i++) r.step(dt,gas)
    assert.equal(w.mc.regroup,0)
    assert(w.cars.every(a => a.mc.finalLap))
    assert(c.guard > 0)
    assert.deepEqual(c.mc.patches,[1,2,3,4,5,6])
    assert.equal(r.standings().length,16)
    if (twist === 'Drag Shootout') assert(w.mc.pickups.filter(p=>p.kind==='gate').length > 10)
    if (twist === 'Boss Ambush') assert(w.mc.boss === r.standings()[0] && w.cars[w.mc.boss].guard > 0)
    if (twist === 'Elimination Lap') {
      w.mc.twistTime = 8 - dt
      r.step(dt,gas)
      assert.equal(w.cars.filter(x=>x.mc.eliminated).length,3)
    }
    if (twist === 'Takedown Derby') {
      w.mc.twistTime = 35 - dt
      c.mc.takedowns += 4
      r.step(dt,gas)
      assert.equal(r.phase,'finished')
      assert.equal(r.summary().position,1)
    }
  }
})

test('Circuit has 16 cars at every heat, crypts start at Heat 3, Swarm adds bosses and Overtime adds one lap', () => {
  let pace = 0
  for (let heat=1;heat<=5;heat++) {
    const r = race({ ...circuit,heat })
    const w = r.world
    assert.equal(w.cars.length,16)
    assert(w.mc.pace > pace)
    pace = w.mc.pace
    assert.equal(w.mc.pickups.some(p => p.kind === 'crypt'),heat >= 3)
    assert.equal(w.mc.bosses.length,heat === 5 ? 1 : 0)
  }
  const r = race({ ...circuit,mods:MODS.map(m=>m.id) },17,{ ...venue('daytona'), laps:2 })
  assert.equal(r.world.mc.bosses.length,2)
  assert.equal(r.world.track.def.laps,3)
  const expanded = race({ ...circuit,mods:['midnight-overtime'] },17,{ ...venue('daytona'),laps:3 })
  assert.equal(expanded.world.track.def.laps,3)
  cross(r,2)
  assert(r.world.mc.twist)
})

test('Feature boss has 300 Hull, Fury, permanent KO and a separate finish-line win path', () => {
  const r = race({ ...circuit, heat:5 })
  const w = r.world, boss = w.cars[w.mc.boss]
  assert.equal(boss.mc.maxHull,300)
  assert.equal(boss.look.driverId,'count-apex')
  hit(w,boss,150,w.cars[r.playerId])
  assert(boss.mc.fury)
  hit(w,boss,150,w.cars[r.playerId])
  r.step(dt,gas)
  assert(boss.mc.eliminated && r.summary().bossWin && r.summary().completed)
  for (const win of [true,false]) {
    const r = race({ ...circuit, heat:5 })
    cross(r,r.world.track.def.laps,win ? r.playerId : r.world.mc.boss)
    assert.equal(r.phase,'finished')
    assert.equal(r.summary().bossWin,win)
  }
})

test('a third car taking the flag does not decide the Feature before the boss duel', () => {
  for (const win of [true, false]) {
    const r = race({ ...circuit, heat:5 }, 17, venue('daytona'))
    const w = r.world, laps = w.track.def.laps
    const boss = w.mc.boss
    cross(r, laps, 1)
    assert.equal(r.phase, 'green')
    w.cars[1].x = 7
    cross(r, laps, win ? r.playerId : boss)
    assert.equal(r.phase, 'finished')
    assert.equal(r.summary().bossWin, win)
    assert.equal(r.standings()[0], 1)
  }
})

test('Takedown Derby keeps scoring until 35 seconds even on a fast lap', () => {
  const r = race({}, seedFor('twist','Takedown Derby'))
  const w = r.world, laps = w.track.def.laps
  cross(r, laps - 1)
  for (let i = 0; i < 240; i++) r.step(dt, gas)
  w.mc.twistTime = 34
  cross(r, laps)
  assert.equal(r.phase, 'green')
  w.cars[r.playerId].mc.takedowns += 4
  for (let i = 0; i < 119; i++) r.step(dt, gas)
  assert.equal(r.phase, 'finished')
  assert.equal(r.summary().position, 1)
})

test('full configured 120 Hz replay is deterministic and remains bounded through the checkered flag', () => {
  const play = () => {
    const r = race({ autoBoost:true, ranks:{'starter-tank':3,'twin-rack':1} },seedFor('twist','Drag Shootout'))
    const w = r.world, c = w.cars[r.playerId]
    const events = []
    for (let i=0;i<180*120 && r.phase !== 'finished';i++) {
      r.step(dt,{...gas, steer:Math.max(-1,Math.min(1,(-3-c.x)*0.8-c.vx*0.1)),useItem:i%40===0,shunt:i%200===0})
      for (const e of w.events) events.push([i,e.kind,e.a,e.b])
      for (const a of w.cars) {
        assert(a.s >= 0 && a.s < w.track.length && Math.abs(a.vx) <= 14.5)
        assert(a.v <= w.track.def.topSpeed * 1.55 && a.v >= 0)
        assert(a.mc.hull >= 0 && a.mc.hull <= a.mc.maxHull)
        assert(a.mc.tank >= 0 && a.mc.tank <= a.mc.cap && a.mc.cap <= 4)
      }
    }
    assert.equal(r.phase,'finished')
    assert(r.summary().completed && w.mc.twist)
    assert(events.some(e=>e[1]==='takedown') && events.some(e=>e[1]==='patch'))
    return { result:r.summary(), order:r.standings(), events, cars:w.cars, loot:w.mc.pickups }
  }
  assert.deepEqual(play(),play())
})

test('Shield protects against the same extended Scythe until cars separate', () => {
  const w = world({}, [[100,0],[100,3.2]])
  const [a,b] = w.cars
  a.mc.queue = ['shield']
  b.mc.queue = ['scythe']
  const events = run(w,60,use,use)
  assert.equal(events.filter(e=>e.kind==='block').length,1)
  assert.equal(a.mc.hull,100)
  assert.equal(a.guard,0)
  b.x = 6
  run(w)
  b.x = 3
  run(w)
  assert(a.spin > 0)
})

test('a fatal Circuit hit at the flag resolves before classification and never mutates the supplied run', () => {
  for (const spare of [false,true]) {
    const source = { ...base, ...circuit, spare, hull:0.2, pact:'glass-chassis', patches:[3,1,0,0,0,0] }
    const before = structuredClone(source)
    const r = createRace({ config:source, seed:42, playerLook:PLAYER_LOOK, track:{...venue('daytona'),laps:2},playerGrid:12 })
    const w = r.world, c = w.cars[r.playerId]
    c.lap = 1
    c.s = w.track.length * 0.5
    c.x = -5
    r.phase = 'green'
    wreck(w,c,undefined,'TEST')
    cross(r,2)
    assert.equal(r.phase,'green')
    for (let i=0;i<216 && r.phase==='green';i++) r.step(dt,coast)
    const result = r.summary()
    assert.equal(r.phase,'finished')
    assert.equal(result.completed,spare)
    assert.equal(result.pact,'')
    assert.equal(result.spare,false)
    close(result.hull,spare ? 0.35 : 0)
    result.patches[0] = 12
    assert.notEqual(r.summary().patches[0],12)
    assert.deepEqual(source,before)
  }
})

test('a clean pass grants the kick and tank once, and a boosted rear-quarter hit scores a PIT', () => {
  const clean = world({},[[99.9,0,65],[100,2.5,60]])
  run(clean,3)
  assert.equal(clean.cars[0].mc.clean,1)
  close(clean.cars[0].mc.tank,0.15)
  close(clean.cars[0].v,66.5)
  const pit = world({},[[100,0,60],[105.2,1,60]])
  const ev = run(pit,2,use)
  assert(ev.some(e => e.text === 'BOOST PIT TAKEDOWN!'))
})

test('a Brawl ambush takedown banks the boss reward even if the rival recovers and crosses first', () => {
  const r = race({},seedFor('twist','Boss Ambush'),venue('daytona'))
  const w = r.world
  cross(r,3)
  for (let i=0;i<240;i++) r.step(dt,gas)
  const boss = w.cars[w.mc.boss]
  boss.guard = 0
  wreck(w,boss,w.cars[r.playerId],'SHUNT')
  assert(!boss.mc.eliminated)
  cross(r,4,boss.id)
  assert.equal(r.phase,'finished')
  assert(r.summary().bossWin && r.summary().position > 1)
})
