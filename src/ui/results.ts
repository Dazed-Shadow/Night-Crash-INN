import { SKILL_LABELS } from '../data/tracks.ts'
import type { Race } from '../race/race.ts'
import type { settle } from '../meta/run.ts'
import { icon } from './art.ts'

export function showResults(root:HTMLElement,r:Race,payout:ReturnType<typeof settle>,pit:boolean,stars:number,previousScore:number,home:()=>void,again:()=>void){
 const result=r.summary()
 const record=result.completed&&result.score>previousScore&&previousScore>0
 const twist=r.world.mc.twist
 root.hidden=false
 root.className='finish drawer'
 const circuit=r.world.cars[r.playerId].mc.loadout.mode==='circuit'
 const {form,patchCount}=r.world.cars[r.playerId].mc
 root.innerHTML=`<div class="finish-board">
 <div class="prize">
   <small>${r.world.track.def.name}${twist?' · '+twist:''}</small>
   <h2>${result.completed?'P'+result.position:'Out'}</h2>
   <strong>${payout.message}</strong>
   <div>${result.takedowns} takedowns · ${result.score.toLocaleString()} pts</div>
   <div>${patchCount} chips · ${form.uses?form.uses+' shifts · '+form.last:form.bank===4?'Transform ready · tap or T':form.bank+' / 4 to transform'}</div>
   <div class="star-goal"><b>${'★'.repeat(stars)+'☆'.repeat(3-stars)}</b> ${stars===3?'Track mastered':stars>=2?'Win to earn the final star':stars===0?'Finish to earn a star':SKILL_LABELS[r.world.track.def.id]}${!circuit&&record?' · New best!':''}</div>
   <div class="payout">${icon('scrap')} +${payout.scrap} &nbsp; ${icon('skull')} +${payout.screams}${payout.trophies?' &nbsp; '+icon('trophy')+' +'+payout.trophies:''}${payout.embers?' &nbsp; <span style="color:#ffac66">+'+payout.embers+' Ember'+(payout.embers===1?'':'s')+'</span>':''}</div>
   <div class="actions"><button class="btn" data-home>Menu</button><button class="btn primary" data-again>${pit?'Pit Road':circuit?'New run':'Race again'} ›</button></div>
 </div>
 <ol></ol></div>`
 const board=root.querySelector('ol')!
 for(const row of r.results()){
   const car=r.world.cars[row.id],el=document.createElement('li')
   el.className=row.id===r.playerId?'you':''
   el.innerHTML=`<b>${row.position}</b><em>#${String(car.look.number).padStart(2,'0')}</em><span></span><b>${car.mc.eliminated?'OUT':car.mc.takedowns+' KO'}</b>`
   el.querySelector('span')!.textContent=car.look.label
   board.append(el)
 }
 board.querySelector('.you')?.scrollIntoView({block:'nearest'})
 root.querySelector<HTMLButtonElement>('[data-home]')!.onclick=home
 root.querySelector<HTMLButtonElement>('[data-again]')!.onclick=again
 return ()=>{root.hidden=true;root.className='';root.replaceChildren()}
}
