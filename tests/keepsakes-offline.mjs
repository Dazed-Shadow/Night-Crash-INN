// npm run study first. Temporary Chrome contexts never read an existing profile.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir,readFile,readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir=resolve('reports/generation-ii'),out=resolve('reports/keepsakes')
const file=resolve(dir,'Night Crash Inn - Generation II.html')
await mkdir(out,{recursive:true})
const art=await readFile('assets/creator/cocoon.webp','base64').catch(e=>{if(e.code!=='ENOENT')throw e})
const caption=await readFile('assets/creator/cocoon.txt','utf8').then(t=>t.trim(),e=>{if(e.code!=='ENOENT')throw e})
const study=await readFile(file,'utf8')
assert.equal(study.includes('<meta name="inn-cocoon"'),!!art)
if(art)assert.ok(study.includes(art))
for(const f of ['Driving Practice.html','dist/index.html',...(await readdir(resolve(dir,'dist/assets'))).map(f=>'dist/assets/'+f)]){
  const html=await readFile(resolve(dir,f),'utf8')
  assert.ok(!html.includes('<meta name="inn-caption"')&&!html.includes('<meta name="inn-cocoon"')&&(!art||!html.includes(art)))
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const [width,height] of [[1440,810],[667,375],[844,390],[1024,768]]){
    const touch=height<500,reduced=width===667
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:reduced?'reduce':'no-preference'})
    await page.context().setOffline(true)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push('External request')})
    page.setDefaultTimeout(20000)
    const press=s=>touch?page.tap(s):page.click(s)
    const shot=async (name,delay=440)=>{
      await page.mouse.move(0,0)
      await page.waitForTimeout(delay)
      await page.screenshot({path:resolve(out,name+'-'+width+'.png')})
    }
    const fits=async s=>assert.deepEqual(await page.locator(s).evaluateAll(nodes=>nodes.filter(n=>{
      const r=n.getBoundingClientRect()
      return r.width&&(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
    }).map(n=>n.className||n.textContent)),[],s+' at '+width)
    const save=()=>page.evaluate(()=>localStorage.getItem('race_time_save_v2'))
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('.letter')
    const initial=await save()
    await page.evaluate(()=>document.fonts.ready)
    await shot('welcome',900)
    await fits('.letter,[data-rev],[data-fold],.cocoon')
    assert.equal(await page.locator('.cocoon').count(),Number(!!art))
    if(art){
      assert.equal(await page.textContent('.cocoon span'),caption||'Cocoon')
      await press('.cocoon')
      await shot('portrait')
      await fits('.portrait-view figure,.portrait-view button')
      await press('.portrait-view button')
    }
    await press('[data-rev]')
    await shot('ignition',140)
    await press('[data-fold]')
    await shot('envelope',520)
    assert.ok(await page.isVisible('.envelope'))
    await press('.envelope')
    await press('[data-welcome-go]')
    await page.waitForSelector('.top')
    await shot('lobby',850)
    await fits('.cocoon,.top button,.bill')
    if(art){
      await press('.cocoon')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Escape')
      await page.waitForSelector('.portrait-view',{state:'detached'})
    }
    assert.equal(await save(),initial)
    if(!study.includes('<meta name="inn-first-reel"')){
      console.log(width,'standard welcome and menu passed')
      await page.close()
      continue
    }
    await press('[data-grounds]')
    await press('[data-continue]')
    await press('[data-cinema]')
    await page.waitForSelector('[data-ticket]')
    await shot('crypt')
    const tag=await page.locator('[data-ticket] span').boundingBox()
    const story=await page.locator('.reel-story').boundingBox()
    assert.ok(tag.x>0&&tag.x+tag.width<story.x,'Ticket marker must clear the story')
    await press('[data-ticket] span')
    await shot('ticket')
    await fits('[data-turn],[data-flip],[data-return]')
    await press('[data-flip]')
    await shot('reverse',720)
    assert.ok(await page.isVisible('.turned'))
    await page.keyboard.press('Escape')
    await page.waitForSelector('.stub-view',{state:'detached'})
    assert.equal(JSON.parse(await save()).grounds.firstReel,false)
    await press('[data-reel-next]')
    await press('[data-reel-next]')
    await shot('room',940)
    const kept=await save()
    assert.ok(JSON.parse(kept).grounds.firstReel)
    if(art)assert.ok(!kept.includes(art))
    await press('[data-project]')
    await page.waitForSelector('.short')
    const position=()=>page.locator('.movie-controls input').inputValue()
    const val=await position()
    await page.waitForTimeout(700)
    assert.equal(val===await position(),reduced)
    if(reduced)await press('[data-play]')
    await page.waitForSelector('.rolling')
    await press('[data-play]')
    const paused=await position()
    await page.waitForTimeout(200)
    assert.equal(await position(),paused)
    for(const [key,t] of [['short',2.45],['jump',3.3],['punchline',6]]){
      await page.locator('.movie-controls input').evaluate((el,v)=>{
        el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))
      },t)
      await shot(key,110)
    }
    await fits('.movie,.cinema button,.movie-controls input')
    await press('[data-project]')
    await press('[data-frame]')
    await press('[data-done]')
    await press('[data-memory]')
    await press('[data-ticket]')
    await press('[data-turn]')
    await press('[data-return]')
    assert.equal(await save(),kept)
    await press('[data-reel-next]')
    await press('[data-project]')
    await press('[data-lobby-exit]')
    await page.waitForSelector('.top')
    assert.deepEqual(errors,[])
    console.log(width,'portrait, letter, engine, ticket, projector, pause, seek, poster, return and save passed')
    await page.close()
  }
}finally{await browser.close()}
