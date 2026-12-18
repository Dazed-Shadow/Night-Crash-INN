import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar, stepCar } from '../src/sim/car.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120, TOP = 66
const look = { number: 1, primary: '#C97B4A', secondary: '#0B1726', sponsor: 'FAMILY', label: '' }
const run = (car, secs, input, ev = []) => { for (let i = 0; i < secs / DT; i++) stepCar(car, typeof input === 'function' ? input(car) : input, t, DT, ev) }
const GAS = { steer: 0, throttle: 1, brake: false }
// simple line-holding driver used by several tests: steer toward target lane
const hold = target => car => ({ steer: Math.max(-1, Math.min(1, (target - car.x) * 0.8 - car.vx * 0.1)), throttle: 1, brake: false })

test('auto-throttle reaches 90% of top speed within 6 s from a standing start', () => {
  // a test-only drag strip so no turn interferes
  const strip = buildTrack({ ...SHORT_TRACK, segments: [
    { kind: 'straight', length: 2000, bank: 0 }, { kind: 'arc', radius: 300, angle: Math.PI, bank: 0 },
    { kind: 'straight', length: 2000, bank: 0 }, { kind: 'arc', radius: 300, angle: Math.PI, bank: 0 }] })
  const c = newCar(0, 0, 0, look)
  for (let i = 0; i < 6 / DT; i++) stepCar(c, GAS, strip, DT, [])
  assert(c.v >= 0.9 * TOP, `v=${c.v}`)
})

test('with no steering the car drifts up the track in a turn (centrifugal)', () => {
  const c = newCar(0, 120, -3, look); c.v = TOP
  run(c, 1.5, GAS)
  assert(c.x > -3 + 1.5, `x=${c.x}`)
})

test('steering down holds the lane through a full turn at speed', () => {
  const c = newCar(0, 120, -3, look); c.v = TOP
  let worst = 0; run(c, 4.3, car => { worst = Math.max(worst, Math.abs(car.x + 3)); return hold(-3)(car) })
  assert(worst < 1.0, `strayed ${worst} m`)
})

test('wall and apron scrub speed but never below 40% of top', () => {
  const ev = []
  const w = newCar(0, 0, 7, look); w.v = TOP; run(w, 10, { steer: 1, throttle: 0, brake: false }, ev)
  assert(w.onWall && w.v >= 0.4 * TOP - 1e-6 && w.damage > 0)
  assert(ev.some(e => e.kind === 'wall'))
  const a = newCar(0, 0, -10, look); a.v = TOP; run(a, 10, { steer: -1, throttle: 0, brake: false })
  assert(a.onApron && a.v >= 0.4 * TOP - 1e-6)
  assert(a.x >= -(8 + 4) + 1.0 - 1e-6)            // car edge stops at the apron's inner limit
})

test('edge warning fires before the wall', () => {
  const c = newCar(0, 0, 8 - 1.0 - 0.5, look)      // car edge 0.5 m from the wall
  stepCar(c, GAS, t, DT, [])
  assert.equal(c.edgeWarn, true); assert.equal(c.onWall, false)
})

test('a line-holding bot laps the Short Track in 12–14 s', () => {
  const c = newCar(0, 0, -3, look); c.v = TOP
  let time = 0; while (c.lap < 1 && time < 30) { stepCar(c, hold(-3)(c), t, DT, []); time += DT }
  assert(time >= 12 && time <= 14, `lap ${time.toFixed(2)} s`)
})

test('the step is deterministic', () => {
  const a = newCar(0, 0, 0, look), b = newCar(0, 0, 0, look)
  run(a, 5, hold(2)); run(b, 5, hold(2))
  assert.deepEqual(a, b)
})

test('lines matter: a bot in the low lane laps faster than one in the high lane', () => {
  const lap = lane => { const c = newCar(0, 0, lane, look); c.v = TOP; let time = 0; while (c.lap < 1 && time < 30) { stepCar(c, hold(lane)(c), t, DT, []); time += DT } return time }
  const low = lap(-3), high = lap(3)
  assert(low < high, `low ${low.toFixed(2)} s, high ${high.toFixed(2)} s`)
})
