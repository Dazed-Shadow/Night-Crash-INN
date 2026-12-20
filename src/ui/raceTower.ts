import type { Race } from '../race/race.ts'
import { ITEMS } from '../data/items.ts'
import { drawPortrait } from './portrait.ts'

import { colors, itemGlyph } from '../render/powerArt.ts'
import type { PowerCue } from '../sim/types.ts'
export { itemGlyph } from '../render/powerArt.ts'

export function createTower(root:HTMLElement){
  const board=root.querySelector<HTMLElement>('.tower')!
  const toggle=root.querySelector<HTMLButtonElement>('.hud-left')!
  const portrait=root.querySelector<HTMLCanvasElement>('.driver-loop canvas')!
  const plate=root.querySelector<HTMLElement>('.driver-loop b')!
  const status=root.querySelector<HTMLElement>('.driver-loop small')!
  const rows=Array.from({length:16},()=>{
    const row=document.createElement('li')
    row.innerHTML='<i></i><b></b><span></span><small></small><em></em>'
    board.append(row)
    const [place,no,name,form,power]=Array.from(row.children) as HTMLElement[]
    return {row,place,no,name,form,power,last:'',id:-1,driver:'',code:''}
  })
  let expanded=false
  const flashes = new Map<number, { until: number; color: string; phase: string }>()
  function power(id:number, cue:PowerCue, now:number){
    if(cue.phase==='pull'||cue.phase==='detonate')return
    flashes.set(id,{until:now+.65,color:colors[cue.phase==='block'?'shield':cue.id],phase:cue.phase})
  }
  let reactUntil=0,winning=false
  let count=5,start=0
  const put=(node:HTMLElement,text:string)=>{if(node.textContent!==text)node.textContent=text}
  function expand(full:boolean){
    expanded=full
    for(const row of rows)row.id=-1
    toggle.setAttribute('aria-expanded',String(full))
    board.classList.toggle('expanded',full)
  }
  toggle.onclick=()=>expand(!expanded)
  function update(r:Race,order:number[],position:number){
    const w=r.world, c=w.cars[r.playerId], m=c.mc
    const h=innerHeight
    count=expanded||h>=690?16:h>=540?9:h<365?4:5
    // Keep the race leader and the cars in the player's battle visible.
    start=Math.max(1,Math.min(order.length-count+1,position-1-Math.floor((count-1)/2)))
    for(let i=0;i<rows.length;i++){
      const row=rows[i]
      const hide=i>=count
      if(row.row.hidden!==hide)row.row.hidden=hide
      if(hide)continue
      const rank=i===0?0:start+i-1
      const car=w.cars[order[rank]], live=car.mc
      const self=car===c
      put(row.place,String(rank+1))
      if(row.id!==car.id){
        row.id=car.id
        put(row.no,String(car.look.number).padStart(2,'0'))
        const full=car.look.label
        const surname=full.split(' ').at(-1)!
        const short=full.length>11?full[0]+'. '+surname:full
        row.driver=self?'YOU':innerWidth<1150&&!expanded?short:full
        row.code=surname.slice(0,3)
        row.name.title=full
        row.no.style.setProperty('--paint',car.look.primary)
        row.row.classList.toggle('player',self)
      }
      row.row.classList.toggle('boss',live.boss)
      row.row.classList.toggle('gap',i===1&&start>1)
      row.row.classList.toggle('out',live.eliminated)
      const choice=live.form.active
      const form=choice?.variant?choice.def.alt:choice?.def
      const badge=!self&&!live.eliminated&&form?form.name:''
      put(row.name,badge&&innerWidth<1150?row.code:row.driver)
      if(row.form.textContent!==badge){
        row.form.textContent=badge
        if(form&&badge){
          row.form.style.setProperty('--form',form.color)
          row.form.title=badge+' · '+form.perk+' / '+form.penalty
        }
      }
      const flash=flashes.get(car.id)
      if(flash&&w.time<flash.until){
        row.row.dataset.power=flash.phase
        row.row.style.setProperty('--flash',flash.color)
      }else if(row.row.dataset.power)delete row.row.dataset.power
      const power=live.eliminated?'OUT':car.spin?'SPIN':live.queue[0]??''
      if(power!==row.last){
        row.last=power
        const item=ITEMS.find(x=>x.id===power)
        row.power.innerHTML=itemGlyph(power)
        if(!item)put(row.power,power||'–')
        row.power.title=item?.name??power
      }
    }
    const reduced=document.body.classList.contains('reduce')
    const mood=c.spin?'hit':w.time<reactUntil?winning?'win':'hit':m.burning||c.boost?'boost':'idle'
    const turn=Math.min(1,Math.max(-1,c.yaw*7+c.steering*5))
    if(c.look.studio)drawPortrait(portrait,c.look.studio,reduced?0:w.time,mood,reduced?0:turn)
    put(plate,'#'+String(c.look.number).padStart(2,'0'))
    const effect=c.guard?'Shield':m.magnet?'Magnet':m.scythe?'Scythe':m.phase?'Phase':''
    put(status,effect?effect+' '+(c.guard||m.magnet||m.scythe||m.phase).toFixed(1):'')
  }
  return {update,power,reset(){
    expand(false)
    flashes.clear()
    reactUntil=0
    for(const row of rows)row.id=-1
  },react(now:number,win:boolean){
    winning=win
    reactUntil=now+(win?1.65:.6)
  }}
}
