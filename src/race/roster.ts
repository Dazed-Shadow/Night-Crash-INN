import type { CarLook } from '../sim/types.ts'

// `sponsor` is an original made-up word for the car body (10 characters or fewer, no real brands).
export type Driver = { name: string; short: string; sponsor: string; number: number; primary: string; secondary: string }

// Spec §5.5 table order. No personalities yet (later phase).
export const ROSTER: Driver[] = [
  { name: 'Rival 3', short: 'NO. 3', sponsor: 'HOLLOW OIL', number: 3, primary: '#0B0B0B', secondary: '#C8102E' },
  { name: 'Rival 43', short: 'NO. 43', sponsor: 'RIVERJACK', number: 43, primary: '#3A8FD6', secondary: '#E8423F' },
  { name: 'Rival 24', short: 'NO. 24', sponsor: 'BRASS FOX', number: 24, primary: '#2B7A3B', secondary: '#2F5BD3' },
  { name: 'Rival 88', short: 'NO. 88', sponsor: 'NORTHBELT', number: 88, primary: '#2E7D32', secondary: '#F2B705' },
  { name: 'Rival 48', short: 'NO. 48', sponsor: 'COPPERLINE', number: 48, primary: '#1E4FA3', secondary: '#E8E8E8' },
  { name: 'Rival 17', short: 'NO. 17', sponsor: 'TALLOW CO', number: 17, primary: '#F2B705', secondary: '#1B7A3E' },
  { name: 'Rival 9', short: 'NO. 9', sponsor: 'MAPLEDRIVE', number: 9, primary: '#1E4FA3', secondary: '#F28C28' },
  { name: 'Rival 14', short: 'NO. 14', sponsor: 'KESTREL', number: 14, primary: '#E8590C', secondary: '#1B3B8C' },
  { name: 'Rival 5', short: 'NO. 5', sponsor: 'DUSTBOWL', number: 5, primary: '#1E3FA3', secondary: '#E8423F' },
  { name: 'Rival 20', short: 'NO. 20', sponsor: 'PINEWAKE', number: 20, primary: '#F2B705', secondary: '#0B1726' },
  { name: 'Rival 11', short: 'NO. 11', sponsor: 'LOWTIDE', number: 11, primary: '#F2B705', secondary: '#5B2A86' },
  { name: 'Rival 12', short: 'NO. 12', sponsor: 'ASHGROVE', number: 12, primary: '#F2B705', secondary: '#2F5BD3' },
  { name: 'Rival 45', short: 'NO. 45', sponsor: 'TINCAN GAS', number: 45, primary: '#C8102E', secondary: '#0B1726' },
  { name: 'Rival 19', short: 'NO. 19', sponsor: 'WILLOWMILL', number: 19, primary: '#E8E8E8', secondary: '#1E4FA3' },
  { name: 'Rival 22', short: 'NO. 22', sponsor: 'STONEHARE', number: 22, primary: '#E8C21E', secondary: '#C8102E' },
]

export const PLAYER_LOOK: CarLook = { number: 1, primary: '#C97B4A', secondary: '#0B1726', sponsor: 'FAMILY', label: 'YOU' }
