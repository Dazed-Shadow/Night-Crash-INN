import test from 'node:test'
import assert from 'node:assert/strict'
import { CHASSIS } from '../src/data/chassis.ts'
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
    createBufferSource: () => node({ playbackRate: param() }),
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

test('one-shot cap holds four distinct impacts and coalesces duplicate crashes', () => {
  const crashes = Array.from({ length: 10 }, () => ({ kind: 'crash', a: 0, b: 1 }))
  assert.equal(started(crashes, cars(5, 5)), 1)
  const pack = ['wall','crash','shunt','bumpDraft','sideswipe'].map(kind => ({ kind, a: 0, b: 1 }))
  pack[4].b = 2 // a different pair from the shunt
  assert.equal(started(pack, cars(5, 5)), 4)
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
  for (const kind of ['crash','wall','shunt','bumpDraft']) event(kind)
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

test('chip, pocket, launch and hit cues come from player events even across the finish line', () => {
  const cs = cars(998, 50)
  const event = (phase, id, a, b) => ({ kind: 'item', a, b, power: { phase, id, mode: 'rear' } })
  assert.equal(started([event('pickup','oil',1)], cs), 0)
  assert.equal(started([event('launch','oil',1)], cs), 1)
  assert.equal(started([event('launch','oil',2)], cs), 0)
  assert.equal(started([event('pickup','hook',0), event('launch','hook',0,2), event('hit','hook',2,0)], cs), 3)
  assert.equal(started([event('hit','thunder',1,0), event('hit','thunder',2,0)], cs), 1)
  assert.equal(started([{ kind:'wall', a:0 }, { kind:'patch', patchIndex:3, a:0 }], cs), 2)
  assert.equal(started([{ kind:'shunt', a:1, b:0 }, { kind:'sideswipe', a:1, b:0 }], cs), 1)
  assert.equal(started([{ kind:'wreck', a:0, b:1 }, { kind:'takedown', a:1, b:0 }], cs), 1)
})

test('the driver hears shift in, shift out and nearby CPU forms. Muted effects leave music alone', t => {
  const count = { n:0 }
  const ctx = fakeCtx(count)
  const mix = createAudio({ makeContext: () => ctx })
  t.after(() => mix.suspend())
  mix.unlock()
  const cs = cars(5, 50)
  for (const c of cs) c.mc = { form:{ active:{ def:{ id:'comet' }, variant:c.id !== 0 } } }
  const fire = a => mix.onEvents([{kind:'form',a}], 0, cs, track)
  const base = count.n
  fire(2)
  assert.equal(count.n, base)
  fire(1)
  assert.equal(count.n, base + 1)
  fire(0)
  assert.equal(count.n, base + 2)
  assert.deepEqual(count.targets.at(-2), [.79, 0, .008])
  mix.setEngine(.7, 0, true, cs[0])
  cs[0].mc.form.active = null
  mix.setEngine(.7, 0, true, cs[0])
  mix.setEngine(.7, 0, true, cs[0])
  assert.equal(count.n, base + 3)
  mix.setMix(0, .7)
  const end = count.targets.length
  mix.onEvents([{kind:'warning', a:0}, {kind:'wreck',a:0}], 0, cs, track)
  assert.equal(count.n, base + 3)
  assert.equal(count.targets.length, end)
})

test('distant Thunder warns a threatened player and bomb wrecks only explode once', () => {
  const thunder = { kind:'warning', a:1, power:{phase:'launch', id:'thunder', mode:'sky'} }
  assert.equal(started([thunder], cars(150, 300)), 0)
  assert.equal(started([{...thunder, threatensPlayer:true}], cars(150, 300)), 1)
  const blast = { kind:'item', a:1, power:{phase:'detonate',id:'bomb', at:{s:2,x:3}} }
  const hit = { kind:'wreck', a:0, b:1, power:{phase:'hit',id:'bomb'} }
  assert.equal(started([blast], cars(150, 300)), 1)
  assert.equal(started([hit, blast], cars(3, 4)), 2) // one blast plus one wreck
})

test('all chassis have distinct motor controls and a practice car follows its displayed body', () => {
  const signature = (car, active=true) => {
    const count = { n:0 }
    const audio = createAudio({makeContext:()=>fakeCtx(count)})
    audio.unlock()
    count.targets.length = 0
    audio.setEngine(.83, .2, active, car)
    const controls = JSON.stringify(count.targets)
    audio.setEngine(.83, .2, active, car)
    assert.equal(JSON.stringify(count.targets), controls, 'a steady rev needs no new automation')
    audio.suspend()
    return controls
  }
  assert.equal(new Set(CHASSIS.map(c=>signature(c.id))).size,6)
  const car = {look:{chassisId:'grave-rig'}, mc:{loadout:{chassisId:'classic-stock'}}}
  assert.equal(signature(car),signature('grave-rig'))
  assert.notEqual(signature({...car, boost:1}),signature(car))
  assert.notEqual(signature({...car, pitch:.02}),signature(car))
})
