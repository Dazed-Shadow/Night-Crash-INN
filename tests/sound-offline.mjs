// Render a fixed audition through the game's actual Web Audio graph. No sound
// reaches system speakers. Use the game's decoded recordings, never the masters.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { build } from 'vite'
import { chromium } from 'playwright-core'

const bundle = await build({
  configFile: false, logLevel: 'error',
  build: { write: false, lib: { entry: 'tests/sound-scene.mjs', name: 'scene', formats: ['iife'] } },
})
await mkdir('reports', { recursive:true })
const browser = await chromium.launch({ channel:'chrome', headless:true })
try {
  const page = await browser.newPage()
  await page.context().setOffline(true)
  await page.addScriptTag({ content: bundle[0].output[0].code })
  for (const [name, volume] of [['infused-racer', .7], ['streets-of-shakes', 1], ['dry', 0]]) {
    const mp3 = volume ? (await readFile('assets/after-hours/treblo-' + name + '.mp3')).toString('base64') : ''
    const { pcm, ...stats } = await page.evaluate(args => window.scene.render(args), { mp3, volume })
    console.log(name, stats)
    assert.ok(stats.peak < 1 && stats.peak > .12, 'No clipping or missing signal')
    assert.ok(stats.engine > .006 && stats.engine < .075, 'Engine level')
    assert.ok(stats.music > (volume ? .008 : -1), 'Music signal')
    if (!volume) assert.equal(stats.music, 0)
    const raw = Buffer.from(pcm, 'base64')
    const header = Buffer.alloc(44)
    header.write('RIFF')
    header.writeUInt32LE(raw.length+36, 4)
    header.write('WAVEfmt ',8)
    header.writeUInt32LE(16,16)
    header.writeUInt16LE(1,20)
    header.writeUInt16LE(2,22)
    header.writeUInt32LE(44100,24)
    header.writeUInt32LE(44100*4,28)
    header.writeUInt16LE(4,32)
    header.writeUInt16LE(16,34)
    header.write('data',36)
    header.writeUInt32LE(raw.length,40)
    await writeFile('reports/sound-'+name+'.wav', Buffer.concat([header,raw]))
  }
} finally { await browser.close() }
