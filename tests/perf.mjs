import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const URL_ = process.env.GAME_URL ?? new URL('../Night Crash Inn.html?verify=1', import.meta.url).href
// hardware GPU first (no swiftshader flag); set SWIFTSHADER=1 to force the software fallback
const SWIFT = !!process.env.SWIFTSHADER
const backend = ['gl', 'd3d11on12'].includes(process.env.RACE_GL) ? process.env.RACE_GL : ''
const args = SWIFT ? ['--enable-unsafe-swiftshader'] : backend ? ['--use-angle=' + backend] : []
const browser = await chromium.launch({ channel: 'chrome', headless: true, args })
const failures = []

async function profile(name, ctxOpts, throttle, minFps) {
  const ctx = await browser.newContext(ctxOpts)
  if(URL_.startsWith('file:'))await ctx.setOffline(true)
  const p = await ctx.newPage()
  if(process.env.PHANTOM_STUDY==='1')await (await import('./phantom-fixture.mjs')).setupPhantom(p,0,process.env.STUDY_STOP)
  const errors = []
  p.on('pageerror', e => errors.push(String(e)))
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const cdp = await ctx.newCDPSession(p)
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  await p.addInitScript(()=>document.addEventListener('webglcontextlost',()=>console.error('WebGL context lost'),true))
  await p.goto(URL_)
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  await p.click('[data-brawl]')
  const gl = await p.evaluate(() => {
    const c = document.getElementById('track').getContext('webgl2')
    if (!c||c.isContextLost()) throw Error('No active game WebGL context')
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
  assert(await p.evaluate(()=>!document.getElementById('track').getContext('webgl2').isContextLost()),'Lost race canvas')
  assert(frames.length > 600, `${name}: only ${frames.length} frames measured`)
  assert.equal(st.phase, 'green', `${name}: phase was ${st.phase} at the end of the window`)
  if(process.env.PHANTOM_STUDY==='1')assert.equal(st.seed,417)
  if(process.env.STUDY_STOP)assert.equal(st.stop,process.env.STUDY_STOP)
  const sum = frames.reduce((a, b) => a + b, 0)
  const fps = 1000 / (sum / frames.length)
  assert(Number.isFinite(fps) && !st.paused && st.mph > 0 && st.elapsed > 25, 'expected moving race and finite frame rate')
  const sorted = [...frames].sort((a, b) => a - b)
  const p95 = sorted[Math.floor(sorted.length * 0.95)]
  console.log(`${name}: ${fps.toFixed(1)} fps avg over ${frames.length} frames (p95 ${p95.toFixed(1)} ms), settled quality level ${level}, draws ${info.calls}, tris ${info.triangles}, phase ${st.phase}, GPU: ${gl}, mode: ${SWIFT ? 'swiftshader flag' : backend || 'default (hardware attempt)'}`)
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
