// Use isolated offline profiles. Exercise the same study the creator opens.
import {chromium} from 'playwright-core'
import {readFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root='reports/generation-ii/'
const out=root+'visibility/'
await mkdir(out,{recursive:true})
const url=pathToFileURL(root+'Night Crash Inn - Generation II.html').href+'?verify=1'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const [width,height] of [[667,375],[844,390],[1366,768]]){
  const phone=height<500,errors=[]
  const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('request',r=>{if(!/^(file:|blob:|data:)/.test(r.url()))errors.push(r.url())})
  await p.context().setOffline(true)
  p.setDefaultTimeout(11000)
  const save=()=>p.evaluate(()=>localStorage.race_time_save_v2)
  const click=selector=>phone?p.tap(selector):p.click(selector)
  const shot=name=>p.screenshot({path:out+name+'-'+width+'.png'})
  await p.goto(url)
  await p.waitForSelector('[data-notes]')
  assert.ok(await p.evaluate(()=>document.querySelector('.top').scrollWidth<=innerWidth))
  await shot('menu')
  await click('[data-tracks]')
  await click('[data-stop="5"]')
  await click('[data-brawl]')
  await p.waitForFunction(()=>window.__RACE_DEBUG__.state().phase==='green')
  assert.equal(await p.locator('[data-notes]:visible').count(),0)
  await p.evaluate(()=>{
    const g=window.__RACE_DEBUG__
    for(let i=0;i<280;i++){
      const d=g.gateContext().metres
      if(d>0&&d<80)break
      g.simulate(.05,false)
    }
  })
  await click('[data-pause]')
  await shot('pause')
  const before=await save()
  await click('#card [data-notes]')
  const meta=await p.locator('#context').textContent()
  assert.match(meta,/Darlington Dread.*Gate 1/)
  assert.ok(await p.evaluate(()=>{
    const main=document.querySelector('#pad main')
    return main.scrollWidth<=main.clientWidth&&main.scrollHeight<=main.clientHeight+1
  }))
  await shot('entry')
  await click('[data-page=checks]')
  await shot('checks')
  await click('[data-page=entry]')
  const box=p.locator('#pad textarea')
  await box.pressSequentially('Pp Ff ')
  assert.ok((await p.evaluate(()=>window.__RACE_DEBUG__.state())).paused)
  await box.fill('QA <test> \u2192 first gate')
  await p.locator('#verdict').selectOption({label:'Keep'})
  if(width===844)await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked')}})
  await click('#keep')
  await p.waitForSelector('#saved article')
  if(width===844)assert.match(await p.locator('#pad [role=status]').textContent(),/Export before closing/)
  assert.equal(await p.locator('#saved test').count(),0)
  await click('#saved button')
  await box.fill('QA <test> · edited')
  await click('#keep')
  assert.equal(await p.locator('#saved article').count(),1)
  const [download]=await Promise.all([p.waitForEvent('download'),click('#export-pad')])
  const text=await readFile(await download.path(),'utf8')
  assert.ok(text.includes(meta)&&text.includes('QA <test> · edited')&&text.includes('G3 · Keep'))
  assert.doesNotMatch(text,/driverName|loadout|race_time_save/)
  assert.equal(await save(),before)
  if(width===844){
    await p.close()
    console.log(width,'blocked storage fallback and export OK')
    assert.deepEqual(errors,[])
    continue
  }
  await p.keyboard.press('Escape')
  await p.waitForSelector('#pad',{state:'hidden'})
  assert.ok((await p.evaluate(()=>window.__RACE_DEBUG__.state())).paused)
  await click('#card .primary')
  await p.evaluate(()=>window.__RACE_DEBUG__.simulate(330))
  await p.waitForSelector('.finish-board')
  await shot('results')
  await click('.finish-board [data-notes]')
  await click('[data-page=saved]')
  assert.ok((await p.locator('#saved').textContent()).includes(meta))
  await p.reload()
  await click('.top [data-notes]')
  await click('[data-page=saved]')
  assert.equal(await p.locator('#saved article').count(),1)
  assert.ok((await p.locator('#saved').textContent()).includes(meta))
  assert.deepEqual(errors,[])
  console.log(width,'pause, update, export, results and reload OK')
  await p.close()
 }
}finally{await browser.close()}
