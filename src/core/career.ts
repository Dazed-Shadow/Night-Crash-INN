import type { SaveData } from './storage.ts'
import type { CarLook } from '../sim/types.ts'
import { DRIVERS } from '../data/drivers.ts'
import { garageStudio } from '../render/galleryStyle.ts'

export function appearance(save:SaveData, studio=garageStudio(save)): CarLook {
  const {driverId,chassisId}=save.loadout
  const pilot=Math.max(0,DRIVERS.findIndex(d=>d.id===driverId))
  const d=DRIVERS[pilot]
  return {pilot,driverId,chassisId,studio,number:Number(studio.number??d.number),
    primary:studio.primary||d.primary,secondary:studio.secondary||d.secondary,
    label:save.driverName||'YOU',sponsor:studio.sponsor??'DEAD HEAT'}
}
