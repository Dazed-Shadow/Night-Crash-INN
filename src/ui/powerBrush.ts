import { colors, paintGlyph } from '../render/powerArt.ts'
import type { PowerId } from '../sim/types.ts'

export type Point = { x: number; y: number }
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const tau = 2 * Math.PI
const white = '#fff9ea'
const ink = '#110b26'

// Only the ten reusable stamps use blurred shadows. Trails use layered strokes.
export function createBrush(g: CanvasRenderingContext2D) {
  const stamps = new Map<PowerId, HTMLCanvasElement>()
  function stamp(id: PowerId) {
    let c = stamps.get(id)
    if (c) return c
    c = document.createElement('canvas')
    c.width = c.height = 112
    const pen = c.getContext('2d')!
    pen.translate(56, 56)
    pen.beginPath()
    // Group close-range threats, ranged attacks and defensive powers
    // by outline, in addition to each power's existing glyph and colour.
    const sides=id==='spikes'||id==='bomb'||id==='oil'?3:
      id==='hook'||id==='pulse'||id==='thunder'||id==='scythe'?4:8
    const radius=sides===3?46:sides===4?43:38
    for(let j=0;j<sides;j++){
      const a=j*tau/sides-Math.PI*.5
      pen.lineTo(radius*Math.cos(a),radius*Math.sin(a)+(sides===3?5:0))
    }
    pen.closePath()
    pen.lineJoin='round'
    pen.shadowBlur = 15
    pen.strokeStyle = pen.shadowColor = colors[id]
    pen.lineWidth = 7
    pen.stroke()
    pen.shadowBlur = 0
    const shell=pen.createLinearGradient(0,-32,0,32)
    shell.addColorStop(0,'#303954')
    shell.addColorStop(.62,ink)
    shell.addColorStop(1,'#050815')
    pen.fillStyle=shell
    pen.fill()
    pen.lineWidth = 2
    pen.strokeStyle = white
    pen.stroke()
    if(sides===3)pen.translate(0,4)
    paintGlyph(pen,id,sides===3?35:sides===4?42:51)
    stamps.set(id, c)
    return c
  }
  function glyph(id: PowerId, p: Point, r: number) {
    g.drawImage(stamp(id), p.x - r, p.y - r, r * 2, r * 2)
  }
  function stroke(color: string, width: number) {
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  function neon(color: string, width: number) {
    stroke(color + '46', width * 2.5)
    stroke(color, width)
    stroke(white, width * .35)
  }
  function ring(p: Point, rx: number, ry: number, color: string, start = 0, end = tau, tilt = 0) {
    g.beginPath()
    g.ellipse(p.x, p.y, rx, ry, tilt, start, end)
    neon(color, clamp(rx * .05, 1.2, 3))
  }
  function burst(p: Point, color: string, r: number, time: number, rays = 9) {
    const f = clamp(time)
    if (f === 1) return
    g.save()
    g.globalAlpha *= 1 - f
    const scale = Math.sqrt(f)
    const size = r * (.25 + scale)
    ring(p, size, size * .68, color)
    g.beginPath()
    for (let i = 0; i < rays; i++) {
      const a = i * tau / rays + .26
      const length = size * (1.05 + .6 * Math.sin(i * 5.3) ** 2)
      const x = Math.cos(a) * length, y = Math.sin(a) * length
      g.moveTo(p.x + x * scale, p.y + y * scale)
      g.lineTo(p.x + x, p.y + y)
    }
    neon(color, 2.7)
    g.restore()
  }
  function flight(from: Point, to: Point, t: number, id: PowerId, size: number, lift: number) {
    const x = to.x - from.x, y = to.y - from.y
    const u = clamp(t)
    const bend = (v: number) => y * v - lift * 4 * v * (1 - v)
    const start = Math.max(0, u - .38)
    g.beginPath()
    g.moveTo(from.x + x * start, from.y + bend(start))
    for (let i = 1; i <= 8; i++) {
      const v = start + (u - start) * i / 8
      g.lineTo(from.x + x * v, from.y + bend(v))
    }
    neon(colors[id], size * .16)
    g.fillStyle = white
    for (let i = 1; i < 6; i++) {
      const v = u - i * .067
      if (v > 0) g.fillRect(from.x + x * v, from.y + bend(v) + Math.sin(i * 2 + u * 4) * size * .32, 3, 3)
    }
    const head = { x: from.x + x * u, y: from.y + bend(u) }
    glyph(id, head, size * (.81 + .25 * Math.sin(u * Math.PI)))
  }
  function chain(from: Point, to: Point, t: number, size: number) {
    const x = (to.x - from.x) * clamp(t), y = (to.y - from.y) * clamp(t)
    const distance = Math.hypot(x, y), count = clamp(Math.ceil(distance / 10), 1, 46)
    g.save()
    g.translate(from.x, from.y)
    g.rotate(Math.atan2(y, x))
    g.beginPath()
    for (let i = 0; i < count; i++) {
      const cx = (i + .5) * distance / count
      const rx = distance / count * .64
      g.moveTo(cx + rx, 0)
      g.ellipse(cx, 0, rx, i % 2 ? 1 : 3.5, 0, 0, tau)
    }
    stroke(ink, 4.5)
    stroke(colors.hook, 2.15)
    g.restore()
    glyph('hook', { x: from.x + x, y: from.y + y }, size)
  }
  function bolt(p: Point, radius: number, fraction: number) {
    g.beginPath()
    g.moveTo(p.x, p.y)
    const step = p.y * clamp(fraction) / 10
    for (let i = 1; i <= 10; i++) {
      const x = p.x + (i % 2 ? -.5 : .6) * radius * Math.cos(i * .7)
      const y = p.y - i * step
      g.lineTo(x, y)
      if (i === 3 || i === 6) {
        const dx = (i === 3 ? -1 : 1) * radius
        g.lineTo(x + dx * .7, y + step * .2)
        g.lineTo(x + dx * 1.5, y + step * 1.4)
        g.moveTo(x, y)
      }
    }
    neon(colors.thunder, clamp(radius * .15, 3, 7))
  }
  return { glyph, ring, burst, flight, chain, bolt, neon }
}
