import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, exportSave, parseSave } from '../src/core/storage.ts'
import { buildBay, cacheStops, claimTrial, fitTreasure, garageNeeds, readGrounds, trialReady, unseal } from '../src/meta/grounds.ts'
import { makeConfig, settle, startRun } from '../src/meta/run.ts'

const result = { position:5, completed:true, bossWin:false, score:340, scrap:23, takedowns:3, bigOne:2,
  aftertouch:1, clean:3, kicks:4, skill:true, hull:.45, patches:[1,1,2,4,0,0], spare:false, pact:'', crypt:0 }

test('the first reel persists separately from weapons, race progress and garage materials', () => {
  const save=defaultSave()
  startRun(save)
  delete save.grounds.firstReel
  assert.equal(parseSave(exportSave(save)).grounds.firstReel,false)
  for(const invalid of [1,'true',{},['film']])assert.equal(readGrounds({firstReel:invalid}).firstReel,false)
  save.grounds.firstReel=true
  const restored=parseSave(exportSave(save))
  assert.equal(restored.grounds.firstReel,true)
  assert.deepEqual(restored.grounds.opened,[])
  assert.deepEqual(restored.activeRun,save.activeRun)
  assert.deepEqual(restored.currencies,save.currencies)
  assert.deepEqual(garageNeeds(restored),garageNeeds(defaultSave()))
  assert.equal(cacheStops.length,8)
})

test('the key and bell unlock independently and a first-reel backup stays compatible',()=>{
  const save=defaultSave()
  save.grounds.firstReel=true
  delete save.grounds.ignitionKey
  delete save.grounds.deskBell
  assert.deepEqual(parseSave(exportSave(save)).grounds,{...readGrounds(),firstReel:true})
  for(const flag of ['ignitionKey','deskBell']){
    for(const value of [1,null,'true',[true],{}])assert.equal(readGrounds({[flag]:value})[flag],false)
    save.grounds=readGrounds({[flag]:true})
    assert.deepEqual(parseSave(exportSave(save)).grounds,{...readGrounds(),[flag]:true})
    assert.deepEqual(garageNeeds(save),garageNeeds(defaultSave()))
  }
})

test('older profiles keep the active heat and funds, invalid Grounds data is bounded', () => {
  const old = defaultSave()
  startRun(old)
  delete old.grounds
  delete old.garage
  const save = parseSave(exportSave(old))
  assert.deepEqual(save.activeRun, old.activeRun)
  assert.deepEqual(save.currencies, old.currencies)
  assert.deepEqual(save.grounds, readGrounds())
  assert.equal(save.garage.length, 6)
  assert.deepEqual(readGrounds({level:6, station:'unknown', opened:['porch','porch','bay','fake'], lastTrial:-5, embers:Infinity}),
    { ...readGrounds(), opened:['porch'] })
})

test('a cache is paid for at most once, prior shop ownership remains free', () => {
  const save = defaultSave()
  const start = save.currencies.scrap
  assert.equal(fitTreasure(save,'porch'), false)
  assert.equal(unseal(save,'porch'), true)
  assert.equal(fitTreasure(save,'porch'), true)
  assert.equal(unseal(save,'porch'), false)
  assert.equal(unseal(save,'junk'), false)
  assert.equal(save.currencies.scrap,start)
  save.currencies.scrap = 0
  save.grounds.embers = 1
  assert.equal(unseal(save,'junk'), false)
  save.unlocks.items.push('magnet')
  assert.equal(unseal(save,'junk'), true)
  assert.equal(unseal(save,'junk'), false)
  assert.equal(save.grounds.embers,1)
  assert.equal(save.currencies.scrap,0)
  assert.deepEqual(save.grounds.opened,['porch','junk'])
})

test('the well refreshes after racing, both modes carry the find and pay Embers without disturbing the pit', () => {
  const save = defaultSave()
  startRun(save)
  const checkpoint = structuredClone(save.activeRun)
  assert.equal(claimTrial(save,2),false)
  assert.equal(claimTrial(save,3),true)
  assert.equal(claimTrial(save,3),false)
  const start = save.currencies.scrap
  assert(unseal(save,'junk') && fitTreasure(save,'junk'))
  assert.equal(save.currencies.scrap,start-75)
  assert.equal(save.grounds.embers,1)
  for(const mode of ['brawl','circuit']){
    const config=makeConfig(save,mode)
    assert.equal(config.gridItem,'magnet')
    assert(config.items.includes('magnet'))
  }
  const brawl=settle(save,'brawl','indy',result)
  assert.deepEqual(save.activeRun,checkpoint)
  assert.equal(brawl.embers,3)
  assert(trialReady(save))
  const heat=settle(save,'circuit',checkpoint.trackId,result)
  assert.equal(heat.embers,3)
  assert.equal(save.activeRun.inPit,true)
  assert.equal(settle(save,'circuit',checkpoint.trackId,result).embers,0)
  const restored=parseSave(exportSave(save))
  assert.deepEqual(restored.activeRun,save.activeRun)
  assert.equal(restored.grounds.embers,7)
  assert.equal(restored.settings.gridItem,'magnet')
  assert.equal(restored.currencies.scrap,start-75+brawl.scrap+heat.scrap)
})

test('bay expansion needs discoveries, finishes and payment, with a persistent cap', () => {
  const save = defaultSave()
  assert.equal(buildBay(save),false)
  unseal(save,'porch')
  assert(buildBay(save))
  assert.equal(save.currencies.scrap,175)
  save.currencies.scrap=5000
  save.grounds.embers=100
  for(const s of cacheStops.slice(1))assert(unseal(save,s.id),s.name)
  assert.equal(fitTreasure(save,'spire'),false)
  assert.deepEqual(garageNeeds(save),['2 more finishes'])
  assert.equal(buildBay(save),false)
  save.records.finishes=9
  for(const level of [3,4,5]){
    assert(buildBay(save))
    assert.equal(save.grounds.level,level)
  }
  assert.equal(buildBay(save),false)
  assert.deepEqual(parseSave(exportSave(save)).grounds,save.grounds)
})
