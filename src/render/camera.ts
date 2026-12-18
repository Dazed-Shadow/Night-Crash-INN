import * as THREE from 'three'
import type { Track, TrackFrame } from '../track/track.ts'
import type { CarState } from '../sim/types.ts'

const scratch: TrackFrame = { pos: [0, 0, 0], tangent: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], bank: 0, curvature: 0 }
const want = new THREE.Vector3()
const look = new THREE.Vector3()
const wantUp = new THREE.Vector3()

type CamState = { init: boolean; up: THREE.Vector3; look: THREE.Vector3 }
const states = new WeakMap<THREE.PerspectiveCamera, CamState>()

function stateFor(cam: THREE.PerspectiveCamera): CamState {
  let st = states.get(cam)
  if (!st) {
    st = { init: false, up: new THREE.Vector3(0, 1, 0), look: new THREE.Vector3() }
    states.set(cam, st)
  }
  return st
}

// Chase: 9 m behind and 3.2 m above along the track frame, smoothed. Hood: at the windshield.
// Call once per rendered frame. Resets (snaps) when the mode changes or after a teleport.
export function updateCamera(cam: THREE.PerspectiveCamera, track: Track, car: CarState, mode: 'chase' | 'hood', dt: number): void {
  const st = stateFor(cam)
  if (mode === 'chase') {
    track.frameInto(scratch, car.s - 9, car.x)
    want.set(scratch.pos[0] + scratch.up[0] * 3.2, scratch.pos[1] + scratch.up[1] * 3.2, scratch.pos[2] + scratch.up[2] * 3.2)
    wantUp.set(scratch.up[0], scratch.up[1], scratch.up[2])
    track.frameInto(scratch, car.s + 16, car.x * 0.6)
    look.set(scratch.pos[0] + scratch.up[0] * 0.8, scratch.pos[1] + scratch.up[1] * 0.8, scratch.pos[2] + scratch.up[2] * 0.8)
  } else {
    track.frameInto(scratch, car.s + 0.6, car.x)
    want.set(scratch.pos[0] + scratch.up[0] * 1.3, scratch.pos[1] + scratch.up[1] * 1.3, scratch.pos[2] + scratch.up[2] * 1.3)
    wantUp.set(scratch.up[0], scratch.up[1], scratch.up[2])
    track.frameInto(scratch, car.s + 40, car.x)
    look.set(scratch.pos[0] + scratch.up[0] * 1.2, scratch.pos[1] + scratch.up[1] * 1.2, scratch.pos[2] + scratch.up[2] * 1.2)
  }
  // hood follows the car rigidly; chase eases in. dt <= 0 or first call snaps.
  const k = !st.init || dt <= 0 ? 1 : mode === 'hood' ? 1 : 1 - Math.exp(-dt * 9)
  const upK = !st.init || dt <= 0 ? 1 : 1 - Math.exp(-dt * 4) // roll with the bank, a little lazily
  if (!st.init || cam.position.distanceToSquared(want) > 40 * 40) {
    cam.position.copy(want)
    st.look.copy(look)
    st.up.copy(wantUp)
  } else {
    cam.position.lerp(want, k)
    st.look.lerp(look, k)
    st.up.lerp(wantUp, upK).normalize()
  }
  st.init = true
  cam.up.copy(st.up)
  cam.lookAt(st.look)
}

// Forget smoothing (e.g. when switching between debug camera modes).
export function resetCamera(cam: THREE.PerspectiveCamera): void {
  const st = states.get(cam)
  if (st) st.init = false
}
