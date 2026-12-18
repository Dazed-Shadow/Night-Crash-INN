// Needs the dev server running (npm run dev, port 5175); verify does not start it.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const URL_ = process.env.GAME_URL ?? 'http://127.0.0.1:5175/'
// hardware GPU first (no swiftshader flag); set SWIFTSHADER=1 to force the software fallback
const SWIFT = !!process.env.SWIFTSHADER
const args = SWIFT ? ['--enable-unsafe-swiftshader'] : []
const browser = await chromium.launch({ channel: 'chrome', headless: true, args })
const failures = []

async function profile(name, ctxOpts, throttle, minFps) {
  const ctx = await browser.newContext(ctxOpts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', e => errors.push(String(e)))
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const cdp = await ctx.newCDPSession(p)
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  await p.goto(URL_)
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  await p.evaluate(() => window.__RACE_DEBUG__.setName('Perf'))
  await p.reload()
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  const gl = await p.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2')
    if (!c) return 'none'
    const e = c.getExtension('WEBGL_debug_renderer_info')
    return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'
  })
  await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'green', null, { timeout: 20000 })
  // line-holding input: steer toward x = -3 with the keyboard (auto-throttle supplies the throttle)
  let held = null
  const holdLine = async (ms) => {
    const end = Date.now() + ms
    while (Date.now() < end) {
      const x = await p.evaluate(() => window.__RACE_DEBUG__.state().playerX)
      const want = x > -2.5 ? 'ArrowLeft' : x < -3.5 ? 'ArrowRight' : null
      if (want !== held) { if (held) await p.keyboard.up(held); if (want) await p.keyboard.down(want); held = want }
      await p.waitForTimeout(60)
    }
  }
  await holdLine(3000) // the governor gets 3 s of green before measuring, so settling is not in the numbers
  await p.evaluate(() => {
    const w = window; w.__frames = []
    let last = 0
    const f = (t) => { if (last) w.__frames.push(t - last); last = t; w.__rafId = requestAnimationFrame(f) }
    w.__rafId = requestAnimationFrame(f)
  })
  await holdLine(30000)
  if (held) await p.keyboard.up(held)
  const { frames, level, info, st } = await p.evaluate(() => ({
    frames: window.__frames, level: window.__RACE_DEBUG__.state().quality,
    info: window.__RACE_DEBUG__.renderInfo(), st: window.__RACE_DEBUG__.state(),
  }))
  assert(frames.length > 600, `${name}: only ${frames.length} frames measured`)
  assert.equal(st.phase, 'green', `${name}: phase was ${st.phase} at the end of the window`)
  const sum = frames.reduce((a, b) => a + b, 0)
  const fps = 1000 / (sum / frames.length)
  const sorted = [...frames].sort((a, b) => a - b)
  const p95 = sorted[Math.floor(sorted.length * 0.95)]
  console.log(`${name}: ${fps.toFixed(1)} fps avg over ${frames.length} frames (p95 ${p95.toFixed(1)} ms), settled quality level ${level}, draws ${info.calls}, tris ${info.triangles}, phase ${st.phase}, GPU: ${gl}, mode: ${SWIFT ? 'swiftshader flag' : 'default (hardware attempt)'}`)
  if (errors.length) failures.push(`${name}: console errors ${JSON.stringify(errors)}`)
  if (fps < minFps) failures.push(`${name}: ${fps.toFixed(1)} fps < ${minFps}`)
  await ctx.close()
}

try {
  await profile('desktop 1440x900', { viewport: { width: 1440, height: 900 } }, 1, 58)
  await profile('phone 844x390 (4x CPU throttle)', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 4, 55)
} finally {
  await browser.close()
}
assert.deepEqual(failures, [], failures.join('; '))
console.log('perf OK')
