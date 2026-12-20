import { DRIVERS, RIVALS } from '../data/drivers.ts'
import type { CarLook } from '../sim/types.ts'
export type { Rival as Driver } from '../data/drivers.ts'

export const ROSTER = RIVALS
export const PLAYER_LOOK: CarLook = {
  number: 13, primary: '#f7f3e8', secondary: '#ff1f4b', sponsor: 'CAMP', label: 'YOU', pilot: 0, driverId: 'jason-vance',
}

export function bossLook(driverId: string): CarLook {
  const pilot = Math.max(0, DRIVERS.findIndex(d => d.id === driverId))
  const { id, name, number, primary, secondary } = DRIVERS[pilot]
  return { number, primary, secondary, sponsor: 'MIDNIGHT', label: name, pilot, driverId: id,
    chassisId: ['hearse-bruiser', 'classic-stock', 'rat-rod', 'phantom-coupe', 'cursed-interceptor', 'grave-rig', 'hearse-bruiser', 'phantom-coupe'][pilot] }
}
