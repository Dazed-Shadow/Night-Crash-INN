// Run after npm run study. No saved driver or live browser profile.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir,readFile } from 'node:fs/promises'
import { FORMS } from '../src/data/forms.ts'

const dir=resolve(process.argv[2]||'reports/generation-ii')
const url=name=>pathToFileURL(resolve(dir,name+'.html')).href+'?verify=1'
const output=resolve('reports','bristol-review')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
await page.context().setOffline(true)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push('Network request')})
page.setDefaultTimeout(45000)
const state=()=>page.evaluate(()=>window.__RACE_DEBUG__.state())
const wait=key=>page.waitForFunction(k=>window.__RACE_DEBUG__?.state().phase===k,key)
const shot=name=>page.screenshot({path:resolve(output,name+'.png')})
const tap=s=>page.tap(s)
const shunt=side=>'[data-zone=shunt-'+side+']'
try{
  await page.goto(url('Driving Practice'))
  await wait('hub')
  await tap('[data-drill=bristol]')
  await shot('practice')
  for(const side of ['left','right']){
    await tap('[data-contact]')
    await wait('green')
    await tap(shunt(side))
    await page.waitForFunction(()=>window.__RACE_DEBUG__.state().shunt>0)
    await page.waitForFunction(()=>window.__RACE_DEBUG__.state().takedowns===1)
    const hit=await state()
    assert.equal(hit.stop,'bristol')
    assert.equal(hit.charge,0)
    await shot('hit-'+side)
    await wait('hub')
    assert.match(await page.textContent('h1'),side==='left'?/Hit #04/:/Hit #83/)
    console.log('Touch',side,await page.textContent('h1'))
  }
  await tap('[data-rub]')
  await wait('green')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(()=>window.__RACE_DEBUG__.state().doorLoad>0)
  await page.waitForFunction(()=>window.__RACE_DEBUG__.state().elapsed>1.1)
  assert.equal((await state()).takedowns,0)
  await shot('rub')
  await page.keyboard.up('ArrowRight')
  await wait('hub')
  assert.match(await page.textContent('h1'),/^Rub · /)
  console.log('Keyboard',await page.textContent('h1'))
  assert.equal(await page.locator('select[aria-label="Practice form"] option').count(),14)
  for(const index of [6,8,13]){
    await page.selectOption('.shift-select select',String(index))
    await tap('[data-shift]')
    await wait('green')
    await page.waitForFunction(()=>window.__RACE_DEBUG__.state().elapsed>1)
    assert.equal((await state()).cpuForms,1)
    await shot('rival-'+index)
    await page.waitForFunction(()=>window.__RACE_DEBUG__.state().formLeft>0&&window.__RACE_DEBUG__.state().formLeft<9.58)
    const active=await state()
    assert.equal(active.form,FORMS[Math.floor(index/2)].id)
    assert.equal(active.variant,!!(index%2))
    await shot('player-'+index)
    if(index===8){
      await tap('[data-pause]')
      await tap('[data-notes]')
      assert.match(await page.textContent('#context'),/Bristol Blood Bowl.*Practice.*shift.*tempest/)
      assert.equal(await page.inputValue('#topic'),'FORM-01')
      await tap('#close-pad')
      await page.keyboard.press('Escape')
    }
    console.log('Paired form',index,active.form,active.variant)
    await wait('hub')
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('race_time_save_v2')),null)
  await page.goto(url('Night Crash Inn - Generation II'))
  await wait('hub')
  await tap('[data-brawl]')
  await wait('green')
  for(const [width,height] of [[667,375],[844,390],[1912,867]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(180)
    const overlaps=await page.evaluate(()=>{
      const boxes=Array.from(document.querySelectorAll('#touch [data-zone],.tower,.dash,.driver-loop')).map(n=>[n.dataset.zone||n.className,n.getBoundingClientRect()]).filter(([,r])=>r.width)
      const bad=[]
      for(const [id,r] of boxes.filter(([id])=>id.startsWith('shunt-'))){
        if(r.height<44||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)bad.push(id)
        for(const [name,b] of boxes)if(id!==name&&r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom)bad.push([id,name])
      }
      return bad
    })
    await shot('race-'+width)
    assert.deepEqual(overlaps,[])
  }
  await page.setViewportSize({width:844,height:390})
  await tap('[data-pause]')
  await tap('[data-notes]')
  await page.selectOption('#topic','DRIVE-02')
  await page.fill('#entry textarea','Isolated export check')
  await tap('#keep')
  const download=page.waitForEvent('download')
  await tap('#export-pad')
  const file=await download
  const exported=await readFile(await file.path(),'utf8')
  assert.match(exported,/NCI-\d+[\s\S]*DRIVE-02[\s\S]*Isolated export check/)
  assert.deepEqual(errors,[])
  console.log('Race controls clear at 3 sizes. Offline notes export passed.')
}catch(e){
  await shot('failure').catch(()=>{})
  console.error(errors,await state().catch(()=>{}))
  throw e
}finally{await browser.close()}
