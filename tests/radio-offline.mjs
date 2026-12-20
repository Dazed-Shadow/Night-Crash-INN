// Isolated Vite fixture. No server, player profile, game output or external audio.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, basename, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildGame, writeEditions } from '../build.mjs'
import { THEMES } from '../src/audio/synth.ts'

const base = resolve(tmpdir())
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const root = await mkdtemp(join(base, 'race-radio-'))
const src = fileURLToPath(new URL('../src/', import.meta.url)).replaceAll('\\', '/')
const assets = join(root, 'assets', 'after-hours')
const lean = join(root, 'Night Crash Inn.html')
const full = join(root, 'Night Crash Inn - After Hours.html')
try {
  const generator = await browser.newPage()
  // Real, very short Opus audio, produced locally without speakers or a microphone.
  const sample = Buffer.from(await generator.evaluate(async () => {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const sink = ctx.createMediaStreamDestination()
    osc.connect(sink)
    osc.start()
    await ctx.resume()
    const recorder = new MediaRecorder(sink.stream, { mimeType: 'audio/webm;codecs=opus' })
    const parts = []
    recorder.ondataavailable = e => parts.push(e.data)
    recorder.start()
    await new Promise(done => {
      recorder.onstop = done
      setTimeout(() => recorder.stop(), 1900)
    })
    await ctx.close()
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())]
  }))
  await generator.close()
  const theme = {
    ...THEMES[0], id: 'rt-offline', title: 'Test broadcast', file: 'tune.webm', source: 'bundled',
    artist: 'A </script><img src=x> & B',
    slices: THEMES[0].slices.map((s, i) => ({ ...s, startSec: i * .2, durationSec: .2 })),
  }
  const song = { ...theme, slot: 'playlist', title: 'The encore', id: 'rt-encore', file: 'encore.webm' }
  const bad = { ...theme, slot: 'track_indy', title: 'Corrupt', id: 'rt-corrupt', file: 'bad.mp3' }
  const manifest = join(assets, 'tracks.manifest.json')
  await writeFile(join(root, 'index.html'), `<!doctype html><html><head>
    <meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body><button id="open">Open radio</button><div id="radio"></div>
    <script type="module" src="./fixture.ts"></script></body></html>`)
  await writeFile(join(root, 'fixture.ts'), `
    import '${src}style.css'
    import { showRadio } from '${src}ui/radio.ts'
    import { createAudio } from '${src}audio/audio.ts'
    import { loadSave } from '${src}core/storage.ts'
    const save = loadSave()
    const audio = createAudio({makeContext() {
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      const gain = ctx.createGain.bind(ctx)
      const gains = []
      ctx.createGain = () => {
        const node = gain()
        if (!gains.length) node.connect(analyser)
        gains.push(node.gain)
        return node
      }
      window.ducked = () => gains.some(g => Math.abs(g.value - 10 ** (-8 / 20)) < .01)
      window.meter = () => {
        const data = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(data)
        return Math.max(...data)
      }
      return ctx
    }})
    audio.bindSave(save)
    window.audio = audio
    window.radio = audio.radio
    document.querySelector('#open').onclick = () => showRadio(document.querySelector('#radio'), save, audio, () => {})
  `)
  await buildGame(root)
  const plain = await readFile(lean, 'utf8')
  await assert.rejects(readFile(full), { code: 'ENOENT' })
  await mkdir(assets, { recursive: true })
  await writeFile(join(assets, theme.file), sample)
  await writeFile(join(assets, song.file), sample)
  await writeFile(join(assets, bad.file), 'invalid')
  await writeFile(manifest, JSON.stringify({ tracks: [theme, song, bad] }))
  await buildGame(root)
  const embedded = await readFile(full, 'utf8')
  assert.equal(await readFile(lean, 'utf8'), plain)
  assert(Buffer.byteLength(plain) < 4_500_000)
  assert(!plain.includes(sample.toString('base64')))
  assert(!plain.includes('type="application/octet-stream"'))
  assert.equal(embedded.match(/type="application\/octet-stream"/g)?.length, 3)
  assert(embedded.includes('id="aac-rt-offline">' + sample.toString('base64') + '</script>'))
  assert.deepEqual(await readFile(join(root, 'dist/assets/after-hours', theme.file)), sample)

  const errors = []
  async function open(file) {
    const url = pathToFileURL(file).href
    const page = await browser.newPage({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true })
    page.setDefaultTimeout(6000)
    page.on('pageerror', e => errors.push(String(e)))
    page.on('request', req => { if (req.url() !== url && !/^(data|blob):/.test(req.url())) errors.push(req.url()) })
    await page.context().setOffline(true)
    await page.goto(url)
    await page.evaluate(() => window.radio.ready)
    await page.tap('#open')
    await page.evaluate(() => document.fonts.ready)
    return page
  }
  const p = await open(lean)
  assert.equal(await p.evaluate(() => radio.source), 'Live synth')
  await p.waitForFunction(() => meter() > .008)
  for (const [width, height] of [[667,375],[844,390],[1366,768]]) {
    await p.setViewportSize({ width, height })
    const out = await p.evaluate(() => {
      const body = document.querySelector('.ah-body')
      const overflows = [...document.querySelectorAll('.ah-radio button:not(.ah-song button),.ah-radio input[type=range]')]
        .filter(e => {
          const r = e.getBoundingClientRect()
          return r.right > innerWidth || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1 ||
            (e.tagName === 'BUTTON' && (r.width < 48 || r.height < 48))
        }).map(e => e.outerHTML)
      if (body.scrollWidth > body.clientWidth || body.scrollHeight > body.clientHeight) overflows.push('deck')
      return overflows
    })
    assert.deepEqual(out, [], 'Overflow at ' + width + ': ' + JSON.stringify(out))
  }
  await p.tap('[data-cue="7"]')
  assert.equal(await p.evaluate(() => radio.slice.index), 7)
  await p.tap('.ah-play')
  assert.equal(await p.evaluate(() => radio.playing), false)
  await p.tap('.ah-play')
  assert.equal(await p.evaluate(() => radio.playing), true)
  await p.setInputFiles('input[type=file]', assets)
  await p.waitForFunction(() => radio.source === 'Imported')
  assert.equal(await p.textContent('.ah-artist'), theme.artist)
  assert.equal(await p.locator('img').count(), 0)
  await p.tap('[data-toggle="rt-encore"]')
  await p.tap('[data-mode="playlist"]')
  await p.locator('[aria-label="Music volume"]').fill('31')
  await p.tap('.ah-back')
  await p.reload()
  await p.evaluate(() => radio.ready)
  await p.tap('#open')
  await p.waitForFunction(() => radio.source === 'Imported')
  assert.deepEqual(await p.evaluate(() => [radio.title, radio.mode, radio.queue]), [song.title, 'playlist', [song.id]])
  assert.equal(await p.inputValue('[aria-label="Music volume"]'), '31')
  await p.tap('[data-song="rt-offline"]')
  await p.waitForFunction(() => radio.title === 'Test broadcast' && radio.source === 'Imported')
  await p.waitForFunction(() => radio.title === 'The encore' && radio.source === 'Imported')
  await p.close()

  const f = await open(full)
  await f.waitForFunction(() => radio.source === 'Embedded' && meter() > .01)
  await f.evaluate(() => {
    audio.setMusic('menu', 3)
    audio.onEvents([{ kind: 'pulse', a: 1, b: 0 }], 0, [], {})
  })
  await f.waitForFunction(() => ducked())
  await f.waitForFunction(() => !ducked())
  await f.evaluate(() => audio.onEvents([{ kind: 'takedown', a: 0, b: 1 }], 0, [], {}))
  await f.waitForFunction(() => ducked())
  await f.evaluate(() => {
    audio.suspend()
    audio.onEvents([{ kind: 'warning', a: 0 }], 0, [], {})
  })
  await f.waitForFunction(() => !audio.running && !radio.playing)
  await f.evaluate(() => audio.resume())
  await f.waitForFunction(() => audio.running && radio.playing && radio.slice.energy === 3)
  await f.evaluate(() => audio.setMusic('track_indy', 2))
  await f.waitForFunction(() => radio.source === 'Synth fallback' && radio.slice.energy === 2)
  await f.evaluate(() => audio.setMusic('menu', 1))
  await f.waitForFunction(() => radio.source === 'Embedded')
  await f.setInputFiles('input[type=file]', assets)
  await f.waitForFunction(() => radio.source === 'Imported')
  await f.keyboard.press('Escape')
  assert.equal(await f.locator('.ah-radio').count(), 0)
  await f.close()

  // Use the actual game, in addition to the instrumented audio fixture above.
  // Only the temporary copies get generated recordings.
  const raceTheme = { ...theme, id: 'rt-race', slot: 'track_daytona', title: 'Test speedway', file: 'speedway.webm' }
  await writeFile(join(assets, raceTheme.file), sample)
  await writeFile(manifest, JSON.stringify({ tracks: [theme, raceTheme] }))
  const portable = await readFile(new URL('../Night Crash Inn.html', import.meta.url), 'utf8')
  assert(!portable.includes('application/octet-stream" id="aac-'))
  await writeEditions(root, portable)
  assert.equal(await readFile(lean, 'utf8'), portable)
  for (const file of [lean, full]) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
    const url = pathToFileURL(file).href
    await page.context().setOffline(true)
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', m => { if(m.type()==='error') errors.push(m.text()) })
    page.on('request', r => { if(r.url()!==url && !/^(data|blob):/.test(r.url()))errors.push(r.url()) })
    await page.goto(url)
    await page.tap('[data-radio]')
    if(file===lean) {
      await page.waitForSelector('.ah-source:has-text("Live synth")')
      await page.setInputFiles('.ah-radio input[type=file]',assets)
      await page.waitForSelector('.ah-source:has-text("Imported")')
      await page.reload()
      await page.tap('[data-settings]')
      await page.tap('#settings-card button:text-is("After Hours Radio")')
    }
    const source=file===lean?'Imported':'Embedded'
    await page.waitForSelector('.ah-source:has-text("'+source+'")')
    assert.equal(await page.textContent('.ah-info h3'), theme.title)
    await page.tap('.ah-back')
    await page.tap('[data-brawl]')
    await page.waitForFunction(()=>window.__RACE_DEBUG__?.state().elapsed>.8)
    await page.tap('[data-pause]')
    await page.tap('#card button:text-is("After Hours")')
    await page.waitForSelector('.ah-source:has-text("'+source+'")')
    assert.equal(await page.textContent('.ah-info h3'), raceTheme.title)
    assert.match(await page.textContent('.ah-caption'),/Energy 2/)
    await page.tap('.ah-back')
    await page.tap('#card button:text-is("Resume")')
    await page.waitForFunction(()=>!window.__RACE_DEBUG__.state().paused)
    await page.close()
    console.log('Game radio passed · '+source+' menu and green-flag playback.')
  }
  assert.deepEqual(errors, [])
  console.log('After Hours offline passed. Lean, embedded, folder import, reload, override, corrupt fallback, transport and landscape layouts.')
} finally {
  await browser.close()
  if (dirname(root) === base && /^race-radio-[\w-]+$/.test(basename(root))) await rm(root, { recursive: true, force: true })
}
