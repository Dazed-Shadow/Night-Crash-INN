import type { Track, TrackDef } from '../track/track.ts'
import type { CarState, Combat, RaceConfig } from './types.ts'
import { CHASSIS } from '../data/chassis.ts'
import { LEGENDS, PATCHES } from '../data/patches.ts'
import { newForm } from '../data/forms.ts'
import { TUNING as T } from './tuning.ts'

export const LIMITS = { sustained: 1.42, burst: 1.55, lateral: 14.5, floor: 0.38 }

export function patchDelta(n: number, step: number): number {
  let delta = 0
  for (let k = 1; k <= Math.min(n, 12); k++) delta += step / (1 + 0.12 * Math.max(0, k - 6))
  return delta
}

export function pureArcade(config: RaceConfig): boolean {
  return config.mode === 'brawl' && config.garageLoaded === false
}

type State = Partial<Pick<Combat, 'soul' | 'boss' | 'pace' | 'legend' | 'parts' | 'finalLap' | 'form'>> & { lap?: number }
export type CarStats = ReturnType<typeof resolveCarStats>

// Calculate only when the build, lap or powers change. Live kicks and draft are
// layered on this snapshot in effectiveTop, with the burst limit applied last.
export function resolveCarStats(baseTrack: Track | TrackDef, loadout: RaceConfig, run: State, patches: number[]) {
  const track = 'def' in baseTrack ? baseTrack.def : baseTrack
  const body = CHASSIS.find(c => c.id === loadout.chassisId) ?? CHASSIS[0]
  const lap = Math.max(0, run.lap ?? 0)
  const night = track.id === 'charlotte' ? lap : 0
  let speed = track.topSpeed * (1 + 0.025 * night) * body.top * (run.pace ?? 1)
  const rank = (key: string) => pureArcade(loadout) ? 0 : loadout.ranks[key] ?? 0
  const has = (key: string) => loadout.perks.includes(key)
  const redline = rank('redline-block'), injector = rank('burnout-injector')
  const rig = rank('aftertouch-rig'), starter = rank('starter-tank')
  speed *= 1 + 0.015 * redline
  let shunt = body.shunt * (1 + 0.12 * rank('battering-ram'))
  let charge = body.charge * (1 + 0.1 * rank('apex-coil'))
  let magnet = 1.65 + 1.5 * rank('patch-magnet')
  const wall = 1 - 0.2 * rank('wall-rollers')
  let draftFill = track.id === 'daytona' ? 1.35 : 1
  let draftRange = T.DRAFT_RANGE, draftPower = body.draft
  let scrap = 1 + 0.15 * night, luck = 1, damage = 1, itemPower = 1
  let wallDamage = wall
  const signature = (id: string) => loadout.driverId === id || run.soul === id
  if (signature('jason-vance')) shunt *= run.soul === 'jason-vance' ? 1.5 : 1.2
  if (signature('carrie-clutch') && run.finalLap) speed *= 1.1
  if (signature('jack-lantern')) luck *= 1.2
  if (signature('stitch-rev')) charge *= 1.25
  if (signature('sawtooth-bubba')) scrap *= 1.3
  if (run.soul === 'iron-juggernaut') { shunt *= 1.25; wallDamage *= 0.7 }
  if (run.soul === 'phantom-slipstream') { draftFill *= 1.35; draftRange = 35 }
  if (run.soul === 'grave-magnet') magnet += 10
  if (run.soul === 'cursed-overclock') itemPower *= 1.3

  const pact = loadout.pact
  if (pact === 'blood-draft') draftPower *= 1.25
  if (pact === 'dead-mans-throttle') charge *= 2
  if (loadout.mods.includes('glass-pack')) shunt *= 1.5
  if (has('spiked-bumpers')) shunt *= 1.3
  if (has('slipstream-demon')) draftFill *= 1.4
  if (has('phantom-draft')) draftRange = 40
  if (has('overloaded-rack')) itemPower *= 1.2
  if (has('scavenger-magnet')) magnet += 8
  if (has('hair-trigger-charge')) charge /= 0.75
  if (has('redline-greed')) { speed *= 1.08; damage *= 1.15 }
  if (has('fast-lane')) speed *= 1.03
  if (has('thick-skin')) damage *= 0.9

  const delta = (i: number) => patchDelta(patches[i] ?? 0, PATCHES[i].step)
  speed *= 1 + delta(0)
  shunt *= 1 + delta(1)
  let grip = body.grip * Math.max(0.1, 1 - delta(2))
  const boost = 1 + delta(3)
  charge *= boost
  damage *= 1 - delta(4)
  const bonus = delta(5)
  // Luck should not let one car vacuum up every chip across all three
  // lanes. Keep full Scrap reach and stack dedicated magnet upgrades.
  magnet += 15 * bonus
  scrap *= 1 + bonus
  luck *= 1 + bonus

  let steer=body.steer, thrust=1, drain=1, refill=1, cooldown=1
  const active=run.form?.active, alt=active?.variant
  switch(active?.def.id){
    case 'comet':
      if(alt){drain=0;damage*=1.35}
      else {speed*=1.16;grip=grip*1.4+.26}
      break
    case 'bastion':
      if(alt){shunt*=2;steer*=.68}
      else {damage*=.5;speed*=.92}
      break
    case 'specter':
      if(alt)thrust*=.5
      else {grip*=.24;shunt*=.5}
      break
    case 'oracle':
      if(alt){itemPower*=1.45;damage*=1.3}
      else {magnet+=9;speed*=.92}
      break
    case 'tempest':
      if(alt){cooldown*=.4;drain*=2}
      else {charge*=2;draftPower*=.5}
      break
    case 'warden':
      if(alt)speed*=.88
      else refill*=.5
      break
    case 'eclipse':
      if(alt){speed*=1.21;damage*=2}
      else {draftRange+=20;draftPower*=1.8;draftFill*=2;wallDamage*=1.35}
      break
  }

  const legend = run.parts === 3 ? LEGENDS.find(l => l.id === run.legend) : undefined
  if (legend) speed *= legend.speed
  const hellcat = legend === LEGENDS[0], dragoon = legend === LEGENDS[1]
  const cap = Math.max(body.cap, starter >= 3 ? 2 : 1)
  const topSpeed = Math.min(speed, track.topSpeed * LIMITS.sustained)
  return {
    topSpeed, burst: track.topSpeed * LIMITS.burst, accel: T.ACCEL * body.accel * (1 + 0.03 * redline),
    steer: Math.min(LIMITS.lateral, T.STEER_MAX * steer), mass: body.mass, width: body.width, grip,
    maxHull: run.boss ? 300 : 100 * body.hull * (1 + 0.15 * rank('reinforced-cage')),
    cap, startTank: Math.min(1, starter * 0.35 + (has('full-tank') ? 0.25 : 0)) * cap,
    thrust: 0.14 * (1 + 0.03 * injector) * thrust, drain: 0.38 * body.drain * (1 - 0.05 * injector) * drain,
    fill: body.fill * boost * refill, charge, kick: 1 + rank('apex-coil') * 0.1,
    shunt, cooldown: (has('quick-hands') ? 0.96 : 1.2)*cooldown, wallWindow: signature('jason-vance') ? 0.95 : 0.6,
    damage, wallDamage, wallDrag: dragoon ? 0 : wall, apronDrag: dragoon ? 0 : body.apron, offroad: body.offroad,
    draftFill, draftRange, draftPower, magnet, patchReach:magnet-12*bonus, luck, scrap, itemPower, hellcat, dragoon,
    slots: rank('twin-rack') || has('double-rack') ? 2 : 1,
    wreckExtra: 0.35 * rig, wreckMult: signature('pit-grim') ? 1.5 : 1,
    wreckSteer: 6.5 * (1 + 0.25 * rig),
  }
}

export function refreshStats(c: CarState, track: Track): void {
  const m = c.mc
  m.stats = resolveCarStats(track, m.loadout, { lap: c.lap, soul: m.soul, boss: m.boss, pace: m.pace,
    legend: m.legend, parts: m.parts, finalLap: m.finalLap, form:m.form }, m.patches)
  m.maxHull = m.stats.maxHull
}

export function newCombat(): Combat {
  return {
    loadout: { mode: 'brawl', driverId: '', chassisId: 'classic-stock', ranks: {}, heat: 0, mods: [], perks: [],
      pact: '', hull: 1, spare: false, items: [], patches: [], startPatches: 0, bossId: '' },
    form:newForm(), stats: null, personality: 'drafter', boss: false, fury: false, pace: 1, assist: 0, finalLap: false, legend: '',
    hull: 100, maxHull: 100, tank: 0, cap: 1, queue: [], parts: 0, patches: [0, 0, 0, 0, 0, 0],
    soul: '', nemesis: -1, hunting: false, ghost: 0, eliminated: false, breakdown: false, outPlace: 0,
    phase: 0, scythe: 0, magnet: 0, trapImmune: 0, oilDelay: 0, reflected: false, aftertouch: 0, wreckAge: 0, respawn: 0,
    shuntCooldown: 0, shunt: 0, direction: 0, brakeTime: 0, burning: false, overdrive: false,
    boostTap: 0, swapDown: false, shuntDown: false,
    lastHit: -1, wallWindow: 0, wreckBy: -1, chain: 0, chainTime: 0,
    score: 0, scrap: 0, takedowns: 0, bigOne: 0, aftertouchKOs: 0, clean: 0, kicks: 0, crypt: 0,
    stripe: 0, slings: 0, bricks: 0, gates: 0, patchCount: 0, gateVisits: [], derbyStart: 0,
  }
}
