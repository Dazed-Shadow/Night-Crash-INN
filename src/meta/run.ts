import { makeRng } from '../core/rng.ts'
import { writeSave, type ActiveCircuitRun, type SaveData } from '../core/storage.ts'
import { DRIVERS } from '../data/drivers.ts'
import { MODS, bloodHeat } from '../data/modulators.ts'
import { PACTS, perkChoiceCount } from '../data/pacts.ts'
import { PERKS, resolveRack } from '../data/perks.ts'
import { grantCrypt } from '../data/studio.ts'
import type { HeatResult, RaceConfig } from '../sim/types.ts'
import { grantUnlocks, starMultiplier } from './economy.ts'
import { raceEmbers } from './grounds.ts'
import { FORMS } from '../data/forms.ts'

type Mode = RaceConfig['mode']
export const CUTOFFS = [12, 9, 6, 4]
const zeroPatches = () => [0, 0, 0, 0, 0, 0]

function draw(pool: string[], count: number, random: () => number) {
  const cards = []
  while (pool.length && cards.length < count) {
    cards.push(...pool.splice(Math.floor(random() * pool.length), 1))
  }
  return cards
}

function selectedMods(save: SaveData, mode: Mode) {
  if (!save.unlocks.heatKeyOwned) return []
  return MODS.filter(m => m.modes.includes(mode) && save.heat.includes(m.id)).map(m => m.id)
}

export function startRun(save: SaveData): void {
  const { driverId, chassisId } = save.loadout
  const rng = makeRng(0x35df + save.records.totalRaces * 101 + save.records.circuitsCleared)
  const [opening, finale] = draw(['daytona', 'talladega'], 2, rng)
  const route = [opening, rng() < 0.5 ? 'vegas' : 'indy', rng() < 0.5 ? 'bristol' : 'darlington', 'charlotte', finale]
  const bosses = DRIVERS.filter(d => d.id !== driverId)
  save.activeRun = {
    heat: 1, trackId: opening, route, inPit: false, driverId, chassisId, mods: selectedMods(save, 'circuit'),
    bossId: bosses[Math.floor(rng() * bosses.length)].id, hull: 1, patches: zeroPatches(),
    spare: !!save.chopShop['spare-tire'], bolts: 15 * (save.chopShop['starting-bolts'] ?? 0),
    rerolls: save.chopShop['pit-rerolls'] ?? 0, perks: [], pact: '', perkChoices: [], pactChoices: [],
    takedowns: 0, glassBroken: false, seed: Math.floor(rng() * 0x100000000),
  }
  writeSave(save)
}

export function makeConfig(save: SaveData, mode: Mode): RaceConfig {
  const run = mode === 'circuit' ? save.activeRun : null
  const garageLoaded = mode === 'circuit' || save.settings.brawlRule === 'loaded'
  const ranks = garageLoaded ? { ...save.chopShop } : {}
  const driverId = run?.driverId ?? save.loadout.driverId
  const bosses = DRIVERS.filter(d => d.id !== driverId)
  return {
    mode, driverId, chassisId: run?.chassisId ?? save.loadout.chassisId, ranks, gridItem:save.settings.gridItem,
    cupClears:save.records.circuitsCleared,
    mods: run ? [...run.mods] : selectedMods(save, mode), heat: run?.heat ?? (mode === 'brawl' ? 0 : 1),
    perks: run ? [...run.perks] : [], pact: run?.pact ?? '', patches: run ? [...run.patches] : zeroPatches(),
    items: [...save.unlocks.items], hull: run?.hull ?? 1, spare: run?.spare ?? false,
    // Imported progression must never make the sim roll an unbounded number of starting patches.
    startPatches: garageLoaded ? Math.min(72, (ranks['drafted-start'] ?? 0) + save.currencies.spectralStars) : 0,
    bossId: run?.bossId ?? bosses[save.stop % bosses.length].id, garageLoaded, autoBoost: save.settings.autoBoost,
  }
}

function nextPitRng(run: ActiveCircuitRun) {
  const rng = makeRng(run.seed)
  run.seed = (run.seed + 1) >>> 0
  return rng
}

function dealPerks(save: SaveData, run: ActiveCircuitRun) {
  const twin = !!save.chopShop['twin-rack']
  const pool = PERKS.map(p => p.id).filter(id =>
    id === resolveRack(id, twin) && !run.perks.includes(id) && !run.perkChoices.includes(id))
  run.perkChoices = draw(pool, perkChoiceCount(run.pact), nextPitRng(run))
}

function enterPit(save: SaveData, run: ActiveCircuitRun, result: HeatResult) {
  run.inPit = true
  run.hull = result.hull
  if (run.spare && !result.spare && save.chopShop['spare-tire'] === 2) run.bolts += 18
  run.spare = result.spare
  if (run.pact === 'glass-chassis' && !result.pact) run.glassBroken = true
  run.pact = result.pact
  // Split odd stacks across stats, so six singletons still carry three patches.
  let remainder = 0
  run.patches = result.patches.map(n => {
    const count = n + remainder
    remainder = count % 2
    return Math.floor(count / 2)
  })
  run.pactChoices = []
  if (run.heat === 1 || run.heat === 3) {
    const pool = PACTS.map(p => p.id).filter(id => id !== 'steady-engine' && id !== run.pact &&
      !(run.glassBroken && id === 'glass-chassis'))
    run.pactChoices = draw(pool, save.chopShop['pact-broker'] ? 3 : 2, nextPitRng(run))
    run.pactChoices.push('steady-engine')
  }
  run.heat++
  run.trackId = run.route[run.heat - 1]
  run.perkChoices = []
  dealPerks(save, run)
}

export type Service = 'quick' | 'overhaul' | 'pack' | 'reroll'
export function serviceCost(save: SaveData, service: Service): number {
  const run = save.activeRun
  if (service === 'reroll') return run?.rerolls ? 0 : 12
  const price = { quick: 18, overhaul: 34, pack: 16 }[service]
  const iron = service !== 'pack' && run?.mods.includes('iron-pit')
  const discounted = Math.ceil(price * (1 - 0.15 * (save.chopShop['crew-speed'] ?? 0)))
  return iron ? 2 * discounted : discounted
}

export function serviceCar(save: SaveData, service: Service): boolean {
  const run = save.activeRun, cost = serviceCost(save, service)
  if (!run?.inPit || run.bolts < cost) return false
  if (service === 'reroll') {
    if (!run.perkChoices.length) return false
    if (run.rerolls) run.rerolls--
    dealPerks(save, run)
  } else if (service === 'pack') {
    if (run.patches.reduce((sum, p) => sum + p, 0) > 70) return false
    const rng = nextPitRng(run)
    for (let n = 0; n < 2; n++) {
      const slots = run.patches.map((_, i) => i).filter(i => run.patches[i] < 12)
      const i = slots[Math.floor(rng() * slots.length)]
      run.patches[i]++
      if (i === 4) run.hull = Math.min(1, run.hull + 0.15)
    }
  } else {
    if (run.hull >= 1) return false
    run.hull = service === 'quick' ? Math.min(1, run.hull + 0.4) : 1
  }
  run.bolts -= cost
  writeSave(save)
  return true
}

export function draftPerk(save: SaveData, id: string): boolean {
  const run = save.activeRun
  if (!run?.inPit || !run.perkChoices.includes(id)) return false
  run.perks.push(id)
  run.perkChoices = []
  writeSave(save)
  return true
}

export function choosePact(save: SaveData, id: string): boolean {
  const run = save.activeRun
  if (!run?.inPit || !run.pactChoices.length || !(run.pactChoices.includes(id) || (id && run.pact === id))) return false
  run.pact = id
  run.pactChoices = []
  const count = perkChoiceCount(id)
  if (run.perkChoices.length > count) run.perkChoices.length = count
  if (run.perkChoices.length === 3 && count === 4) {
    const prior = run.perkChoices
    dealPerks(save, run)
    run.perkChoices = [...prior, run.perkChoices[0]]
  }
  writeSave(save)
  return true
}

export function leavePit(save: SaveData): boolean {
  const run = save.activeRun
  if (!run?.inPit || run.perkChoices.length || run.pactChoices.length) return false
  run.inPit = false
  writeSave(save)
  return true
}

function record(save: SaveData, mode: Mode, trackId: string, result: HeatResult, heat: number) {
  const r = save.records
  // Older profiles credited all attempts toward Studio finish milestones.
  r.finishes = (r.finishes ?? r.totalRaces) + Number(result.completed)
  r.totalRaces++
  r.totalTakedowns += result.takedowns
  r.biggestBigOne = Math.max(result.bigOne, r.biggestBigOne)
  r.aftertouchKOs += result.aftertouch
  r.turnBoosts += result.kicks
  r.xp += (result.completed ? 50 + (16 - result.position) * 5 : 20) + 5 * (result.takedowns + result.clean)
  if (!result.completed) return
  if (mode === 'brawl') r.brawls++
  const best = r.trackBests[trackId] ?? { bestPos: 16, bestHeat: 0, bestBrawlScore: 0, stars: 0 }
  best.bestPos = Math.min(best.bestPos, result.position)
  best.bestHeat = Math.max(best.bestHeat, heat)
  if (mode === 'brawl') best.bestBrawlScore = Math.max(best.bestBrawlScore, result.score)
  best.stars = Math.max(best.stars, result.position === 1 ? 3 : result.skill ? 2 : 1)
  r.trackBests[trackId] = best
}

export function settle(save: SaveData, mode: Mode, trackId: string, result: HeatResult) {
  const run = mode === 'circuit' ? save.activeRun : null
  if (mode === 'circuit' && (!run || run.trackId !== trackId || run.inPit)) {
    return { scrap: 0, screams: 0, trophies: 0, embers:0, message: 'No active heat', qualified: false }
  }
  const config = makeConfig(save, mode)
  const blood = bloodHeat(config.mods, mode)
  const finale = config.heat === 5
  const won = result.completed && result.position === 1
  // Derby points can move the player ahead of the boss on the scoreboard.
  // The Feature uses the actual finish order or a destroyed boss hull.
  const qualified = result.completed && (!run || (finale ? result.bossWin : result.position <= CUTOFFS[run.heat - 1]))
  const clear = run ? finale && qualified : won
  const pact = run && PACTS.find(p => p.id === result.pact)
  const pactBonus = pact ? pact.payout * ((config.ranks['pact-broker'] ?? 0) >= 2 ? 1.15 : 1) : 1
  const multiplier = starMultiplier(save) * (1 + 0.2 * blood) * pactBonus

  record(save, mode, trackId, result, blood)
  const embers=raceEmbers(result.completed,result.skill,result.takedowns)
  save.grounds.embers=Math.min(999999,save.grounds.embers+embers)
  // The simulator pays Scrap Collector on contact. Only the finish bonus belongs here.
  const koValue = 10
  let bonus = (result.completed ? 75 + (16 - result.position) * 5 : 30)
    + result.clean * 3 + result.bigOne * 8 + result.takedowns * koValue * (pact?.id === 'no-mercy' ? 2 : 1)
  let screams = (result.completed ? 6 : 2) + (won ? 24 : 0) + (result.bossWin ? 20 : 0)
  let trophies = 0, keep = 1
  let message = won ? 'Showdown won' : !result.completed ? 'Eliminated · Scrap banked' : 'Brawl complete'

  if (run) {
    run.takedowns += result.takedowns
    const bolts = 24 + result.takedowns * 3 + (won ? 8 : 0)
    run.bolts += Math.round(bolts * (pact?.id === 'steady-engine' ? 1 : pactBonus))
    if (qualified) screams += run.heat * 3 + (pact ? 6 : 0)
    if (qualified && !finale) {
      enterPit(save, run, result)
      message = `Heat ${config.heat} cleared · ${run.bolts} Pit Bolts`
    } else {
      // Heat awards are banked immediately. The separate run pot is at
      // risk until the Feature and includes every unspent Pit Bolt.
      const insurance = [0.25, 0.4, 0.55, 0.7, 0.8, 0.9][config.ranks['salvage-insurance'] ?? 0]
      keep = qualified ? 1 : insurance
      bonus += run.bolts * 2 + run.takedowns * 15 + run.heat * 50
      screams = Math.ceil((screams + run.heat * 5 + run.takedowns + run.bolts / 10) * keep)
      if (qualified) {
        save.records.circuitsCleared++
        trophies++
        bonus += 450
        screams += 80
        message = 'Midnight Feature won'
        const earned=FORMS.find(f=>f.cup===save.records.circuitsCleared)
        if(earned)message+=' · '+earned.name+' unlocked'
      } else {
        const why = !result.completed ? 'Wrecked out' : finale ? 'Boss escaped' : 'Missed Top ' + CUTOFFS[run.heat - 1]
        message = `${why} · ${Math.round(keep * 100)}% salvaged`
      }
      save.activeRun = null
    }
  }

  if (clear && blood > save.unlocks.heatMaxCleared) {
    save.unlocks.heatMaxCleared = blood
    trophies++
    message += ` · Blood Moon ${blood} cleared`
  }
  // Track pickup Scrap already includes passive, luck and track bonuses.
  const scrap = Math.round((result.scrap + bonus * (config.driverId === 'sawtooth-bubba' ? 1.3 : 1)) * multiplier * keep)
  screams = Math.round(screams * multiplier)
  save.currencies.scrap += scrap
  save.currencies.screams += screams
  save.currencies.trophies += trophies
  const previous = save.unlocks.drivers.length
  grantUnlocks(save)
  const newlyOwned = save.unlocks.drivers.slice(previous)
  for (const d of DRIVERS) if (newlyOwned.includes(d.id)) message += ` · ${d.name} unlocked`
  if (result.crypt) {
    const before = save.unlocks.studioParts.length
    const drop = grantCrypt(save, result.crypt)
    const extras = save.unlocks.studioParts.length - before - 1
    if (drop) message += ' · ' + drop + (extras > 0 ? ` +${extras} more` : '')
  }
  writeSave(save)
  return { scrap, screams, trophies, embers, message, qualified }
}
