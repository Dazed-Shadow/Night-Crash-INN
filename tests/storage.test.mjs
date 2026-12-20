import test from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultSave, loadSave, writeSave, parseSave, exportSave, LEGACY_KEY, SAVE_KEY,
} from '../src/core/storage.ts'
import { startRun } from '../src/meta/run.ts'

function store() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, raw) => values.set(key, raw) }
}

test('Cup Tour migrates only once, retaining legacy local and backup data', () => {
  const v1 = {
    schemaVersion: 1, driverName: '  Dad ', settings: { sound: false, camera: 'hood', steerMode: 'tilt' },
    xp: 817, stop: 4, races: 30, kicks: 11, bests: { short: 1, daytona: 3, indy: 9, bristol: 1, vegas: -2 },
    skills: ['daytona', 'daytona', 'vegas', 'indy'],
  }
  const mem = store(), notices = []
  mem.setItem(LEGACY_KEY, JSON.stringify(v1))
  const save = loadSave(mem, msg => notices.push(msg))
  assert.equal(save.driverName, 'Dad')
  assert.equal(save.stop, 4)
  assert.equal(save.settings.sound, false)
  assert.equal(save.settings.camera, 'hood')
  assert.equal(save.settings.steerMode, 'tilt')
  assert.equal(save.settings.autoBoost, false)
  assert.equal(save.records.xp, 817)
  assert.equal(save.records.totalRaces, 30)
  assert.equal(save.records.turnBoosts, 11)
  assert.equal(save.records.trackBests.daytona.stars, 3)
  assert.equal(save.records.trackBests.indy.stars, 2)
  assert.equal(save.records.trackBests.bristol.stars, 2)
  assert.equal(save.records.trackBests.short.bestPos, 1)
  assert.equal(save.records.trackBests.vegas, undefined)
  assert.equal(save.currencies.scrap, 1634)
  assert.equal(save.currencies.screams, 2)
  assert.equal(mem.getItem(LEGACY_KEY), JSON.stringify(v1))
  assert.deepEqual(JSON.parse(mem.getItem(SAVE_KEY)), save)
  assert.deepEqual(loadSave(mem, msg => notices.push(msg)), save)
  assert.equal(notices.length, 1)
  assert.deepEqual(parseSave(JSON.stringify({ game: LEGACY_KEY, save: v1 })), save)
  assert.equal(parseSave(JSON.stringify({ ...v1, xp: 2 })).currencies.scrap, 250)
})

test('v2 backups carry independent presets, studio ownership, audio queue and settings', () => {
  const save = defaultSave()
  Object.assign(save.settings, {
    autoThrottle: false, autoBoost: true, radioMode: 'hybrid', reducedMotion: true,
    musicVolume: 0, sfxVolume: 0.55, brawlRule: 'arcade',
  })
  save.unlocks.studioParts.push('chainsaw-plow')
  save.loadout.studio.nose = 'chainsaw-plow'
  save.loadout.presets[5].name = 'Finale'
  save.loadout.presets[5].studio.number = '07'
  save.loadout.activePreset = 5
  save.chopShop['pinata-smash'] = 3
  save.radioQueue = ['second', 'first']
  const raw = exportSave(save)
  assert.equal(JSON.parse(raw).game, SAVE_KEY)
  assert.deepEqual(parseSave(raw), save)
  assert.equal(defaultSave().loadout.presets.length, 6)
})

test('reject invalid envelopes, sanitize settings, records, ranks, assets and unsafe runs', () => {
  for (const bad of ['{', '[]', 'null', '1', '{}', '{"schemaVersion":2}', '{"schemaVersion":3,"driverName":"a"}',
    JSON.stringify({ game: 'another-game', save: defaultSave() }),
    JSON.stringify({ game: SAVE_KEY, save: { schemaVersion: 2, driverName: 'No data' } }),
    JSON.stringify({ game: LEGACY_KEY, save: defaultSave() })]) {
    assert.equal(parseSave(bad), null)
  }
  const data = defaultSave()
  Object.assign(data, {
    stop: 10, driverName: 'a'.repeat(18), heat: ['wild'], activeRun: { heat: 2, route: [] },
    settings: { sound: 0, brawlRule: 'x', sfxVolume: -5, musicVolume: 90 }, radioQueue: {},
    currencies: { scrap: -1, screams: 2.2 },
    unlocks: { drivers: [4, 'pit-grim', 'pit-grim', 'invented'], items: null },
    chopShop: { 'pinata-smash': 45, 'twin-rack': -1, junk: 10 },
    loadout: { driverId: 'baron-phantom', studio: { nose: 'chainsaw-plow', sponsor: {}, number: 'NaN' }, presets: [null] },
    records: { totalRaces: -3, trackBests: { vegas: { bestPos: 49 }, indy: { bestPos: 5, stars: 10 } } },
  })
  const s = parseSave(JSON.stringify(data))
  assert.equal(s.driverName.length, 16)
  assert.equal(s.activeRun, null)
  assert.equal(s.stop, 0)
  assert.equal(s.currencies.screams, 0)
  assert.equal(s.settings.sound, true)
  assert.equal(s.settings.sfxVolume, 0)
  assert.equal(s.settings.musicVolume, 1)
  assert.deepEqual(s.chopShop, { 'pinata-smash': 3 })
  assert.deepEqual(s.heat, [])
  assert.deepEqual(s.unlocks.drivers, ['jason-vance', 'carrie-clutch', 'pit-grim'])
  assert.equal(s.loadout.driverId, 'jason-vance')
  assert.deepEqual(s.loadout.studio, defaultSave().loadout.studio)
  assert.equal(s.records.trackBests.indy.stars, 3)
  assert.equal(s.records.trackBests.vegas, undefined)
})

test('restored Pit Road respects Twin Rack, shattered Glass Chassis and the one-per-stop draft limit', () => {
  for (const twin of [false, true]) {
    const s = defaultSave()
    if (twin) s.chopShop['twin-rack'] = 1
    startRun(s)
    const run = s.activeRun
    const rack = twin ? 'overloaded-rack' : 'double-rack'
    Object.assign(run, {
      heat: 4, trackId: run.route[3], inPit: true, glassBroken: true, pact: 'glass-chassis',
      pactChoices: ['glass-chassis', 'steady-engine'], perks: ['fast-lane', 'full-tank'],
      perkChoices: ['double-rack', 'overloaded-rack', 'arc-lightning', 'thick-skin', 'quick-hands'],
    })
    const restore = () => parseSave(exportSave(s)).activeRun
    const pending = restore()
    assert.equal(pending.pact, '')
    assert.deepEqual(pending.pactChoices, ['steady-engine'])
    assert.deepEqual(pending.perkChoices, [rack, 'arc-lightning', 'thick-skin'])
    run.perks = ['double-rack', 'overloaded-rack', 'fast-lane', 'full-tank']
    const drafted = restore()
    assert.deepEqual(drafted.perks, [rack, 'fast-lane', 'full-tank'])
    assert.deepEqual(drafted.perkChoices, [])
  }
})

test('recover permanent studio rewards before validating the active car and all saved presets', () => {
  const s = defaultSave()
  s.currencies.spectralStars = 1
  s.unlocks.claimedMilestones = ['chainsaw-plow', 'chainsaw-plow', 'spiked-bullbar', 'unknown']
  s.unlocks.studioParts = ['unknown', 'sawblade-rims']
  s.loadout.studio.finish = 'haunted-gold'
  for (const preset of s.loadout.presets) {
    Object.assign(preset.studio, { finish: 'spectral-chrome', nose: 'chainsaw-plow', rims: 'sawblade-rims' })
  }
  s.loadout.presets[0].studio.nose = 'spiked-bullbar'
  const restored = parseSave(exportSave(s))
  assert.deepEqual(restored.unlocks.claimedMilestones, ['chainsaw-plow'])
  assert.deepEqual(new Set(restored.unlocks.studioParts),
    new Set(['sawblade-rims', 'chainsaw-plow', 'spectral-chrome', 'haunted-gold']))
  assert.equal(restored.loadout.studio.finish, 'haunted-gold')
  assert.equal(restored.loadout.presets[0].studio.nose, 'stock-splitter')
  assert.deepEqual(restored.loadout.presets.slice(1), s.loadout.presets.slice(1))
  assert.deepEqual(parseSave(exportSave(restored)), restored)
})

test('browser read denial and quota failure keep a session snapshot, successful writes restore persistence', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const mem = store()
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('denied') } })
    const s = defaultSave()
    s.driverName = 'Session'
    assert.equal(writeSave(s), false)
    assert.deepEqual(loadSave(), s)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true, value: { getItem: mem.getItem, setItem() { throw Error('quota') } },
    })
    s.driverName = 'Session two'
    assert.equal(writeSave(s), false)
    assert.deepEqual(loadSave(), s)
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mem })
    assert.equal(writeSave(s), true)
    assert.deepEqual(loadSave(mem), s)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})
