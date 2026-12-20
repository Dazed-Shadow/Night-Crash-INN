import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, exportSave, parseSave } from '../src/core/storage.ts'
import { appearance } from '../src/core/career.ts'
import { bayOpen, readGarage, equipBuild, garageStudio } from '../src/render/galleryStyle.ts'
import { defaultStudio, loadPreset, equipPart, STUDIO_PARTS } from '../src/data/studio.ts'

test('the garage adds one bay at each level and keeps existing Studio presets accessible',()=>{
  const save=defaultSave()
  for(let level=1;level<=5;level++){
    assert.deepEqual(save.loadout.presets.map((_,i)=>bayOpen(save,i,level)),Array.from({length:6},(_,i)=>i<=level))
  }
  save.loadout.presets[5].studio.number='80'
  assert.equal(bayOpen(save,5,1),true)
  assert.equal(bayOpen(save,6,5),false)
})

test('garage paint and vinyls are per preset, survive backup and leave owned Studio values alone',()=>{
  const save=defaultSave()
  const b={...save.loadout.presets[1],name:'  Flying Ace  ',driverId:'carrie-clutch',
    style:{primary:'#ABCdef',secondary:'url(x)',accent:'#abcdef00',graphic:'Pulse',decal:'Vamp',mask:'reaper-hood'},
    studio:{...defaultStudio(),number:'7',mask:'reaper-hood',rims:'skull-hubcaps'}}
  assert.equal(equipBuild(save,1,1,b),true)
  const restored=parseSave(exportSave(save))
  assert.deepEqual(restored.garage[1],{primary:'#abcdef',graphic:'Pulse',decal:'Vamp'})
  const live=appearance(restored)
  assert.equal(live.primary,'#abcdef')
  assert.equal(live.studio.decal,'Vamp')
  assert.equal(live.studio.mask,defaultStudio().mask)
  assert.equal(live.studio.rims,defaultStudio().rims)
  assert.equal(live.driverId,'carrie-clutch')
  assert.equal(live.number,7)
  assert.equal(restored.loadout.presets[1].name,'Flying Ace')
  assert.equal(restored.loadout.studio.primary,defaultStudio().primary)
  assert.equal(appearance(restored,restored.loadout.studio).primary,defaultStudio().primary)
  assert.ok(loadPreset(restored,0))
  assert.deepEqual(garageStudio(restored),defaultStudio())
  assert.ok(loadPreset(restored,1))
  assert.deepEqual(appearance(restored),live)
  restored.loadout.studio.sponsor='Changed'
  assert.notEqual(restored.loadout.presets[1].studio.sponsor,'Changed')
})

test('invalid styles are discarded and locked builds cannot change the active selection',()=>{
  const save=defaultSave(),snapshot=exportSave(save)
  const build={...save.loadout.presets[0],style:{decal:'Oracle'}}
  assert.equal(equipBuild(save,0,1,{...build,driverId:'baron-phantom'}),false)
  assert.equal(equipBuild(save,1,1,{...build,chassisId:'grave-rig'}),false)
  assert.equal(equipBuild(save,5,1,build),false)
  assert.equal(exportSave(save),snapshot)
  assert.deepEqual(readGarage([{decal:'constructor',graphic:'Prototype',primary:42},null,[],false,{},0,build.style]),[{}, {}, {}, {}, {}, {}])
  assert.deepEqual(readGarage(undefined),save.garage)
})

test('Studio previews leave custom paint intact until a matching part is equipped',()=>{
  const save=defaultSave()
  save.garage[0]={primary:'#11bbff',accent:'#331122',decal:'Vamp',graphic:'Outrun'}
  const preview={...save.loadout.studio,primary:'#ffffff',pattern:'temp'}
  assert.equal(garageStudio(save,preview).primary,'#ffffff')
  assert.equal(garageStudio(save,preview).graphic,undefined)
  assert.equal(appearance(save).primary,'#11bbff')
  const free = slot=>STUDIO_PARTS.find(p=>p.slot===slot&&p.route==='free')
  assert(equipPart(save,free('primary').id))
  assert.equal(appearance(save).primary,free('primary').value)
  assert.equal(appearance(save).studio.graphic,'Outrun')
  assert(equipPart(save,free('pattern').id))
  assert.deepEqual(save.garage[0],{accent:'#331122',decal:'Vamp'})
})
