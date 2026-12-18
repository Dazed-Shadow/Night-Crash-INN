import type { CarLook } from '../sim/types.ts'

export type Driver = { name: string; short: string; number: number; primary: string; secondary: string }

// Spec §5.5 table order. No personalities yet (later phase).
export const ROSTER: Driver[] = [
  { name: 'Rival 3', short: 'NO. 3', number: 3, primary: '#0B0B0B', secondary: '#C8102E' },
  { name: 'Rival 43', short: 'NO. 43', number: 43, primary: '#3A8FD6', secondary: '#E8423F' },
  { name: 'Rival 24', short: 'NO. 24', number: 24, primary: '#2B7A3B', secondary: '#2F5BD3' },
  { name: 'Rival 88', short: 'NO. 88', number: 88, primary: '#2E7D32', secondary: '#F2B705' },
  { name: 'Rival 48', short: 'NO. 48', number: 48, primary: '#1E4FA3', secondary: '#E8E8E8' },
  { name: 'Rival 17', short: 'NO. 17', number: 17, primary: '#F2B705', secondary: '#1B7A3E' },
  { name: 'Reserve 9', short: 'NO. 9', number: 9, primary: '#1E4FA3', secondary: '#F28C28' },
  { name: 'Rival 14', short: 'NO. 14', number: 14, primary: '#E8590C', secondary: '#1B3B8C' },
  { name: 'Rival 5', short: 'NO. 5', number: 5, primary: '#1E3FA3', secondary: '#E8423F' },
  { name: 'Rival 20', short: 'NO. 20', number: 20, primary: '#F2B705', secondary: '#0B1726' },
  { name: 'Rival 11', short: 'NO. 11', number: 11, primary: '#F2B705', secondary: '#5B2A86' },
  { name: 'Rival 12', short: 'NO. 12', number: 12, primary: '#F2B705', secondary: '#2F5BD3' },
  { name: 'Rival 45', short: 'NO. 45', number: 45, primary: '#C8102E', secondary: '#0B1726' },
  { name: 'Rival 19', short: 'NO. 19', number: 19, primary: '#E8E8E8', secondary: '#1E4FA3' },
  { name: 'Rival 22', short: 'NO. 22', number: 22, primary: '#E8C21E', secondary: '#C8102E' },
]

export const PLAYER_LOOK: CarLook = { number: 1, primary: '#C97B4A', secondary: '#0B1726', sponsor: 'FAMILY' }
