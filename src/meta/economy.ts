import { writeSave, type SaveData } from '../core/storage.ts'
import { CHASSIS } from '../data/chassis.ts'
import { NODES, type ShopNode } from '../data/chopshop.ts'
import { DRIVERS } from '../data/drivers.ts'
import { ITEMS } from '../data/items.ts'
import { resolveRack } from '../data/perks.ts'
import { grantEncoreFinishes } from '../data/studio.ts'

function earnedDrivers(save: SaveData) {
  const r = save.records
  return [
    r.brawls >= 3 && 'jack-lantern',
    r.totalTakedowns >= 15 && 'count-apex',
    r.turnBoosts >= 25 && 'stitch-rev',
    r.circuitsCleared >= 1 && 'sawtooth-bubba',
    r.aftertouchKOs >= 5 && 'pit-grim',
    save.unlocks.heatMaxCleared >= 3 && 'baron-phantom',
  ]
}

export function grantUnlocks(save: SaveData): void {
  const u = save.unlocks
  for (const id of earnedDrivers(save)) {
    if (id && !u.drivers.includes(id)) u.drivers.push(id)
  }
  grantEncoreFinishes(save)
}

export function purchase(save: SaveData, kind: 'driver' | 'chassis', id: string): boolean {
  const driver = kind === 'driver'
  const option = (driver ? DRIVERS : CHASSIS).find(entry => entry.id === id)
  const owned = driver ? save.unlocks.drivers : save.unlocks.chassis
  if (!option || owned.includes(id)) return false
  const free = driver && earnedDrivers(save).includes(id)
  const currency = id === 'grave-rig' ? 'trophies' : 'screams'
  if (!free) {
    // A zero price on a locked driver is a milestone-only route.
    if (!option.cost || save.currencies[currency] < option.cost) return false
    save.currencies[currency] -= option.cost
  }
  owned.push(id)
  writeSave(save)
  return true
}

export const starMultiplier = (save: SaveData) => 1 + save.currencies.spectralStars * 0.25

export function salvage(save: SaveData, now: number): number {
  if (!Number.isSafeInteger(now) || now <= save.lastVisitMs) return 0
  const hours = save.lastVisitMs ? Math.min(8, (now - save.lastVisitMs) / 3600000) : 0
  const rate = 60 + (save.chopShop['night-shift-crew'] ?? 0) * 30
  const amount = Math.floor(hours * rate * starMultiplier(save))
  save.lastVisitMs = now
  save.currencies.scrap += amount
  writeSave(save)
  return amount
}

export function upgradeInfo(save: SaveData, node: ShopNode) {
  const arsenal = node.id === 'arsenal-unlocks', key = node.id === 'heat-key'
  const available = arsenal ? ITEMS.slice(6).filter(item => !save.unlocks.items.includes(item.id)) : []
  const rank = arsenal ? node.max - available.length :
    key ? Number(save.unlocks.heatKeyOwned) : save.chopShop[node.id] ?? 0
  const currency = arsenal || key ? 'screams' : 'scrap'
  const cost = Math.round(node.cost * (1 + rank * 0.5))
  return {
    rank, currency, cost, nextItem: available[0],
    canBuy: rank < node.max && save.currencies[currency] >= cost,
  } as const
}

// Buying Twin Rack or taking an Encore can change the slot count while
// a draft is suspended. Keep the already offered card valid either way.
function updateRack(save: SaveData) {
  const run = save.activeRun
  if (!run) return
  const swap = (id: string) => resolveRack(id, !!save.chopShop['twin-rack'])
  run.perks = run.perks.map(swap)
  run.perkChoices = run.perkChoices.map(swap)
}

export function buyUpgrade(save: SaveData, id: string): boolean {
  const node = NODES.find(n => n.id === id)
  if (!node) return false
  const { canBuy, cost, currency, nextItem, rank } = upgradeInfo(save, node)
  if (!canBuy) return false
  save.currencies[currency] -= cost
  if (nextItem) save.unlocks.items.push(nextItem.id)
  else if (id === 'heat-key') save.unlocks.heatKeyOwned = true
  else save.chopShop[id] = rank + 1

  if (id === 'twin-rack') updateRack(save)
  writeSave(save)
  return true
}

// Count trophies spent on the Grave-Rig toward the lifetime gate. Each
// group of five earns one Encore, so keeping trophies cannot farm stars.
export function encoreProgress(save: SaveData) {
  const rig = CHASSIS.find(c => c.id === 'grave-rig')!
  const earned = save.currencies.trophies + (save.unlocks.chassis.includes(rig.id) ? rig.cost : 0)
  const goal = 5 * (save.currencies.spectralStars + 1)
  return { earned, goal, ready: earned >= goal }
}

export function encore(save: SaveData): boolean {
  if (!encoreProgress(save).ready) return false
  save.chopShop = {}
  updateRack(save)
  save.currencies.scrap = 0
  save.currencies.spectralStars++
  grantUnlocks(save)
  writeSave(save)
  return true
}
