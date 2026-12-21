import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const url=process.env.GAME_URL??new URL('../Night Crash Inn.html?verify=1',import.meta.url).href

export async function offline(width,height,run){
  await mkdir('reports',{recursive:true})
  const phone=height<540
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone})
  const errors=[]
  p.setDefaultTimeout(8000)
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',e=>{errors.push(String(e));console.error(e)})
  p.on('request',r=>{if(r.url()!==url&&!/^(blob|data):/.test(r.url()))errors.push(r.url())})
  const state=()=>p.evaluate(()=>window.__RACE_DEBUG__.state())
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.race_time_save_v2))
  const frames=()=>p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res()))))
  const info=async()=>{await frames();const {geometries,textures}=await p.evaluate(()=>window.__RACE_DEBUG__.renderInfo());return {geometries,textures}}
  const phase=key=>p.waitForFunction(k=>window.__RACE_DEBUG__.state().phase===k,key)
  const shot=async name=>{await frames();await p.screenshot({path:'reports/'+name+width+'.jpg',quality:92})}
  const simulate=seconds=>p.evaluate(s=>window.__RACE_DEBUG__.simulate(s),seconds)
  const click=selector=>phone?p.tap(selector):p.click(selector)
  const flag=async()=>{
    await simulate(330)
    await phase('results')
    assert.equal(await p.locator('.finish-board li').count(),16)
    assert.equal(await p.locator('.finish-board li.you').count(),1)
    assert.equal((await save()).records.totalRaces,1)
    const s=await state()
    console.log('Brawl',width,s.stop,s.elapsed.toFixed(1)+'s',s.twist,'P'+s.playerPos)
    await shot('finish')
  }
  try {
    await p.context().setOffline(true)
    await p.goto(url)
    await phase('hub')
    await run({p,state,save,frames,info,phase,shot,simulate,click,flag})
    await frames()
    assert.deepEqual(errors,[])
  }catch(e){
    console.log(await state().catch(()=>''),errors)
    await shot('failure').catch(()=>{})
    throw e
  }finally{await browser.close()}
}
