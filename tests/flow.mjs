// Needs the dev server running (npm run dev, port 5175); verify does not start it.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const URL_ = process.env.GAME_URL ?? 'http://127.0.0.1:5175/'
const shot = (p, n) => p.screenshot({ path: `reports/flow-${n}.jpg`, type: 'jpeg', quality: 70 })
const state = (p) => p.evaluate(() => window.__RACE_DEBUG__.state())

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  // warm the dev server so first-compile time is not counted against the 10 s budget
  const warm = await browser.newPage()
  await warm.goto(URL_)
  await warm.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  await warm.close()

  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push('pageerror: ' + e))
  p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

  const t0 = Date.now()
  await p.goto(URL_)
  await p.fill('input[placeholder="Driver name"]', 'Ace')
  await shot(p, '1-first-launch')
  await p.tap('text=Start your engines')
  await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'countdown')
  const card = p.locator('#control-card')
  await card.waitFor({ state: 'visible' })
  assert.match(await card.innerText(), /Hold left or right side to steer/)
  await shot(p, '2-countdown')
  await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'green', null, { timeout: 15000 })
  const toGreen = Date.now() - t0
  console.log(`time to green: ${toGreen} ms`)
  assert(toGreen < 10000, `time to green ${toGreen} ms must be < 10000`)
  assert(await card.isHidden(), 'control card hidden after green')

  // hold the right half for 2 s
  const cdp = await ctx.newCDPSession(p)
  const pt = [{ x: 700, y: 200, id: 1 }]
  const x0 = (await state(p)).playerX
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt })
  await p.waitForTimeout(2000)
  const s = await state(p)
  await shot(p, '3-racing')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert(s.mph > 0, `mph ${s.mph} > 0`)
  // right half -> touchSteer +1 -> car.vx = steer*STEER_MAX, so x increases (+x is the track's right)
  assert(s.playerX > x0 + 0.1, `player x moved toward +x: ${x0} -> ${s.playerX}`)
  assert.match(await p.locator('.hud-lap').innerText(), /^LAP 1\/10$/)
  console.log('state after hold:', JSON.stringify(s), 'HUD:', (await p.locator('.hud').innerText()).replace(/\n/g, ' | '))

  // phone interrupted: hidden -> pause card, never auto-resumes
  const hide = (v) => p.evaluate((vis) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => vis })
    document.dispatchEvent(new Event('visibilitychange'))
  }, v)
  await hide('hidden')
  await hide('hidden') // idempotent: a second event must not stack a second card
  assert.equal((await state(p)).paused, true)
  await p.locator('.screen.pause').waitFor({ state: 'visible' })
  assert.equal(await p.locator('.screen.pause .panel').count(), 1)
  await hide('visible')
  assert.equal((await state(p)).paused, true, 'still paused after returning')
  await shot(p, '4-pause')
  await p.tap('text=Resume')
  assert.equal((await state(p)).paused, false)
  assert(await p.locator('.screen.pause').isHidden())

  // rotate to portrait and back
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#rotate-card').waitFor({ state: 'visible' })
  assert.match(await p.locator('#rotate-card').innerText(), /Turn your phone sideways to race/)
  assert.equal((await state(p)).paused, true)
  await shot(p, '5-rotate')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.locator('#rotate-card').waitFor({ state: 'hidden' })
  await p.locator('.screen.pause').waitFor({ state: 'visible' })
  assert.equal((await state(p)).paused, true)
  await p.tap('text=Resume')
  assert.equal((await state(p)).paused, false)

  // settings from the pause card (Escape pauses, card Settings opens the layer)
  await p.keyboard.press('Escape')
  await p.locator('.screen.pause').waitFor({ state: 'visible' })
  await p.tap('.screen.pause >> text=Settings')
  await p.locator('#settings-card').waitFor({ state: 'visible' })
  await p.tap('#settings-card >> text=Hood')
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('race_time_save_v1')))
  assert.equal(saved.settings.camera, 'hood')
  await shot(p, '6-settings')
  await p.tap('#settings-card >> text=Chase')
  await p.tap('#settings-card >> text=Back')
  await p.tap('text=Resume')

  // stacking across triggers: pause button, hidden, Escape must never stack cards
  const cards = () => p.locator('.screen.pause:visible .panel').count()
  await p.tap('.hud-pause')
  assert.equal(await cards(), 1)
  await hide('hidden')
  assert.equal(await cards(), 1, 'hidden while paused does not stack')
  await hide('visible')
  await p.keyboard.press('Escape') // card up -> resume
  assert.equal(await cards(), 0)
  assert.equal((await state(p)).paused, false)
  await p.keyboard.press('Escape')
  await hide('hidden')
  assert.equal(await cards(), 1, 'Escape + hidden leave exactly one card')
  await hide('visible')
  await p.tap('.screen.pause >> text=Restart')
  assert.equal(await cards(), 0)
  let st = await state(p)
  assert.equal(st.phase, 'countdown')
  assert.equal(st.paused, false)

  // rotate during the countdown: paused, countdown frozen, pause card on return
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#rotate-card').waitFor({ state: 'visible' })
  const c0 = (await state(p)).countdown
  await p.waitForTimeout(600)
  const c1 = await state(p)
  assert.equal(c1.paused, true)
  assert.equal(c1.countdown, c0, 'countdown does not advance while paused')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.locator('.screen.pause').waitFor({ state: 'visible' })
  assert.equal(await cards(), 1)
  await p.tap('text=Resume')

  // five full races: no growth in GPU geometries/textures across Race again
  const mem = () => p.evaluate(() => window.__RACE_DEBUG__.renderInfo())
  const memAfter = []
  for (let n = 1; n <= 5; n++) {
    await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'green', null, { timeout: 15000 })
    await p.evaluate(() => window.__RACE_DEBUG__.finishRace())
    await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'results', null, { timeout: 15000 })
    await p.locator('.res-row').first().waitFor()
    if (n === 1) {
      assert.equal(await p.locator('.res-row').count(), 16)
      assert.equal(await p.locator('.res-row.you').count(), 1)
      await shot(p, '7-results')
      const bests = await p.evaluate(() => JSON.parse(localStorage.getItem('race_time_save_v1')).bests)
      assert(Number.isInteger(bests.short), 'best finish saved')
      assert.match(await p.locator('.hud-lap').innerText(), /^LAP 10\/10$/)
    }
    await p.waitForTimeout(300)
    memAfter.push(await mem())
    if (n < 5) {
      await p.tap('text=Race again')
      assert.equal((await state(p)).phase, 'countdown')
    }
  }
  console.log('memory per race:', memAfter.map((m) => `${m.geometries}g/${m.textures}t`).join(' '))
  assert(Math.abs(memAfter[4].geometries - memAfter[0].geometries) <= 2, 'geometries stable')
  assert(Math.abs(memAfter[4].textures - memAfter[0].textures) <= 2, 'textures stable')

  // rotate on the results screen: results stay up
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#rotate-card').waitFor({ state: 'visible' })
  await p.setViewportSize({ width: 844, height: 390 })
  await p.locator('#rotate-card').waitFor({ state: 'hidden' })
  assert.equal((await state(p)).phase, 'results')
  assert.equal(await p.locator('.res-row').count(), 16)
  assert(await p.locator('.screen.pause').isHidden())
  await p.tap('text=Race again')
  assert.equal((await state(p)).phase, 'countdown')
  await shot(p, '8-race-again')

  // reload: name persisted, straight to the countdown
  await p.reload()
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  assert.equal(await p.locator('input[placeholder="Driver name"]').count(), 0)
  assert.equal((await state(p)).phase, 'countdown')

  assert.deepEqual(errors, [], 'no page or console errors')
  console.log('flow ok; screenshots in reports/flow-*.jpg')
} finally {
  await browser.close()
}
