import assert from 'node:assert/strict'
import { offline } from './browser.mjs'

await offline(844,390,async({p,click,phase,shot,info,save,state,flag})=>{
  await shot('hub')
  await click('[data-radio]')
  await shot('radio')
  await click('.ah-back')
  await click('[data-studio]')
  await phase('studio')
  const category='select[aria-label="Part category"]'
  await p.selectOption(category,'font')
  await p.fill('[aria-label="Car number"]','52')
  await p.fill('[aria-label="Sponsor tag"]','HOLLOW')
  await p.selectOption(category,'pattern')
  async function swap(i){
    await click(i%2?'[data-tab=Driver]':'[data-tab=Car]')
    await p.locator('[data-part]').nth(Math.floor(i/2)%5).tap()
    await click('[data-cam="'+i%4+'"]')
    return await info()
  }
  const usage=[]
  for(let i=0;i<30;i++)usage.push(await swap(i))
  // Compare repeated cycles of identical masks, liveries and camera angles.
  assert.deepEqual(usage.slice(-10),usage.slice(0,10))
  console.log('30 part swaps and orbits stable',usage[29])
  await click('[data-tab=Car]')
  for(const [i,name] of ['front','rear','helmet','side'].entries()){
    await click('[data-cam="'+i+'"]')
    await p.waitForTimeout(720)
    await shot(name)
  }
  await click('[data-back]')
  assert.equal((await save()).loadout.studio.number,'52')
  await click('[data-brawl]')
  await phase('green')
  await p.waitForTimeout(900)
  await shot('race')
  const session=await p.context().newCDPSession(p)
  const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const b=await p.locator('[data-zone=brake]').boundingBox()
  const road={x:96,y:162,id:1},brake={x:b.x+b.width/2,y:b.y+b.height/2,id:2}
  const t0=await state()
  await touch('touchStart',[road])
  await touch('touchStart',[road,brake])
  await touch('touchEnd',[brake])
  await p.waitForTimeout(140)
  const slam=await state()
  await touch('touchEnd',[])
  assert.ok(slam.shunt>0&&slam.playerX<t0.playerX,'simultaneous steer + brake tap should dash')
  await p.evaluate(()=>window.__RACE_DEBUG__.corner())
  await touch('touchStart',[brake])
  await p.waitForFunction(()=>window.__RACE_DEBUG__.state().charge>=.55)
  await touch('touchEnd',[])
  await p.waitForFunction(()=>window.__RACE_DEBUG__.state().kicks>0)
  console.log('Multi-touch shunt and held corner charge OK')
  await click('[data-camera]')
  await shot('hood')
  await click('[data-camera]')
  await p.setViewportSize({width:390,height:844})
  await p.waitForSelector('#rotate-card')
  assert.ok((await state()).paused)
  await p.setViewportSize({width:844,height:390})
  await p.waitForSelector('#card button')
  const paused=await state()
  await shot('paused')
  assert.equal((await state()).elapsed,paused.elapsed)
  await click('#card button:text-is("Resume")')
  await p.waitForFunction(t=>window.__RACE_DEBUG__.state().elapsed>t,paused.elapsed)
  // Headless Chrome keeps the tab visible. Simulate the browser events without
  // calling any game hooks, restoring the native properties on foregrounding.
  await p.evaluate(()=>{
    Object.defineProperties(document,{
      hidden:{value:true,configurable:true},
      visibilityState:{value:'hidden',configurable:true},
    })
    try { document.dispatchEvent(new Event('visibilitychange')) }
    finally {
      delete document.hidden
      delete document.visibilityState
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  await p.waitForSelector('#card button:text-is("Resume")')
  const backgrounded=await state()
  assert.ok(backgrounded.paused)
  await p.waitForTimeout(160)
  assert.equal((await state()).elapsed,backgrounded.elapsed)
  await click('#card button:text-is("Resume")')
  await p.waitForFunction(t=>window.__RACE_DEBUG__.state().elapsed>t,backgrounded.elapsed)
  console.log('Phone rotation, simulated background pause and explicit resume OK')
  await flag()
})
await offline(667,375,async({p,click,phase,shot})=>{
  await shot('hub')
  await click('[data-tracks]')
  await click('[data-stop="6"]')
  await click('[data-brawl]')
  await phase('green')
  await p.waitForTimeout(890)
  await shot('race')
  for(const btn of await p.locator('#touch button:visible,#hud button:visible').all()){
    const r=await btn.boundingBox()
    assert.ok(r.width>=48&&r.height>=48&&r.x>=0&&r.y>=0&&r.x+r.width<=667&&r.y+r.height<=375,JSON.stringify(r))
  }
})
