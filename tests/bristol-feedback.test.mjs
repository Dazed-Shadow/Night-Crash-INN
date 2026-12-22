import test from 'node:test'
import assert from 'node:assert/strict'
import { createRace } from '../src/race/race.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { makeConfig } from '../src/meta/run.ts'
import { defaultSave } from '../src/core/storage.ts'
import { createRecoveryClock } from '../src/core/recoveryClock.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { FORMS,FORM_TIME } from '../src/data/forms.ts'
import { setupBristol,setupApproach,cueWreck } from '../src/study/recoveryRun.ts'
import { shiftMarks,MAX_SHIFT_QUADS } from '../src/render/shiftMarks.ts'
import { tickCombat } from '../src/sim/takedown.ts'
import { stepWorld } from '../src/sim/world.ts'

const dt=1/120
const coast={steer:0,throttle:0,brake:false}
const aim=direction=>({...coast,shunt:true,shuntDirection:direction})
function setup(choice){
  const r=createRace({playerGrid:12,track:TRACKS.find(t=>t.id==='bristol').track,
    seed:417,playerLook:PLAYER_LOOK,config:makeConfig(defaultSave(),'brawl')})
  setupBristol(r,choice)
  const w=r.world,c=w.cars[r.playerId]
  return {r,w,c}
}
test('directional Shunt uses no brake or steering, spends speed once on a hit and again on a miss',()=>{
  for(const side of [-1,1]){
    const {r,c,w}=setup()
    r.step(dt,aim(side))
    assert.equal(c.mc.brakeTime,0)
    assert.equal(c.steering,0)
    assert.equal(c.mc.direction,side)
    assert.ok(Math.abs(c.v-45*.98)<.001)
    let miss=false
    for(let i=0;i<35;i++){
      r.step(dt,coast)
      miss ||= w.events.some(e=>e.text==='SHUNT MISSED'&&e.a===c.id)
    }
    assert.equal(c.mc.takedowns,1)
    assert.equal(miss,false)
    const empty=setup()
    empty.w.cars[0].s=650;empty.w.cars[1].s=700
    empty.r.step(dt,aim(side))
    let penalties=0
    for(let i=0;i<40;i++){
      empty.r.step(dt,coast)
      penalties+=empty.w.events.filter(e=>e.text==='SHUNT MISSED'&&e.a===empty.c.id).length
    }
    assert.equal(penalties,1)
    assert.ok(side*empty.c.x>1.8)
    assert.ok(Math.abs(empty.c.v-45*.98*.96)<.001)
  }
})
test('opposite steering cannot flip an aimed press, cancellation clears it, and a rail spends it',()=>{
  const {w,c}=setup()
  tickCombat(w,c,{...aim(1),cancelled:true},dt)
  assert.equal(c.mc.shunt,0)
  assert.equal(c.v,45)
  c.x=6.99
  stepWorld(w,w.cars.map(o=>o===c?{...aim(1),steer:-1}:coast),dt)
  assert.equal(c.mc.direction,1)
  assert.ok(c.onWall&&c.vx<0&&c.v<42)
  assert.equal(c.mc.shunt,0)
  assert.ok(w.events.some(e=>e.text==='SHUNT · RAIL'))
})
test('sustained door load reduces slip, rocks the cars and releases without new damage or rewards',()=>{
  const {w,c}=setup(),other=w.cars[1]
  const resolve=()=>{w.events.length=0;w.contacts.resolve(w.cars,w.track,w.events,w)}
  other.x=1.99
  resolve()
  const gap=c.v-(other.v=37),hull=other.mc.hull
  for(let j=0;j<36;j++){
    other.x=c.x+1.99
    c.vx=1;other.vx=-1
    resolve()
    assert.equal(w.events.length,0)
    assert.ok(c.doorLoad>0&&other.doorLoad<0)
  }
  assert.ok(c.v-other.v<gap-3&&other.v>37&&c.v+other.v<82)
  assert.ok(c.roll>0&&other.roll<0)
  assert.equal(other.mc.hull,hull)
  assert.equal(c.mc.scrap,0)
  other.x=c.x+3;resolve()
  assert.equal(c.doorLoad,0)
  assert.equal(other.doorLoad,0)
  for(const steer of [-1,1]){
    const drill=setup()
    setupBristol(drill.r,undefined,true)
    let loaded=0
    for(let i=0;i<180;i++){
      drill.r.step(dt,{steer,throttle:1,brake:false})
      if(steer*drill.c.doorLoad>0)loaded++
    }
    assert.ok(loaded>=120)
    assert.equal(drill.c.mc.takedowns,0)
  }
})
test('ordinary and fatal Aftertouch mark just the struck rival and ease out after the rescue',()=>{
  for(const fatal of [false,true]){
    const {r,w,c}=setup()
    setupApproach(r)
    if(fatal)c.mc.hull=1
    cueWreck(r)
    assert.equal(c.mc.breakdown,fatal)
    const clock=createRecoveryClock()
    let hits=0,held=0
    for(let i=0;i<180;i++){
      r.step(dt,{...coast,steer:-1})
      const hit=w.events.find(e=>e.aftertouchHit&&e.a===c.id)
      clock.advance(c.mc.aftertouch,c.mc.wreckAge,dt,hit?.b)
      if(hit)hits++
      if(clock.target()>=0){
        assert.equal(clock.target(),0)
        assert.equal(c.mc.aftertouch,0)
        assert.ok(w.cars[0].spin>0)
        if(clock.rate()===.35)held++
      }
    }
    assert.equal(hits,1)
    assert.ok(held>=30&&held<=31)
    assert.equal(clock.rate(),1)
    assert.equal(clock.target(),-1)
    clock.advance(0,0,dt,1);clock.advance(1,0,dt)
    assert.equal(clock.target(),-1)
    clock.advance(0,0,dt,0);clock.reset()
    assert.equal(clock.target(),-1)
  }
})
test('all 14 Bristol recipes fire on both cars, have distinct bounded geometry and respect steady motion',()=>{
  const patterns=new Set()
  for(const def of FORMS)for(const variant of [false,true]){
    const choice={def,variant}, {r,w,c}=setup(choice)
    for(let i=0;i<360;i++)r.step(dt,{...coast,throttle:1,transform:i>=298})
    for(const o of [c,w.cars[0]]){
      assert.equal(o.mc.form.uses,1)
      assert.deepEqual(o.mc.form.active,choice)
    }
    c.s=w.track.length-1;c.x=0
    const sample=(age,steady=false)=>{
      c.mc.form.left=FORM_TIME-age
      const pos=[]
      shiftMarks(w.track,c,choice,steady,(x,y,z,r,g,b,a)=>{
        assert.ok([x,y,z,r,g,b,a].every(Number.isFinite))
        pos.push(x,y,z)
      })
      return pos
    }
    const shape=sample(.42)
    assert.ok(shape.length>0&&shape.length<=MAX_SHIFT_QUADS*12)
    patterns.add(shape.join())
    assert.notDeepEqual(shape,sample(.8))
    assert.deepEqual(sample(.2,true),sample(1,true))
    assert.deepEqual(sample(1.4),[])
    c.spin=1
    assert.deepEqual(sample(.25),[])
  }
  assert.equal(patterns.size,14)
})
