import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { setupPhantom } from './phantom-fixture.mjs'

const url=pathToFileURL('reports/generation-ii/Night Crash Inn - Generation II.html').href+'?verify=1'
import {out,stop,tour,stations,daytona,bristol,charlotte,talladega,vegas} from '../scripts/study-venue.mjs'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const mode of ['brawl','circuit']){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    // Daytona starts a new route. The other studies resume their heat in an isolated profile.
    await setupPhantom(p,mode==='circuit'?1:0,stop)
    await p.context().setOffline(true)
    await p.goto(url)
    await p.waitForFunction(()=>window.__RACE_DEBUG__?.state().phase==='hub')
    await p.tap('[data-'+mode+']')
    if(mode==='circuit'){
      await p.waitForFunction(()=>document.querySelector('[data-launch]')||window.__RACE_DEBUG__.state().phase!=='hub')
      if(await p.locator('[data-launch]').count())await p.tap('[data-launch]')
    }
    await p.waitForFunction(()=>window.__RACE_DEBUG__.state().phase==='green')
    const state=()=>p.evaluate(()=>window.__RACE_DEBUG__.state())
    const initial=await state()
    assert.equal(initial.mode,mode)
    assert.equal(initial.stop,stop)
    if(!daytona&&mode==='circuit')assert.equal(initial.run,tour?4:talladega?5:charlotte?4:bristol?3:2)
    assert.equal(initial.chassis,'phantom-coupe')
    assert.equal(initial.fieldSize,16)
    const lapSamples=tour?stations.map((s,i)=>[2,6,9].includes(i)?s-10:s):talladega?[193,536,767,912,1491,1810,2100,2312,2800,3390,3561,4215]:charlotte?[158,465,557,715,1101,1365,1550,1722,2138,2512,2667,3108]:bristol?[80,204,294,431,609,776,851,1035,1158,1389,1494,1718]:vegas?[118,370,674,928,1414,1730,2096,2415,2770,2920]:[240,500,550,600,1010,1500,2160,2550,3040,3530,3910]
    for(const [index,s] of lapSamples.entries()){
      const cam=(index+(mode==='circuit'?1:0))%2?'hood':'chase'
      if((await state()).camera!==cam)await p.tap('[data-camera]')
      await p.evaluate(s=>{
        const g=window.__RACE_DEBUG__
        // The rear rows of the grid start just before the lap wraps to zero.
        for(let i=0;i<600;i++){
          const at=g.state().playerS
          if(at>=s&&at<s+120)break
          g.simulate(.04,false)
        }
      },s)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const st=await state()
      assert.equal(st.phase,'green')
      assert.equal(st.camera,cam)
      assert.ok(st.playerS>=s&&st.playerS<s+45,`${mode} expected ${s} m, saw ${st.playerS}`)
      await p.screenshot({path:out+'/'+mode+'-'+s+'.png'})
      const info=await p.evaluate(()=>window.__RACE_DEBUG__.renderInfo())
      console.log(mode,st.seed,cam,Math.round(st.playerS),info.profile,info.calls,info.triangles)
    }
    const lap=(await state()).lap
    await p.evaluate(()=>{
      const g=window.__RACE_DEBUG__,start=g.state().lap
      for(let i=0;i<180&&g.state().lap===start;i++)g.simulate(.04,false)
    })
    assert.ok((await state()).lap>lap,'complete a full lap')
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
