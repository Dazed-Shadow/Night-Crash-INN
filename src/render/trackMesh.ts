import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Track, TrackFrame } from '../track/track.ts'

// Static track scenery, merged into five draw calls: surface (ribbon + skirts + run-off),
// markings, wall, grandstands and ground.

const STEP = 2 // metres between ribbon samples
const GROUND_Y = -14
const WALL_H = 1.3
const WALL_T = 0.45
const RUNOFF = 45 // lateral extent of the grass beyond each edge
const RUNOFF_DROP = 0.16 // metres of drop per metre of run-off

type Builder = { pos: number[]; col: number[]; idx: number[] }
const newBuilder = (): Builder => ({ pos: [], col: [], idx: [] })
const c3 = new THREE.Color()

function toGeometry(b: Builder): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3))
  g.setIndex(b.idx)
  g.computeVertexNormals()
  return g
}

type Pt = [number, number, number]
type Samples = { n: number; f: TrackFrame[] }

// Add a quad strip along the loop between the lines `a(i)` and `z(i)`, coloured per sample
// (optionally a different colour on the `z` side for a fade).
function strip(
  b: Builder, sm: Samples,
  a: (i: number) => Pt, z: (i: number) => Pt,
  color: (i: number) => string, colorEnd?: (i: number) => string,
): void {
  for (let i = 0; i <= sm.n; i++) {
    const base = b.pos.length / 3
    const pa = a(i), pz = z(i)
    b.pos.push(...pa, ...pz)
    c3.set(color(i)); b.col.push(c3.r, c3.g, c3.b)
    c3.set((colorEnd ?? color)(i)); b.col.push(c3.r, c3.g, c3.b)
    if (i < sm.n) {
      b.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3)
    }
  }
}

function sampleTrack(track: Track): Samples {
  const n = Math.round(track.length / STEP)
  const f: TrackFrame[] = []
  for (let i = 0; i <= n; i++) f.push(track.frame((i / n) * track.length, 0))
  return { n, f }
}

const lat = (sm: Samples, x: number, lift = 0) => (i: number): Pt => {
  const fr = sm.f[i]
  return [
    fr.pos[0] + fr.right[0] * x + fr.up[0] * lift,
    fr.pos[1] + fr.right[1] * x + fr.up[1] * lift,
    fr.pos[2] + fr.right[2] * x + fr.up[2] * lift,
  ]
}

function windowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#16212f'
  g.fillRect(0, 0, 128, 128)
  let seed = 7
  const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const lit = r() > 0.35
      g.fillStyle = lit ? (r() > 0.5 ? '#F2B705' : '#ffe9a8') : '#0f1a27'
      g.fillRect(x * 16 + 3, y * 16 + 4, 10, 8)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function buildStands(track: Track): THREE.Mesh {
  const hw = track.def.halfWidth
  const geos: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const yAxis = new THREE.Vector3(0, 1, 0)
  const standAt = (s: number, lenA: number) => {
    const fr = track.frame(s, 0)
    const yaw = Math.atan2(-fr.tangent[2], fr.tangent[0])
    q.setFromAxisAngle(yAxis, yaw)
    const out = hw + 22
    const groundY = fr.right[1] * (hw + WALL_T) - (out - hw) * RUNOFF_DROP
    for (const [d, h, depth] of [[0, 9, 6], [6, 15, 6]]) {
      const g = new THREE.BoxGeometry(lenA, h, depth)
      // box UVs 0..1 per face; scale so windows repeat at a steady real-world size
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * lenA / 9, uv.getY(i) * h / 9)
      m.compose(
        new THREE.Vector3(fr.pos[0] + fr.right[0] * (out + d), groundY + h / 2 - 1, fr.pos[2] + fr.right[2] * (out + d)),
        q, new THREE.Vector3(1, 1, 1),
      )
      // the box's local +Z is the track's right once yawed (yaw rotates +X onto the tangent)
      geos.push(g.applyMatrix4(m))
    }
  }
  for (const s of [20, 55, 90, 430, 465, 500, 190, 340, 610, 750]) standAt(s % track.length, 28)
  const merged = mergeGeometries(geos)!
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', map: windowTexture(), emissive: '#ffffff', emissiveMap: null })
  mat.emissiveMap = mat.map
  mat.emissiveIntensity = 0.9
  return new THREE.Mesh(merged, mat)
}

export function buildTrackMesh(track: Track): THREE.Group {
  const group = new THREE.Group()
  const hw = track.def.halfWidth
  const aw = track.def.apronWidth
  const sm = sampleTrack(track)

  // ---- surface: apron, asphalt, skirts and grass run-off ----
  const surf = newBuilder()
  const asphalt = (i: number) => (Math.floor(i / 4) % 2 ? '#2b3745' : '#2f3c4b')
  strip(surf, sm, lat(sm, -hw - aw), lat(sm, -hw), () => '#1b2633') // apron, darker
  strip(surf, sm, lat(sm, -hw), lat(sm, hw), asphalt)
  // inner run-off: grass sloping away from the apron edge, fading to the ground colour
  const inner = lat(sm, -hw - aw)
  strip(surf, sm, inner, (i) => {
    const p = inner(i)
    return [p[0] + sm.f[i].right[0] * -RUNOFF, p[1] - RUNOFF * RUNOFF_DROP, p[2] + sm.f[i].right[2] * -RUNOFF]
  }, () => '#1d4a31', () => '#0f2a1d')
  // outer: wall base to run-off
  const outerEdge = lat(sm, hw + WALL_T)
  strip(surf, sm, outerEdge, (i) => {
    const p = outerEdge(i)
    return [p[0] + sm.f[i].right[0] * RUNOFF, p[1] - RUNOFF * RUNOFF_DROP, p[2] + sm.f[i].right[2] * RUNOFF]
  }, () => '#1d4a31', () => '#0f2a1d')
  const surfMesh = new THREE.Mesh(toGeometry(surf), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  surfMesh.receiveShadow = true
  group.add(surfMesh)

  // ---- markings: edge lines, dashed lane stripe, start/finish checker ----
  const mk = newBuilder()
  const lift = 0.04
  strip(mk, sm, lat(sm, -hw + 0.2, lift), lat(sm, -hw + 0.55, lift), () => '#e8edf2')
  strip(mk, sm, lat(sm, hw - 0.55, lift), lat(sm, hw - 0.2, lift), () => '#e8edf2')
  // dashed centre line: separate short strips (one dash = 3 samples of 4)
  for (let i = 0; i < sm.n; i += 4) {
    const sub: Samples = { n: 3, f: sm.f.slice(i, i + 4) }
    if (sub.f.length < 4) continue
    strip(mk, sub, lat(sub, -0.12, lift), lat(sub, 0.12, lift), () => '#cfd8e0')
  }
  // checkered start/finish line at s = 0: 2 rows of squares across the track
  const cols = Math.round((hw * 2) / 1)
  for (let r = 0; r < 2; r++) {
    for (let cI = 0; cI < cols; cI++) {
      const x0 = -hw + cI, x1 = x0 + 1
      const s0 = r * 1 - 1, s1 = s0 + 1
      const f0 = track.frame(s0, 0), f1 = track.frame(s1, 0)
      const P = (f: TrackFrame, x: number): Pt => [
        f.pos[0] + f.right[0] * x + f.up[0] * lift * 1.5,
        f.pos[1] + f.right[1] * x + f.up[1] * lift * 1.5,
        f.pos[2] + f.right[2] * x + f.up[2] * lift * 1.5,
      ]
      const base = mk.pos.length / 3
      mk.pos.push(...P(f0, x0), ...P(f0, x1), ...P(f1, x0), ...P(f1, x1))
      c3.set((cI + r) % 2 ? '#f4f6f8' : '#0B1726')
      for (let k = 0; k < 4; k++) mk.col.push(c3.r, c3.g, c3.b)
      mk.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3)
    }
  }
  const mkMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  group.add(new THREE.Mesh(toGeometry(mk), mkMat))

  // ---- SAFER-barrier wall on the outside: inner face + top, alternating panels ----
  const wl = newBuilder()
  const panel = (i: number) => (Math.floor(i / 4) % 2 ? '#c9d2db' : '#4A7BAA')
  strip(wl, sm, lat(sm, hw, 0), lat(sm, hw, WALL_H), panel)
  strip(wl, sm, lat(sm, hw, WALL_H), lat(sm, hw + WALL_T, WALL_H), () => '#e6ebf0')
  strip(wl, sm, lat(sm, hw + WALL_T, WALL_H), lat(sm, hw + WALL_T, 0), () => '#6c7a89')
  const wallMesh = new THREE.Mesh(toGeometry(wl), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  wallMesh.castShadow = false
  wallMesh.receiveShadow = true
  group.add(wallMesh)

  // ---- grandstands with lit windows ----
  group.add(buildStands(track))

  // ---- ground (below everything; fog hides the edge) ----
  let cx = 0, cz = 0
  for (let i = 0; i < sm.n; i++) { cx += sm.f[i].pos[0]; cz += sm.f[i].pos[2] }
  cx /= sm.n; cz /= sm.n
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(cx, GROUND_Y, cz),
    new THREE.MeshLambertMaterial({ color: '#0f2a1d' }),
  )
  group.add(ground)
  return group
}
