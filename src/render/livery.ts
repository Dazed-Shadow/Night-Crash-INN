import type { CarLook } from '../sim/types.ts'

// Livery canvas layout (width 2*size, height size), used by carMesh decals:
//   top half    : door/flank panel, 4:1 aspect, drawn on both sides of the car
//   bottom-left : square roof number plate (top of the plate points at the car's nose)
// Background is transparent so the decals sit on the vertex-coloured body.
// Only the number and the invented sponsor word are drawn. look.label (the driver name) is for HUD and results, never the body.

const INK = '#0B1726'

function fitText(g: CanvasRenderingContext2D, text: string, maxW: number, px: number, weight = '900'): void {
  let s = px
  g.font = `${weight} ${s}px "Arial Black", Impact, system-ui, sans-serif`
  while (g.measureText(text).width > maxW && s > 6) {
    s -= 2
    g.font = `${weight} ${s}px "Arial Black", Impact, system-ui, sans-serif`
  }
}

export function drawLivery(look: CarLook, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = size * 2
  c.height = size
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  const half = size / 2 // side panel is (2*size) x (size/2)
  const num = String(look.number)

  // --- side panel ---
  g.fillStyle = look.secondary
  g.fillRect(0, half * 0.72, size * 2, half * 0.28) // lower stripe
  // number plate in the middle of the door
  const cx = size, cy = half * 0.46
  g.fillStyle = 'rgba(11,23,38,0.82)'
  g.beginPath()
  g.arc(cx, cy, half * 0.46, 0, Math.PI * 2)
  g.fill()
  g.lineWidth = Math.max(2, size / 64)
  g.strokeStyle = '#ffffff'
  g.stroke()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  fitText(g, num, half * 0.78, half * 0.78)
  g.lineJoin = 'round'
  g.lineWidth = Math.max(3, size / 40)
  g.strokeStyle = INK
  g.strokeText(num, cx, cy + half * 0.03)
  g.fillStyle = '#ffffff'
  g.fillText(num, cx, cy + half * 0.03)
  // sponsor text left and right of the plate, on the stripe
  fitText(g, look.sponsor, size * 0.62, half * 0.2, '800')
  g.fillStyle = '#ffffff'
  g.strokeStyle = INK
  g.lineWidth = 3
  g.strokeText(look.sponsor, size * 0.5, half * 0.86)
  g.fillText(look.sponsor, size * 0.5, half * 0.86)
  g.strokeText(look.sponsor, size * 1.5, half * 0.86)
  g.fillText(look.sponsor, size * 1.5, half * 0.86)

  // --- roof plate (bottom-left square, `half` px) ---
  const rx = 0, ry = half
  g.fillStyle = look.secondary
  g.fillRect(rx, ry, half, half)
  g.fillStyle = look.primary
  g.fillRect(rx + half * 0.06, ry + half * 0.06, half * 0.88, half * 0.88)
  fitText(g, num, half * 0.8, half * 0.82)
  g.lineJoin = 'round'
  g.lineWidth = Math.max(3, size / 32)
  g.strokeStyle = INK
  g.strokeText(num, rx + half / 2, ry + half * 0.53)
  g.fillStyle = '#ffffff'
  g.fillText(num, rx + half / 2, ry + half * 0.53)
  return c
}
