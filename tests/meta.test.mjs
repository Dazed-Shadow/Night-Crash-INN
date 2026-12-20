import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, loadSave, parseSave, exportSave, SAVE_KEY } from '../src/core/storage.ts'
import { BRANCHES, NODES } from '../src/data/chopshop.ts'
import { MODS, bloodHeat } from '../src/data/modulators.ts'
import { PACTS as pactRegistry, pactOffers } from '../src/data/pacts.ts'
import { PERKS, PACTS } from '../src/data/perks.ts'
import { grantCrypt, STUDIO_PARTS } from '../src/data/studio.ts'
import { purchase, grantUnlocks, buyUpgrade, upgradeInfo, salvage, encore, encoreProgress } from '../src/meta/economy.ts'
import { startRun, makeConfig, settle, serviceCost, serviceCar, draftPerk, choosePact, leavePit } from '../src/meta/run.ts'

const result = (overrides = {}) => ({
  position: 5, completed: true, bossWin: false, score: 340, scrap: 23, takedowns: 2,
  bigOne: 2, aftertouch: 1, clean: 3, kicks: 4, skill: false, hull: 0.45,
  patches: [1, 1, 2, 4, 0, 0], spare: false, pact: '', crypt: 0, ...overrides,
})
function finish(s, changes) {
  const r = s.activeRun
  return settle(s, 'circuit', r.trackId, result({ pact: r.pact, ...changes }))
}
function pit(s) {
  const r = s.activeRun
  if (r.pactChoices.length) assert(choosePact(s, 'steady-engine'))
  assert(draftPerk(s, r.perkChoices[0]))
  assert(leavePit(s))
}

test('five-heat Circuit reloads actual stored choices and loadout at each checkpoint, boss KO can win from last', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const mem = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => mem.get(key), setItem: (k, v) => mem.set(k, v),
  } })
  try {
    let s = defaultSave()
    s.chopShop['spare-tire'] = 1
    s.unlocks.heatKeyOwned = true
    s.heat = ['rival-swarm', 'feral-pack']
    startRun(s)
    assert(mem.has(SAVE_KEY))
    assert.deepEqual(loadSave(), s)
    assert.equal(new Set(s.activeRun.route).size, 5)
    assert.ok(['daytona', 'talladega'].includes(s.activeRun.trackId))
    assert.equal(makeConfig(s, 'circuit').spare, true)
    s.heat = []
    s.loadout.driverId = 'carrie-clutch'
    for (const [i, position] of [12, 9, 6, 4].entries()) {
      const amount = s.currencies.scrap
      const payout = finish(s, { position })
      assert(payout.qualified)
      assert.equal(s.currencies.scrap, amount + payout.scrap)
      assert.deepEqual(loadSave(), s)
      s = loadSave()
      const r = s.activeRun
      assert.equal(r.heat, i + 2)
      assert(r.inPit)
      assert.deepEqual(r.patches, [0, 1, 1, 2, 0, 0])
      assert.equal(r.spare, false)
      assert.equal(r.hull, 0.45)
      assert.equal(r.perkChoices.length, 3)
      assert.equal(r.pactChoices.length, i % 2 ? 0 : 3)
      assert.equal(leavePit(s), false)
      if (r.pactChoices.length) {
        assert(choosePact(s, 'steady-engine'))
        assert.deepEqual(loadSave(), s)
        assert(!choosePact(s, 'steady-engine'))
      }
      const choice = r.perkChoices[0]
      assert(draftPerk(s, choice))
      assert(!draftPerk(s, choice))
      assert.equal(loadSave().activeRun.perkChoices.length, 0)
      assert(leavePit(s))
      assert.deepEqual(loadSave(), s)
      const c = makeConfig(s, 'circuit')
      assert.equal(c.heat, i + 2)
      assert.equal(c.perks.length, i + 1)
      assert.equal(c.driverId, 'jason-vance')
      assert.deepEqual(c.mods, ['feral-pack', 'rival-swarm'])
      assert.equal(c.pact, 'steady-engine')
      c.patches[0] = 12
      assert.equal(r.patches[0], 0)
    }
    const win = finish(s, { position: 16, bossWin: true, crypt: 1 })
    assert(win.qualified)
    assert.equal(win.trophies, 2)
    assert.equal(s.activeRun, null)
    assert.equal(s.records.circuitsCleared, 1)
    assert.equal(s.unlocks.studioParts.length, 1)
    assert.equal(s.unlocks.heatMaxCleared, 3)
    assert(s.unlocks.drivers.includes('baron-phantom'))
    assert(s.unlocks.drivers.includes('sawtooth-bubba'))
    assert.deepEqual(loadSave(), s)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('cutoff misses, losing the Feature and wrecks settle once, insurance increases both salvaged currencies', () => {
  for (const [i, position] of [13, 10, 7, 5, 2].entries()) {
    const s = defaultSave()
    startRun(s)
    for (let j = 0; j < i; j++) { finish(s, { position: 1 }); pit(s) }
    const loss = finish(s, { position })
    assert(!loss.qualified)
    assert(loss.scrap > 0 && loss.screams > 0)
    assert.equal(s.activeRun, null)
    assert.equal(settle(s, 'circuit', 'vegas', result()).scrap, 0)
  }
  const wreck = rank => {
    const s = defaultSave()
    s.chopShop['salvage-insurance'] = rank
    startRun(s)
    const out = finish(s, { completed: false, hull: 0, position: 1 })
    assert.equal(s.activeRun, null)
    assert.equal(out.qualified, false)
    assert.deepEqual(s.records.trackBests, {})
    return out
  }
  const basic = wreck(0), insured = wreck(5)
  assert(insured.scrap > basic.scrap && insured.screams > basic.screams)
  const s = defaultSave()
  startRun(s)
  for (let i = 0; i < 4; i++) { finish(s, { position: 1 }); pit(s) }
  assert.equal(finish(s, { position: 2, bossWin: true }).trophies, 1)
})

test('winning the Derby on points without beating the boss does not clear the Feature', () => {
  const s = defaultSave()
  startRun(s)
  for (let i = 0; i < 4; i++) { finish(s, { position: 1 }); pit(s) }
  const result = finish(s, { position: 1, bossWin: false })
  assert.equal(result.qualified, false)
  assert.equal(result.trophies, 0)
  assert.match(result.message, /Boss escaped/)
  assert.equal(s.records.circuitsCleared, 0)
  assert.equal(s.activeRun, null)
})

test('repairs, packs, rerolls and twin rack persist across pit saves without duplicate offers', () => {
  const s = defaultSave()
  s.chopShop = { 'crew-speed': 2, 'pit-rerolls': 1, 'starting-bolts': 4, 'pact-broker': 1 }
  s.unlocks.heatKeyOwned = true
  s.heat = ['iron-pit']
  startRun(s)
  assert(!serviceCar(s, 'quick'))
  finish(s)
  const r = s.activeRun
  assert.equal(r.pactChoices.length, 4)
  assert.equal(serviceCost(s, 'quick'), 26)
  assert.equal(serviceCost(s, 'pack'), 12)
  assert(serviceCar(s, 'quick'))
  assert(Math.abs(r.hull - 0.85) < 0.001)
  const count = r.patches.reduce((a, b) => a + b)
  assert(serviceCar(s, 'pack'))
  assert.equal(r.patches.reduce((a, b) => a + b), count + 2)
  const prev = [...r.perkChoices], bolts = r.bolts
  assert(serviceCar(s, 'reroll'))
  assert.equal(r.bolts, bolts)
  assert(!prev.some(id => r.perkChoices.includes(id)))
  assert.equal(serviceCost(s, 'reroll'), 12)
  assert(!draftPerk(s, 'unknown'))
  r.perkChoices[0] = 'double-rack'
  s.currencies.scrap = 900
  assert(buyUpgrade(s, 'twin-rack'))
  assert.equal(r.perkChoices[0], 'overloaded-rack')
  assert.deepEqual(parseSave(exportSave(s)), s)
  const prestige = structuredClone(s)
  prestige.currencies.trophies = 5
  assert(encore(prestige))
  assert.equal(prestige.activeRun.perkChoices[0], 'double-rack')
  r.bolts = 1000
  assert(serviceCar(s, 'overhaul'))
  assert(!serviceCar(s, 'quick'))
  for (let i = 0; i < 40; i++) {
    assert(serviceCar(s, 'reroll'))
    assert(!r.perkChoices.includes('double-rack'))
    assert.equal(new Set(r.perkChoices).size, 3)
  }
  assert(draftPerk(s, r.perkChoices[0]))
  assert(!serviceCar(s, 'reroll'))
  r.bolts = 0
  assert(!serviceCar(s, 'pack'))
})

test('pact registry preserves the public import and all eight saved IDs', () => {
  assert.equal(PACTS, pactRegistry)
  assert.deepEqual(PACTS.map(p => p.id), [
    'glass-chassis', 'blood-draft', 'no-mercy', 'dead-mans-throttle',
    'cursed-cargo', 'blackout-night', 'bounty-crown', 'steady-engine',
  ])
})

test('Bounty Crown explains No Mercy Grid precedence only in affected runs', () => {
  const crown = mods => pactOffers(mods).find(p => p.id === 'bounty-crown')
  const hard = crown(['no-mercy-grid'])
  assert.match(hard.description, /P16/)
  assert.doesNotMatch(hard.description, /pole/)
  assert.equal(hard.payout, 1.4)
  assert.match(crown([]).description, /pole/)
})

test('the finish message counts only new Crypt parts when several crates are opened', () => {
  const s = defaultSave()
  const drops = STUDIO_PARTS.filter(p => p.route === 'crypt')
  grantCrypt(s, drops.length - 2)
  const race = () => settle(s, 'brawl', 'indy', result({ crypt: 3 }))
  const first = race()
  assert.equal(s.unlocks.studioParts.length, drops.length)
  assert.match(first.message, /\+1 more/)
  assert.doesNotMatch(race().message, /more/)
})

test('a Pit Road checkpoint can cross the 32-bit seed boundary without changing the next draw', () => {
  const s = defaultSave()
  startRun(s)
  s.activeRun.seed = 0xffffffff
  finish(s)
  const restored = parseSave(exportSave(s))
  assert(serviceCar(s, 'reroll'))
  assert(serviceCar(restored, 'reroll'))
  assert.deepEqual(restored.activeRun.perkChoices, s.activeRun.perkChoices)
  assert.deepEqual(restored.activeRun, s.activeRun)
})

test('Iron Pit doubles the actual discounted repair prices without raising pack or reroll costs', () => {
  for (let rank = 0; rank <= 3; rank++) {
    const s = defaultSave()
    s.chopShop['crew-speed'] = rank
    s.unlocks.heatKeyOwned = true
    startRun(s)
    finish(s)
    const services = ['quick', 'overhaul', 'pack', 'reroll']
    const prices = services.map(id => serviceCost(s, id))
    s.activeRun.mods.push('iron-pit')
    assert.deepEqual(services.map(id => serviceCost(s, id)), [prices[0] * 2, prices[1] * 2, ...prices.slice(2)])
  }
})

test('switching out of Blackout Night removes only its bonus card, keeping it retains all four', () => {
  const s = defaultSave()
  startRun(s)
  finish(s)
  s.activeRun.pactChoices.push('blackout-night')
  assert(choosePact(s, 'blackout-night'))
  pit(s)
  finish(s)
  pit(s)
  finish(s)
  const run = s.activeRun
  const cards = [...run.perkChoices]
  assert.equal(cards.length, 4)
  const keep = parseSave(exportSave(s))
  assert(choosePact(keep, 'blackout-night'))
  assert.deepEqual(keep.activeRun.perkChoices, cards)
  assert(choosePact(s, 'steady-engine'))
  assert.deepEqual(run.perkChoices, cards.slice(0, 3))
  assert(!draftPerk(s, cards[3]))
  assert.deepEqual(parseSave(exportSave(s)), s)
})

test('all eight pact choices carry into configuration and affect payouts, a shattered pact expires', () => {
  assert.equal(PACTS.length, 8)
  assert.equal(new Set(PERKS.map(p => p.id)).size, PERKS.length)
  assert(PERKS.length >= 24)
  const amounts = {}
  for (const pact of PACTS) {
    const s = defaultSave()
    startRun(s)
    finish(s)
    const r = s.activeRun
    assert(!choosePact(s, 'invented'))
    r.pactChoices = [pact.id]
    assert(choosePact(s, pact.id))
    assert.equal(r.perkChoices.length, pact.id === 'blackout-night' ? 4 : 3)
    pit(s)
    assert.equal(makeConfig(s, 'circuit').pact, pact.id)
    amounts[pact.id] = finish(s).scrap
    assert.equal(r.pact, pact.id)
    pit(s)
    finish(s, { position: 1, pact: pact.id === 'glass-chassis' ? '' : pact.id })
    if (pact.id === 'glass-chassis') assert.equal(r.pact, '')
    else assert(choosePact(s, pact.id))
  }
  assert(amounts['glass-chassis'] > amounts['blackout-night'])
  assert(amounts['steady-engine'] > amounts['cursed-cargo'])
  assert(amounts['no-mercy'] > amounts['cursed-cargo'])
})

test('Spare Tire pays once, broken Glass Chassis cannot return in the second pact draft', () => {
  const s = defaultSave()
  s.chopShop['spare-tire'] = 2
  startRun(s)
  finish(s, { spare: false })
  const r = s.activeRun
  assert.equal(r.bolts, 24 + 2 * 3 + 18)
  r.pactChoices = ['glass-chassis']
  assert(choosePact(s, 'glass-chassis'))
  pit(s)
  finish(s, { pact: '' })
  assert.equal(r.bolts, 2 * (24 + 2 * 3) + 18)
  assert.equal(r.glassBroken, true)
  assert.deepEqual(parseSave(exportSave(s)), s)
  pit(s)
  finish(s)
  assert(!r.pactChoices.includes('glass-chassis'))
})

test('Brawl records, progression and mode filtering stay independent of active Circuit', () => {
  const s = defaultSave()
  s.heat = MODS.map(m => m.id)
  assert.deepEqual(makeConfig(s, 'brawl').mods, [])
  s.unlocks.heatKeyOwned = true
  s.chopShop = { 'drafted-start': 3, 'redline-block': 5 }
  s.currencies.spectralStars = 1
  startRun(s)
  const circuit = makeConfig(s, 'circuit')
  assert.equal(circuit.mods.length, 10)
  assert.equal(bloodHeat(circuit.mods, 'circuit'), 12)
  const brawl = makeConfig(s, 'brawl')
  assert.equal(brawl.mods.length, 7)
  assert.equal(bloodHeat(brawl.mods, 'brawl'), 8)
  assert.equal(brawl.heat, 0)
  assert.equal(brawl.startPatches, 4)
  assert.equal(brawl.ranks['redline-block'], 5)
  s.settings.brawlRule = 'arcade'
  const pure = makeConfig(s, 'brawl')
  assert.deepEqual(pure.ranks, {})
  assert.equal(pure.startPatches, 0)
  assert.deepEqual(pure.items, brawl.items)
  const race = changes => settle(s, 'brawl', 'bristol', result(changes))
  race({ score: 501 })
  const best = s.records.trackBests.bristol
  assert.equal(best.stars, 1)
  assert.equal(s.unlocks.heatMaxCleared, 0)
  race({ skill: true })
  assert.equal(best.stars, 2)
  assert.equal(race({ position: 1 }).trophies, 1)
  assert.equal(race({ position: 1 }).trophies, 0)
  assert.equal(best.stars, 3)
  assert.equal(best.bestBrawlScore, 501)
  assert.equal(s.unlocks.heatMaxCleared, 8)
  assert(s.unlocks.drivers.includes('jack-lantern'))
  assert.deepEqual(makeConfig(s, 'circuit'), circuit)
})

test('progression, price routes and currency checks do not double charge', () => {
  const s = defaultSave()
  s.currencies.screams = 500
  assert(!purchase(s, 'driver', 'baron-phantom'))
  assert(!purchase(s, 'driver', 'missing'))
  assert(purchase(s, 'driver', 'count-apex'))
  assert(!purchase(s, 'driver', 'count-apex'))
  assert(purchase(s, 'chassis', 'rat-rod'))
  assert(!purchase(s, 'chassis', 'phantom-coupe'))
  assert.equal(s.currencies.screams, 0)
  s.records.turnBoosts = 25
  assert(purchase(s, 'driver', 'stitch-rev'))
  s.records.aftertouchKOs = 5
  grantUnlocks(s)
  grantUnlocks(s)
  assert.equal(s.unlocks.drivers.filter(id => id === 'pit-grim').length, 1)
  assert(!purchase(s, 'chassis', 'grave-rig'))
  s.currencies.trophies = 5
  assert(purchase(s, 'chassis', 'grave-rig'))
  assert.equal(s.currencies.trophies, 3)
  assert(encoreProgress(s).ready)
})

test('all five branches, rank and wallet caps, permanent key and arsenal survive Encore', () => {
  assert.equal(BRANCHES.length, 5)
  assert.equal(new Set(NODES.map(n => n.id)).size, 25)
  assert(NODES.reduce((n, node) => n + node.max, 0) >= 75)
  const s = defaultSave()
  assert(!encore(s))
  assert(!buyUpgrade(s, 'twin-rack'))
  assert(!buyUpgrade(s, 'heat-key'))
  Object.assign(s.currencies, { scrap: 50000, screams: 1000, trophies: 5 })
  for (const n of NODES) {
    for (let i = 0; i < n.max; i++) {
      const info = upgradeInfo(s, n)
      assert.equal(info.rank, i)
      const before = s.currencies[info.currency]
      assert(buyUpgrade(s, n.id))
      assert.equal(s.currencies[info.currency], before - info.cost)
    }
    assert(!buyUpgrade(s, n.id))
  }
  assert(s.unlocks.heatKeyOwned)
  assert.equal(s.unlocks.items.length, 10)
  s.unlocks.heatMaxCleared = 8
  s.unlocks.studioParts.push('reaper-hood')
  s.records.totalTakedowns = 40
  s.radioQueue = ['drive-in']
  const kept = structuredClone(s)
  assert(encore(s))
  assert(!encore(s))
  assert.deepEqual(s.chopShop, {})
  assert.deepEqual(s.currencies, { ...kept.currencies, scrap: 0, spectralStars: 1 })
  assert.deepEqual(s.radioQueue, kept.radioQueue)
  assert.deepEqual(s.unlocks.items, kept.unlocks.items)
  assert(s.unlocks.studioParts.includes('spectral-chrome'))
  assert(s.unlocks.studioParts.includes('reaper-hood'))
  assert.equal(s.unlocks.heatMaxCleared, 8)
  assert(s.unlocks.heatKeyOwned)
  assert.deepEqual(parseSave(exportSave(s)), s)
})

test('offline salvage initializes once, caps at 8h and respects crew, star and clock rollback', () => {
  const hour = 3600000, s = defaultSave()
  assert.equal(salvage(s, hour), 0)
  assert.equal(salvage(s, 2 * hour), 60)
  assert.equal(salvage(s, 2 * hour), 0)
  assert.equal(salvage(s, hour), 0)
  assert.equal(salvage(s, 12 * hour), 480)
  s.chopShop['night-shift-crew'] = 2
  s.currencies.spectralStars = 1
  assert.equal(salvage(s, 24 * hour), 1200)
  assert.equal(s.currencies.scrap, 250 + 60 + 480 + 1200)
})
