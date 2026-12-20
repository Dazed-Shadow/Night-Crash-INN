import { ITEMS } from '../data/items.ts'
import type { PowerId } from '../sim/types.ts'

export const pocketSendTime = .155

// Shared between the tower, pocket, flight sprites and the track atlas.
// The holes in these silhouettes use even-odd winding, including on canvas.
export const shapes: Record<PowerId, string> = {
  nitro: 'M2 7L6 9 5 2 11 6 15 0 17 7 22 4 21 14Q21 17 17 18L17 23H14V20H13V23H11V20H10V23H7V18Q3 17 3 14ZM5 11L11 13Q8 19 5 14ZM19 11L13 13Q16 19 19 14Z',
  shield: 'M12 1l10 4v6q-1 7-10 12Q3 18 2 11V5ZM12 5v14q6-4 6-9V8Z',
  pulse: 'M1 9h6l4-9 3 16 2-7h7v4h-5l-5 11-3-15-1 4H1Z',
  oil: 'M12 1C10 6 4 10 4 15a8 8 0 1 0 16 0c0-5-6-9-8-14M7 14h2q0 3 3 3v3q-5 0-5-6',
  bomb: 'M10 6L9 2 14 1 13 6Q23 4 23 14Q23 24 12 22Q1 24 1 14Q1 5 10 6ZM5 14L6 9 11 14ZM19 14L18 9 13 14ZM5 16L10 17 12 15 14 17 19 16Q12 24 5 16Z',
  hook: 'M12 1a4 4 0 1 1-.1 0M12 3a2 2 0 1 0 .1 0M10 8h4v10q4 0 4-3l-2-1 6-5q2 12-10 14Q0 21 2 9l6 5-2 1q0 3 4 3Z',
  magnet: 'M2 2h7v5H2zm13 0h7v5h-7zM2 9h7v4a3 3 0 0 0 6 0V9h7v4a10 10 0 0 1-20 0Z',
  spikes: 'M0 20l4-12 3 9 5-15 5 15 3-9 4 12ZM1 21H23V23H1Z',
  scythe: 'M2 4Q20-1 23 18 18 9 10 9L7 23H3L6 8 2 8Z',
  thunder: 'M11 1h10l-7 8h7L5 24l5-11H3Z',
}
export const colors = Object.fromEntries(ITEMS.map(i => [i.id, i.color])) as Record<PowerId, string>
const graphics = new Map(ITEMS.map(i => [i.id,
  `<svg aria-hidden="true" viewBox="0 0 24 24" style="color:${i.color}"><path fill-rule="evenodd" fill="currentColor" d="${shapes[i.id as PowerId]}"/></svg>`]))
export const itemGlyph = (id: string) => graphics.get(id) ?? ''

export const infinityPath = 'M48 16C36 5 30 4 20 4C0 4 0 28 20 28C40 28 56 4 76 4C96 4 96 28 76 28C66 28 60 27 48 16Z'
export const pocket = `<i class="pocket" aria-hidden="true"><svg viewBox="0 0 96 32" fill="none"><path d="${infinityPath}" stroke="currentColor" stroke-width="5"/><path d="${infinityPath}" stroke="#fff" stroke-width="1.3"/></svg><span></span></i>`

export function paintGlyph(g: CanvasRenderingContext2D, id: PowerId, size: number) {
  g.save()
  g.scale(size / 24, size / 24)
  g.translate(-12, -12)
  g.fillStyle = colors[id]
  g.fill(new Path2D(shapes[id]), 'evenodd')
  g.restore()
}
