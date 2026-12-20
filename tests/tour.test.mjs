import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSave } from '../src/core/storage.ts'
import { appearance } from '../src/core/career.ts'
import { makeConfig, settle } from '../src/meta/run.ts'
import { createRace } from '../src/race/race.ts'
import { TOUR } from '../src/track/tour.ts'
import { schedule } from '../src/meta/brawl.ts'

for(const [index,venue] of TOUR.entries()){
  test('16-car Brawl from countdown through classification at '+venue.venue,()=>{
    const save=defaultSave()
    const config=makeConfig(save,'brawl'),seed=942+index
    const r=createRace({track:venue.track,seed,playerGrid:12,playerLook:appearance(save),config})
    const expected=schedule(seed,config)
    let event='',twist=''
    for(let i=0;i<120*340&&r.phase!=='finished';i++){
      const c=r.world.cars[r.playerId]
      r.step(1/120,{steer:Math.max(-1,Math.min(1,(-3-c.x)*.8-c.vx*.14)),brake:false,throttle:1,useItem:i%60===0,boost:i%360<100})
      if(r.world.mc.event)event=r.world.mc.event
      if(r.world.mc.twist)twist=r.world.mc.twist
    }
    assert.equal(r.phase,'finished')
    assert.equal(r.results().length,16)
    assert.equal(new Set(r.results().map(x=>x.id)).size,16)
    assert.ok(r.world.cars.every(c=>[c.s,c.x,c.v,c.mc.hull].every(Number.isFinite)))
    const result=r.summary()
    if(result.completed){
      assert.equal(event,expected.event)
      assert.equal(twist,expected.twist)
    }else assert.ok(r.world.cars[r.playerId].mc.eliminated)
    const paid=settle(save,'brawl',venue.id,result)
    assert.equal(save.records.totalRaces,1)
    assert.ok(paid.scrap>0)
    console.log(venue.id,Math.round(r.world.time)+'s',event,twist,result.completed?'P'+result.position:'OUT',result.takedowns+' KO')
  })
}
