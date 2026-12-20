import type { CarState, SimEvent } from '../sim/types.ts'

const cues:Partial<Record<SimEvent['kind'],string>>={
  kick:'Turn boost',clean:'Clean pass',hit:'Pulse hit',dodge:'Dodged',block:'Blocked',
  guard:'Guard armed',pulse:'Pulse sent',surge:'Surge',pickup:'Crew pickup',slingshot:'Slingshot',
}
export function createSignals(root:HTMLElement,touch:HTMLElement,mobile:boolean){
  const banner=document.createElement('aside')
  banner.className='signal'
  banner.setAttribute('role','status')
  root.append(banner)
  const item=touch.querySelector<HTMLButtonElement>('[data-zone=item]')!
  const brake=touch.querySelector<HTMLButtonElement>('[data-zone=brake]')!
  let message='',until=0, goalUntil=0
  const label=(btn:HTMLButtonElement,name:string,key:string)=>{
    if(btn.dataset.label===name)return
    btn.dataset.label=name
    btn.textContent=name
    if(!mobile){
      const keycap=document.createElement('small')
      keycap.textContent=key
      btn.append(keycap)
    }
  }
  const clear=()=>{
    message='';until=0;goalUntil=0
    banner.textContent=''
    root.classList.remove('boosting','targeted')
    brake.style.setProperty('--charge','0%')
    label(brake,'Brake','Space')
    label(item,'Surge','E')
  }
  return {
    reset(){clear();touch.hidden=false},
    hide(){clear();touch.hidden=true},
    event(kind:SimEvent['kind'],time:number){
      const cue=cues[kind]
      if(cue){message=cue;until=time+1.1}
    },
    miss(time:number){message='Line up behind a rival';until=time+1.2},
    goal(time:number){goalUntil=time+1.6},
    update(car:CarState,time:number,gate:number){
      const charging=car.charge>0, ready=car.chargeTime>=.35-1e-6
      const cue=car.incoming>0?'Pulse • Dodge or guard':charging?
        (car.charge===1?'Full • Release!':ready?'Release for boost':'Charging…'):
        time<goalUntil?'★ City goal complete':time<until?message:!car.item && gate<140?'Outer gate  →  '+Math.ceil(gate/10)*10+' m':
        car.guard>0?'Guard active':car.draft>=1?'Pull out to pass':''
      if(banner.textContent!==cue)banner.textContent=cue
      root.classList.toggle('boosting',car.boost>0||car.slingshot>0)
      root.classList.toggle('targeted',car.incoming>0)
      const fill=Math.round(car.charge*100)+'%'
      if(brake.style.getPropertyValue('--charge')!==fill)brake.style.setProperty('--charge',fill)
      label(brake,ready?'Release':'Brake','Space')
      label(item,car.item??'Empty','E')
    }
  }
}
