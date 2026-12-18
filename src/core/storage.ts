export const SAVE_KEY = 'race_time_save_v1'

export type Settings = {
  autoThrottle: boolean
  steerMode: 'touch' | 'tilt'
  camera: 'chase' | 'hood'
  sound: boolean
}

export type SaveData = {
  schemaVersion: 1
  driverName: string
  settings: Settings
  bests: Record<string, number>
}

export function defaultSave(): SaveData {
  return {
    schemaVersion: 1,
    driverName: '',
    settings: { autoThrottle: true, steerMode: 'touch', camera: 'chase', sound: true },
    bests: {},
  }
}

function defaultStore(): Storage | null {
  try { return globalThis.localStorage ?? null } catch { return null }
}

export function loadSave(store?: Pick<Storage, 'getItem'> | null): SaveData {
  const out = defaultSave()
  try {
    const s = store === undefined ? defaultStore() : store
    if (!s) return out
    const raw = s.getItem(SAVE_KEY)
    if (!raw) return out
    const p = JSON.parse(raw)
    if (!p || typeof p !== 'object') return out
    if (typeof p.driverName === 'string') out.driverName = p.driverName.trim().slice(0, 16)
    const st = p.settings
    if (st && typeof st === 'object') {
      if (typeof st.autoThrottle === 'boolean') out.settings.autoThrottle = st.autoThrottle
      if (st.steerMode === 'touch' || st.steerMode === 'tilt') out.settings.steerMode = st.steerMode
      if (st.camera === 'chase' || st.camera === 'hood') out.settings.camera = st.camera
      if (typeof st.sound === 'boolean') out.settings.sound = st.sound
    }
    if (p.bests && typeof p.bests === 'object' && !Array.isArray(p.bests)) {
      for (const [k, v] of Object.entries(p.bests)) {
        if (typeof v === 'number' && Number.isFinite(v)) out.bests[k] = v
      }
    }
  } catch {
    return defaultSave()
  }
  return out
}

export function writeSave(data: SaveData, store?: Pick<Storage, 'setItem'> | null): boolean {
  try {
    const s = store === undefined ? defaultStore() : store
    if (!s) return false
    s.setItem(SAVE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
