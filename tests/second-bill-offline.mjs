// Full private study. Each viewport gets a fresh, offline browser context.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir=resolve('reports/generation-ii')
const file=resolve(dir,'Night Crash Inn - Generation II.html')
const output=resolve('reports/second-bill')
const html=await readFile(file,'utf8')
assert.ok(Buffer.byteLength(html)<4500000)
if(!html.includes('<meta name="inn-first-reel"')){
  console.log('No private reel. Standard arrival checks are in welcome-offline.mjs.')
  process.exit(0)
}
const practice=await readFile(resolve(dir,'Driving Practice.html'),'utf8')
for(const art of ['christine','psycho','key','bell']){
  const bytes=await readFile(resolve('src/ui/posters',art+'.webp'),'base64')
  assert.ok(html.includes(bytes)&&!practice.includes(bytes),art+' is private to the full study')
}
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const shows=[
    ['circuit','Christine','Cursed Circuit','Last One Out','ignitionKey',4.35],
    ['grounds','Psycho','Night Inn','Room for Two','deskBell',4.8],
  ]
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
      await page.waitForTimeout(430)
      await page.mouse.move(0,0)
      await page.screenshot({path:resolve(output,key+'-'+width+'.png')})
    }
    const fits=async s=>assert.deepEqual(await page.locator(s).evaluateAll(nodes=>nodes.filter(n=>{
      const r=n.getBoundingClientRect()
      return r.width&&(r.top<-.5||r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
        !n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
    }).map(n=>n.outerHTML.slice(0,60))),[],width+' '+s)
    await page.goto(pathToFileURL(file).href)
    await press('[data-welcome-go]')
    await press('[data-grounds]')
    await phase('loading')
    assert.equal(await page.locator('.paired').count(),0)
    await press('[data-continue]')
    await phase('grounds')
    await press('[data-cinema]')
    await page.waitForSelector('[data-reel-next]')
    const before=await save()
    for(const [id,title,game,short,flag,at] of (mobile?[...shows].reverse():shows)){
      await press('[data-pick="'+id+'"]')
      await press('[data-trigger]')
      await shot(id+'-find')
      assert.equal((await save()).grounds[flag],false)
      await press('[data-reel-next]')
      await shot(id+'-memento')
      assert.equal(await page.textContent('.memento h2'),title)
      await fits('.memento button')
      await press('[data-reel-next]')
      await shot(id+'-cinema')
      await fits('.cinema button')
      await press('[data-frame]')
      assert.equal(await page.textContent('.reel-view h2'),title)
      await press('[data-swap]')
      assert.equal(await page.textContent('.reel-view h2'),game)
      await press('[data-done]')
      await press('[data-project]')
      assert.equal(await page.getAttribute('.movie','aria-label'),short+' · Silent short')
      const seek=page.locator('.movie-controls input')
      if(width===667)await press('[data-play]')
      await page.waitForSelector('.rolling')
      const first=await seek.inputValue()
      await page.waitForTimeout(620)
      assert.notEqual(await seek.inputValue(),first)
      await press('[data-play]')
      await seek.evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))},at)
      await shot(id+'-short')
      assert.equal(Number(await seek.inputValue()),at)
      await press('[data-project]')
      await press('[data-memory]')
      assert.equal(await page.textContent('.memento h2'),title)
      await press('[data-reel-next]')
      const after=await save()
      assert.equal(after.grounds[flag],true)
      assert.equal(after.grounds.firstReel,false)
      assert.deepEqual(after.grounds.opened,before.grounds.opened)
      assert.deepEqual(after.currencies,before.currencies)
      assert.deepEqual(after.activeRun,before.activeRun)
    }
    await page.reload()
    await press('[data-welcome-go]')
    for(const [id,title,game] of [...shows].reverse()){
      await press('[data-'+id+']')
      if(id==='circuit')await press('[data-launch]')
      await phase('loading')
      await page.waitForSelector('.arrival.paired')
      const pair=await save()
      assert.equal(pair.grounds.deskBell,true)
      assert.equal(pair.grounds.ignitionKey,true)
      if(width===1440)await shot(id+'-hybrid')
      if(mobile||width===1024)await page.waitForSelector('.second-print')
      await press('[data-hold]')
      if(width!==1440)await shot(id+'-hybrid')
      await fits('.paired [data-hold],.paired [data-continue],.feature-guest,[data-game-print]')
      await press('.feature-guest')
      assert.equal(await page.textContent('.reel-view h2'),title)
      await shot(id+'-print')
      await press('[data-swap]')
      assert.equal(await page.textContent('.reel-view h2'),game)
      await press('[data-done]')
      assert.equal(await page.getAttribute('[data-hold]','aria-pressed'),'true')
      assert.deepEqual((await save()).activeRun,pair.activeRun)
      await press('[data-continue]')
      if(id==='grounds'){
        await phase('grounds')
        await press('[data-cinema]')
        await press('[data-pick="grounds"]')
        await press('[data-lobby-exit]')
      }else await phase('green')
    }
    assert.deepEqual(errors,[])
    console.log(width,height,'both unlocks, frames, shorts, saved return, poster pairs and race passed')
    await page.close()
  }
}finally{await browser.close()}
