import { CHASSIS } from '../data/chassis.ts'
import { NODES } from '../data/chopshop.ts'
import { DRIVERS } from '../data/drivers.ts'
import { ITEMS } from '../data/items.ts'
import { MODS } from '../data/modulators.ts'
import { PACTS, perkChoiceCount } from '../data/pacts.ts'
import { PERKS, resolveRack } from '../data/perks.ts'
import { STUDIO_PARTS, defaultStudio, grantEncoreFinishes, ownedStudio } from '../data/studio.ts'
import { TRACKS } from '../data/tracks.ts'
import { readGrounds, type Grounds } from '../meta/grounds.ts'
import { readGarage, type GarageStyle } from '../render/galleryStyle.ts'

export const SAVE_KEY = 'race_time_save_v2'
export const LEGACY_KEY = 'race_time_save_v1'

export type Settings = {
  autoThrottle: boolean
  autoBoost: boolean
  steerMode: 'touch' | 'tilt'
  camera: 'chase' | 'hood'
  sound: boolean
  sfxVolume: number
  musicVolume: number
  radioMode: 'default' | 'playlist' | 'hybrid'
  reducedMotion: boolean
  brawlRule: 'loaded' | 'arcade'
  gridItem: string
}

export type StudioLoadout = Record<string, string>
export type GaragePreset = { name: string, driverId: string, chassisId: string, studio: StudioLoadout }
export type TrackBest = { bestPos: number, bestBrawlScore: number, bestHeat: number, stars: number }

export type ActiveCircuitRun = {
  heat: number
  trackId: string
  route: string[]
  inPit: boolean
  driverId: string
  chassisId: string
  mods: string[]
  bossId: string
  hull: number
  patches: number[]
  spare: boolean
  bolts: number
  rerolls: number
  perks: string[]
  pact: string
  glassBroken: boolean
  perkChoices: string[]
  pactChoices: string[]
  takedowns: number
  seed: number
}

export type SaveDataV2 = {
  schemaVersion: 2
  driverName: string
  settings: Settings
  stop: number
  heat: string[]
  currencies: { scrap: number, screams: number, trophies: number, spectralStars: number }
  loadout: Omit<GaragePreset, 'name'> & { activePreset: number, presets: GaragePreset[] }
  chopShop: Record<string, number>
  unlocks: {
    drivers: string[]
    chassis: string[]
    items: string[]
    studioParts: string[]
    claimedMilestones: string[]
    heatKeyOwned: boolean
    heatMaxCleared: number
  }
  records: {
    trackBests: Record<string, TrackBest>
    totalRaces: number
    finishes?: number
    totalTakedowns: number
    biggestBigOne: number
    aftertouchKOs: number
    circuitsCleared: number
    xp: number
    turnBoosts: number
    brawls: number
  }
  activeRun: ActiveCircuitRun | null
  lastVisitMs: number
  radioQueue: string[]
  grounds: Grounds
  garage: GarageStyle[]
}
export type SaveData = SaveDataV2

export function defaultSave(): SaveData {
  const driverId = 'jason-vance', chassisId = 'classic-stock'
  return {
    schemaVersion: 2, driverName: '', stop: 0, heat: [],
    settings: {
      autoThrottle: true, autoBoost: false, steerMode: 'touch', camera: 'chase', sound: true,
      sfxVolume: 1, musicVolume: 0.7, radioMode: 'default', reducedMotion: false, brawlRule: 'loaded', gridItem: 'nitro',
    },
    currencies: { scrap: 250, screams: 0, trophies: 0, spectralStars: 0 },
    loadout: {
      driverId, chassisId, studio: defaultStudio(), activePreset: 0,
      presets: Array.from({ length: 6 }, (_, i) => ({
        name: 'Garage ' + (i + 1), driverId, chassisId, studio: defaultStudio(),
      })),
    },
    chopShop: {},
    unlocks: {
      drivers: [driverId, 'carrie-clutch'], chassis: [chassisId], items: ITEMS.slice(0, 6).map(item => item.id),
      studioParts: [], claimedMilestones: [], heatKeyOwned: false, heatMaxCleared: 0,
    },
    records: {
      trackBests: {}, totalRaces: 0, totalTakedowns: 0, biggestBigOne: 0, aftertouchKOs: 0,
      circuitsCleared: 0, xp: 0, turnBoosts: 0, brawls: 0,
    },
    activeRun: null, lastVisitMs: 0, radioQueue: [], grounds:readGrounds(), garage:readGarage([]),
  }
}

type Dict = Record<string, unknown>
function isObject(value: unknown): value is Dict {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function object(value: unknown): Dict {
  return isObject(value) ? value : {}
}
function uint(n: unknown, fallback = 0, max = 1e12): number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max ? n : fallback
}
function fraction(n: unknown, fallback: number) {
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback
}
function clean(value: unknown, fallback = '', limit = 16) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : fallback
}
function strings(value: unknown, allowed?: string[]) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((v): v is string => typeof v === 'string' &&
    v.length > 0 && v.length <= 160 && (!allowed || allowed.includes(v))))]
}
function idOf(value: unknown, allowed: string[]) {
  return typeof value === 'string' && allowed.includes(value) ? value : allowed[0]
}

const tracks = TRACKS.map(t => t.id)
const drivers = DRIVERS.map(d => d.id)
const mods = MODS.map(m => m.id)
const perks = PERKS.map(p => p.id)
const pacts = PACTS.map(p => p.id)
const studioIds = STUDIO_PARTS.map(p => p.id)
const milestoneIds = STUDIO_PARTS.filter(p => p.route === 'milestone').map(p => p.id)

function readRun(value: unknown, save: SaveData): ActiveCircuitRun | null {
  const r = object(value), heat = uint(r.heat, 0, 5)
  const route = strings(r.route, tracks)
  if (!heat || route.length !== 5 || r.trackId !== route[heat - 1]) return null
  const inPit = heat > 1 && r.inPit === true
  const patchList = Array.isArray(r.patches) ? r.patches : []
  const twin = !!save.chopShop['twin-rack']
  const readPerks = (raw: unknown) => [...new Set(strings(raw, perks).map(id => resolveRack(id, twin)))]
  const held = readPerks(r.perks).slice(0, heat - 1)
  const glassBroken = r.glassBroken === true
  const available = glassBroken ? pacts.filter(id => id !== 'glass-chassis') : pacts
  const pact = heat > 1 ? idOf(r.pact, ['', ...available]) : ''
  return {
    heat, trackId: route[heat - 1], route, inPit,
    driverId: idOf(r.driverId, save.unlocks.drivers), chassisId: idOf(r.chassisId, save.unlocks.chassis),
    mods: save.unlocks.heatKeyOwned ? strings(r.mods, mods) : [],
    bossId: idOf(r.bossId, drivers), hull: fraction(r.hull, 1),
    patches: Array.from({ length: 6 }, (_, i) => Math.min(12, uint(patchList[i]))),
    spare: r.spare === true, bolts: uint(r.bolts), rerolls: uint(r.rerolls, 0, 3),
    perks: held, pact, glassBroken,
    perkChoices: inPit && held.length < heat - 1 ?
      readPerks(r.perkChoices).filter(id => !held.includes(id)).slice(0, perkChoiceCount(pact)) : [],
    pactChoices: inPit && (heat === 2 || heat === 4) ? strings(r.pactChoices, available).slice(0, 4) : [],
    takedowns: uint(r.takedowns), seed: uint(r.seed) >>> 0,
  }
}

function migrate(save: SaveData, v1: Dict) {
  const r = save.records
  r.xp = uint(v1.xp)
  r.totalRaces = uint(v1.races)
  r.turnBoosts = uint(v1.kicks)
  const bests = object(v1.bests), skills = strings(v1.skills)
  let total = 0
  for (const id of [...tracks, 'short']) {
    const pos = uint(bests[id], 0, 16)
    if (!pos) continue
    // The original standalone short track predates Cup Tour stars.
    const stars = id === 'short' ? 0 : 1 + Number(pos <= 3) + Number(skills.includes(id))
    r.trackBests[id] = { bestPos: pos, bestBrawlScore: 0, bestHeat: 0, stars }
    total += stars
  }
  save.currencies.scrap = Math.max(250, r.xp * 2)
  save.currencies.screams = Math.floor(total / 3)
  return save
}

function restore(data: Dict): SaveData {
  const save = defaultSave()
  save.driverName = clean(data.driverName)
  save.stop = uint(data.stop, 0, tracks.length - 1)
  const st = object(data.settings), settings = save.settings
  for (const key of ['autoThrottle', 'autoBoost', 'sound', 'reducedMotion'] as const) {
    const flag = st[key]
    if (typeof flag === 'boolean') settings[key] = flag
  }
  if (st.camera === 'hood') settings.camera = st.camera
  if (st.steerMode === 'tilt') settings.steerMode = st.steerMode
  if (st.brawlRule === 'arcade') settings.brawlRule = st.brawlRule
  if (st.radioMode === 'playlist' || st.radioMode === 'hybrid') settings.radioMode = st.radioMode
  settings.sfxVolume = fraction(st.sfxVolume, settings.sfxVolume)
  settings.musicVolume = fraction(st.musicVolume, settings.musicVolume)
  if (data.schemaVersion === 1) return migrate(save, data)

  const funds = object(data.currencies)
  for (const key of ['scrap', 'screams', 'trophies', 'spectralStars'] as const) {
    save.currencies[key] = uint(funds[key], save.currencies[key])
  }
  const unlocked = object(data.unlocks), u = save.unlocks
  const owned = (base: string[], more: unknown, ids: string[]) =>
    [...new Set([...base, ...strings(more, ids)])]
  u.drivers = owned(u.drivers, unlocked.drivers, drivers)
  u.chassis = owned(u.chassis, unlocked.chassis, CHASSIS.map(c => c.id))
  u.items = owned(u.items, unlocked.items, ITEMS.map(i => i.id))
  if(typeof st.gridItem==='string' && st.gridItem!=='thunder' && u.items.includes(st.gridItem))settings.gridItem=st.gridItem
  u.claimedMilestones = strings(unlocked.claimedMilestones, milestoneIds)
  u.studioParts = [...new Set([...strings(unlocked.studioParts, studioIds), ...u.claimedMilestones])]
  grantEncoreFinishes(save)
  u.heatKeyOwned = unlocked.heatKeyOwned === true
  u.heatMaxCleared = Math.min(12, uint(unlocked.heatMaxCleared))
  if (u.heatKeyOwned) save.heat = strings(data.heat, mods)
  const shop = object(data.chopShop)
  for (const n of NODES) {
    if (n.id === 'heat-key' || n.id === 'arsenal-unlocks') continue
    const rank = Math.min(n.max, uint(shop[n.id]))
    if (rank) save.chopShop[n.id] = rank
  }

  const loadout = object(data.loadout), presets = Array.isArray(loadout.presets) ? loadout.presets : []
  function readCar(raw: Dict) {
    const draft: StudioLoadout = {}, saved = object(raw.studio), defaults = defaultStudio()
    for (const key of Object.keys(defaults)) {
      const value = saved[key]
      if (typeof value === 'string') draft[key] = value
    }
    return {
      driverId: idOf(raw.driverId, u.drivers), chassisId: idOf(raw.chassisId, u.chassis),
      studio: ownedStudio(save, draft, defaults),
    }
  }
  save.loadout = {
    ...readCar(loadout), activePreset: uint(loadout.activePreset, 0, 5),
    presets: save.loadout.presets.map((preset, i) => {
      const p = object(presets[i])
      return { name: clean(p.name, '', 24) || preset.name, ...readCar(p) }
    }),
  }

  const records = object(data.records), r = save.records
  for (const key of ['totalRaces', 'totalTakedowns', 'biggestBigOne', 'aftertouchKOs',
    'circuitsCleared', 'xp', 'turnBoosts', 'brawls'] as const) r[key] = uint(records[key])
  if (records.finishes !== undefined) r.finishes = uint(records.finishes, 0, r.totalRaces)
  const bests = object(records.trackBests)
  for (const id of [...tracks, 'short']) {
    const b = object(bests[id]), bestPos = uint(b.bestPos, 0, 16)
    if (bestPos) r.trackBests[id] = {
      bestPos, bestBrawlScore: uint(b.bestBrawlScore), bestHeat: Math.min(12, uint(b.bestHeat)),
      stars: Math.min(3, uint(b.stars)),
    }
  }
  save.activeRun = readRun(data.activeRun, save)
  save.grounds = readGrounds(data.grounds)
  save.garage = readGarage(data.garage)
  save.radioQueue = strings(data.radioQueue)
  save.lastVisitMs = uint(data.lastVisitMs, 0, Number.MAX_SAFE_INTEGER)
  return save
}

export function exportSave(save: SaveData): string {
  return JSON.stringify({ game: SAVE_KEY, save }, null, 2)
}

// Accept raw local data as well as the tagged backup envelope from either version.
export function parseSave(raw: string): SaveData | null {
  try {
    const envelope = object(JSON.parse(raw))
    const data = 'game' in envelope ? object(envelope.save) : envelope
    const version = data.schemaVersion
    if (version !== 1 && version !== 2) return null
    if ('game' in envelope && envelope.game !== (version === 1 ? LEGACY_KEY : SAVE_KEY)) return null
    if (typeof data.driverName !== 'string') return null
    // A tagged backup can replace the whole profile. Reject truncated
    // envelopes before filling in defaults for individual missing fields.
    if ('game' in envelope) {
      const required = version === 1 ? ['settings', 'bests'] : ['settings', 'loadout', 'currencies', 'unlocks', 'records']
      if (!required.every(k => isObject(data[k]))) return null
    }
    return restore(data)
  } catch {
    return null
  }
}

type Reader = Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'setItem'>>
function defaultStore(): Storage | null {
  try { return globalThis.localStorage ?? null } catch { return null }
}

// Use the session copy only if persistence failed, including a quota error
// where the browser can still read an older copy from disk.
let pending: string | null = null

export function loadSave(store?: Reader | null, onMigrate?: (message: string) => void): SaveData {
  const source = store === undefined ? defaultStore() : store
  if (store === undefined && pending) return parseSave(pending) ?? defaultSave()
  try {
    const raw = source?.getItem(SAVE_KEY)
    const current = raw && parseSave(raw)
    if (current) return current
    const legacy = source?.getItem(LEGACY_KEY)
    const migrated = legacy && parseSave(legacy)
    if (migrated) {
      if (source?.setItem) writeSave(migrated, store ? { setItem: source.setItem.bind(source) } : undefined)
      onMigrate?.(`Welcome back! Cup Tour earned you ${migrated.currencies.scrap} Scrap and ${migrated.currencies.screams} Screams.`)
      return migrated
    }
  } catch {
    // Private browsing may block reads as well as writes.
  }
  return defaultSave()
}

export function writeSave(data: SaveData, store?: Pick<Storage, 'setItem'> | null): boolean {
  try {
    const raw = JSON.stringify(data)
    if (store === undefined) pending = raw
    const target = store === undefined ? defaultStore() : store
    if (!target) return false
    target.setItem(SAVE_KEY, raw)
    if (store === undefined) pending = null
    return true
  } catch {
    return false
  }
}
