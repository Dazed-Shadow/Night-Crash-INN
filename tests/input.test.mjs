import test from 'node:test'
import assert from 'node:assert/strict'
import { touchSteer, keyboardSteer, gamepadSteer, tiltSteer, toTrackSteer } from '../src/input/steer.ts'
import { createTouchTracker, requestTiltWith } from '../src/input/input.ts'
import { pointerSteer } from '../src/input/roadPointer.ts'

test('desktop steering has a neutral zone, proportional response and bounded travel', () => {
  for (const x of [460,500,540]) assert.equal(pointerSteer(x,1000),0)
  assert.equal(pointerSteer(20,0),0)
  assert.equal(pointerSteer(-200,1000),-1)
  assert.equal(pointerSteer(1500,1000),1)
  assert(Math.abs(pointerSteer(695,1000)-.5)<1e-9)
  assert(Math.abs(pointerSteer(305,1000)+.5)<1e-9)
})

test('touch halves steer, both halves cancel, button touches are ignored', () => {
  assert.equal(touchSteer([{ x: 100, y: 300, id: 1 }], 800, []), -1)
  assert.equal(touchSteer([{ x: 700, y: 300, id: 2 }], 800, []), 1)
  assert.equal(touchSteer([{ x: 100, y: 300, id: 1 }, { x: 700, y: 300, id: 2 }], 800, []), 0)
  assert.equal(touchSteer([{ x: 60, y: 560, id: 3 }, { x: 700, y: 300, id: 2 }], 800, [{ id: 3 }]), 1) // thumb on brake + steer right
  assert.equal(touchSteer([], 800, []), 0)
})

test('keyboard and gamepad mappings', () => {
  assert.deepEqual(keyboardSteer(new Set(['ArrowLeft', 'Space'])), { steer: -1, brake: true, throttle: 0 })
  assert.equal(keyboardSteer(new Set(['KeyD', 'KeyW'])).throttle, 1)
  const btn = (p = false, v = 0) => ({ pressed: p, value: v })
  const pad = gamepadSteer([0.1, 0], Array.from({ length: 8 }, () => btn()))
  assert.equal(pad.steer, 0)                                           // inside deadzone
  assert(Math.abs(gamepadSteer([1, 0], Array.from({ length: 8 }, () => btn())).steer - 1) < 1e-9)
})

test('tilt maps ±25° to full steer in landscape and clamps', () => {
  assert.equal(tiltSteer(0, 25, 90), 1)
  assert.equal(tiltSteer(0, 25, -90), -1)
  assert.equal(tiltSteer(0, 60, 90), 1)
  assert(Math.abs(tiltSteer(0, 12.5, 90) - 0.5) < 1e-9)
})

test('screen-left steers down the track (toward the inside)', () => {
  assert.equal(toTrackSteer(-1), -1)
  assert.equal(toTrackSteer(1), 1)
})

test('touchcancel releases a held steering touch', () => {
  const t = createTouchTracker()
  t.start(1, 100, 300)
  assert.equal(touchSteer(t.points(), 800, t.buttons()), -1)
  t.cancel(1)
  assert.equal(t.points().length, 0)
  assert.equal(touchSteer(t.points(), 800, t.buttons()), 0)
  t.start(2, 700, 300)
  t.end(2)
  assert.equal(t.points().length, 0)
  t.start(3, 700, 300)
  t.clear()
  assert.equal(t.points().length, 0)
})

test('brake button plus right-half steering at once: steer +1 and brake', () => {
  const t = createTouchTracker()
  t.start(1, 60, 560, 'brake')
  t.start(2, 700, 300)
  assert.equal(touchSteer(t.points(), 800, t.buttons()), 1)
  assert.equal(t.braking(), true)
  t.move(2, 720, 310)
  assert.equal(touchSteer(t.points(), 800, t.buttons()), 1)
  t.end(1)
  assert.equal(t.braking(), false)
})

const orientOk = async () => true
const never = async () => false

test('tilt: permission denied falls back', async () => {
  let fb = 0
  const ok = await requestTiltWith({ requestPermission: async () => 'denied', waitForOrientation: orientOk }, () => fb++)
  assert.equal(ok, false); assert.equal(fb, 1)
})

test('tilt: requestPermission throws falls back', async () => {
  let fb = 0
  const ok = await requestTiltWith({ requestPermission: async () => { throw new Error('nope') }, waitForOrientation: orientOk }, () => fb++)
  assert.equal(ok, false); assert.equal(fb, 1)
})

test('tilt: no orientation events within timeout falls back', async () => {
  let fb = 0, asked = 0
  const ok = await requestTiltWith({ waitForOrientation: async (ms) => { asked = ms; return false } }, () => fb++)
  assert.equal(ok, false); assert.equal(fb, 1); assert.equal(asked, 1000)
  assert.equal(await requestTiltWith({ waitForOrientation: never }, () => fb++), false)
})

test('tilt: granted with events succeeds without fallback', async () => {
  let fb = 0
  const ok = await requestTiltWith({ requestPermission: async () => 'granted', waitForOrientation: orientOk }, () => fb++)
  assert.equal(ok, true); assert.equal(fb, 0)
  assert.equal(await requestTiltWith({ waitForOrientation: orientOk }, () => fb++), true) // no permission API (Android)
  assert.equal(fb, 0)
})

import { mergeInputs } from '../src/input/steer.ts'

test('mergeInputs: largest |steer| wins, brake from any, throttle rules', () => {
  assert.equal(mergeInputs([{ steer: 0.3, brake: false }, { steer: -0.8, brake: false }], true, false).steer, -0.8)
  assert.equal(mergeInputs([{ steer: 0.5, brake: false }, { steer: 0, brake: true }], true, false).brake, true)
  assert.equal(mergeInputs([{ steer: 0, brake: false }], true, false).throttle, 1)
  assert.equal(mergeInputs([{ steer: 0, brake: true }], true, false).throttle, 0)
  assert.equal(mergeInputs([{ steer: 0, brake: false, throttle: 0.4 }, { steer: 0, brake: false, throttle: 0.7 }], false, false).throttle, 0.7)
  assert.equal(mergeInputs([{ steer: 0, brake: false }], false, false).throttle, 0)
  assert.equal(mergeInputs([{ steer: 0, brake: false }], false, true).throttle, 1)
  assert.equal(mergeInputs([{ steer: 0, brake: true, throttle: 1 }], false, true).throttle, 0)
})

test('tiltSteer portrait uses gamma; 180 flips sign', () => {
  assert.equal(tiltSteer(25, 99, 0), 1)
  assert.equal(tiltSteer(-12.5, 99, 0), -0.5)
  assert.equal(tiltSteer(25, 99, 180), -1)
  assert.equal(Math.abs(tiltSteer(0, 25, 180)), 0)
})

test('tilt mode: touch halves still steer when tilt reads 0', () => {
  // read() feeds tilt and touch as separate sources; the largest |steer| wins
  const tilt = tiltSteer(0, 0, 90)
  const touch = touchSteer([{ x: 700, y: 300, id: 1 }], 800, [])
  assert.equal(mergeInputs([{ steer: touch, brake: false }, { steer: tilt, brake: false }], true, true).steer, 1)
  // and a real tilt still wins over a weaker touch
  assert.equal(mergeInputs([{ steer: 0.2, brake: false }, { steer: -0.9, brake: false }], true, true).steer, -0.9)
})
