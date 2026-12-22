// Reproduce NCI-30 with synthetic profiles. No browser, local saves or race tuning.
import { createRace } from '../src/race/race.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { defaultSave } from '../src/core/storage.ts'
import { makeConfig, startRun, choosePact, draftPerk, leavePit, settle, serviceCar } from '../src/meta/run.ts'
import { CIRCUIT_LAPS } from '../src/meta/brawl.ts'

const dt = 1 / 120
function drive(venue, seed, line, config) {
  const track = { ...venue.track }
  if (config.mode === 'circuit') track.laps = CIRCUIT_LAPS[config.heat]
  const race = createRace({ playerGrid: 12, track, seed, config, playerLook: PLAYER_LOOK })
  const w = race.world, car = w.cars[race.playerId], m = car.mc
  // Hold the original non-risk gate targets, even during a Showdown.
  const gates = w.mc.pickups.filter(p => p.kind === 'gate' && !p.risk)
  let spins = 0, slow = 0, longest = 0, boosts = 0, boosting = false, launches = 0
  const splits = [], wrecks = []
  let lastWreck
  // Keep maxRevs at the original NCI-30 threshold for archived comparisons.
  // The NCI-31 engine now continues rising above 1.32 through 1.55.
  let ticks = 0, aboveBase = 0, maxRevs = 0, magnetTicks = 0, firstSweep = 0
  for (let i = 0; i < 460 * 120 && race.phase !== 'finished'; i++) {
    let x = line === 'high' ? 3 : -3
    if (line === 'rows') {
      // The same speed and boost line as the offline Circuit test in src/main.ts.
      const fraction = car.s / w.track.length
      const pair = fraction < .32 ? 0 : fraction < .9 ? 1 : 2
      x = ((3 - ((Math.max(0, car.lap) + pair) % 3)) % 3 - 1) * 4.6
    }
    if (line === 'seek') {
      let min = 155
      for (const gate of gates) {
        const d = w.track.wrap(gate.s - car.s)
        if (d < min) { x = gate.x; min = d }
      }
    }
    const neutral = line === 'straight' || (line === 'wreck' && m.aftertouch > 0)
    const steer = neutral ? 0 : Math.max(-1, Math.min(1, (x - car.x) * .8 - car.vx * .14))
    const tick = Math.round(w.time * 120) + 1
    const spinning = car.spin > 0, lap = car.lap, recoveries = m.aftertouchKOs
    race.step(dt, { steer, brake: false, throttle: 1, useItem: tick % 60 === 0,
      boost: tick % 360 < 100, transform: tick % 60 === 0 })
    if (race.phase === 'countdown') continue
    if (line === 'wreck') {
      if (w.events.some(e => e.a === car.id && e.kind === 'wreck')) {
        lastWreck = { tick: i, hitAfterTicks: null }
        wrecks.push(lastWreck)
      }
      if (m.aftertouchKOs > recoveries) lastWreck.hitAfterTicks = i - lastWreck.tick
    }
    ticks++
    if (car.v >= track.topSpeed) aboveBase++
    if (car.v >= 1.32 * track.topSpeed) maxRevs++
    if (m.magnet > 0) magnetTicks++
    if (w.time <= 5.5) firstSweep = m.patchCount
    if (!spinning && car.spin > 0) spins++
    if (!boosting && (car.boost > 0 || m.burning)) boosts++
    boosting = car.boost > 0 || m.burning
    slow = car.v < 5 && w.time > 3 && !w.mc.regroup ? slow + dt : 0
    longest = Math.max(longest, slow)
    for (const e of w.events) if (e.power?.phase === 'launch') launches++
    if (config.mode === 'circuit' && car.lap > lap && car.lap > 0) {
      const rivals = w.cars.filter(c => c !== car && !c.mc.eliminated)
      const distance = c => c.lap * w.track.length + c.s
      const gap = rivals.length ? distance(car) - Math.max(...rivals.map(distance)) : null
      splits.push({ lap: car.lap, gap, speedChips: m.patches[0], pickups: m.patchCount })
    }
  }
  if (race.phase !== 'finished') throw Error('Unfinished ' + venue.id + ' seed ' + seed)
  const result = race.summary()
  const { position, completed, skill, score } = result
  return { result: line === 'rows' ? result : undefined, id: venue.id, seed, line, perks: config.perks,
    wrecks: line === 'wreck' ? wrecks : undefined, gridItem: config.gridItem, firstSweep,
    magnetSeconds: magnetTicks * dt, aboveBase: aboveBase / ticks,
    maxRevs: maxRevs / ticks, time: w.time, spins, longest, gates: m.gates,
    boosts, skill, position, completed, score, launches, pickups: m.patchCount, shifts: m.form.uses, splits }
}

function record(row) {
  console.log(JSON.stringify(row))
}

const mode = process.argv[2]
if (mode === 'brawl') {
  for (const [index, venue] of TRACKS.entries()) {
    const save = defaultSave()
    save.stop = index
    save.settings.brawlRule = 'arcade'
    for (let seed = 1; seed <= 12; seed++) {
      for (const line of ['low', 'high', 'straight', 'seek']) {
        record(drive(venue, seed, line, makeConfig(save, mode)))
      }
    }
  }
} else if (mode === 'circuit') {
  const venue = TRACKS.find(t => t.id === 'charlotte')
  const base = makeConfig(defaultSave(), mode)
  // Isolate all eight combinations. The actual draft and previous heats are intentionally excluded.
  const cards = ['fast-lane', 'redline-greed', 'scavenger-magnet']
  for (let seed = 1; seed <= 24; seed++) {
    for (let mask = 0; mask < 8; mask++) {
      const perks = cards.filter((_, i) => mask & (1 << i))
      record(drive(venue, seed, 'low', { ...base, heat: 4, perks }))
    }
  }
  const presets = [
    ['fast-lane', 'redline-greed', 'slipstream-demon'],
    ['fast-lane', 'redline-greed', 'full-tank'],
    ['redline-greed', 'slipstream-demon', 'full-tank'],
    ['fast-lane', 'slipstream-demon', 'full-tank'],
  ]
  for (let seed = 1; seed <= 24; seed++) {
    for (const perks of presets) record(drive(venue, seed, 'low', { ...base, heat: 4, perks }))
  }
} else if (mode === 'pocket') {
  const venue = TRACKS.find(t => t.id === 'charlotte')
  const save = defaultSave()
  if (!save.unlocks.items.includes('magnet')) save.unlocks.items.push('magnet')
  const base = makeConfig(save, 'circuit')
  const speed = ['fast-lane', 'redline-greed']
  for (let seed = 1; seed <= 24; seed++) {
    for (const perks of [speed, [...speed, 'scavenger-magnet']]) {
      for (const gridItem of ['nitro', 'magnet']) {
        record(drive(venue, seed, 'low', { ...base, heat: 4, perks, gridItem }))
      }
    }
  }
} else if (mode === 'wreck') {
  for (const [index, venue] of TRACKS.entries()) {
    if (!['daytona', 'bristol'].includes(venue.id)) continue
    const save = defaultSave()
    save.stop = index
    save.settings.brawlRule = 'arcade'
    for (let seed = 1; seed <= 12; seed++) record(drive(venue, seed, 'wreck', makeConfig(save, 'brawl')))
  }
} else if (mode === 'run') {
  const priority = ['redline-greed', 'fast-lane', 'slipstream-demon', 'full-tank', 'phantom-draft',
    'burnout-overdrive', 'overclocked-crate']
  for (let prior = 0; prior < 16; prior++) {
    const save = defaultSave()
    save.records.totalRaces = prior  // vary the draw without loading a real profile
    startRun(save)
    while (save.activeRun) {
      const run = save.activeRun
      const config = makeConfig(save, 'circuit')
      const venue = TRACKS.find(t => t.id === run.trackId)
      const { result, ...row } = drive(venue, run.seed, 'rows', config)
      const { qualified } = settle(save, 'circuit', venue.id, result)
      record({ prior, heat: config.heat, carry: config.patches, ...row, qualified })
      if (!save.activeRun) break
      if (run.pactChoices.length && !choosePact(save, 'steady-engine')) throw Error('Pact unavailable')
      const card = priority.find(id => run.perkChoices.includes(id)) ?? run.perkChoices[0]
      if (!draftPerk(save, card)) throw Error('Invalid perk')
      if (run.hull < 1 && !serviceCar(save, 'overhaul')) serviceCar(save, 'quick')
      if (!leavePit(save)) throw Error('Pit blocked')
    }
  }
} else {
  throw Error('Usage: node scripts/gameplay-review.mjs brawl|circuit|run|pocket|wreck')
}
