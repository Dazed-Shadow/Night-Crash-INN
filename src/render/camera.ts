import * as THREE from 'three'
import type { Track, TrackFrame } from '../track/track.ts'
import type { CarState } from '../sim/types.ts'

const scratch: TrackFrame = { pos: [0, 0, 0], tangent: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], bank: 0, curvature: 0 }
const want = new THREE.Vector3()
const look = new THREE.Vector3()
const wantUp = new THREE.Vector3()

type CamState = { init: boolean; up: THREE.Vector3; x: number; lead: number }
const states = new WeakMap<THREE.PerspectiveCamera, CamState>()

// Fraction of the track bank the chase camera rolls with (keeps the horizon readable on a phone).
export const CHASE_ROLL = 0.6
const CHASE_BACK = 9
const CHASE_UP = 3.2
const worldUp = new THREE.Vector3(0, 1, 0)

function stateFor(cam: THREE.PerspectiveCamera): CamState {
  let st = states.get(cam)
  if (!st) {
    st = { init: false, up: new THREE.Vector3(0, 1, 0), x: 0, lead: 0 }
    states.set(cam, st)
  }
  return st
}

// Chase: exactly 9 m behind (along s) and 3.2 m above the track frame at any speed. Only the lateral
// offset and the roll are smoothed, so the follow distance cannot grow with speed. Hood: rigid at the windshield.
// Call once per rendered frame. Snaps on first call, dt <= 0, or after a teleport.
export function updateCamera(cam: THREE.PerspectiveCamera, track: Track, car: Pick<CarState, 's' | 'x'> & Partial<Pick<CarState,'yaw'|'pitch'|'roll'>>, mode: 'chase' | 'hood', dt: number): void {
  const st = stateFor(cam)
  const snap = !st.init || dt <= 0 || Math.abs(car.x-st.x)>4
  const yaw=Math.max(-.18,Math.min(.18,car.yaw??0))
  st.lead=snap?yaw:st.lead+(yaw-st.lead)*(1-Math.exp(-dt*8))
  if (mode === 'chase') {
    st.x = snap ? car.x : st.x + (car.x - st.x) * (1 - Math.exp(-dt * 7))
    track.frameInto(scratch, car.s - CHASE_BACK, st.x)
    want.set(scratch.pos[0] + scratch.up[0] * CHASE_UP, scratch.pos[1] + scratch.up[1] * CHASE_UP, scratch.pos[2] + scratch.up[2] * CHASE_UP)
    wantUp.set(scratch.up[0], scratch.up[1], scratch.up[2])
    track.frameInto(scratch, car.s + 16, car.x*.89 + st.lead*4)
    look.set(scratch.pos[0] + scratch.up[0] * 0.8, scratch.pos[1] + scratch.up[1] * 0.8, scratch.pos[2] + scratch.up[2] * 0.8)
    wantUp.lerpVectors(worldUp, wantUp, CHASE_ROLL).normalize()
  } else {
    st.x = car.x
    track.frameInto(scratch, car.s + 0.6, car.x)
    want.set(scratch.pos[0] + scratch.up[0] * 1.3, scratch.pos[1] + scratch.up[1] * 1.3, scratch.pos[2] + scratch.up[2] * 1.3)
    wantUp.set(scratch.up[0], scratch.up[1], scratch.up[2])
    track.frameInto(scratch, car.s + 40, car.x+st.lead*26)
    const rise=1.2+(car.pitch??0)*10
    look.set(scratch.pos[0] + scratch.up[0] * rise, scratch.pos[1] + scratch.up[1] * rise, scratch.pos[2] + scratch.up[2] * rise)
  }
  if (snap || mode === 'hood') st.up.copy(wantUp)
  else st.up.lerp(wantUp, 1 - Math.exp(-dt * 4)).normalize()
  st.init = true
  cam.position.copy(want)
  cam.up.copy(st.up)
  cam.lookAt(look)
  if(car.roll)cam.rotateZ(-car.roll*(mode==='hood'?.64:.26))
}

// Forget smoothing (e.g. when switching between debug camera modes).
export function resetCamera(cam: THREE.PerspectiveCamera): void {
  const st = states.get(cam)
  if (st) st.init = false
}

// Tall helmets on a following car can eclipse the player. Test the actual
// camera-to-player corridor in world space so wraps and lateral lag are safe.
export function blocksChase(camera: THREE.Vector3, player: THREE.Vector3, other: THREE.Vector3, hidden: boolean): boolean {
  const x=player.x-camera.x, z=player.z-camera.z
  const dx=other.x-camera.x, dz=other.z-camera.z
  const length2=x*x+z*z
  if (length2<1) return false
  const t=(dx*x+dz*z)/length2
  if(t < -.25 || t > .65) return false
  const cross=dx*z-dz*x
  const radius=hidden ? 1.95 : 1.65
  return cross*cross < radius*radius*length2
}
