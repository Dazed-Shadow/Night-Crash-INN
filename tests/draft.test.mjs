import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar } from '../src/sim/car.ts'
import { updateDraft } from '../src/sim/draft.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120
const look = { number: 1, primary: '#fff', secondary: '#000', sponsor: '', label: '' }
const pair = (gap, dx) => { const lead = newCar(0, 100, 0, look), f = newCar(1, 100 - 5.2 - gap, dx, look); lead.v = f.v = 60; return [lead, f] }
const tick = (cars, secs, ev = []) => { for (let i = 0; i < secs / DT; i++) updateDraft(cars, t, DT, ev) }

test('meter fills when tucked in line and the bonus caps at +6%', () => {
  const [l, f] = pair(8, 0.5); tick([l, f], 3)          // 8 m gap: in draft range, outside tandem range
  assert.equal(f.draft, 1)
  assert(Math.abs(f.draftBonus - 0.06) < 1e-9, `bonus=${f.draftBonus}`)
  assert.equal(l.draft, 0); assert.equal(l.draftBonus, 0)
})

test('no draft when out of line or too far back', () => {
  const [l1, f1] = pair(8, 2.5); tick([l1, f1], 3); assert.equal(f1.draft, 0)
  const [l2, f2] = pair(25, 0); tick([l2, f2], 3); assert.equal(f2.draft, 0)
})

test('pulling out with a full meter fires a slingshot', () => {
  const ev = []; const [l, f] = pair(8, 0); tick([l, f], 3)
  f.x = 3; tick([l, f], DT, ev)
  assert(f.slingshot > 0 && f.draftBonus >= 0.08 - 1e-9)
  assert(ev.some(e => e.kind === 'slingshot' && e.a === 1))
})

test('a close follower pushes the leader (tandem) and alongside slows (side draft)', () => {
  const [l, f] = pair(3, 0); tick([l, f], 0.5); assert(l.draftBonus >= 0.02 - 1e-9)
  const a = newCar(0, 100, -1.5, look), b = newCar(1, 101, 1.5, look); tick([a, b], 0.5)
  assert(a.draftBonus < 0 && b.draftBonus < 0)
})

test('a gradual pull-out (small per-tick steps) fires exactly one slingshot', () => {
  const ev = []; const [l, f] = pair(8, 0); tick([l, f], 3)
  for (let i = 0; i < 120; i++) { f.x += 4 * DT; updateDraft([l, f], t, DT, ev); if (f.x >= 3) break }
  assert(f.x >= 3)
  assert.equal(ev.filter(e => e.kind === 'slingshot' && e.a === 1).length, 1)
  assert(f.slingshot > 0)
})

test('drifting back into line after a partial pull-out fires nothing', () => {
  const ev = []; const [l, f] = pair(8, 0); tick([l, f], 3)
  f.x = 1.6; tick([l, f], 0.2, ev); f.x = 0; tick([l, f], 0.2, ev)
  assert.equal(ev.length, 0); assert.equal(f.draft, 1)
})

test('draft works across the start/finish wrap', () => {
  const lead = newCar(0, 2, 0, look), f = newCar(1, t.length + 2 - 5.2 - 8, 0, look)
  tick([lead, f], 3)
  assert.equal(f.draft, 1)
})
