import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'

const t = buildTrack(SHORT_TRACK)
const near = (a, b, eps) => Math.abs(a - b) <= eps

test('Short Track is a closed half-mile', () => {
  assert(near(t.length, 240 + 2 * Math.PI * 90, 0.01))          // ≈ 805.49 m
  const a = t.frame(0).pos, b = t.frame(t.length - 1e-6).pos
  assert(near(a[0], b[0], 0.05) && near(a[2], b[2], 0.05))
  assert(near(t.wrap(t.length + 10), 10, 1e-9) && near(t.wrap(-10), t.length - 10, 1e-9))
})

test('curvature and banking follow the segments', () => {
  assert.equal(t.curvature(60), 0)
  assert(near(t.curvature(120 + 100), 1 / 90, 1e-9))
  assert(near(t.bank(120 + 140), 26, 1e-9))                     // mid-turn
  assert(near(t.bank(60), 6, 1e-9))                             // mid-straight
  const b = t.bank(119.9); assert(b >= 6 && b <= 26)            // smooth transition, no jump
})

test('lateral offset follows the banked right vector', () => {
  const f0 = t.frame(220, 0), f8 = t.frame(220, 8)
  const dy = f8.pos[1] - f0.pos[1]
  assert(near(dy, 8 * Math.sin(26 * Math.PI / 180), 0.05))     // the high lane is higher in the turn
})

test('cars run counter-clockwise and the frame is orthonormal', () => {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const f0 = t.frame(60)
  assert(near(f0.tangent[0], 1, 1e-9))                          // starts heading +X
  const mid = t.frame(120 + Math.PI * 90 / 2)                   // half-way round the first turn
  assert(near(mid.tangent[2], -1, 1e-6))                        // left turn heads toward -Z
  for (const s of [0, 60, 125, 220, 300, 500, 700, 800]) {
    const f = t.frame(s, 3)
    assert(near(dot(f.tangent, f.right), 0, 1e-9))
    assert(near(dot(f.tangent, f.up), 0, 1e-9))
    assert(near(dot(f.right, f.up), 0, 1e-9))
    assert(f.up[1] > 0.8)
  }
})

test('bank is continuous across segment joins', () => {
  for (const j of [120, 120 + Math.PI * 90, 240 + Math.PI * 90, t.length]) {
    assert(near(t.bank(j - 1e-6), t.bank(j + 1e-6 > t.length ? 1e-6 : j + 1e-6), 1e-3))
  }
})
