// Run after npm run study. Chrome uses a new isolated profile, offline.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'

const dir=resolve(process.argv[2]||'reports/generation-ii')
const url=file=>pathToFileURL(resolve(dir,file+'.html')).href+'?verify=1'
const output=resolve('reports','aftertouch')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
await p.context().setOffline(true)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push('Network request')})
p.setDefaultTimeout(25000)
const shot=name=>p.screenshot({path:resolve(output,name+'.png')})
const state=()=>p.evaluate(()=>window.__RACE_DEBUG__.state())
const phase=key=>p.waitForFunction(k=>window.__RACE_DEBUG__?.state().phase===k,key)
const flag=()=>p.waitForFunction(()=>window.__RACE_DEBUG__.state().aftertouch>0)
const drill=async speed=>{
  await p.tap('[data-drill='+speed+']')
  await flag()
}
try{
  await p.addInitScript(()=>{
    if(document.URL.includes('Driving')){
      if(!localStorage.getItem('race_time_save_v2'))localStorage.setItem('race_time_save_v2','practice sentinel')
      window.writes=[]
      const store=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){window.writes.push(k);store.call(this,k,v)}
    }
  })
  await p.goto(url('Driving Practice'))
  await phase('hub')
  await p.evaluate(()=>document.fonts.ready)
  await shot('menu')
  for(const [side,clock,key,verdict] of [
    ['left','slow','ArrowLeft','Caught #04'],
    ['right','slow','ArrowRight','Caught #83'],
    ['neutral','real','','Missed both'],
    ['real-left','real','ArrowLeft','Caught #04'],
    ['steady','slow','','Missed both'],
  ]){
    if(side==='steady'){
      await p.setViewportSize({width:667,height:375})
      await p.check('.practice-menu input')
    }
    await drill(clock)
    if(key)await p.keyboard.down(key)
    const s=await state()
    assert.equal(s.rate,clock==='slow'?.35:1)
    const cue=await p.locator('.recovery').textContent()
    assert.match(cue,/#04/)
    assert.match(cue,/#83/)
    if(side==='left'){
      await p.keyboard.press('Escape')
      await p.waitForFunction(()=>window.__RACE_DEBUG__.state().paused)
      const remaining=(await state()).aftertouch
      await p.waitForTimeout(220)
      assert.equal((await state()).aftertouch,remaining)
      await p.keyboard.press('Escape')
      await p.keyboard.up(key)
      await p.keyboard.down(key)
    }
    if(clock==='slow'){
      await p.waitForFunction(()=>window.__RACE_DEBUG__.state().aftertouch<.93)
      const view=await state()
      assert.ok(view.aftertouch>0)
      if(side==='steady')assert.ok(view.viewDistance<10.5)
      else assert.ok(view.viewDistance>13)
    }
    await shot(side)
    if(clock==='slow'&&key){
      await p.waitForFunction(()=>window.__RACE_DEBUG__.state().follow>=0)
      const caught=await state()
      assert.equal(caught.aftertouch,0)
      assert.equal(caught.recoveries,1)
      assert.equal(caught.follow,side==='left'?0:1)
      assert.ok(caught.rate<.55 && caught.viewDistance>12)
      await shot('caught-'+side)
    }
    await phase('hub')
    if(key)await p.keyboard.up(key)
    assert.equal(await p.textContent('h1'),verdict)
    console.log(side,clock,verdict)
  }
  await p.uncheck('.practice-menu input')
  const speeds=[]
  for(const label of ['A','B']){
    await p.tap(label==='A'?'[data-drill=speed]':'[data-next]')
    await phase('green')
    assert.equal(await p.isVisible('.dash'),false)
    speeds.push((await state()).mph)
    await p.waitForFunction(()=>window.__RACE_DEBUG__.state().elapsed>1.55)
    await shot('pass-'+label)
    await phase('hub')
  }
  assert.ok(Math.abs(speeds[0]-speeds[1])>35)
  await p.tap('[data-pick="'+(speeds[0]>speeds[1]?1:2)+'"]')
  assert.equal(await p.textContent('h1'),'You got it')
  console.log('Blind passes',speeds)
  assert.deepEqual(await p.evaluate(()=>window.writes),[])
  await p.reload()
  await phase('hub')
  assert.equal(await p.evaluate(()=>localStorage.getItem('race_time_save_v2')),'practice sentinel')
  assert.deepEqual(errors,[])
  console.log('Practice passed in offline Chrome touch emulation. No storage writes.')
  const race=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  await race.context().setOffline(true)
  race.setDefaultTimeout(25000)
  race.on('pageerror',e=>errors.push(e.message))
  await race.goto(url('Night Crash Inn - Generation II'))
  for(const mode of ['brawl','circuit']){
    const wait=k=>race.waitForFunction(key=>window.__RACE_DEBUG__.state().phase===key,k)
    await wait('hub')
    await race.tap('[data-'+mode+']')
    if(mode==='circuit')await race.tap('[data-launch]')
    await wait('green')
    await race.waitForFunction(()=>window.__RACE_DEBUG__.state().speed>18)
    await race.keyboard.down('ArrowRight')
    await race.waitForTimeout(190)
    await race.keyboard.up('ArrowRight')
    if(mode==='circuit')await race.tap('[data-camera]')
    await race.screenshot({path:resolve(output,mode+'.png')})
    await race.tap('[data-pause]')
    await race.tap('[data-notes]')
    await race.selectOption('#topic','PLAY-03')
    await race.tap('#close-pad')
    await race.keyboard.press('Escape')
    await race.waitForFunction(()=>!window.__RACE_DEBUG__.state().paused)
    await race.evaluate(()=>window.__RACE_DEBUG__.simulate(360,true,true))
    await wait('results')
    const end=await race.evaluate(()=>window.__RACE_DEBUG__.state())
    assert.equal(end.mode,mode)
    console.log(mode,end.camera,'settled',end.playerPos)
    await race.tap('[data-home]')
  }
  assert.deepEqual(errors,[])
  await race.close()
} catch(e){
  await shot('failure').catch(()=>{})
  console.error(errors)
  throw e
} finally {await browser.close()}
