import type { Personality } from '../data/drivers.ts'
import type { CarStats } from './modulators.ts'
import type { FormState } from '../data/forms.ts'

export type RaceConfig = {
  mode: 'brawl' | 'circuit'
  driverId: string
  chassisId: string
  mods: string[]
  ranks: Record<string, number>
  heat: number
  perks: string[]
  pact: string
  patches: number[]
  items: string[]
  hull: number
  spare: boolean
  startPatches: number
  bossId: string
  garageLoaded?: boolean
  autoBoost?: boolean
  gridItem?: string
  cupClears?: number
}

export type HeatResult = {
  position: number; completed: boolean; bossWin: boolean; score: number; scrap: number
  takedowns: number; bigOne: number; aftertouch: number; clean: number; kicks: number
  skill: boolean; hull: number; patches: number[]; spare: boolean; pact: string; crypt: number
}

export type InputState = {
  steer: number // -1 down ... +1 up
  throttle: number // 0..1
  brake: boolean
  useItem?: boolean
  altItem?: boolean
  shunt?: boolean
  shuntDirection?: number
  transform?: boolean
  boost?: boolean
  swap?: boolean
  cancelled?: boolean
  hardBrake?: boolean // AI emergency braking
}

export type CrewItem = 'surge' | 'guard' | 'pulse'
export type CarLook = {
  number: number; primary: string; secondary: string; sponsor: string; label: string; pilot?: number
  chassisId?: string; studio?: Record<string, string>; driverId?: string
}

export type Pickup = {
  kind: 'gate' | 'crypt' | 'part' | 'scrap' | 'patch' | 'oil' | 'bomb' | 'spikes'
  s: number; x: number; age: number; index: number
  owner?: number; ttl?: number; vx?: number; vs?: number; risk?: boolean
  fuse?: number; power?: number; lap?: number
}

export type Combat = {
  form: FormState
  loadout: RaceConfig
  stats: CarStats | null
  personality: Personality
  boss: boolean
  fury: boolean
  pace: number
  assist: number
  finalLap: boolean
  legend: string
  parts: number
  patches: number[]
  queue: string[]
  hull: number
  maxHull: number
  cap: number
  tank: number
  burning: boolean
  overdrive: boolean
  boostTap: number
  swapDown: boolean
  shuntDown: boolean
  shuntCooldown: number
  shunt: number
  direction: number
  brakeTime: number
  soul: string
  nemesis: number
  hunting: boolean
  breakdown: boolean
  eliminated: boolean
  outPlace: number
  ghost: number
  phase: number
  scythe: number
  magnet: number
  trapImmune: number
  oilDelay: number
  reflected: boolean
  aftertouch: number
  wreckAge: number
  respawn: number
  lastHit: number
  wallWindow: number
  wreckBy: number
  chain: number
  chainTime: number
  score: number
  scrap: number
  takedowns: number
  bigOne: number
  aftertouchKOs: number
  clean: number
  kicks: number
  crypt: number
  stripe: number
  slings: number
  bricks: number
  gates: number
  patchCount: number
  gateVisits: number[]
  derbyStart: number
}

export type CarState = {
  id: number
  s: number
  x: number
  v: number
  vx: number
  // Relative to the banked road. Positive steering and yaw point outside.
  steering: number
  yaw: number
  roll: number
  pitch: number
  tireSlip: number
  doorLoad: number // signed pressure on the left or right door this step
  lap: number
  draft: number
  draftBonus: number
  slingshot: number
  draftLeader: number
  spin: number
  damage: number
  onWall: boolean
  onApron: boolean
  edgeWarn: boolean
  item: CrewItem | null // unconfigured practice races only
  itemDown: boolean
  gateLap: number
  charge: number
  chargeTime: number
  chargeSpent: boolean
  boost: number
  guard: number
  incoming: number
  pulseFrom: number
  pulseX: number
  pulseImmune: number
  recovery: number
  look: CarLook
  mc: Combat
}

export type PowerId = 'nitro' | 'shield' | 'pulse' | 'oil' | 'bomb' | 'hook' | 'magnet' | 'spikes' | 'scythe' | 'thunder'
export type PowerPoint = Pick<Pickup, 's' | 'x'>
// Launches use a = caster, b = lock. Outcomes use a = recipient, b = caster.
// Snapshot coordinates rather than retaining mutable pickups across ticks.
export type PowerCue =
  | { phase: 'pickup'; id: PowerId; at: PowerPoint; slot: number }
  | { phase: 'launch'; id: PowerId; mode: 'front' | 'rear' | 'wide' | 'self' | 'sky'
      source: 'pocket' | 'reflect' | 'free'; duration?: number; drops?: PowerPoint[] }
  | { phase: 'hit' | 'block' | 'dodge'; id: PowerId }
  | { phase: 'detonate'; id: 'bomb'; at: PowerPoint }
  | { phase: 'pull'; id: 'magnet'; at: PowerPoint }

export type SimEvent = {
  kind: 'nearMiss' | 'sideswipe' | 'crash' | 'bumpDraft' | 'slingshot' | 'wall'
    | 'pickup' | 'surge' | 'guard' | 'pulse' | 'hit' | 'block' | 'dodge' | 'kick' | 'clean'
    | 'takedown' | 'shunt' | 'patch' | 'wreck' | 'soul' | 'warning' | 'item' | 'form'
  patchIndex?: number
  aftertouchHit?: boolean
  formReady?: boolean
  threatensPlayer?: boolean
  a: number
  b?: number
  power?: PowerCue
  tier?: 1 | 2
  text?: string
}
