import test from 'node:test'
import assert from 'node:assert/strict'
import { lerpWrap, lerp } from '../src/render/interp.ts'

const L = 1000
test('lerpWrap interpolates plainly away from the line', () => {
  assert.equal(lerpWrap(100, 110, 0.5, L), 105)
  assert.equal(lerpWrap(100, 110, 0, L), 100)
  assert.equal(lerpWrap(100, 110, 1, L), 110)
})
test('lerpWrap goes forward across the start/finish line', () => {
  assert.equal(lerpWrap(998, 2, 0.5, L), 1000) // 998 -> 1002 halfway
  assert.equal(lerpWrap(998, 2, 0.25, L), 999)
})
test('lerpWrap goes backward across the line (spin-back)', () => {
  assert.equal(lerpWrap(2, 998, 0.5, L), 0)
})
test('lerpWrap snaps cleanly when prev equals cur', () => {
  assert.equal(lerpWrap(500, 500, 0.7, L), 500)
})
test('lerp is plain', () => assert.equal(lerp(-2, 2, 0.25), -1))
