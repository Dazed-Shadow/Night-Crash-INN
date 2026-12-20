import test from 'node:test'
import assert from 'node:assert/strict'
import { makeRng, rngRange } from '../src/core/rng.ts'
import { createLoop } from '../src/core/loop.ts'
import { defaultSave, loadSave, writeSave, SAVE_KEY } from '../src/core/storage.ts'

test('same seed gives the same sequence, different seeds differ', () => {
  const a = makeRng(42), b = makeRng(42), c = makeRng(43)
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b)
  assert.deepEqual(sa, sb)
  assert.notDeepEqual(sa, Array.from({ length: 5 }, c))
  for (let i = 0; i < 1000; i++) { const v = rngRange(a, 2, 3); assert(v >= 2 && v < 3) }
})

test('loop runs fixed steps and clamps a long frame (phone backgrounded)', () => {
  let steps = 0
  const loop = createLoop({ step: () => steps++, render: () => {} })
  loop.tick(0); loop.tick(1000 / 60)
  assert.equal(steps, 2)                 // 1/60 s = two 1/120 s steps
  steps = 0
  loop.tick(1000 / 60 + 30_000)          // 30 s hidden
  assert(steps <= 30, `ran ${steps} steps`) // capped at maxFrame 0.25 s
})

test('loop does no catch-up after pause/resume', () => {
  let steps = 0
  const loop = createLoop({ step: () => steps++, render: () => {} })
  loop.tick(0); loop.pause(); loop.tick(5000)
  assert.equal(steps, 0)
  loop.resume(); loop.tick(5000 + 1000 / 60); loop.tick(5000 + 2000 / 60)
  assert(steps <= 4)
})

test('loop pauses and fires onHidden when the page becomes hidden', () => {
  const listeners = {}
  const doc = {
    visibilityState: 'visible',
    addEventListener: (t, f) => { listeners[t] = f },
    removeEventListener: (t, f) => { if (listeners[t] === f) delete listeners[t] },
  }
  const prevDoc = globalThis.document, prevRaf = globalThis.requestAnimationFrame, prevCaf = globalThis.cancelAnimationFrame
  globalThis.document = doc
  globalThis.requestAnimationFrame = () => 1
  globalThis.cancelAnimationFrame = () => {}
  try {
    let hidden = 0
    const loop = createLoop({ step: () => {}, render: () => {} })
    loop.onHidden = () => hidden++
    loop.start()
    doc.visibilityState = 'hidden'
    listeners.visibilitychange()
    assert.equal(loop.paused, true)
    assert.equal(hidden, 1)
    loop.stop()
    assert.equal(listeners.visibilitychange, undefined)
  } finally {
    globalThis.document = prevDoc
    globalThis.requestAnimationFrame = prevRaf
    globalThis.cancelAnimationFrame = prevCaf
  }
})

test('save round-trips under race_time_save_v2 with schemaVersion 2', () => {
  const mem = new Map()
  const store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  const s = defaultSave(); s.driverName = 'Ace'
  assert.equal(writeSave(s, store), true)
  assert.equal(SAVE_KEY, 'race_time_save_v2')
  assert.equal(JSON.parse(mem.get(SAVE_KEY)).schemaVersion, 2)
  assert.equal(loadSave(store).driverName, 'Ace')
  assert.equal(defaultSave().settings.autoThrottle, true)
})

test('corrupt or unavailable storage never breaks play', () => {
  assert.deepEqual(loadSave({ getItem: () => '{not json' }), defaultSave())
  assert.deepEqual(loadSave({ getItem: () => { throw new Error('denied') } }), defaultSave())
  assert.deepEqual(loadSave(null), defaultSave())
  assert.equal(writeSave(defaultSave(), { setItem: () => { throw new Error('quota') } }), false)
  const partial = { getItem: () => JSON.stringify({ schemaVersion: 1, driverName: 'Dad' }) }
  assert.equal(loadSave(partial).settings.steerMode, 'touch')
})
