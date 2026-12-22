// Needs no dev server: opens the built "Night Crash Inn.html" over file:// (run `npm run build` first).
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'

const filePath = 'Night Crash Inn.html'
const info = await stat(filePath)
assert.ok((await readFile(filePath)).equals(await readFile('RACE TIME.html')), 'The old save location must run the same game')
assert(info.size < 4_500_000, `${filePath} size (${info.size} bytes) must be < 4,500,000 bytes`)

// hardware GPU first (no swiftshader flag); set SWIFTSHADER=1 to force the software fallback
const args = process.env.SWIFTSHADER ? ['--enable-unsafe-swiftshader'] : []
const browser = await chromium.launch({ channel: 'chrome', headless: true, args })
const p = await browser.newPage()
const errors = []
p.on('pageerror', e => errors.push(String(e)))
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
p.on('request', r => {
  const u = r.url()
  if (u !== pathToFileURL(filePath).href && !u.startsWith('data:') && !u.startsWith('blob:')) errors.push('request: ' + u)
})

try {
  await p.context().setOffline(true)
  const t0 = Date.now()
  await p.goto(pathToFileURL(filePath).href)
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  assert.equal(await p.title(), 'Night Crash Inn')
  assert.equal(await p.textContent('.letter h1'), 'Dear Dad,')
  await p.click('[data-welcome-go]')
  assert.equal(await p.locator('.mc-logo').getAttribute('aria-label'), 'Night Crash Inn')
  assert.equal(await p.textContent('[data-dedication] span'), 'For Dad')
  assert.match(await p.getAttribute('link[rel=icon]', 'href'), /^data:image\/svg\+xml/)
  await p.click('[data-brawl]')
  await p.waitForFunction(() => window.__RACE_DEBUG__.state().phase === 'green', null, { timeout: 15000 })
  const toGreen = Date.now() - t0
  assert(toGreen < 10000, `time to green ${toGreen} ms must be < 10000`)
  await p.waitForTimeout(5000) // 5 s of racing with zero requests and zero errors
  const s = await p.evaluate(() => window.__RACE_DEBUG__.state())
  assert.equal(s.phase, 'green')
  assert(s.mph > 0, `car is moving (${s.mph} mph)`)
  assert.deepEqual(errors, [])
  console.log(`Standalone HTML (${info.size} bytes) starts offline, reaches green in ${toGreen} ms, races 5 s with zero external requests and zero errors.`)
} finally {
  await browser.close()
}
