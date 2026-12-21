import test from 'node:test'
import assert from 'node:assert/strict'
import {newCar} from '../src/sim/car.ts'
import {buildTrack} from '../src/track/track.ts'
import {TRACKS} from '../src/data/tracks.ts'
import {createWorld} from '../src/sim/world.ts'
import {gates,GATE_REACH} from '../src/sim/patches.ts'
import {laneArrow,nextGate,showApproach} from '../src/ui/gateCue.ts'
import {pickupSize} from '../src/render/loot.ts'

function setup(id='indy',drag=false){
  const c=newCar(0,0,0,{})
  const w=createWorld(buildTrack(TRACKS.find(s=>s.id===id).track),[c])
  gates(w,drag)
  return {c,w}
}

test('the sign follows actual gates, takes account of lap visits and stops after the last gate',()=>{
  for(const t of TRACKS){
    const {c,w}=setup(t.id)
    const normal=w.mc.pickups.filter(p=>!p.risk)
    for(const p of normal){
      c.s=p.s-41
      const next=nextGate(w,c)
      assert.equal(next.gate,p)
      assert.ok(Math.abs(next.distance-41)<1e-6)
      c.mc.gateVisits[p.index]=c.lap
      assert.notEqual(nextGate(w,c)?.gate,p)
      c.s=p.s
      assert.notEqual(nextGate(w,c)?.gate,p)
    }
    c.s+=1
    assert.equal(nextGate(w,c).gate,normal[0])
    c.lap=w.track.def.laps-1
    assert.equal(nextGate(w,c),undefined)
  }
})

test('Vegas gives both lane choices at the nearest station even when Drag gates interleave',()=>{
  const {c,w}=setup('vegas',true)
  const lines=w.mc.pickups.filter(p=>!p.risk).sort((a,b)=>a.s-b.s)
  assert.equal(lines.length,14)
  for(const p of lines){
    c.s=p.s-1
    const {gate,risk}=nextGate(w,c)
    assert.equal(gate,p)
    assert.equal(risk.index,p.index)
    assert.equal(laneArrow(gate.x,gate),'↑')
    assert.equal(laneArrow(gate.x,risk),'→')
    assert.equal(laneArrow(risk.x,gate),'←')
    assert.equal(laneArrow(risk.x,risk),'↑')
  }
})

test('straight means within the real pickup tolerance, not an early collection',()=>{
  const {c,w}=setup()
  const {gate}=nextGate(w,c)
  const center={...gate,x:0}
  for(const s of [-1,1]){
    assert.equal(laneArrow(s*GATE_REACH,center),'↑')
    assert.equal(laneArrow(s*(GATE_REACH+.001),center),s<0?'→':'←')
  }
  assert.equal(c.mc.gates,0)
  assert.deepEqual(c.mc.gateVisits,[])
})

test('approach adapts to speed, hides after passing and yields to danger and recovery',()=>{
  const {c}=setup()
  for(const [speed,d] of [[30,96],[80,132],[130,155]]){
    c.v=speed
    assert.ok(showApproach(c,d))
    assert.ok(!showApproach(c,d+1))
  }
  assert.ok(!showApproach(c,0))
  for(const [obj,key] of [[c,'spin'],[c,'incoming'],[c.mc,'respawn'],[c.mc,'aftertouch'],[c.mc,'eliminated']]){
    const before=obj[key]
    obj[key]=1
    assert.ok(!showApproach(c,40),key)
    obj[key]=before
  }
})

test('nearby badges occupy a bounded screen height in Chase, Hood and boost',()=>{
  for(const fov of [52,58,68,77]){
    const focal=1/Math.tan(fov*Math.PI/360)
    for(const [kind,size,cap] of [['loose',1.8,.098],['row',3.05,.123],['gate',3.9,.18]]){
      assert.equal(pickupSize(size,160,focal,kind),size)
      for(const d of [.2,1.5,3,7,12,18,42]){
        const width=pickupSize(size,d,focal,kind)
        assert.ok(width>0&&width<=size)
        assert.ok(width*focal/(2*d)<=cap+1e-8)
      }
    }
  }
})
