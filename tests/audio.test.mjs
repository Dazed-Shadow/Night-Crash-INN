import test from 'node:test'
import assert from 'node:assert/strict'
import { engineFreq } from '../src/audio/audio.ts'

test('engine pitch rises with speed and clamps', () => {
  assert.equal(engineFreq(0), 55)
  assert(Math.abs(engineFreq(1) - 220) < 1e-9)
  assert(engineFreq(0.5) > 55 && engineFreq(0.5) < 220)
  assert.equal(engineFreq(2), 220); assert.equal(engineFreq(-1), 55)
})
