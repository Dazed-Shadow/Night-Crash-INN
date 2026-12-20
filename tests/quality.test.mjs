import test from 'node:test'
import assert from 'node:assert/strict'
import { createQualityGovernor, QUALITY_PROFILES } from '../src/render/quality.ts'

test('each step under sustained load lowers visual cost and preserves a particle budget', () => {
  const g = createQualityGovernor({ startLevel: 0 })
  for (let i = 1; i < QUALITY_PROFILES.length; i++) {
    const prior = QUALITY_PROFILES[i-1], next = QUALITY_PROFILES[i]
    for (let n=0; n<90; n++) g.sample(24)
    assert.equal(g.level, i)
    assert.ok(next.pixelCap > 0 && next.pixelCap < prior.pixelCap)
    assert.ok(next.particleDensity > 0 && next.particleDensity <= prior.particleDensity)
    assert.ok(!next.shadows || prior.shadows)
  }
})

test('touch starts balanced and can reach high when frame times allow', t => {
  const previous = globalThis.window
  t.after(() => { if (previous === undefined) delete globalThis.window
    else globalThis.window = previous })
  globalThis.window = { matchMedia: query => ({ matches: query === '(pointer: coarse)' }) }
  const g = createQualityGovernor()
  assert.equal(QUALITY_PROFILES[g.level].name, 'Balanced')
  for (let i=0; i<270; i++) g.sample(16)
  assert.equal(QUALITY_PROFILES[g.level].name, 'High')
})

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

test('holding vsync on a 60 Hz display (16.7 ms) steps quality up', () => {
  const g = createQualityGovernor({ startLevel: 2 })
  for (let i = 0; i < 90 * 3; i++) g.sample(16.7)
  assert.equal(g.level, 1)
})

test('a step-up followed by a step-down within 2 windows blocks step-ups for 30 s', () => {
  const g = createQualityGovernor({ startLevel: 3 })
  for (let i = 0; i < 90 * 3; i++) g.sample(10)
  assert.equal(g.level, 2)                       // stepped up
  for (let i = 0; i < 90; i++) g.sample(25)
  assert.equal(g.level, 3)                       // stepped straight back down: backoff starts
  for (let i = 0; i < 90 * 6; i++) g.sample(10)  // ~5.4 s of good frames: still blocked
  assert.equal(g.level, 3)
  for (let i = 0; i < 2400; i++) g.sample(10)    // 24 s more (~29 s in total): still blocked
  assert.equal(g.level, 3)
  for (let i = 0; i < 90 * 3; i++) g.sample(10)  // past 30 s: allowed again
  assert.equal(g.level, 2)
})

test('a step-down long after a step-up does not trigger the backoff', () => {
  const g = createQualityGovernor({ startLevel: 3 })
  for (let i = 0; i < 90 * 3; i++) g.sample(10)
  assert.equal(g.level, 2)
  for (let i = 0; i < 90 * 3; i++) g.sample(17.8) // neither good nor bad: 3 windows pass
  for (let i = 0; i < 90; i++) g.sample(25)
  assert.equal(g.level, 3)
  for (let i = 0; i < 90 * 3; i++) g.sample(10)
  assert.equal(g.level, 2)                       // no block
})

test('severe frame loss reduces detail early without oscillating on individual spikes',()=>{
  const g=createQualityGovernor({startLevel:0})
  for(let n=0;n<15;n++)g.sample(40)
  assert.equal(g.level,0)
  g.sample(40)
  assert.equal(g.level,1)
  for(let n=0;n<32;n++)g.sample(40)
  assert.equal(g.level,3)
  for(let n=0;n<270;n++)g.sample(16.6)
  assert.equal(g.level,2)
})
