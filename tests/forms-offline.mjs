import assert from 'node:assert/strict'
import { probe, hear } from './sound-probe.mjs'
import { FORMS } from '../src/data/forms.ts'
import { offline } from './browser.mjs'

for(const [width,height] of [[844,390],[1366,768]]){
  await offline(width,height,async({p,click,phase,shot,state})=>{
    await click('[data-guide]')
    await click('[data-forms]')
    assert.equal(await p.locator('.fc-book article').count(),7)
    assert.equal(await p.locator('.fc-locked').count(),3)
    await shot('form-guide')
    await click('[data-close]')
    await click('[data-close]')
    await click('[data-brawl]')
    await phase('loading')
    await p.waitForTimeout(560)
    await shot('form-arrival')
    await phase('green')
    await p.evaluate(()=>{
      const game=window.__RACE_DEBUG__
      for(let i=0;i<80;i++){
        const s=game.state()
        if(s.bank===4&&s.spin===0&&s.cpuForms>0)break
        game.simulate(1,false,true)
      }
    })
    await p.waitForSelector('[data-zone=transform].ready')
    await shot('form-ready')
    const before=await state()
    assert.equal(before.bank,4)
    assert.equal(before.formUses,0)
    assert(before.cpuForms>0)
    await probe(p,FORMS.flatMap(f=>['form:'+f.id,'alt:'+f.id]))
    if(width===844)await click('[data-zone=transform]')
    else await p.keyboard.press('t')
    await p.waitForFunction(()=>window.__RACE_DEBUG__.state().formUses===1)
    const active=await state()
    await hear(p,(active.variant?'alt:':'form:')+active.form)
    assert.equal(active.bank,0)
    assert(active.formLeft>9&&active.formLeft<=10)
    await p.waitForTimeout(690)
    await shot('form-active')
    await p.evaluate(()=>window.__RACE_DEBUG__.simulate(11,false))
    assert.equal((await state()).formLeft,0)
    console.log('Brawl',width,active.form,'variant',active.variant,'CPU activations',active.cpuForms)
  })
}
