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
  const param = () => ({
    value: 0, setTargetAtTime(value, time, ramp) { counter.targets.push([value, time, ramp]) },
    setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}
  })
  counter.targets = []
  counter.starts = []
  counter.cut = 0
  const node = (extra = {}) => ({
    connect() {}, disconnect() { counter.cut++ }, start(time) { counter.n++; counter.starts.push(time) }, stop() {}, ...extra
  })
  return {
    state: 'running', currentTime: 0, sampleRate: 100, destination: {},
    resume: async () => {}, suspend: async () => {},
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createOscillator: () => node({ frequency: param(), detune: param() }),
    createBufferSource: () => node(),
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
  a.suspend()
  return counter.n
}

test('events: distant non-player crash is silent, near one plays, player sideswipe plays', () => {
  assert.equal(started([{ kind: 'crash', a: 1, b: 2 }], cars(40, 45)), 0)
  assert(started([{ kind: 'crash', a: 1, b: 2 }], cars(10, 12)) > 0)
  assert(started([{ kind: 'sideswipe', a: 0, b: 1 }], cars(40, 45)) > 0)
})

test('the local driver hears pickups and incoming pulses but not other crew traffic', () => {
  assert.equal(started([{kind:'pickup',a:0},{kind:'pulse',a:1,b:0}], cars(10,15)), 2)
  assert.equal(started([{kind:'pickup',a:1},{kind:'pulse',a:1,b:2}], cars(10,15)), 0)
})

test('one-shot cap never exceeds 4 nodes', () => {
  const crashes = Array.from({ length: 10 }, () => ({ kind: 'crash', a: 0, b: 1 }))
  assert.equal(started(crashes, cars(5, 5)), 4)
})

test('one gesture context, six voices per synth deck, reused across rapid slot and cue changes', t => {
  const counter = { n: 0 }
  const ctx = fakeCtx(counter)
  let contexts = 0
  const a = createAudio({ makeContext() { contexts++; return ctx } })
  t.after(() => a.suspend())
  a.bindSave({ radioQueue: [], settings: { sound: true, sfxVolume: .3, musicVolume: .8, radioMode: 'default' } })
  assert.equal(contexts, 0)
  a.unlock()
  a.unlock()
  assert.equal(counter.n, 3 + 6)
  ctx.currentTime = 1
  a.setMusic('track_daytona', 2)
  assert.equal(counter.n, 3 + 12)
  a.radio.cue(7)
  a.setMusic('track_daytona', 2)
  assert.equal(a.radio.slice.index, 7)
  a.setMusic('boss', 3)
  assert.equal(a.radio.slice.energy, 3)
  for (let i = 0; i < 10; i++) {
    ctx.currentTime += 3
    a.radio.next()
  }
  assert.equal(counter.n, 3 + 12)
  assert.equal(contexts, 1)
  a.setMix(.11, .77)
  assert.deepEqual(counter.targets.slice(-2).map(t => t[0]), [.11, .77])
})

test('incoming warnings preempt pile-ups immediately and duck music until aftertouch ends', t => {
  const counter = { n: 0 }
  const c = fakeCtx(counter)
  const a = createAudio({ makeContext: () => c })
  t.after(() => a.suspend())
  a.unlock()
  c.currentTime = 2.123
  const pack = cars(4, 5)
  pack[0].mc = { aftertouch: 2.1 }
  const event = (kind, aId = 0, b = 1) => a.onEvents([{ kind, a: aId, b }], 0, pack, track)
  event('crash')
  event('crash')
  event('pulse', 1, 0)
  assert.equal(counter.cut, 1)
  assert.equal(counter.starts.at(-1), c.currentTime)
  assert.deepEqual(counter.targets.at(-2), [10 ** (-8 / 20), c.currentTime, .008])
  event('takedown')
  assert.equal(counter.targets.at(-1)[1], c.currentTime + .55)
  event('wreck')
  assert.equal(counter.targets.at(-2)[0], 530)
  assert.deepEqual(counter.targets.at(-1), [20000, c.currentTime + 2.1, .22])
  event('warning')
  assert.equal(counter.targets.at(-1)[1], c.currentTime + 2.1)
  a.suspend()
  const count = counter.n
  event('warning')
  a.resume()
  assert.equal(counter.n, count)
  event('soul')
  assert.equal(counter.n, count + 2)
})
