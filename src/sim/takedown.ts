import { DRIVERS } from '../data/drivers.ts'
import { TUNING as T } from './tuning.ts'
import { LIMITS, refreshStats } from './modulators.ts'
import { active, addPatch, award, fill, has, heal, scatter, signature, spill, vulnerable } from './patches.ts'
import { fwd } from './draft.ts'
import type { CarState, InputState } from './types.ts'
import type { World } from './world.ts'

const SOULS = {
  brawler: 'iron-juggernaut', drafter: 'phantom-slipstream', scavenger: 'grave-magnet', assassin: 'cursed-overclock',
}

export function stopBoost(c: CarState): void {
  c.mc.burning = c.mc.overdrive = false
  c.mc.boostTap = c.boost = c.slingshot = 0
}

export function impulse(c: CarState, speed: number, duration: number): void {
  c.v = Math.min(c.mc.stats!.burst, c.v + speed)
  c.boost = Math.max(c.boost, duration)
}

export function slow(w: World, c: CarState, loss: number): void {
  c.v = Math.min(c.v, Math.max(w.track.def.topSpeed * LIMITS.floor, c.v * (1 - loss)))
}

export function blocked(w: World, c: CarState, from: number): boolean {
  if (!vulnerable(c)) return true
  if (c.guard <= 0) return false
  c.guard = 0
  w.events.push({ kind: 'block', a: c.id, b: from, text: 'BLOCKED' })
  return true
}

export function tag(w: World, victim: CarState, from: CarState | undefined, item = false): void {
  if (!from || from === victim) return
  if (victim.id === w.mc.player && item) victim.mc.nemesis = from.id
  if (from.id === w.mc.player && from.mc.loadout.pact === 'no-mercy') {
    victim.mc.hunting = true
    victim.mc.nemesis = from.id
  }
}

function damage(w: World, c: CarState, amount: number, from?: CarState): void {
  const m = c.mc
  const bonus = m.boss && from ? (from.mc.loadout.ranks['boss-hunter'] ?? 0) * 0.15 : 0
  m.hull = Math.max(0, m.hull - amount * m.stats!.damage * (1 + bonus))
  if (m.boss && !m.fury && m.hull <= m.maxHull / 2 && m.hull > 0) {
    m.fury = true
    w.events.push({ kind: 'warning', a: c.id, text: 'BOSS FURY' })
  }
  if (has(c, 'bumper-trap') && m.oilDelay <= 0) {
    const power = m.stats!.itemPower
    w.mc.pickups.push({ kind: 'oil', age: 0, index: 0, owner: c.id, s: w.track.wrap(c.s - 4), x: c.x, ttl: 18 * power, power })
    m.oilDelay = 2
  }
}

// Non-spin damage (Pulse, Spikes, wall wear, side grind) can also break Hull.
export function hit(w: World, victim: CarState, amount: number, from?: CarState, item = true): void {
  if (!vulnerable(victim)) return
  tag(w, victim, from, item)
  damage(w, victim, amount, from)
  if (victim.mc.hull <= 0) wreck(w, victim, from, 'HULL BREAK', 0)
}

function reward(w: World, c: CarState, victim: CarState, cause: string): void {
  const m = c.mc
  const revenge = m.nemesis === victim.id
  const bounty = w.mc.bounty === victim.id
  const bristol = w.track.def.id === 'bristol' && (cause === 'WALL SLAM' || cause === 'SHUNT')
  const mercy = m.loadout.pact === 'no-mercy'
  m.takedowns++
  m.chain = m.chainTime > 0 ? Math.min(4, m.chain + 1) : 1
  m.chainTime = 1.25
  if (m.chain > 1) {
    m.bigOne = Math.max(m.bigOne, m.chain)
    if (has(c, 'chain-reaction')) {
      const power = m.stats!.itemPower
      impulse(c, 6 * power, 1.5 * power)
    }
    if (w.mc.event === 'Big One Frenzy') for (let i = 0; i < 4; i++) scatter(w, victim, 'scrap')
  }
  m.cap = Math.min(4, m.cap + 1)
  m.tank = m.cap
  if (mercy || bristol) impulse(c, 2.5, 0.5)
  // Both advertised repair amounts include the normal 5% takedown heal.
  heal(c, 0.05 + (has(c, 'vampiric-wreck') ? 0.10 : 0) + (signature(c, 'count-apex') ? 0.05 : 0))
  if (revenge) m.nemesis = -1
  if (bounty) {
    w.mc.bounty = -1
    for (let i = 0; i < 4; i++) addPatch(w, c)
  }
  const bonus = (revenge ? 3 : 1) * (bounty ? 3 : 1) * (bristol ? 2 : 1) * (mercy ? 2 : 1)
  const scrap = 25 + 5 * (m.loadout.ranks['scrap-collector'] ?? 0)
  award(c, scrap * bonus, 250 * m.chain)
  const text = revenge ? 'REVENGE TAKEDOWN!' : bounty ? 'BOUNTY CLAIMED!' :
    m.chain > 1 ? 'THE BIG ONE ×' + m.chain : cause + ' TAKEDOWN!'
  w.events.push({ kind: 'takedown', a: c.id, b: victim.id, text, aftertouchHit:cause==='AFTERTOUCH' })
}

export function eliminate(w: World, c: CarState): void {
  if (c.mc.eliminated) return
  c.mc.outPlace = w.cars.reduce((n, x) => n + Number(!x.mc.eliminated), 0)
  c.mc.eliminated = true
  c.mc.aftertouch = c.mc.respawn = c.spin = c.v = c.vx = 0
  stopBoost(c)
}

export function wreck(w: World, victim: CarState, from: CarState | undefined, cause: string, amount = 30): boolean {
  if (!vulnerable(victim)) return false
  const m = victim.mc
  if (amount > 0 && (m.stats!.hellcat || blocked(w, victim, from?.id ?? -1))) return false
  if (from === victim) from = undefined
  if (amount > 0) damage(w, victim, amount, from)
  if (m.loadout.pact === 'glass-chassis') {
    m.hull = Math.max(0, m.hull - 0.25 * m.maxHull)
    m.loadout.pact = ''
    w.events.push({ kind: 'warning', a: victim.id, text: 'GLASS CHASSIS SHATTERED' })
  }
  m.breakdown = m.hull <= 0
  if (m.breakdown) m.soul = ''
  const player = victim.id === w.mc.player
  const extra = from ? (from.mc.loadout.ranks['pinata-smash'] ?? 0) + (signature(from, 'pit-grim') ? 2 : 0) : 0
  spill(w, victim, (m.loadout.pact === 'cursed-cargo' ? 6 : 2 + Math.floor(w.mc.rng() * 3)) + extra, true)
  scatter(w, victim, 'scrap')
  m.cap = Math.max(1, m.cap - 1)
  m.tank = Math.min(m.tank, m.cap)
  stopBoost(victim)
  victim.guard = victim.charge = victim.chargeTime = victim.draft = m.shunt = m.scythe = m.wallWindow = 0
  m.wreckBy = from?.id ?? -1
  m.wreckAge = m.brakeTime = 0
  victim.v = Math.min(victim.v, w.track.def.topSpeed * (player ? 0.58 : 0.74))
  victim.vx = Math.max(-6, Math.min(6, victim.vx))
  victim.spin = player ? ((m.breakdown ? 1.8 : 1.2) + m.stats!.wreckExtra) * m.stats!.wreckMult : 1.2
  m.aftertouch = player ? victim.spin : 0
  m.respawn = player ? 0 : 2.5
  w.events.push({ kind: 'wreck', a: victim.id, b: from?.id, text: m.breakdown ? 'HULL BREAK' : 'WRECK',
    ...(cause==='SCYTHE' ? {power:{phase:'hit' as const,id:'scythe' as const}} : {}) })
  if (from) {
    tag(w, victim, from, true)
    reward(w, from, victim, cause)
    if (w.mc.twist === 'Boss Ambush' && w.mc.boss === victim.id && from.id === w.mc.player) w.mc.ambushWin = true
  }
  if (m.boss && m.breakdown && m.loadout.mode === 'circuit') {
    eliminate(w, victim)
    w.events.push({ kind: 'warning', a: victim.id, text: 'BOSS DOWN!' })
  }
  return true
}

function revive(w: World, c: CarState, speed: number, ghost: number): void {
  const m = c.mc
  m.breakdown = false
  c.spin = m.respawn = m.aftertouch = c.vx = 0
  m.wreckBy = -1
  m.ghost = ghost
  c.v = w.track.def.topSpeed * speed
}

function aftertouch(w: World, c: CarState, target: CarState): void {
  const m = c.mc
  const fatal = m.breakdown
  if (!wreck(w, target, c, 'AFTERTOUCH')) return
  m.aftertouchKOs++
  if (has(c, 'aftertouch-ace')) { m.cap = Math.min(4, m.cap + 1); m.tank = m.cap }
  revive(w, c, fatal ? 0.8 : 0.75, fatal ? 2.5 : 2)
  if (!fatal) return
  m.hull = m.maxHull * (m.loadout.mode === 'brawl' ? 1 : 0.25)
  const driver = DRIVERS.find(d => d.id === target.mc.loadout.driverId)
  m.soul = driver?.id ?? SOULS[target.mc.personality]
  refreshStats(c, w.track)
  if (m.soul === 'cursed-overclock') {
    m.queue.unshift('nitro')
    m.queue.length = Math.min(m.queue.length, m.stats!.slots)
  }
  if (m.soul === 'carrie-clutch' && m.finalLap) c.guard = 3.5
  const name = driver?.soul ?? m.soul.replaceAll('-', ' ')
  w.events.push({ kind: 'soul', a: c.id, b: target.id, text: 'SOUL STEAL · ' + name.toUpperCase() })
}

// Local motion only. World time, hazard fuses and the rest of the pack run at 120 Hz.
export function stepWreck(w: World, c: CarState, input: InputState, dt: number): void {
  const m = c.mc
  if (m.eliminated) return
  const player = c.id === w.mc.player
  // A tumbling AI keeps forward momentum and accelerates back into the pack
  // between the end of its live hazard window and the ghost restart.
  if (!player && !c.spin) c.v = Math.min(w.track.def.topSpeed * 0.94, c.v + 19 * dt)
  c.s += c.v * dt
  if (c.s >= w.track.length) { c.s -= w.track.length; c.lap++ }
  if (c.spin > 0) {
    m.wreckAge += dt
    c.vx = player ? Math.max(-1, Math.min(input.steer, 1)) * m.stats!.wreckSteer : c.vx * (1 - 1.5 * dt)
    const limit = w.track.def.halfWidth - m.stats!.width / 2
    c.x = Math.min(limit, Math.max(-limit - w.track.def.apronWidth, c.x + c.vx * dt))
    c.spin = Math.max(0, c.spin - dt)
    if (player) m.aftertouch = c.spin
    if (c.spin <= 1e-9) {
      c.spin = m.aftertouch = 0
      if (player && !m.breakdown) revive(w, c, 0.6, 2)
      else if (player && m.loadout.mode === 'brawl') {
        m.respawn = 1.5
        m.tank = 0
        m.cap = 1
        return
      } else if (player && m.loadout.spare) {
        m.loadout.spare = false
        m.hull = m.maxHull * 0.35
        revive(w, c, 0.65, 2)
        w.events.push({ kind: 'warning', a: c.id, text: 'SPARE TIRE' })
      } else if (player) eliminate(w, c)
    }
  }
  if (m.respawn > 0) {
    m.respawn = Math.max(0, m.respawn - dt)
    if (m.respawn <= 1e-9) {
      if (m.breakdown) m.hull = m.maxHull
      revive(w, c, player ? 0.78 : 0.94, 2)
    }
  }
}

export function shockwave(w: World, c: CarState, radius: number, force: number): void {
  for (const rival of w.cars) {
    if (rival === c || !vulnerable(rival) || Math.abs(fwd(w.track, c, rival)) > radius) continue
    const dx = rival.x - c.x
    if (Math.abs(dx) > radius || blocked(w, rival, c.id)) continue
    rival.vx = Math.sign(dx || 1) * force
    rival.mc.lastHit = c.id
    rival.mc.wallWindow = c.mc.stats!.wallWindow
    tag(w, rival, c)
  }
}

export function tickCombat(w: World, c: CarState, input: InputState, dt: number): void {
  const m = c.mc
  m.ghost = Math.max(0, m.ghost - dt)
  m.phase = Math.max(0, m.phase - dt)
  m.scythe = Math.max(0, m.scythe - dt)
  m.magnet = Math.max(0, m.magnet - dt)
  m.trapImmune = Math.max(0, m.trapImmune - dt)
  m.oilDelay = Math.max(0, m.oilDelay - dt)
  m.chainTime = Math.max(0, m.chainTime - dt)
  m.wallWindow = Math.max(0, m.wallWindow - dt)
  m.shuntCooldown = Math.max(0, m.shuntCooldown - dt)
  const lunging = m.shunt > 0
  m.shunt = Math.max(0, m.shunt - dt)
  if (!active(c)) return
  // Contact, counters and the rail consume the dash immediately.
  if (lunging && !m.shunt && !input.cancelled) {
    slow(w, c, T.SHUNT_MISS)
    w.events.push({kind:'warning',a:c.id,text:'SHUNT MISSED'})
  }
  if (input.cancelled) { m.burning = false; m.brakeTime = 0; m.boostTap = 0 }
  const tap = !input.brake && m.brakeTime > 0 && m.brakeTime < 0.18
  const aim = input.shunt && input.shuntDirection ? input.shuntDirection : input.steer
  if (!input.cancelled && ((input.shunt && !m.shuntDown) || tap) && m.shuntCooldown < 1e-9 && Math.abs(aim) > 0.05) {
    m.direction = Math.sign(aim)
    slow(w, c, T.SHUNT_COST)
    c.pitch = -.022
    c.roll = -.055 * m.direction
    m.shunt = 0.22
    m.shuntCooldown = m.stats!.cooldown
    w.events.push({ kind: 'shunt', a: c.id, text: 'SHUNT' })
  }
  m.shuntDown = !input.cancelled && !!input.shunt
  const auto = m.loadout.autoBoost && m.tank >= m.cap
  const upgrade = m.burning && !m.overdrive && m.tank >= 4
  if (!input.cancelled && (!m.burning || upgrade) && (auto || input.boost) && m.tank >= 0.25) {
    m.burning = true
    m.overdrive = m.tank >= 4
    m.boostTap = auto ? Infinity : 0.55
    if (m.overdrive) {
      const rank = m.loadout.ranks['overdrive-valve']
      if (rank) shockwave(w, c, 5 + 2 * rank, 7 + 2 * rank)
      if (signature(c, 'baron-phantom')) m.phase = 2.5
    }
    w.events.push({ kind: 'surge', a: c.id, text: m.overdrive ? 'SUPER BURNOUT' : 'BURNOUT' })
  }
  if (m.burning) {
    m.boostTap = Math.max(0, m.boostTap - dt)
    const drain = m.stats!.drain / (m.overdrive && has(c, 'burnout-overdrive') ? 1.4 : 1)
    m.tank = Math.max(0, m.tank - drain * dt)
    m.burning = m.tank > 0 && (!!input.boost || m.boostTap > 0)
    if (m.burning) c.boost = Math.max(c.boost, dt)
  }
}

export function wallContact(w: World, c: CarState, dt: number, entered: boolean): void {
  const m = c.mc
  if (!vulnerable(c)) return
  // Steering away breaks the link between the shove and a later wall hit.
  if (!c.onWall && c.vx < 0) m.wallWindow = 0
  if (c.onWall) {
    if (entered && m.wallWindow > 0 && m.lastHit >= 0) {
      m.wallWindow = 0
      wreck(w, c, w.cars[m.lastHit], 'WALL SLAM')
    } else if (entered && m.loadout.mods.includes('explosive-walls')) {
      if (!blocked(w, c, -1)) hit(w, c, 12 * m.stats!.wallDamage, undefined, false)
      w.events.push({ kind: 'warning', a: c.id, text: 'EXPLOSIVE WALL' })
    } else hit(w, c, 3 * m.stats!.wallDamage * dt, undefined, false)
  } else if (w.track.def.halfWidth - c.x - m.stats!.width / 2 <= 0.7) {
    if (w.track.def.id === 'darlington' && w.track.curvature(c.s) >= T.STRAIGHT_KAPPA) {
      m.stripe += dt
      fill(c, 0.14 * dt)
    }
    if (has(c, 'wall-whisperer')) fill(c, 0.07 * dt)
  }
}

// Called for pairs in contact, including the wider tumble and blade envelopes.
export function hazardContact(w: World, a: CarState, b: CarState, d: number, dx: number, width: number): boolean {
  if (a.mc.ghost || b.mc.ghost || a.mc.eliminated || b.mc.eliminated) return true
  if (!active(a) || !active(b)) {
    const hazard = active(a) ? b : a
    const target = hazard === a ? b : a
    if (!hazard.spin || !active(target) || target.mc.phase) return true
    if (hazard.mc.aftertouch > 0) {
      // Do not award an instant KO on the same contact that started the wreck.
      if (dx < width && d < T.CAR_LEN && (target.id !== hazard.mc.wreckBy || hazard.mc.wreckAge >= 0.2)) {
        aftertouch(w, hazard, target)
      }
    } else if (hazard.mc.wreckBy >= 0 && target.id !== hazard.mc.wreckBy) {
      // The initial broadside sweeps a full lane. As the tumble loses energy
      // only a direct impact can carry the pileup on to the next car.
      const attacker = w.cars[hazard.mc.wreckBy]
      const envelope = width * (w.track.def.id === 'talladega' ? 1.5 : 1)
      const energy = 0.35 + 0.65 * hazard.spin / T.SPIN_TIME
      if (attacker.mc.chain < 4 && dx < envelope * energy && d < T.CAR_LEN) {
        wreck(w, target, attacker, 'PACK')
      }
    }
    return true
  }
  for (let i = 0; i < 2; i++) {
    const car = i ? b : a, target = i ? a : b
    // An immune target can still ram the blade wielder on the same contact.
    if (target.mc.stats!.hellcat) continue
    const reach = car.mc.scythe > 0 ? 1.8 * car.mc.stats!.itemPower : 0
    if ((reach > 0 || car.mc.stats!.hellcat) && dx <= width + reach && d < 3.4) {
      wreck(w, target, car, reach ? 'SCYTHE' : 'HELLCAT', reach ? 30 * car.mc.stats!.itemPower : 30)
      return true
    }
  }
  return false
}

export function sideHit(w: World, hitter: CarState, victim: CarState, closing: number, direction: number): void {
  if (closing <= 0 || !vulnerable(hitter) || !vulnerable(victim)) return
  const m = hitter.mc, vm = victim.mc
  const mh = m.stats!.mass, mv = vm.stats!.mass
  const slam = m.shunt > 0 && m.direction === direction
  const counter = vm.shunt > 0 && vm.direction === -direction
  // Spend the dash on contact. Its remaining travel would otherwise drive
  // through the rebound, especially against a Shield.
  if (slam) m.shunt = 0
  if (counter) vm.shunt = 0

  const overlap = T.CAR_LEN - Math.abs(fwd(w.track, hitter, victim))
  const square = Math.min(1, Math.max(0, overlap / 1.5))
  const power = m.stats!.shunt * (w.mc.event === 'Big One Frenzy' ? 1.5 : 1) * (hitter.boost ? 1.35 : 1)
  const force = power / mv
  const opposed = counter || (!slam && -victim.vx * direction >= hitter.vx * direction * 0.8)
  const strike = !opposed && closing >= 0.65 && square >= 0.4
  if (strike && (vm.stats!.hellcat || blocked(w, victim, hitter.id))) {
    hitter.roll = direction * .085
    hitter.vx = victim.vx - direction * Math.min(7, 1 + closing * 0.65)
    return
  }

  // Equal and opposite impulses, with a short extra kick for a square hit.
  // Limit the shared impulse before another pair sees either car's velocity.
  const kick = square * Math.min(1, closing) * (strike ? 3.9 * power : 0.6)
  const magnitude = (closing * 1.5 + kick) / (1 / mh + 1 / mv)
  const recoilLimit = (LIMITS.lateral + direction * hitter.vx) * mh
  const pushLimit = (LIMITS.lateral - direction * victim.vx) * mv
  const impulse = direction * Math.max(0, Math.min(magnitude, recoilLimit, pushLimit))
  hitter.vx -= impulse / mh
  victim.vx += impulse / mv
  const rock = (v:number)=>Math.max(-.095,Math.min(.095,v))
  hitter.roll = rock(hitter.roll*.35 + impulse*.015/mh)
  victim.roll = rock(victim.roll*.35 - impulse*.015/mv)
  if (!strike) {
    if (closing >= 0.35) w.events.push({ kind: 'sideswipe', a: hitter.id, b: victim.id })
    return
  }
  tag(w, victim, hitter)
  const outward = direction > 0 && victim.vx > 0
  vm.wallWindow = outward ? m.stats!.wallWindow : 0
  vm.lastHit = outward ? hitter.id : -1
  if (slam || closing > 1) {
    const bonus = w.track.def.id === 'bristol' ? 2 : 1
    fill(hitter, 0.1 * bonus)
    award(hitter, 2 * bonus, 25)
    w.events.push({ kind: 'shunt', a: hitter.id, b: victim.id, text: 'SHUNT HIT' })
  }
  const wall = outward && victim.onWall
  const threshold = T.SIDE_CRASH_DVX * (slam ? 1 : 1.7)
  if (wall || (square >= 0.8 && closing * Math.min(force, 1.6) >= threshold)) {
    wreck(w, victim, hitter, wall ? 'WALL SLAM' : 'SHUNT', 30 + Math.max(0, force - 1) * 7)
  } else {
    const severity = square * Math.min(1, closing / T.SIDE_CRASH_DVX)
    slow(w, victim, 0.03 * severity)
    hit(w, victim, (signature(hitter, 'sawtooth-bubba') ? 8 : 2) * force * severity, hitter, false)
    w.events.push({ kind: 'sideswipe', a: hitter.id, b: victim.id })
  }
}
