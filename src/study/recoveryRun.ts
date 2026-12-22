import { FORMS, FORM_COST, type FormChoice } from '../data/forms.ts'
import type { InputState } from '../sim/types.ts'
import type { Race } from '../race/race.ts'
import { wreck } from '../sim/takedown.ts'
import { refreshStats } from '../sim/modulators.ts'
import type { Settings } from '../core/storage.ts'

// The dedicated offline practice file has a disposable profile. Use a
// reproducible approach, then hand steering to the player at impact.
export function setupApproach(r:Race) {
  const w=r.world
  r.phase='green'
  r.countdown=0
  w.mc.pickups.length=0
  for(const c of w.cars){
    const lane=c.id===0?-4:c.id===1?4:0
    c.s=c.id===r.playerId?130:c.id<2?74:450+c.id*16
    c.x=lane
    c.lap=0
    c.v=c.id===r.playerId?54:78
    c.mc.queue=[]
    const ai=w.ai[c.id]
    ai.nextChange=ai.attackAt=ai.useAt=20
    ai.target=lane
  }
}

export function cueWreck(r:Race){
  const w=r.world,c=w.cars[r.playerId]
  for(const o of w.cars.slice(0,2)){
    o.s=c.s-19
    o.x=w.ai[o.id].target
    o.v=83
    o.vx=o.yaw=o.steering=0
  }
  wreck(w,c,undefined,'PRACTICE')
}

// Both blind passes run the real car, at its own speed limit, over the same
// approach. The driver script and the stock chassis are identical.
export function setupSpeedPass(r:Race,fast:boolean){
  setupApproach(r)
  const w=r.world,c=w.cars[r.playerId]
  for(const o of w.cars)if(o!==c)o.s=1380+o.id*22
  c.s=410
  c.mc.patches[0]=fast?12:0
  refreshStats(c,w.track)
  c.v=c.mc.stats!.topSpeed
}

export function passSteer(seconds:number){
  return seconds<1.1?0:seconds<1.85?.38:seconds<2.6?-.38:0
}

const choices=FORMS.flatMap(def=>[false,true].map(variant=>({def,variant})))
const nameOf=({def,variant}:FormChoice)=>(variant?def.alt:def).name

// A repeatable side-by-side approach or a paired transformation on the bank.
// Seed the recipe only in practice. Both shifts still run through tickForm.
export function setupBristol(r:Race,choice?:FormChoice,rub=false){
  setupApproach(r)
  const w=r.world
  for(const c of w.cars){
    const mine=c.id===r.playerId, next=c.id===0
    const alongside=next||(!choice&&c.id===1)
    c.v=45
    c.s=mine||alongside?(choice?(mine?312:320):54):840+c.id*24
    // With a digital key, a full lane of run-up can produce a KO before
    // pressure builds. Start the rub drill just shy of touching instead.
    const gap=rub&&alongside?(c.mc.stats!.width+w.cars[r.playerId].mc.stats!.width)/2+.2:3.35
    c.x=w.ai[c.id].target=mine?0:next?-gap:gap
    c.mc.form.visits=[0,0,0,0]
    if(choice&&(mine||next)){
      const {def,variant}=choice,[a,b]=def.pair,m=c.mc
      m.patches.fill(0)
      m.patches[a]=variant?2:1
      m.patches[b]=1
      m.loadout.cupClears=def.cup
      m.form.chips=[a,b,a,b]
      m.form.bank=FORM_COST
      // A ready CPU shows its shift first, even for conditional forms.
      if(next)m.form.wait=3.3
      refreshStats(c,w.track)
    }
  }
}

export function createPractice(){
  let armed=false,end=0,hit='',result='',slow=true
  let pass=0,fastFirst=false,finished=false,feedback=''
  const speeds:number[]=[]
  let bristol=false,rub=false,pressed=0,choice:FormChoice|undefined,selected=0
  return {
    get slow(){return slow},
    get bristol(){return bristol},
    get trial(){return choice?'shift':rub?'rub':'contact'},
    input(r:Race,i:InputState):InputState{
      if(bristol)return choice?{steer:0,brake:false,throttle:1,transform:r.world.time>=2.48}:i
      return {steer:this.steer(r,i.steer),brake:false,throttle:1}
    },
    get pass(){return pass},
    begin(r:Race){
      armed=false;end=0;hit='';result='';finished=false
      pressed=0
      if(bristol)setupBristol(r,choice,rub)
      else if(pass){
        setupSpeedPass(r,(pass===1)===fastFirst)
        speeds[pass-1]=Math.round(r.world.cars[r.playerId].v*2.23694)
      }else setupApproach(r)
    },
    before(r:Race){
      if(pass||bristol)return false
      if(!armed&&r.world.time>=1.65){
        cueWreck(r)
        armed=true
        return true
      }
      return false
    },
    steer(r:Race,input:number){return pass?passSteer(r.world.time):armed?input:0},
    done(r:Race){
      const w=r.world,c=w.cars[r.playerId]
      if(bristol){
        if(choice)return w.time>=5.1
        if(rub){
          if(c.doorLoad)pressed+=w.dt
          if(w.time<6)return false
          result=pressed?'Rub · '+pressed.toFixed(1)+' s':'No pressure'
          return true
        }
        if(!result)for(const e of w.events)if(e.a===c.id){
          if(e.kind==='shunt'&&e.b!==undefined)result='Hit #'+String(w.cars[e.b].look.number).padStart(2,'0')
          if(e.text==='SHUNT MISSED')result='Missed'
          if(e.text==='SHUNT · RAIL')result='Hit the rail'
        }
        return w.time>=6
      }
      if(pass){
        finished=w.time>=5.5
        return finished
      }
      if(!armed||c.mc.aftertouch)return false
      if(!end){
        for(const e of w.events)if(e.kind==='takedown'&&e.a===c.id&&e.b!==undefined){
          hit='#'+String(w.cars[e.b].look.number).padStart(2,'0')
        }
        result=hit?'Caught '+hit:'Missed both'
        end=w.time+.65
      }
      return w.time>=end
    },
    menu(root:HTMLElement,settings:Settings,start:()=>void){
      root.hidden=false
      root.className='practice-menu'
      if(bristol){
        root.innerHTML=`<section>
          <small>Practice &nbsp; / &nbsp; Bristol Blood Bowl</small>
          <h1>${result||'Bristol'}</h1>
          <p>Tap Shunt for a hit. In Door rub, hold left or right, then release.</p>
          <div class="shift-select"><button class="primary" data-contact>Shunt &nbsp; ›</button>
          <button data-rub>Door rub &nbsp; ›</button></div>
          <div>Watch a rival shift first, then your car.</div>
          <div class="shift-select"><select aria-label="Practice form">${choices.map((c,i)=>`<option value="${i}" ${selected===i?'selected':''}>${nameOf(c)}</option>`).join('')}</select>
          <button data-shift>Watch &nbsp; ›</button></div>
          <button data-back>‹ &nbsp; Back to Daytona</button>
        </section>`
        const drive=(close:boolean)=>{choice=undefined;rub=close;slow=true;start()}
        root.querySelector<HTMLButtonElement>('[data-contact]')!.onclick=()=>drive(false)
        root.querySelector<HTMLButtonElement>('[data-rub]')!.onclick=()=>drive(true)
        root.querySelector<HTMLButtonElement>('[data-shift]')!.onclick=()=>{
          selected=root.querySelector('select')!.selectedIndex
          choice=choices[selected];slow=false;start()
        }
        root.querySelector<HTMLButtonElement>('[data-back]')!.onclick=()=>{
          bristol=false;result=feedback='';this.menu(root,settings,start)
        }
        return
      }
      if(pass&&finished){
        const next=pass===1
        root.innerHTML=`<section>
          <small>Daytona &nbsp; / &nbsp; Blind speed test</small>
          <h1>${next?'Pass A':'Faster?'}</h1>
          <p>${next?'Next, watch the same car take the same line. Listen to the engine and watch the body settle into the turn.':'Which pass felt faster before you saw the numbers?'}</p>
          ${next?'<button class="primary" data-next>Run pass B &nbsp; ›</button>':'<button class="primary" data-pick="1">Pass A</button><button data-pick="2">Pass B</button><button data-pick="0">Couldn’t tell</button>'}
        </section>`
        if(next)root.querySelector<HTMLButtonElement>('[data-next]')!.onclick=()=>{pass=2;start()}
        else root.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b=>b.onclick=()=>{
          const correct=fastFirst?1:2
          result=b.dataset.pick==='0'?'The reveal':Number(b.dataset.pick)===correct?'You got it':'Close call'
          feedback='Pass '+(fastFirst?'A':'B')+' was faster. Starting speeds were A · '+speeds[0]+' mph and B · '+speeds[1]+' mph.'
          pass=0
          this.menu(root,settings,start)
        })
        return
      }
      pass=0
      root.innerHTML=`<section>
        <small>Night Crash Inn &nbsp; / &nbsp; Daytona</small>
        <h1>${result||'Aftertouch'}</h1>
        <p>${feedback||(result?(slow?'Slow motion':'Real time')+' · Try the other lane, or let both cars pass.':'Two cars close from behind. When you spin, hold left or right to steer your wreck into one.')}</p>
        <div>← &nbsp; A &nbsp; / &nbsp; D &nbsp; → &nbsp; · &nbsp; or hold a side of the road</div>
        <button class="primary" data-drill="slow">${result?'Retry':'Start'} Aftertouch &nbsp; ›</button>
        <button data-drill="real">Compare at real speed</button>
        <button data-drill="speed">Blind speed test · Two passes</button>
        <button data-drill="bristol">Bristol · Shunts &amp; forms</button>
        <label><input type="checkbox" ${settings.reducedMotion?'checked':''}> Steady camera</label>
      </section>`
      root.querySelector('input')!.onchange=e=>{
        settings.reducedMotion=(e.target as HTMLInputElement).checked
        document.body.classList.toggle('reduce',settings.reducedMotion)
      }
      root.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
        feedback=''
        if(b.dataset.drill==='bristol'){
          bristol=true;result='';this.menu(root,settings,start);return
        }
        if(b.dataset.drill==='speed'){
          pass=1
          fastFirst=Math.random()<.5
        }
        slow=b.dataset.drill==='slow'
        start()
      })
    }
  }
}
