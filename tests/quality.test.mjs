import test from 'node:test'
import assert from 'node:assert/strict'
import { createQualityGovernor } from '../src/render/quality.ts'

test('quality steps down on sustained slow frames and back up slowly', () => {
  const g = createQualityGovernor({ startLevel: 0 })
  for (let i = 0; i < 90; i++) g.sample(25)
  assert.equal(g.level, 1)
  for (let i = 0; i < 90 * 5; i++) g.sample(25)
  assert.equal(g.level, 3)                       // capped at the last level
  for (let i = 0; i < 90 * 2; i++) g.sample(8)
  assert.equal(g.level, 3)                       // two good windows aren't enough
  for (let i = 0; i < 90; i++) g.sample(8)
  assert.equal(g.level, 2)
})

test('a single hitch does not drop quality', () => {
  const g = createQualityGovernor({ startLevel: 0 })
  for (let i = 0; i < 89; i++) g.sample(10); g.sample(200)
  assert.equal(g.level, 0)
})

test('omitted startLevel defaults to 0 off-device (no window in Node)', () => {
  assert.equal(createQualityGovernor().level, 0)
})
