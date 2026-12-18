import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'

const filePath = 'RACE TIME.html'
const info = await stat(filePath)
assert(info.size < 5_000_000, `${filePath} size (${info.size} bytes) must be < 5,000,000 bytes`)

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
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
  await p.goto(pathToFileURL(filePath).href)
  await p.waitForFunction(() => window.__RACE_DEBUG__?.ready())
  assert.deepEqual(errors, [])
  console.log(`Standalone HTML (${info.size} bytes) starts offline with zero external requests and zero errors.`)
} finally {
  await browser.close()
}
