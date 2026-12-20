import type { SaveData, StudioLoadout, GaragePreset } from '../core/storage.ts'
import { defaultStudio, ownedStudio } from '../data/studio.ts'

// This layer belongs to a bay. Keep the underlying owned Studio parts intact,
// so clearing custom paint reveals whatever is currently fitted in Studio.
export const paints = ['primary', 'secondary', 'accent'] as const
export const graphics = ['Studio', 'Outrun', 'Razor', 'Pulse', 'Vortex', 'Bare'] as const
export const decals = ['None', 'Vamp', 'Oracle', 'Revenant', 'Voltage', 'Widow'] as const
export type GarageStyle = Partial<Record<typeof paints[number], string>> & {
  graphic?: typeof graphics[number]
  decal?: typeof decals[number]
}

export function readStyle(raw: unknown): GarageStyle {
  const result: GarageStyle = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result
  const value = raw as Record<string, unknown>
  for (const key of paints) {
    const hex = value[key]
    if (typeof hex === 'string' && /^#[a-f0-9]{6}$/i.test(hex)) result[key] = hex.toLowerCase()
  }
  const graphic = graphics.find(k => k === value.graphic)
  const decal = decals.find(k => k === value.decal)
  if (graphic && graphic !== 'Studio') result.graphic = graphic
  if (decal && decal !== 'None') result.decal = decal
  return result
}

export function readGarage(raw: unknown): GarageStyle[] {
  return Array.from({ length: 6 }, (_, i) => readStyle(Array.isArray(raw) ? raw[i] : null))
}

export function garageStudio(save: SaveData, studio = save.loadout.studio): StudioLoadout {
  const style=readStyle(save.garage?.[save.loadout.activePreset])
  // A locked part can be previewed without overwriting the saved bay.
  for(const key of paints)if(studio[key]!==save.loadout.studio[key])delete style[key]
  if(studio.pattern!==save.loadout.studio.pattern)delete style.graphic
  return { ...studio, ...style }
}

// A player upgrading an older save can always get to a populated Studio bay.
export function bayOpen(save: SaveData, index: number, level: number) {
  const p = save.loadout.presets[index]
  if (!p || !Number.isInteger(index) || index < 0 || index >= 6) return false
  if (index <= level || index === save.loadout.activePreset) return true
  const base = defaultStudio()
  return p.name !== 'Garage ' + (index + 1) || p.driverId !== 'jason-vance' || p.chassisId !== 'classic-stock'
    || Object.keys(readStyle(save.garage[index])).length > 0 || Object.keys(base).some(k => p.studio[k] !== base[k])
}

export type Build = GaragePreset & { style: GarageStyle }

export function equipBuild(save: SaveData, index: number, level: number, build: Build) {
  const { driverId, chassisId } = build
  if (!bayOpen(save,index,level) || !save.unlocks.drivers.includes(driverId)
    || !save.unlocks.chassis.includes(chassisId)) return false
  const name = build.name.trim().slice(0,24) || save.loadout.presets[index].name
  const studio = ownedStudio(save,build.studio,defaultStudio())
  save.loadout.presets[index] = { name, driverId, chassisId, studio }
  save.garage[index] = readStyle(build.style)
  Object.assign(save.loadout,{ activePreset:index, driverId, chassisId, studio:{ ...studio } })
  return true
}
