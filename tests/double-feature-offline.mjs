// Run after npm run study. Chrome creates an isolated, offline profile per size.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir=resolve('reports/generation-ii')
const file=resolve(dir,'Night Crash Inn - Generation II.html')
const output=resolve('reports/double-feature')
const print=await readFile('assets/creator/first-reel.webp','base64').catch(e=>{
  if(e.code!=='ENOENT')throw e
})
const html=await readFile(file,'utf8')
const marker='<meta name="inn-first-reel"'
assert.ok(Buffer.byteLength(html)<4500000)
assert.equal(html.includes(marker),!!print)
if(print)assert.ok(html.includes(print))
for(const path of ['Driving Practice.html','dist/index.html',...(await readdir(resolve(dir,'dist/assets'))).map(f=>'dist/assets/'+f)]){
  const contents=await readFile(resolve(dir,path),'utf8')
  assert.ok(!contents.includes(marker)&&(!print||!contents.includes(print)),path+' contains private art')
}
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const [width,height] of [[1440,810],[667,375],[844,390],[1024,768]]){
    const mobile=height<500
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
      reducedMotion:width===667?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push('Network request')})
    page.setDefaultTimeout(30000)
    await page.context().setOffline(true)
    const press=s=>mobile?page.tap(s):page.click(s)
    const phase=k=>page.waitForFunction(p=>window.__RACE_DEBUG__?.state().phase===p,k)
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('race_time_save_v2')))
    const shot=async key=>{
      await page.evaluate(()=>Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode())))
      await page.waitForTimeout(320)
      await page.mouse.move(0,0)
      await page.screenshot({path:resolve(output,key+'-'+width+'.png')})
    }
    const fits=async s=>assert.deepEqual(await page.locator(s).evaluateAll(nodes=>nodes.filter(n=>{
      const r=n.getBoundingClientRect()
      return r.width&&(r.top<-.5||r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
    }).map(n=>n.className||n.textContent)),[],width+' '+s)
    const grounds=async()=>{
      await press('[data-welcome-go]')
      await phase('hub')
      await press('[data-grounds]')
      await phase('loading')
      assert.equal(await page.locator('.arrival.paired').count(),0)
      await press('[data-continue]')
      await phase('grounds')
      await page.waitForSelector('.g-controls')
    }
    await page.goto(pathToFileURL(file).href)
    await grounds()
    if(!print){
      assert.equal(await page.locator('[data-cinema]').count(),0)
      console.log('No local print. Standard Grounds retained.')
      break
    }
    await shot('grounds')
    await fits('.g-controls button')
    await press('[data-cinema]')
    await page.waitForSelector('[data-reel-next]')
    await shot('find')
    const before=await save()
    assert.equal(before.grounds.firstReel,false)
    assert.equal(before.grounds.station,'crypt')
    await press('[data-leave]')
    assert.equal((await save()).grounds.firstReel,false)
    await press('[data-search]')
    await press('[data-film]')
    await press('[data-reel-next]')
    await shot('crypt')
    await fits('.reel-story,.reel-scene button')
    const after=await save()
    assert.deepEqual(after.grounds,{...before.grounds,firstReel:true})
    for(const k of ['currencies','garage','activeRun','unlocks'])assert.deepEqual(after[k],before[k])
    await press('[data-reel-next]')
    await shot('cinema')
    await fits('.cinema-wall,.cinema button')
    await press('[data-frame]')
    assert.equal(await page.textContent('.reel-view h2'),'The Naked Gun')
    await press('[data-swap]')
    assert.equal(await page.textContent('.reel-view h2'),'The Last Slip')
    await shot('compare')
    await fits('.reel-view img,.reel-view button')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-frame]')
    await press('[data-memory]')
    await press('[data-leave]')
    await page.reload()
    await grounds()
    assert.equal(await page.textContent('[data-cinema]'),'Inn cinema')
    await press('[data-cinema]')
    await press('[data-lobby-exit]')
    await phase('hub')
    if(width===1024){
      await press('[data-circuit]')
      await press('[data-launch]')
      await phase('loading')
      assert.equal(await page.getAttribute('.arrival','data-feature'),'circuit')
      assert.equal(await page.locator('.arrival.paired').count(),0)
      await page.reload()
      await press('[data-welcome-go]')
      await phase('hub')
    }
    await press('[data-brawl]')
    await phase('loading')
    await page.waitForSelector('.paired')
    if(width===1440){
      await shot('hybrid')
      await press('.feature-guest')
      assert.equal(await page.textContent('.reel-view h2'),'The Naked Gun')
      await press('[data-done]')
    }else if(width===844){
      const controls=await page.locator('.feature-buttons').boundingBox()
      await page.waitForSelector('.paired.second-print')
      assert.deepEqual(await page.locator('.feature-buttons').boundingBox(),controls,'Art swap moved the controls')
      await press('[data-hold]')
      await shot('hybrid')
      assert.ok(await page.isVisible('.feature-guest'))
    }else{
      await press('[data-hold]')
      await shot('hybrid')
    }
    await fits('.feature-print,.feature-info,.feature-guest,.feature-buttons button')
    await press(width===844?'.feature-guest':'[data-slip]')
    await press('[data-swap]')
    await shot('movie')
    await fits('.reel-view img,.reel-view button')
    if(width===1440)await page.waitForTimeout(3100)
    await press('[data-done]')
    assert.equal(await page.getAttribute('[data-hold]','aria-pressed'),'true')
    await phase('loading')
    if(width===667)await press('[data-hold]')
    else await press('[data-continue]')
    await phase('green')
    assert.deepEqual(errors,[])
    console.log(width,height,'discovery, frame, return, hybrid, inspection and race passed')
    await page.close()
  }
}finally{await browser.close()}
