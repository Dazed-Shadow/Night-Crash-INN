import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, exportSave, parseSave } from '../src/core/storage.ts'
import { settle } from '../src/meta/run.ts'
import {
  STUDIO_PARTS, STUDIO_SECTIONS, carNumber, claimableParts, defaultStudio, equipPart, grantCrypt,
  loadPreset, ownedStudio, ownsPart, renamePreset, savePreset, sponsorTag,
} from '../src/data/studio.ts'
import { GLOW_COLORS, EXHAUST_COLORS } from '../src/render/carMesh.ts'

const find=id=>STUDIO_PARTS.find(p=>p.id===id)
test('every catalog entry has a unique ID, unlock route and render value',()=>{
  const starter=defaultSave()
  assert.ok(STUDIO_PARTS.length>=270)
  assert.equal(new Set(STUDIO_PARTS.map(p=>p.id)).size,STUDIO_PARTS.length)
  const counts={free:0,scrap:0,screams:0,milestone:0,crypt:0}
  const full=defaultSave()
  for(const k of Object.keys(full.records))if(k!=='trackBests')full.records[k]=1000
  for(const id of ['daytona','darlington','talladega','vegas','indy','bristol','charlotte']){
    full.records.trackBests[id]={stars:3,bestPos:1,bestHeat:5,bestBrawlScore:5000}
  }
  full.unlocks.heatMaxCleared=12
  full.currencies.spectralStars=1
  for(const {slot,parts} of STUDIO_SECTIONS){
    assert.equal(new Set(parts.map(p=>p.value)).size,parts.length)
    assert.ok(parts.some(p=>p.value===defaultStudio()[slot]&&p.route==='free'))
    for(const p of parts){
      assert.match(p.id,/^[a-z0-9]+(-[a-z0-9]+)*$/)
      assert.ok(Object.hasOwn(counts,p.route),p.id)
      counts[p.route]++
      assert.equal(p.slot,slot)
      assert.equal(ownsPart(starter,p),p.route==='free')
      assert.equal(p.cost>0,['scrap','screams'].includes(p.route))
      assert.equal(Boolean(p.goal),p.route==='milestone')
      if(p.goal)assert.ok(p.goal.ready(full),p.id)
      if(slot==='glow')assert.ok(GLOW_COLORS[p.value])
      if(slot==='exhaust')assert.ok(EXHAUST_COLORS[p.value])
    }
  }
  for(const [observed,target] of [[counts.free,.4],[counts.scrap+counts.screams,.3],[counts.milestone,.2],[counts.crypt,.1]]){
    assert.ok(Math.abs(observed/STUDIO_PARTS.length-target)<.03)
  }
})

test('featured goals cannot be claimed early and grant permanent, idempotent ownership',()=>{
  for(const [id,earn] of [
    ['chainsaw-plow',s=>s.records.biggestBigOne=3],
    ['blood-splatter',s=>s.records.trackBests.bristol={bestPos:1}],
    ['reaper-hood',s=>s.records.aftertouchKOs=5],
    ['spectral-chrome',s=>s.unlocks.heatMaxCleared=5],
    ['haunted-gold',s=>s.currencies.spectralStars=1],
  ]){
    const s=defaultSave()
    assert.equal(equipPart(s,id,true),false)
    earn(s)
    assert.ok(claimableParts(s).includes(find(id)))
    assert.equal(equipPart(s,id),false)
    assert.ok(equipPart(s,id,true))
    assert.ok(equipPart(s,id,true))
    assert.equal(s.loadout.studio[find(id).slot],id)
    assert.deepEqual(s.unlocks.claimedMilestones,[id])
    assert.deepEqual(s.unlocks.studioParts,[id])
    assert.ok(!claimableParts(s).includes(find(id)))
  }
})

test('finish milestones exclude eliminations across reloads while keeping prior race credit',()=>{
  for(const target of [3,25]){
    const rewards=STUDIO_PARTS.filter(p=>p.goal?.label==='Finish '+target+' races')
    assert.ok(rewards.length)
    const old=defaultSave()
    old.records.totalRaces=target-1
    const s=parseSave(exportSave(old))
    const result={completed:false,position:16,bossWin:false,score:0,scrap:0,takedowns:0,bigOne:0,
      aftertouch:0,clean:0,kicks:0,skill:false,hull:0,patches:[],spare:false,pact:'',crypt:0}
    settle(s,'brawl','indy',result)
    const restored=parseSave(exportSave(s))
    assert.equal(restored.records.totalRaces,target)
    assert.ok(rewards.every(p=>!p.goal.ready(restored)))
    settle(restored,'brawl','indy',{...result,completed:true,hull:1})
    assert.ok(rewards.every(p=>p.goal.ready(restored)))
  }
})

test('the legacy short track cannot stand in for a missing speedway in the seven-track reward',()=>{
  const s=defaultSave()
  const rewards=STUDIO_PARTS.filter(p=>p.goal?.label==='Earn a star at all 7 tracks')
  assert.ok(rewards.length)
  for(const id of ['short','daytona','darlington','talladega','vegas','indy','bristol']){
    s.records.trackBests[id]={bestPos:5,stars:1,bestHeat:0,bestBrawlScore:0}
  }
  assert.ok(rewards.every(p=>!p.goal.ready(s)))
  s.records.trackBests.charlotte={bestPos:5,stars:1,bestHeat:0,bestBrawlScore:0}
  assert.ok(rewards.every(p=>p.goal.ready(s)))
})

test('purchases require explicit action and enough of the right currency, with no repeat charge',()=>{
  for(const route of ['scrap','screams']){
    const s=defaultSave()
    const p=STUDIO_PARTS.find(p=>p.route===route&&p.value.startsWith('#'))
    s.currencies[route]=p.cost-1
    assert.equal(equipPart(s,p.id,true),false)
    s.currencies[route]++
    assert.equal(equipPart(s,p.id),false)
    assert.equal(equipPart(s,p.id,true),true)
    assert.equal(equipPart(s,p.id),true)
    assert.equal(s.currencies[route],0)
    assert.equal(s.loadout.studio[p.slot],p.value)
    assert.equal(ownedStudio(s,s.loadout.studio)[p.slot],p.value)
  }
})

test('preview exit rolls back only unowned slots, rejecting junk and preserving 00 and 12 characters',()=>{
  const s=defaultSave()
  assert.ok(equipPart(s,'hellfire-flames'))
  const draft={...defaultStudio(),pattern:'blood-splatter',mask:'cracked-skull',sponsor:'0123456789ABC',number:'00',
    primary:'url(evil)',junk:'value'}
  const clean=ownedStudio(s,draft)
  assert.deepEqual(clean,{...s.loadout.studio,mask:'cracked-skull',number:'00',sponsor:'0123456789AB'})
  assert.equal(s.loadout.studio.mask,'hockey-mask')
  assert.equal(s.loadout.studio.number,'13')
  assert.equal(carNumber('8'),'08')
  assert.equal(carNumber('-1'),'13')
  assert.equal(sponsorTag(' ABC\n  '),'ABC')
  s.loadout.studio=draft
  const imported=parseSave(exportSave(s))
  assert.equal(imported.loadout.studio.pattern,'classic-diagonal')
  assert.equal(imported.loadout.studio.number,'00')
  assert.equal(imported.loadout.studio.mask,'cracked-skull')
})

test('crypt crates grant unique exclusive parts, never silently equip, and stop at exhaustion',()=>{
  const s=defaultSave()
  const crypt=STUDIO_PARTS.filter(p=>p.route==='crypt')
  assert.equal(grantCrypt(s,0),'')
  assert.equal(equipPart(s,crypt[0].id,true),false)
  const name=grantCrypt(s,2)
  assert.equal(name,find(s.unlocks.studioParts[0]).name)
  assert.equal(s.unlocks.studioParts.length,2)
  grantCrypt(s,10000)
  assert.deepEqual(new Set(s.unlocks.studioParts),new Set(crypt.map(p=>p.id)))
  assert.equal(grantCrypt(s,1),'')
  assert.deepEqual(s.loadout.studio,defaultStudio())
  assert.equal(equipPart(s,crypt[0].id),true)
})

test('six independent named presets survive export and restore only unlocked driver/chassis tuples',()=>{
  const s=defaultSave()
  s.unlocks.chassis.push('grave-rig')
  for(let i=0;i<6;i++){
    s.loadout.driverId=i%2?'carrie-clutch':'jason-vance'
    s.loadout.chassisId=i%2?'grave-rig':'classic-stock'
    s.loadout.studio.number=String(i).padStart(2,'0')
    assert.ok(savePreset(s,i))
    assert.ok(renamePreset(s,i,'Car '+i))
  }
  s.loadout.studio.number='99'
  const imported=parseSave(exportSave(s))
  for(let i=0;i<6;i++){
    assert.ok(loadPreset(imported,i))
    const l=imported.loadout
    assert.equal(l.activePreset,i)
    assert.equal(l.presets[i].name,'Car '+i)
    assert.equal(l.driverId,i%2?'carrie-clutch':'jason-vance')
    assert.equal(l.chassisId,i%2?'grave-rig':'classic-stock')
    assert.equal(l.studio.number,'0'+i)
    assert.notEqual(l.studio,l.presets[i].studio)
  }
  assert.equal(savePreset(imported,6),false)
  assert.equal(loadPreset(imported,-1),false)
  imported.unlocks.chassis=['classic-stock']
  assert.equal(loadPreset(imported,1),false)
})
