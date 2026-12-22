// Run after npm run study. No debug query, no existing browser profile.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir,readFile,stat } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir=resolve('reports/generation-ii')
const full=resolve(dir,'Night Crash Inn - Generation II.html')
const output=resolve('reports/welcome')
await mkdir(output,{recursive:true})
assert.ok((await stat(full)).size<4500000)
const name=await readFile('assets/creator/dedication.txt','utf8').then(t=>t.trim(),()=>null)
assert.ok(!(await readFile(resolve(dir,'Driving Practice.html'),'utf8')).includes('<meta name="inn-dedication"'))
assert.ok(!(await readFile(resolve(dir,'dist/index.html'),'utf8')).includes('<meta name="inn-dedication"'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  for(const [width,height,mode] of [[1366,768,'brawl'],[844,390,'circuit'],[667,375,'grounds'],[1912,867,'brawl']]){
    const touch=height<500
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:width===667?'reduce':'no-preference'})
    const shot=label=>page.screenshot({path:resolve(output,label+'-'+width+'.png')})
    const press=selector=>touch?page.tap(selector):page.click(selector)
    const phase=key=>page.waitForFunction(k=>window.__RACE_DEBUG__?.state().phase===k,key)
    const fits=selector=>page.locator(selector).evaluateAll(nodes=>nodes.every(n=>{
      const r=n.getBoundingClientRect()
      return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&r.width>0
    }))
    await page.context().setOffline(true)
    page.setDefaultTimeout(35000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push('Network request')})
    await page.goto(pathToFileURL(full).href)
    await phase('welcome')
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(520)
    await shot('letter')
    assert.equal(await page.textContent('.addressee'),'For '+(name||'Dad'))
    assert.equal(await page.textContent('.remembrance strong'),'Engines rev. Memories ride with us.')
    assert.equal(await page.textContent('.remembrance span'),'Rest in peace, Kyle Busch')
    assert.ok(await fits('.letter,[data-welcome-go],.remembrance'),'Letter must fit '+width)
    if(touch)await press('[data-welcome-go]')
    else await page.keyboard.press('Enter')
    await phase('hub')
    await page.waitForTimeout(300)
    await shot('lobby')
    assert.equal(await page.textContent('[data-dedication] span'),'For '+(name||'Dad'))
    assert.ok(await fits('[data-notes],.top button'),'Lobby header must fit '+width)
    const save=()=>page.evaluate(()=>localStorage.getItem('race_time_save_v2'))
    const before=await save()
    await press('[data-dedication]')
    await phase('welcome')
    await press('[data-welcome-go]')
    await phase('hub')
    assert.equal(await save(),before)
    await press('[data-'+mode+']')
    if(mode==='circuit')await press('[data-launch]')
    await phase('loading')
    const art=page.locator('.arrival img')
    await art.evaluate(img=>img.decode())
    assert.equal(await page.getAttribute('.arrival','data-feature'),mode)
    assert.ok(await art.evaluate(img=>img.naturalHeight>1000&&img.src.startsWith('data:image/webp')))
    await page.waitForTimeout(400)
    await shot(mode)
    assert.ok(await fits('.feature-print,.feature-info,.arrival h1,.arrival h2,[data-hold],[data-continue]'),'Poster fit '+width)
    if(mode==='circuit'){
      await press('[data-hold]')
      await page.waitForTimeout(3350)
      assert.equal(await page.getAttribute('[data-hold]','aria-pressed'),'true')
      await press('[data-continue]')
    }else if(mode==='grounds'){
      await press('[data-hold]')
      await press('[data-hold]')
    }else if(width===1912)await page.keyboard.press('Escape')
    await phase(mode==='grounds'?'grounds':'green')
    assert.equal(await page.locator('.arrival').count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,mode,'dedication, poster, entry and save check passed')
    await page.close()
  }
}finally{await browser.close()}
