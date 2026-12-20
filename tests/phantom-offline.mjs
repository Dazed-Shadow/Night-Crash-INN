import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { setupPhantom } from './phantom-fixture.mjs'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const out='reports/generation-ii/phantom'
await mkdir(out,{recursive:true})
const url=pathToFileURL('reports/generation-ii/Night Crash Inn - Generation II.html').href+'?verify=1'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const id='phantom-coupe'
 for(const [width,height] of [[844,390],[667,375]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(18000)
 await setupPhantom(p)
 await p.context().setOffline(true)
 const phase=k=>p.waitForFunction(k=>window.__RACE_DEBUG__?.state().phase===k,k)
 const shot=async name=>{await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res()))));await p.screenshot({path:out+'/'+id+'-'+width+'-'+name+'.png'})}
 await p.goto(url);await phase('hub')
 await p.tap('[data-grounds]');await phase('grounds')
 await p.tap('[data-gallery]');await phase('gallery')
 assert.match(await p.locator('body').innerText(),/Phantom Coupe/i)
 await shot('garage')
 await p.tap('[data-back]');await phase('grounds');await p.tap('[data-lobby]');await phase('hub')
 await p.tap('[data-brawl]');await phase('green')
 await shot('chase')
 const info=await p.evaluate(()=>window.__RACE_DEBUG__.renderInfo())
 await p.tap('[data-camera]');await p.waitForFunction(()=>window.__RACE_DEBUG__.state().camera==='hood')
 await shot('hood')
 await p.tap('[data-camera]')
 let ready=await p.evaluate(()=>{const g=window.__RACE_DEBUG__;for(let i=0;i<85;i++){let s=g.state();if(s.bank===4&&s.spin===0)return true;g.simulate(1,false,true)}return false})
 assert.ok(ready)
 await p.keyboard.press('t')
 await p.waitForFunction(()=>window.__RACE_DEBUG__.state().formUses===1)
 await p.waitForTimeout(560)
 await shot('form')
 let state=await p.evaluate(()=>window.__RACE_DEBUG__.state())
 assert.equal(state.seed,417)
 assert.ok(state.formLeft>0)
 await p.evaluate(()=>window.__RACE_DEBUG__.simulate(11,false))
 assert.equal(await p.evaluate(()=>window.__RACE_DEBUG__.state().formLeft),0)
 assert.deepEqual(errors,[])
 console.log(id,width,state.form,info.calls,info.triangles,info.level)
 await p.close()
 }
}finally{await browser.close()}
