import { skillGoal, type Race } from '../race/race.ts'
import type { CarState, SimEvent } from '../sim/types.ts'
import { SKILL_LABELS } from '../data/tracks.ts'
import { PATCHES, LEGENDS } from '../data/patches.ts'
import { ITEMS, ITEM_MODES } from '../data/items.ts'
import { createTower, itemGlyph } from './raceTower.ts'
import { createFormHud } from './formHud.ts'
import { pocket } from '../render/powerArt.ts'
import { createPowerFx } from './powerFx.ts'
import { itemTarget } from '../sim/targeting.ts'
import { Vector3, type Group, type PerspectiveCamera } from 'three'
import { gearAt } from '../sim/handling.ts'
import { DRIVERS } from '../data/drivers.ts'
import { icon } from './art.ts'
import { CUTOFFS } from '../meta/run.ts'
import {laneArrow,nextGate,showApproach} from './gateCue.ts'
import { TUNING } from '../sim/tuning.ts'

// Wrecks can still be steered. Flag a feasible intercept even when the rival
// is behind the chase camera. Never recommend an immune car.
export function recoveryTargets(c:CarState,cars:CarState[],length:number){
  const choices=new Map<number,{target:CarState, lane:number, eta:number}>()
  for(const other of cars){
    const m=other.mc
    if(other===c||m.ghost||m.eliminated||m.respawn||m.phase||other.spin||other.guard||m.stats?.hellcat)continue
    const gap=((c.s-other.s+1.5*length)%length)-.5*length
    const closing=other.v-c.v
    const eta=Math.abs(gap)<TUNING.CAR_LEN?0:gap/closing
    if(!Number.isFinite(eta)||eta<0||eta>c.mc.aftertouch)continue
    if(other.id===c.mc.wreckBy&&c.mc.wreckAge+eta<.2)continue
    const side=other.x+other.vx*Math.min(.18,eta)-c.x
    const reach=c.mc.stats?.wreckSteer??6.5
    const width=((c.mc.stats?.width??2)+(m.stats?.width??2))*.5
    const exit=closing===0?Infinity:(gap+Math.sign(closing)*TUNING.CAR_LEN)/closing
    if(Math.abs(side)>width+reach*Math.min(c.mc.aftertouch,exit))continue
    const lane=Math.abs(side)<1.35?0:Math.sign(side)
    if(eta<(choices.get(lane)?.eta??Infinity))choices.set(lane,{target:other,lane,eta})
  }
  return [...choices.values()].sort((a,b)=>a.eta-b.eta)
}

export function recoveryHint(c:CarState,cars:CarState[],length:number){
  const best=recoveryTargets(c,cars,length)[0]
  if(!best)return 'Steer into a rival'
  return (best.lane===0?'Hold line':best.lane<0?'← Left':'Right →')+' · #'+best.target.look.number
}

function put(e:HTMLElement,value:string){
  if(e.textContent!==value)e.textContent=value
}
function fill(bar:HTMLElement,n:number){
  const width=Math.round(Math.max(0,Math.min(n,1))*100)+'%'
  if(bar.style.width!==width)bar.style.width=width
}
export function createHud(root:HTMLElement,pause:()=>void,camera:()=>void){
  root.className='hud'
  root.innerHTML=`
    <button class="hud-left" aria-label="Toggle full standings" aria-expanded="false"><strong></strong><span></span><b></b></button>
    <ol class="tower" aria-label="Live standings, active forms and held power-ups"></ol>
    <div class="driver-loop"><canvas width="224" height="224" aria-label="Driver portrait"></canvas><b></b><small></small></div>
    <div class="aim" hidden></div>
    <div class="hud-right">
      <div><span class="hp"></span><div class="meter"><i></i></div></div>
      <button data-camera aria-label="Camera">${icon('camera')}</button>
      <button data-pause aria-label="Pause">${icon('pause')}</button>
    </div>
    <div class="race-signs">
      <div class="r-status"><span></span><div class="meter"><i></i></div></div>
      <div class="gate-cue" hidden><strong></strong><b></b><em></em></div>
    </div>
    <div class="r-banner"></div><div class="r-alert"></div>
    <div class="recovery" hidden>
      <div class="intercept-pins"><b></b><b></b><b></b></div>
      <div class="recovery-title"><strong></strong><b></b><i></i></div>
      <div class="intercepts"><span></span><span></span><span></span></div>
    </div>
    <div class="intel"><b></b><b></b><b></b></div>
    <div class="dash">
      <div class="gauges">
        <div><b>Draft</b><div class="meter"><i></i></div></div>
        <strong><em></em><span></span> <small>MPH</small></strong>
        <div><b>Boost</b><div class="meter fuel"><i></i></div></div>
      </div>
      <div class="chips" role="group" aria-label="Patch counts"></div>
    </div>`
  const phone=!document.body.classList.contains('desktop')
  const el=(q:string)=>root.querySelector<HTMLElement>(q)!
  const zone=(q:string)=>document.querySelector<HTMLElement>('#touch [data-zone='+q+']')!
  const shunts=[zone('shunt-left'),zone('shunt-right')]
  const item=zone('item'),boost=zone('boost'),swap=zone('swap')
  const tower=createTower(root),alt=zone('alt'),reticle=el('.aim')
  const forms=createFormHud(root,zone('transform'),phone)
  const direction=new Vector3()
  const recovery=el('.recovery'),title=el('.recovery-title strong'),time=el('.recovery-title b'),remaining=el('.recovery-title i')
  const intercepts=Array.from(root.querySelectorAll<HTMLElement>('.intercepts span'))
  const pins=Array.from(root.querySelectorAll<HTMLElement>('.intercept-pins b'))
  function recover(r:Race,groups:Group[],camera:PerspectiveCamera){
    const w=r.world,c=w.cars[r.playerId],m=c.mc
    const targets=recoveryTargets(c,w.cars,w.track.length)
    put(title,m.breakdown?'Soul steal':'Aftertouch')
    put(time,m.aftertouch.toFixed(1)+' s')
    remaining.style.transform='scaleX('+(m.aftertouch/(m.wreckAge+m.aftertouch))+')'
    for(const [index,node] of intercepts.entries()){
      const pin=pins[index]
      pin.hidden=true
      const choice=targets.find(o=>o.lane===index-1)
      node.hidden=!choice&&(index!==1||targets.length!==0)
      if(node.hidden)continue
      if(!choice){put(node,'Steer into a rival');continue}
      const {target,lane}=choice
      direction.copy(groups[target.id].position)
      direction.y+=2
      direction.project(camera)
      const rear=Math.abs(direction.z)>1||direction.y<-.95||!groups[target.id].visible
      const number='#'+String(target.look.number).padStart(2,'0')
      if(!rear&&Math.abs(direction.x)<.84&&direction.y>-.60&&direction.y<.58){
        pin.hidden=false
        put(pin,number)
        pin.style.left=(50+direction.x*50).toFixed(2)+'%'
        pin.style.top=(50-direction.y*50).toFixed(2)+'%'
      }
      put(node,(lane===0?'Hold':lane===-1?'◀ Left':'Right ▶')+'  '+number+(rear?' ↓':''))
    }
  }
  const gear=el('.gauges strong em')
  for(const button of [item,swap])button.insertAdjacentHTML('afterbegin',pocket)
  const emblem=item.querySelector('.pocket span')!,reserve=swap.querySelector('.pocket span')!
  const powers=createPowerFx(root,item,swap)
  const cue=el('.gate-cue'),safe=el('.gate-cue strong'),metres=el('.gate-cue b'),risk=el('.gate-cue em')
  const pocketHint=item.lastElementChild as HTMLElement
  function guide(r:Race){
    const c=r.world.cars[r.playerId],next=nextGate(r.world,c)
    const visible=!!next&&showApproach(c,next.distance)
    if(cue.hidden===visible)cue.hidden=!visible
    if(next&&visible){
      put(safe,laneArrow(c.x,next.gate)+(next.risk?' Safe':' Gate'))
      put(metres,Math.ceil(next.distance)+' m')
      if(risk.hidden===!!next.risk)risk.hidden=!next.risk
      if(next.risk)put(risk,laneArrow(c.x,next.risk)+' Risk')
    }
    if(!c.mc.queue.length){
      put(pocketHint,!next||visible?'Empty':laneArrow(c.x,next.gate)+' ? '+Math.ceil(next.distance)+'m')
    }
  }
  let lastReserve=''
  function aim(r:Race,groups:Group[],camera:PerspectiveCamera) {
    const w=r.world,c=w.cars[r.playerId]
    if(lastItem!==(c.mc.queue[0]||'')||lastReserve!==(c.mc.queue[1]||''))updateButtons(r)
    guide(r)
    powers.update(r,groups,camera)
    recovery.hidden=!c.mc.aftertouch
    if(c.mc.aftertouch){
      reticle.hidden=true
      recover(r,groups,camera)
      return
    }
    const enemy=itemTarget(w,c,c.mc.queue[0],false)
    if(!enemy||!groups[enemy.id].visible){if(!reticle.hidden)reticle.hidden=true;return}
    direction.copy(groups[enemy.id].position)
    direction.y+=2.45
    direction.project(camera)
    reticle.hidden=Math.abs(direction.x)>.93||Math.abs(direction.y)>.78||Math.abs(direction.z)>1
    if(!reticle.hidden){
      put(reticle,'#'+enemy.look.number)
      reticle.style.transform='translate('+((1+direction.x)*50).toFixed(2)+'vw,'+((1-direction.y)*50).toFixed(2)+'vh) translate(-50%,-100%)'
    }
  }
  const pos=el('.hud-left strong'),lap=el('.hud-left span'),objective=el('.hud-left b')
  const hp=el('.hp'), hull=el('.hud-right i'),status=el('.r-status'),bar=el('.r-status i')
  const statusText=el('.r-status span'),banner=el('.r-banner'),alert=el('.r-alert')
  const draft=el('.gauges i'),draftText=el('.gauges b'),fuel=el('.fuel i'),tank=el('.gauges div:last-child>b')
  const speed=el('.gauges span')
  const [soul,parts,foe]=root.querySelectorAll<HTMLElement>('.intel b')
  el('[data-pause]').onclick=pause
  el('[data-camera]').onclick=camera
  let until=0,importance=0,twist='',event='',lastItem='',lastWarning=0,earned=false
  function call(text:string,now:number,priority=1,duration=1.05){
    if(!text||now<until&&importance>priority)return
    importance=priority;until=now+duration
    banner.textContent=text
    banner.classList.toggle('major',priority>=3)
  }
  function feedback(e:SimEvent,r:Race){
    const now=r.world.time
    if(e.power){
      powers.feedback(e,r,e.power)
      tower.power(e.a,e.power,now)
      if(e.power.phase==='hit'&&e.b===r.playerId)tower.react(now,true)
    }else if(e.kind==='block'){
      powers.feedback(e,r,{phase:'block',id:'shield'})
      tower.power(e.a,{phase:'block',id:'shield'},now)
    }
    if(e.a===r.playerId){
      if(e.kind==='takedown'||e.kind==='soul')tower.react(now,true)
      if(e.kind==='wall'||e.kind==='wreck'||e.kind==='hit')tower.react(now,false)
    }
    if(e.a===r.playerId||e.b===r.playerId){
      if(e.kind==='bumpDraft')call('Bump draft',now,1,.52)
      if(e.kind==='sideswipe')tower.react(now,false)
    }
    if(e.kind==='warning'&&e.text&&(/BOSS|THUNDER/i.test(e.text)||e.a===r.playerId)){
      call(e.text,now,3);return
    }
    if(e.a!==r.playerId)return
    const m=r.world.cars[e.a].mc
    if(e.kind==='form'&&m.form.active){
      forms.activate(m.form.active,now)
      return
    }
    if(e.kind==='patch'&&e.patchIndex!==undefined){
      const i=e.patchIndex,d=PATCHES[i]
      forms.gain(i,now)
      call('↑ '+d.name+' · '+d.tag+' '+m.patches[i],now,1,1.05)
      return
    }
    if(e.aftertouchHit&&e.b!==undefined){
      const number=String(r.world.cars[e.b].look.number).padStart(2,'0')
      call('Aftertouch · #'+number+' down',now,4,1.3)
      return
    }
    const special=e.kind==='takedown'||e.kind==='soul'||e.kind==='patch'&&r.world.cars[e.a].mc.parts===3&&e.text?.startsWith('THE ')
    const msg=e.text||({clean:'Clean pass',kick:'Turn boost',slingshot:'Slingshot',block:'Blocked',dodge:'Dodged'} as Partial<Record<SimEvent['kind'],string>>)[e.kind]
    if(msg&&e.kind!=='wreck')call(msg,now,special?4:e.kind==='pickup'?2:1,special?1.65:.9)
  }
  function update(r:Race){
    const w=r.world,c=w.cars[r.playerId],m=c.mc,t=w.time,mc=w.mc
    const order=r.standings(),place=order.indexOf(c.id)+1
    tower.update(r,order,place)
    const laps=w.track.def.laps,heat=m.loadout.heat
    put(pos,'P'+place+' / 16')
    put(lap,'LAP '+Math.max(1,Math.min(laps,c.lap+1))+' / '+laps)
    put(objective,heat?heat===5?'Beat the boss':'H'+heat+' · Top '+CUTOFFS[heat-1]:m.takedowns+' KO')
    put(speed,String(Math.round(c.v*2.23694)))
    put(gear,String(gearAt(c.v/w.track.def.topSpeed)))
    const health=m.hull/m.maxHull
    put(hp,'Hull '+Math.ceil(health*100)+'%')
    fill(hull,health)
    hull.classList.toggle('danger',health<.31)
    const boss=w.cars[mc.boss]
    const id=w.track.def.id
    if(!earned&&skillGoal(id,c)){
      earned=true
      call('★ '+SKILL_LABELS[id],t,3,1.7)
    }
    const twistNote=mc.twist==='Elimination Lap'?'Last 3 out in '+Math.ceil(mc.nextCut-mc.twistTime)+'s':
      mc.twist==='Takedown Derby'?'KO Derby · '+Math.ceil(35-mc.twistTime)+'s':
      mc.twist==='Drag Shootout'?'Final lap · Gates stay open':''
    const rival=mc.bounty>=0?w.cars[mc.bounty]:undefined
    const mission=rival?'Bounty · Wreck #'+rival.look.number:mc.event?mc.event+' · '+Math.ceil(mc.eventTime)+'s':
      !heat&&t>.7&&t<6?'★ '+SKILL_LABELS[id]:''
    const headline=boss&&!boss.mc.eliminated?'#'+boss.look.number+' '+boss.look.label+(boss.mc.fury?' · FURY':''):twistNote||(boss?.mc.eliminated?'Boss down!':mission)
    status.hidden=!headline
    put(statusText,headline)
    bar.parentElement!.hidden=!boss||boss.mc.eliminated
    if(boss)fill(bar,boss.mc.hull/boss.mc.maxHull)
    if(mc.twist!==twist){twist=mc.twist;call(twist,t,5,2)}
    if(mc.event!==event){event=mc.event;call(event,t,4,2)}
    const formCallout=forms.update(c,t,!m.aftertouch&&(t>=until||importance<3))
    banner.hidden=t>=until||!!m.aftertouch||formCallout
    if(c.incoming>0)lastWarning=t+.14
    else if(c.pulseFrom<0)lastWarning=0
    const warning=m.aftertouch?''
      :m.respawn?'Recovering…':lastWarning>t?'Pulse! Change lanes':c.onWall?'Steer left':c.onApron?'Steer right':''
    put(alert,warning)
    root.classList.toggle('dying',!!m.aftertouch)
    root.classList.toggle('burning',m.burning)
    put(draftText,c.charge?'Exit kick':c.draft===1?'Pull out!':'Draft')
    fill(draft,c.charge||c.draft)
    put(tank,'Boost '+m.cap+'×')
    fill(fuel,m.tank/m.cap)
    fuel.parentElement!.style.setProperty('--cap',String(m.cap))
    put(soul,m.soul?'✦ '+(DRIVERS.find(d=>d.id===m.soul)?.soul??m.soul.replaceAll('-',' ')):'')
    let radar=''
    if(m.loadout.ranks['crypt-sense']&&m.parts<3){
      let near=300
      for(const p of mc.pickups) if(p.kind==='crypt'){
        const d=w.track.wrap(p.s-c.s)
        if(d<near){near=d;radar=' · '+Math.round(d)+'m '+(p.x>c.x?'→':'←')}
      }
    }
    put(parts,m.parts===3?LEGENDS.find(l=>l.id===m.legend)?.name??'Legend':(m.parts||radar?'Crypt '+m.parts+'/3'+radar:''))
    const enemy=w.cars[m.nemesis]
    put(foe,enemy&&!enemy.mc.eliminated?'☠ #'+enemy.look.number+(w.track.wrap(enemy.s-c.s)<w.track.length/2?' ↑':' ↓'):'')
    updateButtons(r)
  }
  function updateButtons(r:Race){
    const w=r.world,c=w.cars[r.playerId],m=c.mc
    const active=m.queue[0]||''
    const action=ITEM_MODES[active]
    const locked=active==='pulse'||active==='hook'
    const front=itemTarget(w,c,active,false),rear=itemTarget(w,c,active,true)
    if(lastItem!==active){
      lastItem=active
      const data=ITEMS.find(i=>i.id===active)
      item.style.setProperty('--button',data?.color??'#bba5ff')
      emblem.innerHTML=itemGlyph(active)
      put(item.querySelector('strong')!,data?.name??'Pocket')
      alt.hidden=!action?.alt
      put(alt.firstElementChild as HTMLElement,action?.alt??'')
      alt.style.setProperty('--button',data?.color??'#dacbf0')
      reticle.style.color=data?.color??''
    }
    item.classList.toggle('ready',!!active&&(!locked||!!front))
    const fire=locked?(front?'↑ #'+front.look.number:active==='pulse'?'↑ Align 6–40m':'↑ Within 38m')
      :active==='bomb'&&m.brakeTime?'DROP MINE':action?.primary
    if(active)put(pocketHint,(phone?'':'E · ')+fire)
    if(!alt.hidden){
      alt.classList.toggle('ready',!locked||!!rear)
      const hint=locked?(rear?'↓ #'+rear.look.number:active==='pulse'?'↓ Align 6–40m':'↓ Within 24m'):'Alt fire'
      put(alt.lastElementChild as HTMLElement,(phone?'':'X · ')+hint)
    }
    for(const b of shunts){
      b.classList.toggle('cooling',m.shuntCooldown>0)
      put(b.lastElementChild as HTMLElement,m.shuntCooldown>0?Math.ceil(m.shuntCooldown*10)/10+' s':'Ready')
    }
    const ready=m.tank>=.25
    boost.classList.toggle('ready',ready)
    put(boost.lastElementChild as HTMLElement,m.burning?'Ignited':Math.floor(m.tank*100)+'%')
    const next=m.queue[1]||''
    if(lastReserve!==next){
      lastReserve=next
      swap.hidden=!next
      reserve.innerHTML=itemGlyph(next)
      swap.style.setProperty('--button',ITEMS.find(i=>i.id===next)?.color??'')
      put(swap.querySelector('strong')!,next)
      put(swap.lastElementChild as HTMLElement,phone?'Swap':'Swap · R')
    }
  }
  return {update,aim,feedback,call,show(){tower.reset();powers.reset();forms.reset();reticle.hidden=true;earned=false;until=lastWarning=importance=0;event=twist='';lastReserve=lastItem='-';root.hidden=false},hide(){powers.reset();root.hidden=true}}
}
