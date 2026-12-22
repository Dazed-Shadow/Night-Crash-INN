import * as THREE from 'three'
import type { CarState, SimEvent } from '../sim/types.ts'
import type { Track, TrackFrame } from '../track/track.ts'

// Pooled sparks + tire smoke (two Points draw calls) and screen shake.
// All buffers are allocated once in createFx; nothing allocates per frame.

const SPARKS = 160
const SMOKE = 96

const VERT = `
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
uniform float uScale;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vAlpha = aAlpha;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / max(0.5, -mv.z);
}`
const FRAG = `
varying float vAlpha;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.15, 0.5, d)) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`

type Pool = {
  points: THREE.Points
  n: number
  cap: number
  cursor: number
  p: Float32Array
  v: Float32Array
  life: Float32Array
  maxLife: Float32Array
  size0: Float32Array
  grow: number
  gravity: number
  drag: number
  size: THREE.BufferAttribute
  alpha: THREE.BufferAttribute
  pos: THREE.BufferAttribute
  color: THREE.BufferAttribute
  uniforms: { uScale: { value: number } }
}

function makePool(scene: THREE.Scene, n: number, additive: boolean, grow: number, gravity: number, drag: number): Pool {
  const g = new THREE.BufferGeometry()
  const p = new Float32Array(n * 3)
  const pos = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)
  const size = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)
  const alpha = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)
  const color = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position', pos)
  g.setAttribute('aSize', size)
  g.setAttribute('aAlpha', alpha)
  g.setAttribute('aColor', color)
  const uniforms = { uScale: { value: 500 } }
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms,
    transparent: true, depthWrite: false, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
  const points = new THREE.Points(g, mat)
  points.frustumCulled = false
  scene.add(points)
  return {
    points, n, cap: n, cursor: 0, p, v: new Float32Array(n * 3),
    life: new Float32Array(n), maxLife: new Float32Array(n).fill(1), size0: new Float32Array(n),
    grow, gravity, drag, size, alpha, pos, color, uniforms,
  }
}

function emit(pl: Pool, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, r: number, g: number, b: number): void {
  const i = pl.cursor
  pl.cursor = (pl.cursor + 1) % pl.cap
  pl.p[i * 3] = x; pl.p[i * 3 + 1] = y; pl.p[i * 3 + 2] = z
  pl.v[i * 3] = vx; pl.v[i * 3 + 1] = vy; pl.v[i * 3 + 2] = vz
  pl.life[i] = life
  pl.maxLife[i] = life
  pl.size0[i] = size
  const c = pl.color.array as Float32Array
  c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b
}

function stepPool(pl: Pool, dt: number): void {
  const sz = pl.size.array as Float32Array
  const al = pl.alpha.array as Float32Array
  const damp = Math.exp(-pl.drag * dt)
  for (let i = 0; i < pl.n; i++) {
    if (pl.life[i] <= 0) { al[i] = 0; sz[i] = 0; continue }
    pl.life[i] -= dt
    const t = Math.max(0, pl.life[i]) / pl.maxLife[i] // 1 -> 0
    pl.v[i * 3] *= damp; pl.v[i * 3 + 1] = pl.v[i * 3 + 1] * damp - pl.gravity * dt; pl.v[i * 3 + 2] *= damp
    pl.p[i * 3] += pl.v[i * 3] * dt
    pl.p[i * 3 + 1] += pl.v[i * 3 + 1] * dt
    pl.p[i * 3 + 2] += pl.v[i * 3 + 2] * dt
    al[i] = pl.gravity > 0 ? t : t * 0.28
    sz[i] = pl.size0[i] * (1 + pl.grow * (1 - t))
  }
  pl.pos.needsUpdate = true; pl.size.needsUpdate = true; pl.alpha.needsUpdate = true; pl.color.needsUpdate = true
}

export type Fx = {
  reset(track: Track): void
  // call once per rendered frame with that frame's events; also records the cars update() reads for spin smoke
  onEvents(events: SimEvent[], cars: CarState[], playerId: number): void
  update(dt: number): void
  shakeOffset(): [number, number]
  setDensity(f: number): void
  // pixel height of the render target, used to size the point sprites
  setViewportHeight(px: number): void
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export function createFx(scene: THREE.Scene, track: Track): Fx {
  const sparks = makePool(scene, SPARKS, true, -0.6, 9, 0.8)
  const smoke = makePool(scene, SMOKE, false, 2.2, -0.6, 1.4)
  const fr: TrackFrame = { pos: [0, 0, 0], tangent: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], bank: 0, curvature: 0 }
  const out: [number, number] = [0, 0]
  let shake = 0
  let rumble = false
  let clock = 0
  let density = 1
  let lastCars: CarState[] = []

  const spark = (count: number, ecto=false) => {
    const n = Math.max(1, Math.round(count * density))
    for (let k = 0; k < n; k++) {
      const hot = Math.random()
      emit(sparks, fr.pos[0] + fr.up[0] * 0.4, fr.pos[1] + fr.up[1] * 0.4, fr.pos[2] + fr.up[2] * 0.4,
        fr.tangent[0] * rnd(-6, 14) + fr.up[0] * rnd(2, 7) + fr.right[0] * rnd(-3, 3),
        fr.tangent[1] * rnd(-6, 14) + fr.up[1] * rnd(2, 7) + fr.right[1] * rnd(-3, 3),
        fr.tangent[2] * rnd(-6, 14) + fr.up[2] * rnd(2, 7) + fr.right[2] * rnd(-3, 3),
        rnd(0.25, 0.6), rnd(0.18, 0.4)*(ecto?2.2:1), ecto?.13:1, ecto?1:0.55 + hot * 0.35, 0.2 + hot * 0.2)
    }
  }
  const puff = (count: number, big: number) => {
    const n = Math.max(1, Math.round(count * density))
    for (let k = 0; k < n; k++) {
      const g = rnd(0.55, 0.8)
      emit(smoke, fr.pos[0] + fr.right[0] * rnd(-0.8, 0.8) + fr.up[0] * 0.3, fr.pos[1] + fr.up[1] * 0.3, fr.pos[2] + fr.right[2] * rnd(-0.8, 0.8) + fr.up[2] * 0.3,
        rnd(-1.5, 1.5), rnd(0.4, 1.8), rnd(-1.5, 1.5), rnd(0.8, 1.6), big * rnd(0.8, 1.3), g, g, g + 0.05)
    }
  }
  const at = (s: number, x: number) => track.frameInto(fr, s, x)

  return {
    reset(next) {
      track = next
      lastCars = []
      shake = 0
      rumble = false
      for (const pool of [sparks, smoke]) pool.life.fill(0)
      stepPool(sparks, 0)
      stepPool(smoke, 0)
    },
    onEvents(events, cars, playerId) {
      for (let i = 0; i < events.length; i++) {
        const e = events[i]
        const a = cars[e.a]
        if (!a) continue
        const b = e.b !== undefined ? cars[e.b] : undefined
        const mine = e.a === playerId || e.b === playerId
        if (e.kind==='bumpDraft' && mine) {
          shake=Math.max(shake,.19)
        } else if (e.kind === 'sideswipe') {
          at(a.s, b ? (a.x + b.x) / 2 : a.x)
          spark(14)
          if (mine) shake = Math.max(shake, 0.35)
        } else if (e.kind === 'wall') {
          at(a.s, track.def.halfWidth)
          spark(18)
          if (mine) shake = Math.max(shake, 0.45)
        } else if (e.kind === 'crash' || e.kind === 'wreck') {
          at(a.s, b ? (a.x + b.x) / 2 : a.x)
          puff(12, 3.2)
          if(e.text==='ELIMINATED')spark(46,true)
          else spark(26)
          if (mine) shake = 1
        }
      }
      lastCars = cars
      rumble = !!cars[playerId]?.edgeWarn
    },
    update(dt) {
      clock += dt
      // spinning cars smoke at ~36 puffs/s each, independent of frame rate
      for (let i = 0; i < lastCars.length; i++) {
        const c = lastCars[i]
        // One emitter per pressed seam, from the lower lane.
        if (c.doorLoad>0 && !c.spin && c.v>12 && Math.random()<18*dt*density*c.doorLoad) {
          at(c.s-.5,c.x+c.mc.stats!.width*.5)
          spark(3)
        }
        if (c.v>16 && c.spin===0 && Math.abs(c.tireSlip)>4.4 && Math.random()<24*dt*density) {
          at(c.s-1.6,c.x+Math.sign(c.tireSlip)*.8)
          puff(1,1.1)
        }
        if (c.spin > 0 && Math.random() < 36 * dt * density) {
          at(c.s, c.x)
          puff(1, 2.4)
        }
      }
      shake *= Math.exp(-3.2 * dt)
      if (shake < 0.002) shake = 0
      stepPool(sparks, dt)
      stepPool(smoke, dt)
    },
    shakeOffset() {
      const amp = Math.max(shake, rumble ? 0.12 : 0) * 0.3
      out[0] = amp * Math.sin(clock * 71.3 + Math.sin(clock * 13.1) * 3)
      out[1] = amp * Math.sin(clock * 58.7 + 1.7)
      return out
    },
    setDensity(f) {
      density = Math.max(0.1, Math.min(1, f))
      sparks.cap = Math.max(8, Math.floor(SPARKS * density))
      smoke.cap = Math.max(8, Math.floor(SMOKE * density))
      sparks.cursor %= sparks.cap
      smoke.cursor %= smoke.cap
    },
    setViewportHeight(px) {
      // point size in pixels = worldSize * px / (2 tan(fov/2)) / depth
      const s = px / (2 * Math.tan((68 * Math.PI) / 360))
      sparks.uniforms.uScale.value = s
      smoke.uniforms.uScale.value = s
    },
  }
}
