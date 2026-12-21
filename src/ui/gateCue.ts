import type { World } from '../sim/world.ts'
import type { CarState, Pickup } from '../sim/types.ts'
import {active, GATE_REACH} from '../sim/patches.ts'

// Follow real gate stations, including Drag Shootout's extra gates. The two
// Vegas options share a station and a pickup visit, but have separate lanes.
export function nextGate(w:World,c:CarState){
  let gate:Pickup|undefined, distance=Infinity
  for(const p of w.mc.pickups){
    if(p.kind!=='gate'||p.risk)continue
    const lap=c.lap+Number(p.s<=c.s)
    if(lap<0||lap>=w.track.def.laps||c.mc.gateVisits[p.index]===lap)continue
    const d=w.track.wrap(p.s-c.s)
    if(d>0&&d<distance){gate=p;distance=d}
  }
  if(!gate)return
  const index=gate.index
  const risk=w.track.def.id==='vegas'
    ? w.mc.pickups.find(p=>p.kind==='gate'&&p.index===index&&p.risk)
    : undefined
  return {gate,distance,risk}
}

export function laneArrow(x:number,gate:Pickup){
  if(Math.abs(x-gate.x)<=GATE_REACH)return '↑'
  return x<gate.x?'→':'←'
}

export function showApproach(c:CarState,distance:number){
  // Leave a longer sightline at racing speed. No benefit from a lane
  // prompt while recovering, or during an incoming dodge warning.
  return distance>0&&distance<=Math.min(155,Math.max(96,c.v*1.65))
    &&active(c)&&!c.mc.aftertouch&&!c.incoming
}
