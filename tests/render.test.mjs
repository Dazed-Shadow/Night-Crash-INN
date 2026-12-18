import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { updateCamera } from '../src/render/camera.ts'
import { lodNext } from '../src/render/carMesh.ts'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'

test('chase camera stays ~9.5 m from the car at 66 m/s (no speed-dependent lag)', () => {
  const track = buildTrack(SHORT_TRACK)
  const cam = new THREE.PerspectiveCamera()
  const car = { s: 5, x: 0, v: 66, vx: 0 }
  let min = Infinity, max = 0
  for (let i = 0; i < 180; i++) {
    car.s += 66 / 60
    updateCamera(cam, track, car, 'chase', 1 / 60)
    const p = track.frame(car.s, car.x).pos
    const d = Math.hypot(cam.position.x - p[0], cam.position.y - p[1], cam.position.z - p[2])
    if (i > 5) { min = Math.min(min, d); max = Math.max(max, d) }
  }
  assert.ok(min > 8.5 && max < 10.5, `distance ${min.toFixed(2)}..${max.toFixed(2)}`)
})

test('LOD has a hysteresis band and only applies at level 3', () => {
  assert.equal(lodNext(false, 126, 3), true)
  assert.equal(lodNext(true, 120, 3), true)   // inside the band: keep
  assert.equal(lodNext(false, 120, 3), false) // inside the band: keep
  assert.equal(lodNext(true, 114, 3), false)
  assert.equal(lodNext(true, 500, 2), false)
})
