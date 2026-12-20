// --fixture-only skips the whole-game pass. --treblo also reads the optional local pack.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { dirname, join, basename, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildGame, writeEditions } from '../build.mjs'
import { THEMES } from '../src/audio/synth.ts'

const base = resolve(import.meta.dirname, '../reports')
await mkdir(base, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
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
      setTimeout(() => recorder.stop(), 7900)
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
      const decks = []
      const bufferSource = ctx.createBufferSource.bind(ctx)
      window.starts = []
      ctx.createBufferSource = () => {
        const node = bufferSource()
        const start = node.start.bind(node)
        node.start = (...args) => {
          if (!node.loop && node.buffer.duration > 5) starts.push(args)
          start(...args)
        }
        return node
      }
      ctx.createGain = () => {
        const node = gain()
        if (!gains.length) node.connect(analyser)
        const connect = node.connect.bind(node)
        node.connect = (target, ...args) => {
          // The motor also feeds filters. Tap only buses feeding the radio output.
          if (target === window.radioOutput) {
            const tap = ctx.createAnalyser()
            tap.fftSize = 8192
            connect(tap)
            decks.push({node, tap})
          }
          return connect(target, ...args)
        }
        gains.push(node.gain)
        return node
      }
      window.ctx = ctx
      window.levels = () => decks.map(({node}) => node.gain.value)
      window.peaks = () => decks.map(({tap}) => {
        const samples = new Float32Array(tap.fftSize)
        tap.getFloatTimeDomainData(samples)
        return Math.max(...samples)
      })
      window.ducked = () => Math.abs(gains[3].value - 10 ** (-8 / 20)) < .01
      window.meter = () => {
        const data = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(data)
        return Math.max(...data)
      }
      return ctx
    }})
    const connectRadio = audio.radio.connect
    audio.radio.connect = (ctx, output, noise) => {
      window.radioOutput = output
      return connectRadio(ctx, output, noise)
    }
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
    page.setDefaultTimeout(10000)
    page.on('pageerror', e => errors.push(String(e)))
    page.on('request', req => { if (req.url() !== url && !/^(data|blob):/.test(req.url())) errors.push(req.url()) })
    await page.context().setOffline(true)
    await page.goto(url)
    await page.evaluate(() => window.radio.ready)
    await page.tap('#open')
    await page.evaluate(() => document.fonts.ready)
    return page
  }
  async function checkFade(page, label, start) {
    assert.equal(await page.evaluate(() => levels().length), 2, 'exactly two radio deck taps')
    await page.waitForFunction(() => levels()[0] > .99 && peaks()[0] > .002)
    const at = await page.evaluate(start)
    const rows = await page.evaluate(async at => {
      const result = []
      for (const point of [.2, .625, 1.25, 1.875, 2.4, 2.72]) {
        while (ctx.currentTime < at + point) await new Promise(resolve => setTimeout(resolve, 10))
        result.push({ t: ctx.currentTime - at, gains: levels(), peaks: peaks() })
      }
      return result
    }, at)
    for (const { t, gains: [a, b] } of rows) {
      const angle = Math.min(1, t / 2.5) * Math.PI / 2
      assert(Math.abs(a - Math.cos(angle)) < .04 && Math.abs(b - Math.sin(angle)) < .04,
        label + ' fade timing: ' + JSON.stringify(rows))
    }
    assert(rows[2].peaks.every(v => v > .001), label + ' both sources audible at midpoint')
    assert.equal(rows.at(-1).peaks[0], 0)
    assert(rows.at(-1).peaks[1] > .001)
    console.log(label, '2.5s crossfade · midpoint gains', rows[2].gains.map(v => v.toFixed(3)))
  }
  const p = await open(lean)
  assert.equal(await p.evaluate(() => radio.source), 'Live synth')
  await p.waitForFunction(() => meter() > .008)
  await checkFade(p, 'Manual synth skip', () => {
    document.querySelector('.ah-next').click()
    return ctx.currentTime
  })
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
  await p.tap('[data-mode="default"]')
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

  const pack = THEMES.map(t => ({
    ...theme, slot: t.slot, title: t.title, id: 'treblo-' + t.slot,
    slices: [{ ...t.slices[0], energy: t.slot.startsWith('track_') ? 2 : 1, durationSec: 7.5 }],
  }))
  const grounds = { ...pack[0], id: 'treblo-pattern-recognition', slot: 'playlist', title: 'Pattern Recognition' }
  await writeFile(manifest, JSON.stringify({ tracks: [...pack, grounds, song] }))
  await writeEditions(root, plain)
  async function delayedRace() {
    const decode = ctx.decodeAudioData.bind(ctx)
    let release
    const wait = new Promise(resolve => { release = resolve })
    ctx.decodeAudioData = async bytes => { await wait; return decode(bytes) }
    audio.setMusic('track_daytona', 2)
    await new Promise(resolve => setTimeout(resolve, 400))
    if (radio.source !== 'Tuning' || levels()[0] < .99 || peaks()[0] < .01) throw Error('Lost audio while tuning')
    release()
    while (radio.source === 'Tuning') await new Promise(resolve => setTimeout(resolve, 5))
    return ctx.currentTime
  }
  const recorded = await open(full)
  await recorded.waitForFunction(() => radio.source === 'Embedded')
  assert.equal(await recorded.locator('[data-song^="synth-"]').count(), 0)
  await checkFade(recorded, 'Recording after delayed decode', delayedRace)
  await recorded.evaluate(() => {
    radio.setQueue([radio.selectedId, 'treblo-menu'])
    radio.setMode('playlist')
    audio.setMusic('grounds', 1)
  })
  assert.equal(await recorded.evaluate(() => starts.length), 2, 'no new start for the same song or playlist override')
  await recorded.waitForFunction(() => radio.selectedId === 'treblo-menu' && levels().every(v => v > .45))
  await recorded.evaluate(() => audio.suspend())
  await recorded.waitForFunction(() => !audio.running)
  const frozen = await recorded.evaluate(() => levels())
  await recorded.waitForTimeout(250)
  assert.deepEqual(await recorded.evaluate(() => levels()), frozen)
  await recorded.evaluate(() => audio.resume())
  await recorded.waitForFunction(() => levels()[0] > .99 && levels()[1] === 0)
  assert.equal(await recorded.evaluate(() => starts.length), 3, 'suspending a natural fade preserves both playheads')
  const offset = await recorded.evaluate(() => {
    radio.pause()
    return ctx.currentTime - starts.at(-1)[0]
  })
  await recorded.waitForFunction(() => levels().every(v => v === 0))
  await recorded.evaluate(() => radio.play())
  assert(Math.abs(await recorded.evaluate(() => starts.at(-1)[1]) - offset) < .02, 'manual resume at saved offset')
  await recorded.waitForFunction(() => levels()[0] > .99)
  await recorded.evaluate(async () => {
    const decode = ctx.decodeAudioData.bind(ctx)
    let finishFirst
    const blocked = new Promise(resolve => { finishFirst = resolve })
    ctx.decodeAudioData = async bytes => { await blocked; return decode(bytes) }
    radio.select('treblo-boss')
    ctx.decodeAudioData = decode
    radio.select('treblo-garage')
    await new Promise(resolve => setTimeout(resolve, 250))
    radio.select('treblo-brawl')
    finishFirst()
  })
  await recorded.waitForFunction(() => radio.source === 'Embedded' && levels()[1] > .99 && levels()[0] === 0)
  assert.equal(await recorded.evaluate(() => radio.selectedId), 'treblo-brawl', 'latest skip wins over a stale decode')
  const beforeHide = await recorded.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    return starts.length
  })
  await recorded.waitForFunction(() => !audio.running && !radio.playing)
  await recorded.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await recorded.waitForFunction(() => audio.running && radio.playing)
  assert.equal(await recorded.evaluate(() => starts.length), beforeHide)
  await recorded.close()
  const folder = await open(lean)
  await folder.tap('[data-toggle="synth-track-daytona"]')
  await folder.tap('[data-mode="playlist"]')
  await folder.setInputFiles('input[type=file]', assets)
  await folder.waitForFunction(() => radio.source === 'Imported')
  assert.equal(await folder.locator('[data-song^="synth-"]').count(), 0)
  assert.equal(await folder.locator('[data-song="rt-encore"]').count(), 1)
  assert.deepEqual(await folder.evaluate(() => [radio.selectedId, ...radio.queue]), ['treblo-track_daytona', 'treblo-track_daytona'])
  await folder.tap('[data-mode="default"]')
  await folder.reload()
  await folder.evaluate(() => radio.ready)
  assert.deepEqual(await folder.evaluate(() => radio.queue), ['treblo-track_daytona'])
  assert.equal(await folder.evaluate(() => radio.library.some(t => !t.file)), false)
  await folder.tap('#open')
  await folder.waitForFunction(() => radio.source === 'Imported' && levels()[0] > .99)
  await folder.evaluate(() => {
    ctx.decodeAudioData = async () => { throw Error('Unsupported codec') }
    audio.setMusic('track_indy', 2)
  })
  await folder.waitForFunction(() => radio.source === 'Synth fallback' && levels()[1] > .99 && peaks()[1] > .001)
  assert.equal(await folder.evaluate(() => radio.selectedId), 'treblo-track_indy')
  assert.equal(await folder.locator('[data-song^="synth-"]').count(), 0, 'fallback stays out of the catalog')
  await folder.close()

  if (process.argv.includes('--treblo')) {
    // Optional read-only QA of the local pack in an ephemeral offline profile.
    const real = await open(lean)
    await real.setInputFiles('input[type=file]', resolve(import.meta.dirname, '../assets/after-hours'))
    await real.waitForFunction(() => radio.source === 'Imported')
    await real.reload()
    await real.evaluate(() => radio.ready)
    await real.tap('#open')
    await real.waitForFunction(() => radio.source === 'Imported')
    assert.equal(await real.locator('[data-song]').count(), 26)
    assert.equal(await real.locator('[data-song^="treblo-"]').count(), 26)
    assert.equal(await real.textContent('.ah-info h3'), 'Tune In to the Host')
    await checkFade(real, 'Treblo MP3s', delayedRace)
    assert.equal(await real.textContent('.ah-info h3'), 'Infused Racer')
    await real.close()
  }

  if (!process.argv.includes('--fixture-only')) await checkGame()
  assert.deepEqual(errors, [])
  console.log('After Hours offline passed. Lean, embedded, folder import, reload, override, corrupt fallback, transport and landscape layouts.')

  // Use the actual game, in addition to the instrumented audio fixture above.
  // Only the temporary copies get generated recordings.
  async function checkGame() {
    const raceTheme = { ...pack.find(t => t.slot === 'track_daytona'), title: 'Test speedway', file: 'speedway.webm' }
    await writeFile(join(assets, raceTheme.file), sample)
    await writeFile(manifest, JSON.stringify({ tracks: [theme, raceTheme, grounds] }))
    const portable = await readFile(new URL('../Night Crash Inn.html', import.meta.url), 'utf8')
    assert(!portable.includes('application/octet-stream" id="aac-'))
    await writeEditions(root, portable)
    assert.equal(await readFile(lean, 'utf8'), portable)
    for (const file of [lean, full]) {
      const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
      const url = pathToFileURL(file).href + '?verify=1'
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
      await page.evaluate(() => window.__RACE_DEBUG__.simulate(330))
      await page.waitForSelector('[data-home]')
      await page.tap('[data-home]')
      await page.tap('[data-radio]')
      assert.equal(await page.textContent('.ah-info h3'), raceTheme.title, 'finish and lobby keep the race song')
      await page.tap('.ah-back')
      await page.tap('[data-grounds]')
      await page.tap('[data-sound]')
      await page.waitForSelector('.ah-source:has-text("'+source+'")')
      assert.equal(await page.textContent('.ah-info h3'), grounds.title)
      await page.tap('.ah-back')
      await page.tap('[data-lobby]')
      await page.tap('[data-radio]')
      assert.equal(await page.textContent('.ah-info h3'), grounds.title, 'returning from Night Inn keeps its song')
      await page.close()
      console.log('Game radio passed · '+source+' menu, race, results, lobby and Night Inn playback.')
    }
  }
} finally {
  await browser.close()
  if (dirname(root) === base && /^race-radio-[\w-]+$/.test(basename(root))) await rm(root, { recursive: true, force: true })
}
