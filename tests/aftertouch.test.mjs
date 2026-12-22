import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { createLoop } from '../src/core/loop.ts'
import { createRecoveryClock, recoveryRate } from '../src/core/recoveryClock.ts'
import { defaultSave } from '../src/core/storage.ts'
import { motorRevs } from '../src/sim/handling.ts'
import { makeConfig } from '../src/meta/run.ts'
import { createRace } from '../src/race/race.ts'
import { PLAYER_LOOK } from '../src/race/roster.ts'
import { TRACKS } from '../src/data/tracks.ts'
import { drivingFov, updateCamera } from '../src/render/camera.ts'
import { setupApproach, cueWreck, setupSpeedPass, passSteer } from '../src/study/recoveryRun.ts'
import { recoveryTargets } from '../src/ui/hud.ts'

function setup(){
  const r=createRace({playerGrid:12,track:TRACKS[0].track,seed:417,
    playerLook:PLAYER_LOOK,config:makeConfig(defaultSave(),'brawl')})
  setupApproach(r)
  while(r.world.time<1.65)r.step(1/120,{steer:0,throttle:1,brake:false})
  cueWreck(r)
  return r
}

test('the player clock slows the first 36 ticks and returns smoothly after a save',()=>{
  const clock=createRecoveryClock()
  assert.equal(clock.rate(),1)
  clock.advance(1.2,0,1/120)
  assert.equal(clock.rate(),.35)
  assert.equal(recoveryRate(.3),.35)
  assert.ok(recoveryRate(.4)<recoveryRate(.5))
  assert.equal(recoveryRate(.6),1)
  clock.advance(0,.1,1/120)
  assert.ok(clock.rate()>.35&&clock.rate()<1)
  for(let n=0;n<12;n++)clock.advance(0,.1,1/120)
  assert.equal(clock.rate(),1)
  clock.advance(1.8,0,1/120)
  clock.reset()
  assert.equal(clock.rate(),1)
})

test('blind passes run the same approach and lane change with clean, distinct speed bands',()=>{
  const speeds=[]
  for(const fast of [false,true]){
    const r=createRace({playerGrid:12,track:TRACKS[0].track,seed:417,
      playerLook:PLAYER_LOOK,config:makeConfig(defaultSave(),'brawl')})
    setupSpeedPass(r,fast)
    const c=r.world.cars[r.playerId]
    const samples=[]
    for(let i=0;i<660;i++){
      r.step(1/120,{steer:passSteer(r.world.time),brake:false,throttle:1})
      assert.ok(!c.onWall&&!c.onApron&&!c.spin)
      assert.equal(c.mc.patchCount,0)
      samples.push(c.v)
    }
    speeds.push(samples)
  }
  assert.ok(Math.min(...speeds[1])>Math.max(...speeds[0])+15)
})

test('a mid-frame wreck spends wall time per tick, including pause, without changing simulation dt',()=>{
  let steps=0,alpha=0
  const loop=createLoop({
    step:dt=>{assert.equal(dt,1/120);steps++},
    rate:()=>steps<6?1:.35,
    render:value=>{alpha=value}
  })
  loop.tick(0)
  loop.tick(150)
  assert.equal(steps,10)
  assert.ok(Math.abs(alpha-.2)<1e-6)
  loop.pause();loop.tick(7000);loop.resume();loop.tick(8000)
  assert.equal(steps,10)
  loop.tick(8100)
  assert.equal(steps,14)
})

test('same physics and same rival approach at 30, 60 and 120 fps with deliberate left, right and neutral steering',()=>{
  for(const fps of [30,60,120])for(const side of [-1,1,0]){
    const r=setup(),w=r.world,c=w.cars[r.playerId]
    const start=w.time
    const choices=recoveryTargets(c,w.cars,w.track.length)
    assert.deepEqual(choices.map(t=>t.lane).sort(),[-1,1])
    const clock=createRecoveryClock()
    clock.advance(c.mc.aftertouch,0,1/120)
    let target,wall=0
    const loop=createLoop({
      step:dt=>{
        if(!c.mc.aftertouch)return
        r.step(dt,{steer:wall>=.36?side:0,throttle:1,brake:false})
        clock.advance(c.mc.aftertouch,c.mc.wreckAge,dt)
        for(const e of w.events)if(e.kind==='takedown'&&e.a===c.id)target=e.b
      },
      render:()=>{},rate:clock.rate
    })
    for(let frame=0;frame<=fps*3&&c.mc.aftertouch;frame++){
      wall=frame/fps
      loop.tick(wall*1000)
    }
    assert.equal(target,side<0?0:side>0?1:undefined)
    assert.equal(c.mc.aftertouchKOs,side?1:0)
    assert.equal(c.mc.aftertouch,0)
    if(side)assert.ok(wall>.85&&w.time-start<.6)
    else assert.ok(Math.abs(w.time-start-1.2)<1e-6)
  }
})

test('extra speed still changes engine and lens, steady view preserves distance and horizon',()=>{
  const r=setup(),t=r.world.track
  const cam=new PerspectiveCamera()
  const view={s:150,x:0,pace:1.45,wreck:true}
  updateCamera(cam,t,view,'chase',0)
  const car=new Vector3(...t.frame(150,0).pos)
  assert.ok(cam.position.distanceTo(car)>14)
  updateCamera(cam,t,{...view,steady:true},'chase',1/60)
  assert.ok(cam.position.distanceTo(car)<10)
  assert.equal(drivingFov(false,1.4,6,true,true),58)
  assert.equal(drivingFov(true,1.4,6,false,true),68)
  assert.ok(drivingFov(false,1.45,0,false,false)>drivingFov(false,1,0,false,false))
  assert.ok(motorRevs(1.55)>motorRevs(1.4)&&motorRevs(1.4)>motorRevs(1.32))
})
