import test from 'node:test'
import assert from 'node:assert/strict'
import { FORM_COST, FORM_TIME, FORMS, predictForm } from '../src/data/forms.ts'
import { defaultSave, parseSave, exportSave } from '../src/core/storage.ts'
import { makeConfig, startRun, settle } from '../src/meta/run.ts'
import { addPatch, spill } from '../src/sim/patches.ts'
import { collectRows, rowPatch, tickForm } from '../src/sim/forms.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { createRace } from '../src/race/race.ts'

function setup(cups=0,mode='brawl'){
  const save=defaultSave()
  save.records.circuitsCleared=cups
  if(mode==='circuit')startRun(save)
  const race=createRace({track:TRACKS[0].track,seed:417,playerGrid:12,playerLook:PLAYER_LOOK,config:makeConfig(save,mode)})
  const w=race.world
  return {race,w,c:w.cars[race.playerId]}
}
const dt=1/120, drive={steer:0,throttle:1,brake:false}, press={...drive,transform:true}
function stack(a,b,variant){
  const mix=Array(6).fill(0)
  mix[a]=variant?2:1;mix[b]=1
  return mix
}
test('four starters, every base and variant is reachable, a cup unlocks only the next recipe',()=>{
  assert.equal(FORMS.filter(f=>!f.cup).length,4)
  for(const def of FORMS)for(const variant of [false,true]){
    const mix=stack(...def.pair,variant)
    assert.deepEqual(predictForm(mix,3),{def,variant})
    if(def.cup)assert.notEqual(predictForm(mix,def.cup-1).def,def)
  }
  assert.equal(predictForm([1,1,1,1,1,1],3).def,FORMS[0])
  assert.equal(predictForm([6,0,0,0,0,0]).variant,false)
})
test('each car gets one personal choice per row per lap even behind rivals',()=>{
  const {w}=setup()
  for(const car of w.cars){
    car.lap=0;car.x=car.id%2?5:-5
    car.s=w.track.length*.086
    w.prevDistance[car.id]=w.track.length*.084
  }
  collectRows(w);collectRows(w)
  for(const car of w.cars){
    assert.equal(car.mc.form.bank,1)
    assert.equal(car.mc.patches[car.id%2?2:0],1)
    car.lap=1
    w.prevDistance[car.id]+=w.track.length
  }
  collectRows(w)
  for(const car of w.cars)assert.equal(car.mc.form.bank,2)
  assert.deepEqual([0,1,2].flatMap(i=>[rowPatch(0,i,0),rowPatch(1,i,0)]).sort(),[0,1,2,3,4,5])
})
test('bank waits for a fresh press and withstands spills, timers lock the mix until expiry',()=>{
  const {w,c}=setup()
  const m=c.mc,f=m.form
  addPatch(w,c,0,true)
  assert.equal(f.bank,0)
  tickForm(w,c,press,dt)
  for(const i of [0,3,3,0,3,0])addPatch(w,c,i)
  assert.equal(f.bank,FORM_COST)
  spill(w,c,1)
  tickForm(w,c,press,dt)
  assert.equal(f.active,null)
  tickForm(w,c,drive,dt)
  tickForm(w,c,{...press,cancelled:true},dt)
  assert.equal(f.uses,0)
  tickForm(w,c,drive,dt)
  tickForm(w,c,press,dt)
  assert.equal(f.active.def.id,'comet')
  assert(f.active.variant)
  assert.equal(f.left,FORM_TIME)
  assert.equal(f.bank,0)
  for(let i=0;i<7;i++)addPatch(w,c,i%2?1:4)
  for(let i=0;i<FORM_TIME*120-1;i++)tickForm(w,c,press,dt)
  assert.equal(f.active.def.id,'comet')
  tickForm(w,c,press,dt)
  assert.equal(f.active,null)
  assert.equal(f.uses,1)
  assert.equal(f.bank,0)
  for(const index of [1,1,4,1])addPatch(w,c,index)
  assert.equal(f.bank,FORM_COST)
  assert(m.stats.drain>0)
  tickForm(w,c,drive,dt)
  tickForm(w,c,press,dt)
  assert.equal(f.uses,2)
  assert.equal(f.active.def.id,'bastion')
})
test('a full bank keeps steering the next form even when every stat has maxed out',()=>{
  const {w,c}=setup(3)
  c.mc.patches.fill(12)
  for(const i of [1,1,0,0,4,1,4,4])addPatch(w,c,i)
  assert.deepEqual(c.mc.form.chips,[4,1,4,4])
  tickForm(w,c,press,dt)
  assert.equal(c.mc.form.last,'Juggernaut')
})
test('each advertised skill and penalty applies in the simulation',()=>{
  const checks={
    Comet:(s,b)=>s.topSpeed>b.topSpeed&&s.grip>b.grip,
    Supernova:(s,b,c)=>s.drain===0&&c.boost>0&&s.damage>b.damage,
    Bastion:(s,b)=>s.damage<b.damage&&s.topSpeed<b.topSpeed,
    Juggernaut:(s,b)=>s.shunt>b.shunt&&s.steer<b.steer,
    Specter:(s,b)=>s.grip<b.grip&&s.shunt<b.shunt,
    Mirage:(s,b,c)=>c.mc.trapImmune>0&&s.thrust<b.thrust,
    Oracle:(s,b)=>s.magnet>b.magnet&&s.topSpeed<b.topSpeed,
    Hex:(s,b)=>s.itemPower>b.itemPower&&s.damage>b.damage,
    Tempest:(s,b)=>s.charge>b.charge&&s.draftPower<b.draftPower,
    Thunderhead:(s,b)=>s.cooldown<b.cooldown&&s.drain>b.drain,
    Warden:(s,b,c)=>c.mc.hull>50&&s.fill<b.fill,
    Revenant:(s,b,c)=>c.guard>0&&s.topSpeed<b.topSpeed,
    Eclipse:(s,b)=>s.draftRange>b.draftRange&&s.wallDamage>b.wallDamage,
    Totality:(s,b)=>s.topSpeed>b.topSpeed&&s.damage>b.damage,
  }
  for(const def of FORMS)for(const variant of [false,true]){
    const {w,c}=setup(3)
    for(const [i,n] of stack(...def.pair,variant).entries())for(let j=0;j<n;j++)addPatch(w,c,i)
    c.mc.hull=50
    const before=c.mc.stats
    c.mc.form.bank=FORM_COST
    tickForm(w,c,press,dt)
    tickForm(w,c,drive,dt)
    const name=(variant?def.alt:def).name
    assert(checks[name](c.mc.stats,before,c),name)
    assert.equal(w.events.filter(e=>e.kind==='form').length,1)
  }
})
test('only a completed boss cup earns a form, and both modes remember the award',()=>{
  const s=defaultSave()
  const result={position:1,completed:true,score:100,scrap:0,takedowns:0,bigOne:0,aftertouch:0,clean:0,kicks:0,
    skill:false,hull:1,patches:[0,0,0,0,0,0],spare:false,pact:'',crypt:0}
  for(const clear of [false,true,true,true]){
    startRun(s)
    const run=s.activeRun
    run.heat=5;run.trackId=run.route[4]
    const payout=settle(s,'circuit',run.trackId,{...result,bossWin:clear})
    const loaded=parseSave(exportSave(s))
    if(!clear){assert.equal(s.records.circuitsCleared,0);continue}
    const unlocked=FORMS.find(f=>f.cup===s.records.circuitsCleared)
    assert(payout.message.includes(unlocked.name))
    for(const mode of ['brawl','circuit'])assert.equal(makeConfig(loaded,mode).cupClears,unlocked.cup)
  }
})
test('racing CPUs spend actual pickups, humans can wait in both modes',()=>{
  for(const mode of ['brawl','circuit']){
    const {race,w,c}=setup(0,mode)
    for(let i=0;i<120*78&&race.phase!=='finished';i++){
      race.step(dt,{...drive,steer:Math.max(-1,Math.min(1,-c.x*.8-c.vx*.14))})
    }
    assert.equal(c.mc.form.uses,0)
    assert.equal(c.mc.form.bank,4)
    const rivals=w.cars.filter(v=>v!==c&&v.mc.form.uses)
    assert(rivals.length>1,mode)
    for(const v of rivals)assert(v.mc.patchCount>=FORM_COST*v.mc.form.uses)
  }
})

test('the form-ready cue is emitted on the fourth patch only, even for a batch',()=>{
  const {w,c}=setup()
  w.events.length=0
  for(let index=0;index<6;index++) addPatch(w,c,index)
  const ready=w.events.filter(e=>e.formReady)
  assert.equal(ready.length,1)
  assert.equal(ready[0].patchIndex,3)
  tickForm(w,c,press,dt)
  for(let index=0;index<5;index++) addPatch(w,c,index)
  assert.equal(w.events.filter(e=>e.formReady).length,1)
})
