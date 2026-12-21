import { Vector3, type Group, type PerspectiveCamera } from 'three'
import { colors, pocketSendTime as send } from '../render/powerArt.ts'
import { fwd } from '../sim/draft.ts'
import type { Race } from '../race/race.ts'
import type { PowerCue, PowerPoint, SimEvent } from '../sim/types.ts'
import { clamp, createBrush, type Point } from './powerBrush.ts'

type CueRace=Pick<Race,'world'|'playerId'>
type Effect = {
  cue: PowerCue; a: number; b?: number; start: number; end: number
  origin?: Point; pocket?: Point; slot?: number
}
const catchTime = .44
const pi = Math.PI
const tau = 2 * pi

// One pointer-transparent layer for effects crossing from the road into UI space.
// Simulation time keeps pause, catch-up ticks and Short Fuse in sync.
export function createPowerFx(root: HTMLElement, item: HTMLElement, swap: HTMLElement) {
  const canvas = document.createElement('canvas')
  canvas.className = 'power-fx'
  canvas.setAttribute('aria-hidden', 'true')
  root.prepend(canvas)
  const g = canvas.getContext('2d')!
  const brush = createBrush(g)
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active: Effect[] = []
  const v = new Vector3()
  let width = 0, height = 0, unit = 0, dirty = false
  let race: CueRace, groups: Group[], camera: PerspectiveCamera, reduced = false, hood = false
  const pockets = [item.querySelector('.pocket')!, swap.querySelector('.pocket')!]
  let receiving = 0
  function lightPocket(mask: number) {
    if (receiving === mask) return
    receiving = mask
    pockets[0].classList.toggle('receiving', !!(mask & 1))
    pockets[1].classList.toggle('receiving', !!(mask & 2))
  }
  function center(slot: number): Point {
    const rect = pockets[slot && !swap.hidden ? 1 : 0].getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  function resize() {
    width = innerWidth
    height = innerHeight
    unit = clamp(height * .048, 18, 40)
    const scale = Math.min(devicePixelRatio, 1.65, Math.sqrt(1_350_000 / (width * height)))
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    g.setTransform(scale, 0, 0, scale, 0, 0)
    g.lineJoin = g.lineCap = 'round'
    for (const fx of active) fx.origin = fx.pocket = undefined
  }

  function feedback(e: SimEvent, r: CueRace, cue: PowerCue) {
    const { a, b } = e
    const now = r.world.time
    const me = r.playerId
    // A same-tick hit is authoritative, but let the hook reach the car first.
    let delay = 0
    if (cue.id === 'hook' && (cue.phase === 'hit' || cue.phase === 'block')) delay = (b === me ? send : 0) + .12
    if (cue.phase === 'launch' && cue.source === 'pocket') {
      for (const fx of active) {
        if (fx.a !== a || fx.cue.id !== cue.id) continue
        if (fx.cue.phase === 'pickup' || (fx.cue.phase === 'launch' && cue.mode === 'self')) fx.end = now
      }
    }
    const life = cue.phase === 'launch' ? cue.duration ?? .65 :
      cue.phase === 'pickup' ? catchTime + .27 : cue.phase === 'pull' ? .26 : .54
    if (active.length >= 64) {
      const old = active.findIndex(f => f.a !== me && f.b !== me)
      if (old < 0 && a !== me && b !== me) return
      active.splice(Math.max(0, old), 1)
    }
    active.push({ cue, a, b, start: now + delay, end: now + delay + life })
  }

  function project(): Point | undefined {
    v.project(camera)
    if (Math.abs(v.z) > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) return
    return { x: (1 + v.x) * width * .5, y: (1 - v.y) * height * .5 }
  }
  function car(id: number, longitudinal = 0, lift = 1.25, side = 0): Point | undefined {
    const pose = groups[id]
    if (!pose?.visible || pose.position.distanceToSquared(camera.position) > 105 ** 2) return
    if (hood && id === race.playerId)
      return { x: width * .5 + side * height * .125, y: height * (.73 - longitudinal * .042) }
    v.set(longitudinal, lift, side).applyQuaternion(pose.quaternion).add(pose.position)
    return project()
  }
  function road(at: PowerPoint, h: number) {
    const f = race.world.track.frame(at.s, at.x)
    v.set(f.pos[0], f.pos[1] + h, f.pos[2])
    return project()
  }
  // Rear locks outside the frustum are explicitly marked at the bottom edge.
  // Never mirror the projection of a car behind the camera onto the road ahead.
  function rear(x: number, number?: number): Point {
    const p = { x: width * .5 + (clamp(x, -6, 6) * .018 - .245) * height, y: height * .77 }
    g.beginPath()
    g.moveTo(p.x - unit * .36, p.y + unit * .67)
    g.lineTo(p.x, p.y + unit * .91)
    g.lineTo(p.x + unit * .36, p.y + unit * .67)
    brush.neon('#c9aeff', 2)
    if (number !== undefined) {
      g.save()
      g.font = 'italic 800 ' + Math.max(13, unit * .58) + 'px "Barlow Condensed", sans-serif'
      g.textAlign = 'left'
      g.fillStyle = '#100a26'
      g.fillRect(p.x - unit * 3.1, p.y - unit * 1.72, unit * 2.3, unit)
      g.fillStyle = '#fff7de'
      g.fillText('↓ #' + number, p.x - unit * 3, p.y - unit)
      g.restore()
    }
    return p
  }
  function endpoint(id: number, connected: boolean) {
    const w = race.world, me = w.cars[race.playerId], other = w.cars[id]
    const visible = car(id)
    if (visible || !connected || other === me || other.mc.eliminated) return visible
    const d = fwd(w.track, me, other)
    if (d < 0 && d > -70) return rear(other.x - me.x, other.look.number)
  }
  function localRadius(id: number) {
    const distance = groups[id].position.distanceTo(camera.position)
    return clamp(height * .55 / distance, unit * .42, unit * 1.8)
  }

  function sustain(id: number, fx: Extract<PowerCue, { phase: 'launch' }>, p: Point, radius: number, age: number) {
    const c = race.world.cars[id], tone = colors[fx.id]
    const clock = reduced ? 0 : age
    const r = radius * (reduced ? 1 : clamp(age * 5, .35, 1))
    const self = id === race.playerId
    if (fx.id === 'nitro' && c.boost && !c.spin) {
      for (const sign of [-1, 1]) {
        const nozzle = car(id, -2.22, .46, sign * .67)
        if (!nozzle) continue
        const end = car(id, -3.5 - .35 * Math.sin(clock * 31), .32, sign * .81)
        const dx = end ? end.x - nozzle.x : sign * r * .18
        const dy = end ? end.y - nozzle.y : r * .7
        g.beginPath()
        g.moveTo(nozzle.x - r * .11, nozzle.y)
        g.lineTo(nozzle.x + dx, nozzle.y + dy)
        g.lineTo(nozzle.x + r * .11, nozzle.y)
        g.fillStyle = tone
        g.fill()
        g.beginPath()
        g.moveTo(nozzle.x, nozzle.y)
        g.lineTo(nozzle.x + dx * .7, nozzle.y + dy * .7)
        brush.neon(tone, r * .09)
      }
    } else if (fx.id === 'shield' && c.guard) {
      for (let i = 0; i < 6; i++) {
        const a = clock * .78 + i * pi / 3
        brush.ring(p, r * 2.12, r * 1.38, tone, a, a + .84)
      }
      brush.ring(p, r * 2.08, r * .42, tone, 0, pi, .12 * Math.sin(clock * 3))
    } else if (fx.id === 'magnet' && c.mc.magnet) {
      for (let i = 0; i < 3; i++) {
        const a = clock * 3 + i * tau / 3
        const size = r * (2.6 - (clock * 1.7 + i / 3) % 1)
        brush.ring(p, size, size * .45, tone, a, a + 1.8, -.18)
        const node = { x: p.x + Math.cos(a) * size, y: p.y + Math.sin(a) * size * .45 }
        g.fillStyle = tone
        g.fillRect(node.x - 2, node.y - 2, 5, 5)
      }
    } else if (fx.id === 'scythe' && c.mc.scythe) {
      for (const sign of [-1, 1]) {
        const side = car(id, 0, .71, sign * 1.68)
        if (!side) continue
        for (let i = 0; i < 3; i++) {
          const a = i * tau / 3 + clock * sign * 11
          brush.ring(side, r * 1.26, r * .46, tone, a, a + 1.2, sign * .17)
        }
      }
    } else return
    if ((self && hood) || (!self && radius > 14)) brush.glyph(fx.id, { x: p.x, y: p.y - r * 1.75 }, unit * .6)
  }

  function draw(fx: Effect, now: number) {
    const { cue, a, b } = fx
    const age = now - fx.start
    const w = race.world, me = race.playerId, self = a === me, local = self || b === me
    const color = colors[cue.id]
    const size = unit * (local ? 1 : .69)
    const fade = clamp((fx.end - now) * 6)
    g.globalAlpha = fade * (local ? 1 : .76)
    if (cue.phase === 'detonate') {
      const p = road(cue.at, .72)
      if (p && !reduced) {
        brush.burst(p, color, size * 2.6, age / .48, 15)
        brush.burst(p, '#ff4038', size * 1.5, age / .32)
      }
      return
    }
    const p = endpoint(a, b === me)
    if (!p) return
    const radius = localRadius(a)
    if (cue.phase === 'pickup' || cue.phase === 'pull') {
      const gate = cue.phase === 'pickup'
      if (gate && self) fx.pocket ??= center(fx.slot ?? cue.slot)
      const to = fx.pocket ?? p
      if (reduced) {
        if (gate) brush.ring(to, size, size * .72, color)
        return
      }
      fx.origin ??= road(cue.at, gate ? 2.22 : 1) ?? p
      const t = age / (gate ? catchTime : .26)
      if (t <= 1) brush.flight(fx.origin, to, t * t * (3 - 2 * t), cue.id, size * 1.17, (self && gate ? .22 : .07) * height)
      else brush.burst(to, color, size * 1.2, (age - catchTime) / .27)
      return
    }
    if (cue.phase !== 'launch') {
      const blocked = cue.phase === 'block', dodge = cue.phase === 'dodge'
      const tone = blocked ? colors.shield : color
      if (!reduced) {
        if (cue.id === 'thunder' && age < .3) brush.bolt(p, radius, 1)
        if (!dodge) brush.burst(p, tone, radius * 1.95, age / .49, blocked ? 6 : 13)
        if (cue.id === 'scythe') {
          g.beginPath()
          g.moveTo(p.x - radius, p.y + radius)
          g.lineTo(p.x + radius, p.y - radius)
          brush.neon(color, 5)
        }
      }
      if (dodge) {
        for (const sign of [-1, 1]) {
          const x = p.x + sign * radius * (reduced ? 1 : 1 + age * 2)
          g.beginPath()
          g.moveTo(x, p.y - 6); g.lineTo(x + sign * 7, p.y); g.lineTo(x, p.y + 6)
          brush.neon(tone, 3)
        }
      } else if (cue.id !== 'hook' || blocked || age > .24) {
        brush.glyph(blocked ? 'shield' : cue.id, { x: p.x, y: p.y - radius * .75 }, size * 1.05)
      }
      return
    }

    const transit = self && cue.source === 'pocket' && !reduced ? send : 0
    const t = age - transit
    if (t < 0) {
      fx.pocket ??= center(0)
      brush.flight(fx.pocket, p, age / transit, cue.id, size * 1.1, height * .11)
      return
    }
    if (cue.mode === 'self') {
      sustain(a, cue, p, radius, t)
      if (!reduced && t < .31) brush.burst(p, color, radius * 1.64, t / .31)
      return
    }
    if (reduced) {
      if (local) {
        brush.glyph(cue.id, p, size * .8)
        if (b !== undefined) {
          const dest = endpoint(b, self)
          if (dest) brush.ring(dest, size * .9, size * .64, color)
        }
      }
      return
    }
    if (t < .27) brush.burst(p, color, radius, t / .27)
    if (cue.mode === 'sky') {
      if (t < .36) brush.bolt(p, radius, t / .27)
      const cloud = { x: p.x, y: Math.max(.16 * height, p.y - height * .27) }
      brush.ring(cloud, size * (1.6 - t), size * .33, color, t * 5, t * 5 + 5)
      brush.glyph('thunder', cloud, size)
    } else if (b !== undefined) {
      const target = endpoint(b, self)
      if (!target) return
      if (cue.id === 'hook') {
        g.globalAlpha *= clamp((.52 - t) * 6)
        brush.chain(p, target, t / .12, size * .81)
      } else {
        // Track the locked lane so dodging does not make a Pulse chase the victim.
        const victim = w.cars[b]
        const lock = victim.pulseFrom === a && victim.incoming > 0
        if (!lock) return
        const dest = (b === me && hood) || fwd(w.track, w.cars[me], victim) < -4 ? target :
          road({ s: victim.s, x: victim.pulseX }, 1.2) ?? target
        const fraction = clamp(t / (cue.duration! - transit))
        brush.flight(p, dest, fraction, cue.id, size, height * .083)
        brush.ring(dest, size * (1.4 - fraction), size * (.9 - fraction * .55), color)
      }
    } else if (cue.drops && cue.mode !== 'front') {
      const origin = car(a, -1.85, .83) ?? p
      for (const drop of cue.drops) {
        const d = w.track.wrap(drop.s - w.cars[me].s + w.track.length / 2) - w.track.length / 2
        const dest = d > -4 ? road(drop, .62) : undefined
        // A row fans out together. Stagger the three strips in a trailing lay.
        const offset = cue.id === 'spikes' && cue.mode !== 'wide' ? cue.drops.indexOf(drop) * .055 : 0
        const u = (t - offset) / .26
        if (u < 0 || u >= 1.45) continue
        const end = dest ?? (self ? rear(drop.x - w.cars[me].x) : undefined)
        if (end) brush.flight(origin, end, u, cue.id, size * .82, -size * .17)
      }
    }
  }

  function update(r: CueRace, poses: Group[], cam: PerspectiveCamera) {
    if (!active.length && !dirty) return
    if (width !== innerWidth || height !== innerHeight) resize()
    g.clearRect(0, 0, width, height)
    dirty = false
    race = r
    groups = poses
    camera = cam
    reduced = prefersReduced.matches || document.body.classList.contains('reduce')
    hood = poses[r.playerId].position.distanceToSquared(cam.position) < 12
    const now = r.world.time
    let count = 0, mask = 0
    for (const fx of active) {
      if (now >= fx.end) continue
      // Follow a swap or FIFO promotion during the catch. The button stays
      // immediately usable even while its glyph is still in flight.
      if (fx.a === r.playerId && fx.cue.phase === 'pickup') {
        const queue = r.world.cars[fx.a].mc.queue
        const slot = queue[fx.cue.slot] === fx.cue.id ? fx.cue.slot : queue.indexOf(fx.cue.id)
        if (slot < 0) continue
        if (slot !== fx.slot) { fx.slot = slot; fx.pocket = undefined }
        if (!reduced && now - fx.start < catchTime) mask |= 1 << slot
      }
      if (fx.cue.phase === 'launch' && fx.cue.mode === 'self' && now > fx.start + .48) {
        const c = r.world.cars[fx.a]
        if (fx.cue.id === 'nitro' && !c.boost || fx.cue.id === 'shield' && !c.guard ||
          fx.cue.id === 'magnet' && !c.mc.magnet || fx.cue.id === 'scythe' && !c.mc.scythe) continue
      }
      active[count++] = fx
      if (now < fx.start) continue
      draw(fx, now)
      dirty = true
    }
    active.length = count
    lightPocket(mask)
  }
  function reset() {
    active.length = 0
    lightPocket(0)
    if (dirty) g.clearRect(0, 0, width, height)
    dirty = false
  }
  return { feedback, update, reset }
}
