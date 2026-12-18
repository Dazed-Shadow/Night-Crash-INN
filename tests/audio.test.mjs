import test from 'node:test'
import assert from 'node:assert/strict'
import { engineFreq } from '../src/audio/audio.ts'

test('engine pitch rises with speed and clamps', () => {
  assert.equal(engineFreq(0), 55)
  assert(Math.abs(engineFreq(1) - 220) < 1e-9)
  assert(engineFreq(0.5) > 55 && engineFreq(0.5) < 220)
  assert.equal(engineFreq(2), 220); assert.equal(engineFreq(-1), 55)
})

import { createAudio } from '../src/audio/audio.ts'

function fakeCtx(counter) {
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} })
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, start() {}, stop() {}, ...extra })
  return {
    state: 'running', currentTime: 0, sampleRate: 100, destination: {},
    resume: async () => {}, suspend: async () => {},
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createOscillator: () => node({ frequency: param(), detune: param(), start() { counter.n++ } }),
    createBufferSource: () => node({ start() { counter.n++ } }),
    createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }),
  }
}
const track = { length: 1000, wrap: (x) => ((x % 1000) + 1000) % 1000 }
const cars = (s1, s2) => [{ id: 0, s: 0 }, { id: 1, s: s1 }, { id: 2, s: s2 }]
function started(events, cs) {
  const counter = { n: 0 }
  const a = createAudio({ makeContext: () => fakeCtx(counter) })
  a.unlock()
  counter.n = 0 // ignore the engine and scrape loops started at build time
  a.onEvents(events, 0, cs, track)
  return counter.n
}

test('events: distant non-player crash is silent, near one plays, player sideswipe plays', () => {
  assert.equal(started([{ kind: 'crash', a: 1, b: 2 }], cars(40, 45)), 0)
  assert(started([{ kind: 'crash', a: 1, b: 2 }], cars(10, 12)) > 0)
  assert(started([{ kind: 'sideswipe', a: 0, b: 1 }], cars(40, 45)) > 0)
})

test('one-shot cap never exceeds 4 nodes', () => {
  const crashes = Array.from({ length: 10 }, () => ({ kind: 'crash', a: 0, b: 1 }))
  assert.equal(started(crashes, cars(5, 5)), 4)
})
