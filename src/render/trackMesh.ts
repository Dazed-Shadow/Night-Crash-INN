import * as THREE from 'three'
import { buildDistrict } from './district.ts'
import { TOUR } from '../track/tour.ts'
import type { Track, TrackFrame, Vec3 } from '../track/track.ts'

const FLOOR = -14
const WALL_HEIGHT = 1.3
const WALL_THICKNESS = .45
const BONE = '#f7f3e8'
const INK = '#0b0a1f'

// One repeat is ~48 m. Bake the lane paint, rubber, strip reflections and
// floodlight pools into the same road texture so they mipmap together.
function asphaltTexture(accent: string) {
  const c = document.createElement('canvas')
  const w = c.width = 512, h = c.height = 1024
  const g = c.getContext('2d')!
  const image = g.createImageData(w, h)
  let seed = 123
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let x = 0; x < w; x++) {
    const wear = Math.sin(x / 16) * 2 + (rand() - .5) * 6
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4
      const v = wear + 24 * (rand() - .5)
      image.data[i] = 53 + v
      image.data[i+1] = 53 + v
      image.data[i+2] = 73 + v
      image.data[i+3] = 255
    }
  }
  g.putImageData(image, 0, 0)
  for (const x of [139,185,326,372]) {
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = '#08091a10'
      g.lineWidth = 2 + rand() * 10
      g.beginPath()
      const dx = x + (rand() - .5) * 42
      g.moveTo(dx, 0)
      g.bezierCurveTo(dx, 385, dx + rand() * 20, 641, dx, h)
      g.stroke()
    }
  }
  for (const x of [76,255,436]) {
    g.fillStyle = '#161426aa'
    g.fillRect(x, 0, 1, h)
  }
  for (const x of [0, w]) {
    const pool = g.createRadialGradient(x, h / 2, 0, x, h / 2, 490)
    pool.addColorStop(0, '#cedcff31')
    pool.addColorStop(1, '#cedcff00')
    g.fillStyle = pool
    g.fillRect(0, 0, w, h)
    const end = x ? -1 : 1
    const neon = g.createLinearGradient(x, 0, x + end * 64, 0)
    neon.addColorStop(0, accent + 'b8')
    neon.addColorStop(.34, accent + '35')
    neon.addColorStop(1, accent + '00')
    g.fillStyle = neon
    g.fillRect(x, 0, end * 64, h)
    g.fillStyle = BONE
    g.fillRect(x + end * 9, 0, end * 7, h)
    g.fillStyle = accent
    g.fillRect(x, 0, end * 6, h)
  }
  g.fillStyle = '#f5f5ff'
  for (let i = 0; i < 4; i++) g.fillRect(253, i * 256 + 70, 6, 116)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  t.wrapT = THREE.RepeatWrapping
  return t
}

export function disposeTrackMesh(group: THREE.Group): void {
  group.removeFromParent()
  group.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.geometry.dispose()
    obj.material.map?.dispose()
    obj.material.dispose()
  })
  group.clear()
}

function point(f: TrackFrame, x: number, lift = 0): Vec3 {
  return [
    f.pos[0] + f.right[0] * x + f.up[0] * lift,
    f.pos[1] + f.right[1] * x + f.up[1] * lift,
    f.pos[2] + f.right[2] * x + f.up[2] * lift,
  ]
}

// Coarse elsewhere, fine through the 20 m banking blends. Sample the exact
// joins so a wheel can't float at a change in slope.
function samples(track: Track) {
  const rows = [{ s: 0, f: track.frame(0) }]
  let start = 0
  function add(length: number, step: number) {
    const n = Math.ceil(length / step)
    for (let j = 1; j <= n; j++) {
      const s = start + length * j / n
      rows.push({ s, f: track.frame(s) })
    }
    start += length
  }
  for (const seg of track.def.segments) {
    if (seg.kind === 'straight') add(seg.length, 5)
    else {
      const length = seg.radius * seg.angle, blend = Math.min(20, length / 2)
      add(blend, 1.25)
      add(length - 2 * blend, 4)
      add(blend, 1.25)
    }
  }
  return rows
}

export function buildTrackMesh(track: Track): THREE.Group {
  const group = new THREE.Group()
  const { id, halfWidth: hw, apronWidth } = track.def
  const { accent } = TOUR.find(s => s.id === id) ?? TOUR[0]
  const rows = samples(track)
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  const repeats = Math.round(track.length / 48)
  for (let i = 0; i < rows.length; i++) {
    const { s, f } = rows[i]
    for (let j = 0; j <= 4; j++) {
      const k = pos.length / 3
      pos.push(...point(f, hw * (j / 2 - 1)))
      uv.push(j / 4, repeats * s / track.length)
      if (i && j) idx.push(k - 6, k - 5, k - 1, k - 1, k - 5, k)
    }
  }
  const road = new THREE.BufferGeometry()
  road.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  road.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  road.setIndex(idx)
  road.computeVertexNormals()
  const pavement = new THREE.Mesh(road, new THREE.MeshLambertMaterial({ map: asphaltTexture(accent) }))
  pavement.receiveShadow = true
  group.add(pavement)

  // One unlit batch for banked neon, barrier, apron, runoff and flag line.
  // Each strip shares its two vertices with the next span.
  const xyz: number[] = [], rgb: number[] = [], indices: number[] = []
  const color = new THREE.Color()
  function vertex(p: Vec3, paint: string) {
    color.set(paint)
    xyz.push(...p)
    rgb.push(color.r, color.g, color.b)
  }
  function quad(paint: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    const k = xyz.length / 3
    vertex(a, paint); vertex(b, paint); vertex(c, paint); vertex(d, paint)
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function strip(a: number, ay: number, b: number, by: number, paint: string, other = paint, slope = false) {
    for (let i = 0; i < rows.length; i++) {
      const k = xyz.length / 3, f = rows[i].f
      const p = point(f, b, by)
      if (slope) p[1] = FLOOR
      vertex(point(f, a, ay), paint)
      vertex(p, other)
      if (i) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }

  const turf = id === 'daytona' ? '#16445a' : id === 'talladega' ? '#233349' : '#332145'
  const inner = -hw - apronWidth, outer = hw + WALL_THICKNESS
  strip(inner, 0, -hw, 0, '#241f3f', '#17162f')
  strip(inner, .016, inner + .21, .016, accent)
  strip(inner, 0, inner - 42, 0, turf, INK, true)
  strip(outer, 0, outer + 42, 0, turf, INK, true)
  strip(hw, 0, hw, .24, accent)
  strip(hw, .24, hw, WALL_HEIGHT, '#171529', '#3c3255')
  strip(hw, WALL_HEIGHT, outer, WALL_HEIGHT, BONE)
  strip(outer, WALL_HEIGHT, outer, 0, '#24233c')

  // Angled stripes indicate closing speed and follow the plane of the wall.
  for (let i = 0; i < rows.length - 1; i++) {
    const { f, s } = rows[i]
    if (s % 32 >= 14 || rows[i+1].s - s < 3) continue
    const p = (d: number, h: number): Vec3 => point(track.frame(s + d), hw - .035, h)
    const paint = id === 'darlington' && f.curvature ? '#ffae51' : accent
    quad(paint, p(0,.24), p(1.3,.24), p(2.55,1.29), p(1.25,1.29))
    quad(BONE, p(1.8,.24), p(2.3,.24), p(3.55,1.29), p(3.05,1.29))
  }

  function stripe(s: number, end: number, left: number, right: number, paint: string, h = .026) {
    const a = track.frame(s), b = track.frame(end)
    quad(paint, point(a,left,h), point(a,right,h), point(b,right,h), point(b,left,h))
  }
  if (id === 'indy') {
    stripe(-.72, .72, -hw, hw, '#ffb07b')
    for (let i = 0; i < 4; i++) {
      const start = -.68 + .34 * i
      for (let j = 0; j < hw * 2 + (i % 2); j++) {
        const x = j - hw - (i % 2) * .5
        stripe(start, start + .29, Math.max(-hw, x), Math.min(hw, x + .95),
          ['#dd1c39','#fb462a','#9b133d'][(i + j) % 3], .043)
      }
    }
    for (const edge of [-.91, .73]) stripe(edge, edge + .18, -hw, hw, accent)
  } else {
    for (let row = 0; row < 2; row++) {
      for (let x = -hw; x < hw; x++) stripe(row - 1, row, x, x + 1, (x + row) % 2 ? BONE : INK)
    }
  }

  quad(INK, [-2200,FLOOR,-2200], [3000,FLOOR,-2200], [3000,FLOOR,2200], [-2200,FLOOR,2200])
  const edge = new THREE.BufferGeometry()
  edge.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  edge.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
  edge.setIndex(indices)
  group.add(new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))
  group.add(buildDistrict(track))
  return group
}
