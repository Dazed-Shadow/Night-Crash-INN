import { FORM_COST, FORM_TIME, predictForm, type FormChoice } from '../data/forms.ts'
import { active, addPatch, heal } from './patches.ts'
import { refreshStats } from './modulators.ts'
import type { CarState, InputState } from './types.ts'
import type { World } from './world.ts'

// Each row offers one choice per car per lap. All racers get an opportunity,
// even at the back of the field. Loose chips and wreck drops are contested.
export const PATCH_ROWS=[.085,.32,.60,.90]
export const PATCH_LANES=[-5,0,5]
export function rowPatch(row:number,lane:number,lap:number){
  // Steering the same line through consecutive rows builds a matching pair.
  const offset=(lap+Math.floor(row/2)+lane)%3
  return (row%2===0?[0,1,2]:[3,4,5])[offset]
}

export function collectRows(w:World){
  for(const c of w.cars){
    if(c.lap<0||!active(c))continue
    const crossed=w.prevDistance[c.id]-w.track.length*c.lap
    for(let row=0;row<PATCH_ROWS.length;row++){
      const s=PATCH_ROWS[row]*w.track.length
      if(crossed>=s||c.s<s||c.mc.form.visits[row]===c.lap)continue
      c.mc.form.visits[row]=c.lap
      const lane=c.x < -2.5?0:c.x>2.5?2:1
      if(Math.abs(PATCH_LANES[lane]-c.x)<=Math.max(2.5,c.mc.stats!.patchReach,c.mc.magnet>0?14:0)){
        addPatch(w,c,rowPatch(row,lane,c.lap))
      }
    }
  }
}

function cpuReady(w:World,c:CarState,choice:FormChoice){
  const m=c.mc, time=m.form.wait
  // Delay by driver, then look for a suitable stretch or an immediate threat.
  if(time<.45+.22*(c.id%8))return false
  if(m.finalLap||time>=4+c.id%5||c.incoming>0)return true
  switch(choice.def.id){
    case 'comet': return w.track.curvature(c.s)===0
    case 'bastion': case 'tempest': return m.shunt>0||m.hunting||c.draft>0
    case 'specter': return w.track.curvature(c.s)>0
    case 'oracle': return !choice.variant||!!m.queue[0]
    case 'warden': return m.hull<m.maxHull*.8
    default: return c.draft>0
  }
}

export function tickForm(w:World,c:CarState,input:InputState,dt:number){
  const m=c.mc,f=m.form
  const press=!!input.transform&&!f.down
  f.down=!!input.transform
  if(f.active){
    f.left-=dt
    if(f.left<=1e-8||m.eliminated){
      f.left=0;f.active=null
      refreshStats(c,w.track)
    }else if(active(c)&&!f.active.variant&&f.active.def.id==='warden')heal(c,.03*dt)
    return
  }
  if(f.bank<FORM_COST||!active(c)||input.cancelled)return
  const cpu=c.id!==w.mc.player
  if(!cpu&&!press)return
  f.wait+=dt
  const choice=predictForm(m.patches,m.loadout.cupClears,f.chips)
  if(cpu&&!cpuReady(w,c,choice))return
  f.active=choice;f.bank=0;f.chips.length=0;f.left=FORM_TIME;f.uses++;f.wait=0
  const {def,variant}=choice
  f.last=(variant?def.alt:def).name
  refreshStats(c,w.track)
  if(variant){
    if(def.id==='comet'){
      // Immediate ignition with no tank cost. A trap can still interrupt it.
      c.boost=Math.max(c.boost,FORM_TIME)
    }
    if(def.id==='specter')m.trapImmune=Math.max(m.trapImmune,FORM_TIME)
    if(def.id==='warden')c.guard=Math.max(c.guard,FORM_TIME)
    if(def.id==='tempest')m.shuntCooldown=0
  }
  w.events.push({kind:'form',a:c.id,text:f.last.toUpperCase()})
}
