import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { offline } from './browser.mjs'

await offline(844,390,async ({p,click,save,shot,phase,state})=>{
  await click('[data-profile]')
  await p.fill('.profile input','Nightshift')
  await click('.profile button')
  // Pick a known route via its career seed. No upgrades or artificial finishes.
  await p.addInitScript(()=>{
    if(sessionStorage.seeded)return
    const profile=JSON.parse(localStorage.race_time_save_v2)
    profile.records.totalRaces=14
    localStorage.race_time_save_v2=JSON.stringify(profile)
    sessionStorage.seeded='1'
  })
  await p.reload()
  await click('[data-circuit]')
  await click('[data-launch]')
  for(let heat=1;heat<=5;heat++){
    await phase('countdown')
    assert.equal((await state()).run,heat)
    assert.equal((await state()).mode,'circuit')
    if(heat===5){
      assert.ok(await p.isVisible('.r-status i'))
      await shot('boss')
    }
    await p.evaluate(()=>window.__RACE_DEBUG__.simulate(280,true,true))
    const s=await state()
    console.log('Heat',heat,s.stop,Math.round(s.elapsed)+'s','P'+s.playerPos,s.takedowns+' KO')
    assert.ok(s.elapsed>30)
    assert.ok(s.formUses>0&&s.cpuForms>0,'both sides transformed in the heat')
    await phase('results')
    assert.match(await p.innerText('.prize'),heat===5?/Tempest unlocked/i:/cleared/i)
    assert.equal(await p.locator('.finish-board li').count(),16)
    if(heat===5)break
    await click('[data-again]')
    await phase('pit')
    if(heat===1){
      const checkpoint=(await save()).activeRun
      assert.ok(checkpoint.inPit)
      await p.reload()
      await click('[data-circuit]')
      await phase('pit')
      assert.deepEqual((await save()).activeRun,checkpoint)
      await shot('pact')
    }
    if(heat%2)await click('[data-mm=steady-engine]')
    if(heat===2)await shot('perk')
    await click('.mm-choice')
    if(heat===3)await shot('pit')
    if(await p.isEnabled('[data-mm=quick]'))await click('[data-mm=quick]')
    await click('[data-mm=continue]')
  }
  const earned=await save()
  assert.equal(earned.records.circuitsCleared,1)
  assert.ok(earned.currencies.trophies>0)
  assert.ok(!earned.activeRun)
  await click('[data-home]')
  await click('[data-shop]')
  await shot('shop')
  await click('[data-mm=starter-tank]')
  await p.reload()
  const bought=await save()
  assert.equal(bought.chopShop['starter-tank'],1)
  assert.ok(bought.currencies.scrap<earned.currencies.scrap)
  await click('[data-profile]')
  const [download]=await Promise.all([p.waitForEvent('download'),click('[data-export]')])
  assert.equal(download.suggestedFilename(),'night-crash-inn.json')
  const buffer=await readFile(await download.path())
  const original=JSON.parse(buffer).save
  await p.fill('.profile input','Changed')
  await click('.profile button')
  assert.equal((await save()).driverName,'Changed')
  await click('[data-profile]')
  p.once('dialog',dialog=>dialog.accept())
  await p.setInputFiles('input[type=file]',{name:'restore.json',mimeType:'application/json',buffer})
  await p.waitForSelector('[data-profile]')
  const restored=await save()
  assert.equal(restored.driverName,'Nightshift')
  for (const k of ['records','currencies','chopShop','loadout','unlocks'])assert.deepEqual(restored[k],original[k])
  await click('[data-profile]')
  await click('.best-times summary')
  assert.equal(await p.locator('[data-record]').count(),7)
  for(const [track,record] of Object.entries(original.records.trackBests)){
    const row=p.locator('[data-record="'+track+'"]')
    assert.equal(await row.locator('td').nth(1).innerText(),'P'+record.bestPos)
  }
  await p.locator('.best-times table').scrollIntoViewIfNeeded()
  await shot('records')
  console.log('Circuit OK · 5 simulated heats, Pit Road reload, boss clear, shop purchase, backup round trip')
})
