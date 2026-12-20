import test from 'node:test'
import assert from 'node:assert/strict'
import { newCar, stepCar } from '../src/sim/car.ts'
import { centerWheel, gearAt, motorRevs } from '../src/sim/handling.ts'
import { createWorld } from '../src/sim/world.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { buildTrack } from '../src/track/track.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { makeConfig } from '../src/meta/run.ts'
import { defaultSave, parseSave, exportSave } from '../src/core/storage.ts'
import { touchSteer } from '../src/input/steer.ts'
import { equipPart, savePreset, loadPreset } from '../src/data/studio.ts'

const track=buildTrack(TRACKS[0].track)
function vehicle(speed=70,patch={}){
  const car=newCar(0,12,0,PLAYER_LOOK)
  createWorld(track,[car],22,{...makeConfig(defaultSave(),'brawl'),...patch})
  car.v=speed
  return car
}
function drive(car,steer,ticks){
  for(let i=0;i<ticks;i++){
    stepCar(car,{steer,brake:false,throttle:0},track,1/120,[])
  }
}
test('front wheel, nose and tires load progressively, then unwind with momentum',()=>{
  const c=vehicle()
  drive(c,1,6)
  assert.ok(c.steering>0&&c.yaw>0&&c.tireSlip>0&&c.vx<c.v*Math.sin(c.yaw))
  drive(c,1,32)
  assert.ok(c.x>1&&c.x<2.2&&c.roll<0)
  const x=c.x
  drive(c,0,8)
  assert.ok(c.x>x&&c.vx>0)
  drive(c,0,102)
  assert.ok(Math.abs(c.vx)<.05&&Math.abs(c.yaw)<.001&&Math.abs(c.roll)<.001)
})
test('no strafing at a standstill and heavier chassis turns in more slowly',()=>{
  const parked=vehicle(0)
  drive(parked,-1,60)
  assert.equal(parked.x,0)
  const heavy=vehicle(70,{chassisId:'hearse-bruiser'})
  const light=vehicle(70,{chassisId:'phantom-coupe'})
  drive(light,-1,20);drive(heavy,-1,20)
  assert.ok(light.x<heavy.x&&heavy.x<0)
  assert.ok(light.roll>0)
  centerWheel(light)
  assert.equal(light.roll+light.yaw+light.steering+light.tireSlip,0)
})
test('a hard wall strike kicks the nose back onto the road once',()=>{
  const c=vehicle()
  c.x=8.98
  c.vx=9
  c.yaw=.1
  drive(c,0,1)
  assert.ok(c.onWall&&c.vx<0&&c.yaw<0)
  drive(c,0,30)
  assert.ok(!c.onWall&&c.x<8.8)
})
test('partial touch steering and gear changes give continuous driving feedback',()=>{
  const steer=x=>touchSteer([{x,y:200,id:1}],800,[])
  assert.equal(steer(400),0)
  assert.ok(steer(290)<0&&steer(290)>steer(150))
  assert.ok(steer(550)>0&&steer(550)<steer(700))
  for(const n of [.27,.46,.65,.84]){
    assert.equal(gearAt(n),gearAt(n-.001)+1)
    assert.ok(motorRevs(n)<motorRevs(n-.001))
  }
  assert.equal(gearAt(1.55),5)
})
test('grid power survives restore, respects pacts, and cannot bypass unlocks or Thunder eligibility',()=>{
  const s=defaultSave()
  const restore=()=>parseSave(exportSave(s))
  for(const id of ['hook','pulse','shield','bomb']){
    s.settings.gridItem=id
    assert.equal(restore().settings.gridItem,id)
    assert.equal(vehicle(0,makeConfig(restore(),'brawl')).mc.queue[0],id)
  }
  for(const id of ['thunder','scythe','invalid']){
    s.settings.gridItem=id
    assert.equal(restore().settings.gridItem,'nitro')
  }
  assert.equal(vehicle(0,{gridItem:'shield',pact:'blood-draft'}).mc.queue[0],'nitro')
})
test('portrait unlocks are earned and retained through a Studio preset and JSON restore',()=>{
  const save=defaultSave()
  assert.ok(!equipPart(save,'fist-pump',true))
  save.records.finishes=3
  assert.ok(equipPart(save,'fist-pump',true))
  assert.ok(equipPart(save,'sunset',false))
  savePreset(save,0)
  assert.ok(equipPart(save,'wheel',false))
  const restored=parseSave(exportSave(save))
  loadPreset(restored,0)
  assert.equal(restored.loadout.studio.pose,'fist-pump')
  assert.equal(restored.loadout.studio.backdrop,'sunset')
})
