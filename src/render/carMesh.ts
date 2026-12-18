import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { CarLook, CarState } from '../sim/types.ts'
import type { TrackFrame } from '../track/track.ts'
import { drawLivery } from './livery.ts'

// Car-local axes: +X forward, +Y up, +Z right (matches track tangent / up / right).
// Wheels touch y = 0. Two draw calls per car: the vertex-coloured body and the livery decals.

const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true })
const lowMat = new THREE.MeshLambertMaterial({ color: '#ffffff' })
const lowGeo = new THREE.BoxGeometry(4.6, 1.2, 1.9).translate(0, 0.75, 0)
const lowCache = new Map<string, THREE.MeshLambertMaterial>()

function part(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string, topInset = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
  if (topInset > 0) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) * (1 - topInset * 1.4))
        p.setZ(i, p.getZ(i) * (1 - topInset))
      }
    }
  }
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  paint(g, color)
  return g
}

function paint(g: THREE.BufferGeometry, color: string): void {
  const c = new THREE.Color(color)
  const n = g.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
}

function wheel(x: number, z: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.36, 0.36, 0.32, 10).rotateX(Math.PI / 2).translate(x, 0.36, z)
  paint(g, '#101418')
  return g
}

function bodyGeometry(look: CarLook): THREE.BufferGeometry {
  const parts = [
    part(-2.3, 2.3, 0.28, 1.0, -0.95, 0.95, look.primary), // lower body
    part(-0.5, 1.1, 1.0, 1.55, -0.78, 0.78, '#0d1722', 0.16), // greenhouse (glass)
    part(-0.5, 1.1, 1.55, 1.6, -0.62, 0.62, look.primary), // roof panel
    part(0.2, 2.25, 1.0, 1.04, -0.16, 0.16, look.secondary), // hood stripe
    part(-2.35, -2.0, 1.0, 1.04, -0.9, 0.9, look.primary), // deck lid
    part(-2.45, -2.05, 1.32, 1.38, -0.95, 0.95, look.secondary), // spoiler blade
    part(-2.3, -2.2, 1.0, 1.32, -0.7, -0.6, look.secondary), // spoiler posts
    part(-2.3, -2.2, 1.0, 1.32, 0.6, 0.7, look.secondary),
    part(2.1, 2.45, 0.2, 0.34, -0.9, 0.9, '#101418'), // splitter
    wheel(1.45, 0.95), wheel(1.45, -0.95), wheel(-1.45, 0.95), wheel(-1.45, -0.95),
  ]
  const merged = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return merged
}

// Decal quads: both door/flank panels and the roof plate, UV-mapped into the livery canvas.
// Canvas layout: side panel = top half (v 0.5..1), roof plate = bottom-left square (u 0..0.25, v 0..0.5).
function decalGeometry(): THREE.BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const quad = (v: number[][], t: number[][]) => {
    const base = pos.length / 3
    for (let i = 0; i < 4; i++) { pos.push(...v[i]); uv.push(...t[i]) }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const x0 = -1.5, x1 = 1.5, y0 = 0.3, y1 = 0.3 + 3 / 4 // 3.0 m x 0.75 m, aspect 4:1
  const z = 0.958
  // right side (+z): viewer's right is +x, so u grows with x
  quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 0.5], [1, 0.5], [1, 1], [0, 1]])
  // left side (-z): viewer's right is -x
  quad([[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]], [[0, 0.5], [1, 0.5], [1, 1], [0, 1]])
  // roof (+y): viewed from behind and above, up-screen is +x (nose), right is +z
  const ry = 1.605, r0x = -0.46, r1x = 1.06, r0z = -0.6, r1z = 0.6
  quad([[r0x, ry, r0z], [r0x, ry, r1z], [r1x, ry, r1z], [r1x, ry, r0z]], [[0, 0], [0.25, 0], [0.25, 0.5], [0, 0.5]])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

const decalGeo = decalGeometry()

export type CarGroup = THREE.Group & { userData: { high: THREE.Object3D; low: THREE.Object3D } }

export function buildCar(look: CarLook): THREE.Group {
  const group = new THREE.Group()
  const body = new THREE.Mesh(bodyGeometry(look), bodyMat)
  body.castShadow = true

  const tex = new THREE.CanvasTexture(drawLivery(look, 256))
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const decalMat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide })
  const decals = new THREE.Mesh(decalGeo, decalMat)

  const high = new THREE.Group()
  high.add(body, decals)

  let m = lowCache.get(look.primary)
  if (!m) { m = lowMat.clone(); m.color.set(look.primary); lowCache.set(look.primary, m) }
  const low = new THREE.Mesh(lowGeo, m)
  low.visible = false

  group.add(high, low)
  group.userData.high = high
  group.userData.low = low
  group.matrixAutoUpdate = true
  return group
}

// Level-of-detail: at quality level >= 3, cars farther than LOD_FAR render as a box; they switch
// back below LOD_NEAR. In between the current state is kept (hysteresis, no flicker).
export const LOD_FAR = 125
export const LOD_NEAR = 115

export function lodNext(isLow: boolean, dist: number, level: number): boolean {
  if (level < 3) return false
  if (dist > LOD_FAR) return true
  if (dist < LOD_NEAR) return false
  return isLow
}

export function setCarLow(group: THREE.Group, low: boolean): void {
  const u = group.userData as CarGroup['userData']
  if (u.low.visible === low) return
  u.low.visible = low
  u.high.visible = !low
}

export function applyCarLod(groups: THREE.Group[], camPos: THREE.Vector3, level: number): void {
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i]
    setCarLow(g, lodNext((g.userData as CarGroup['userData']).low.visible, g.position.distanceTo(camPos), level))
  }
}

const basis = new THREE.Matrix4()
const qBase = new THREE.Quaternion()
const qLocal = new THREE.Quaternion()
const eLocal = new THREE.Euler()
const vT = new THREE.Vector3()
const vU = new THREE.Vector3()
const vR = new THREE.Vector3()

// Place a car on the track frame computed for (car.s, car.x): yaw follows the velocity direction,
// lean follows lateral speed, and a spinning car adds a yaw whirl.
export function placeCar(group: THREE.Group, frame: TrackFrame, car: CarState): void {
  group.position.set(frame.pos[0], frame.pos[1], frame.pos[2])
  vT.set(frame.tangent[0], frame.tangent[1], frame.tangent[2])
  vU.set(frame.up[0], frame.up[1], frame.up[2])
  vR.set(frame.right[0], frame.right[1], frame.right[2])
  basis.makeBasis(vT, vU, vR)
  qBase.setFromRotationMatrix(basis)
  // +vx moves toward the track's right; a positive rotation about +Y turns toward the left, hence the minus
  const yaw = -Math.atan2(car.vx, Math.max(car.v, 1)) + (car.spin > 0 ? car.spin * 9 : 0)
  const roll = Math.max(-0.07, Math.min(0.07, -car.vx * 0.012))
  eLocal.set(roll, yaw, 0, 'YXZ')
  qLocal.setFromEuler(eLocal)
  group.quaternion.copy(qBase).multiply(qLocal)
}
