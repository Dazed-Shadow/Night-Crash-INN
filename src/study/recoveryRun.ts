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

export function createPractice(){
  let armed=false,end=0,hit='',result='',slow=true
  let pass=0,fastFirst=false,finished=false,feedback=''
  const speeds:number[]=[]
  return {
    get slow(){return slow},
    get pass(){return pass},
    begin(r:Race){
      armed=false;end=0;hit='';result='';finished=false
      if(pass){
        setupSpeedPass(r,(pass===1)===fastFirst)
        speeds[pass-1]=Math.round(r.world.cars[r.playerId].v*2.23694)
      }else setupApproach(r)
    },
    before(r:Race){
      if(pass)return false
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
        <label><input type="checkbox" ${settings.reducedMotion?'checked':''}> Steady camera</label>
      </section>`
      root.querySelector('input')!.onchange=e=>{
        settings.reducedMotion=(e.target as HTMLInputElement).checked
        document.body.classList.toggle('reduce',settings.reducedMotion)
      }
      root.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{
        feedback=''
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
