// Deterministic, offline captures of the same 16-car race at both HUD sizes.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {TRACKS} from '../src/data/tracks.ts'
import {buildTrack} from '../src/track/track.ts'
import {setupPhantom} from './phantom-fixture.mjs'

const base=process.argv.includes('--before')
const quick=process.argv.includes('--quick')
const compact=process.argv.includes('--compact')
const root='reports/generation-ii/'
const file=base?'before.html':'Night Crash Inn - Generation II.html'
const url=pathToFileURL(root+file).href+'?verify=1'
const out=root+'visibility/'+(base?'before':'after')+(compact?'-compact':'')+'/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const samples=[]
try{
  for(const [stop,mode,gate,primary] of [
    ['indy','circuit',1,'hood'],['darlington','brawl',0,'chase'],
    ['talladega','brawl',2,'hood'],['vegas','circuit',0,'chase'],
    ['bristol','brawl',1,'chase'],['charlotte','circuit',2,'hood'],['daytona','brawl',0,'hood']
  ].slice(0,quick?4:7)){
    const t=buildTrack(TRACKS.find(s=>s.id===stop).track)
    const target=t.length*(stop==='vegas'?.24:[.19,.5,.8][gate])
    const camera=compact?(primary==='hood'?'chase':'hood'):primary
    const p=await browser.newPage({viewport:compact?{width:667,height:375}:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:compact?'reduce':'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.context().setOffline(true)
    await setupPhantom(p,mode==='circuit'?1:0,stop,compact)
    // Give both builds identical frame times, grid, AI and steering.
    await p.addInitScript(()=>{
      let now=0,id=0
      const frames=new Map()
      performance.now=()=>now
      window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id}
      window.cancelAnimationFrame=n=>frames.delete(n)
      window.stepFrame=(ms=1000/60)=>{
        now+=ms
        const next=[...frames.values()]
        frames.clear()
        for(const fn of next)fn(now)
      }
    })
    await p.goto(url)
    await p.evaluate(({mode,camera,compact})=>{
      stepFrame()
      document.querySelector('[data-'+mode+']').click()
      if(mode==='circuit')document.querySelector('[data-launch]')?.click()
      stepFrame()
      stepFrame(2400)
      stepFrame()
      const g=window.__RACE_DEBUG__
      if(g.state().camera!==camera)document.querySelector('[data-camera]').click()
      for(let i=0;i<60&&g.state().phase==='countdown';i++)g.simulate(.1,false)
      // Let the normal governor step down twice under long frame times.
      if(compact)for(let i=0;i<35;i++)stepFrame(44)
      stepFrame()
    },{mode,camera,compact})
    await p.waitForSelector('.arrival',{state:'detached'})
    await p.evaluate(()=>document.fonts.ready)
    const start=await p.evaluate(()=>window.__RACE_DEBUG__.state())
    if(compact)assert.equal(start.quality,3)
    assert.deepEqual([start.seed,start.stop,start.mode,start.camera,start.fieldSize,start.phase],[417,stop,mode,camera,16,'green'])
    for(const gap of [160,90,45,16,-8]){
      await p.evaluate(({target,gap})=>{
        const g=window.__RACE_DEBUG__
        for(let i=0;i<3200;i++){
          const s=g.state().playerS
          if(s>=target-gap-4&&s<target-gap+25)break
          g.simulate(.025,false)
        }
        for(let f=0;f<6;f++)stepFrame(1000/120)
      },{target,gap})
      const st=await p.evaluate(()=>window.__RACE_DEBUG__.state())
      const d=target-st.playerS
      assert.ok(Math.abs(d-gap)<7,stop+' expected '+gap+' got '+d)
      const row={stop,mode,gate:gate+1,gap,camera,x:st.playerX,s:st.playerS,time:st.elapsed,lap:st.lap}
      samples.push(row)
      if(!base){
        const cue=p.locator('.gate-cue')
        const expected=await p.evaluate(()=>{const g=window.__RACE_DEBUG__,s=g.state()
          return s.spin===0&&!document.querySelector('.r-alert').textContent.match(/pulse|recover|aftertouch|soul steal/i)})
        const visible=await cue.isVisible()
        if(gap<0||gap===160)assert.ok(!visible)
        else if(expected)assert.ok(visible,JSON.stringify(row))
        if(visible){
          const box=await cue.boundingBox()
          const left=await p.locator('.hud-left').boundingBox(),right=await p.locator('.hud-right').boundingBox()
          assert.ok(box.x>=left.x+left.width&&box.x+box.width<=right.x&&box.y>=0)
          assert.equal(await cue.locator('b').textContent(),Math.ceil(d)+' m')
          assert.equal(await cue.locator('em').isVisible(),stop==='vegas')
        }
        if(gap===45)console.log(stop,Math.round(d),await cue.textContent())
      }
      if(gap===45||gap===16||(!quick&&gap===90)){
        await p.screenshot({path:out+stop+'-'+gap+'.png'})
      }
    }
    await p.close()
    assert.deepEqual(errors,[])
  }
  await writeFile(out+'samples.json',JSON.stringify(samples,null,2))
  console.log(samples.length+' approaches OK')
}finally{await browser.close()}
