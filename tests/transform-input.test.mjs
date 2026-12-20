import test from 'node:test'
import assert from 'node:assert/strict'
import { createInput } from '../src/input/input.ts'

// Exercise the actual listeners and the reused per-tick input object without a renderer.
function setup(t) {
  const root = Object.assign(new EventTarget(), { style: {}, clientWidth: 800 })
  const zones = new Map()
  root.append = b => zones.set(b.dataset.zone, b)
  const document = Object.assign(new EventTarget(), {
    createElement: () => ({
      dataset: {}, setAttribute() {}, remove() { zones.delete(this.dataset.zone) },
    }),
  })
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  const window = new EventTarget()
  const globals = { window, document, innerWidth: 800, navigator: { getGamepads: () => [{ axes: [0], buttons }] } }
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key])
  }
  const input = createInput(root, () => ({ steerMode: 'touch', autoThrottle: false }), () => {}, () => {})
  const button = zones.get('transform')
  const key = (opts = {}) => window.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyT', ...opts }))
  const touch = (type, id, x, zone) => {
    const point = { identifier: id, clientX: x, clientY: 210, target: { closest: () => zone } }
    root.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { changedTouches: [point] }))
  }
  return { ...input, button, buttons, zones, key, touch, root }
}

test('transform fires once per click, T press or R3 press and clears on cancel', t => {
  const { read, cancel, dispose, key, button, buttons, root, zones } = setup(t)
  button.onclick()
  assert.equal(read().transform, true)
  assert.equal(read().transform, false)
  key()
  assert.equal(read().transform, true)
  key({ repeat: true })
  key({ ctrlKey: true })
  assert.equal(read().transform, false)
  root.inert = true
  key()
  button.onclick()
  assert.equal(read().transform, false)
  root.inert = false
  buttons[11].pressed = true
  const tick = read()
  assert.equal(tick.transform, true)
  assert.equal(tick.altItem || tick.useItem || tick.shunt || tick.swap || tick.camToggle || tick.boost, false)
  assert.equal(read().transform, false)
  buttons[11].pressed = false
  read()
  buttons[11].pressed = true
  assert.equal(read().transform, true)
  key()
  cancel()
  assert.equal(read().transform, false)
  assert.equal(read().transform, false)
  dispose()
  assert.ok(!zones.has('transform'))
})

test('a transform thumb stays a button through drags, other steering and cancellation', t => {
  const { read, touch, button, dispose } = setup(t)
  touch('touchstart', 1, 40, button)
  const tick = read()
  assert.equal(tick.transform, true)
  assert.equal(tick.steer, 0)
  assert.equal(tick.throttle, 0)
  touch('touchend', 1, 40)
  touch('touchstart', 2, 720)
  touch('touchstart', 3, 50, button)
  const both = read()
  assert.equal(both.transform, true)
  assert.equal(both.steer, 1)
  assert.equal(both.shunt, false)
  touch('touchmove', 3, 10)
  assert.equal(read().transform, false)
  assert.equal(read().steer, 1)
  touch('touchend', 3, 10)
  touch('touchstart', 4, 60, button)
  touch('touchcancel', 4, 60)
  assert.equal(read().transform, false)
  assert.equal(read().steer, 1)
  dispose()
})
