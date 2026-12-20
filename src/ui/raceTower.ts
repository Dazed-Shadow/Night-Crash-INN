import type { Race } from '../race/race.ts'
import { ITEMS } from '../data/items.ts'
import { drawPortrait } from './portrait.ts'

// The timing tower and the action buttons share the same ten silhouettes.
const paths:Record<string,string>={
  nitro:'M3 3l10 9L3 21V15L7 12 3 9ZM12 3l10 9-10 9V15L16 12 12 9Z',
  shield:'M12 1l10 4v6q-1 7-10 12Q3 18 2 11V5ZM12 5v14q6-4 6-9V8Z',
  pulse:'M1 9h6l4-9 3 16 2-7h7v4h-5l-5 11-3-15-1 4H1Z',
  oil:'M12 1C10 6 4 10 4 15a8 8 0 1 0 16 0c0-5-6-9-8-14M7 14h2q0 3 3 3v3q-5 0-5-6',
  bomb:'M14 6l3-3 4 4-4 3A8.5 8.5 0 1 1 14 6M6 14h6l-4-4ZM18 1l4 1 2 4-4-2Z',
  hook:'M12 1a4 4 0 1 1-.1 0M12 3a2 2 0 1 0 .1 0M10 8h4v10q4 0 4-3l-2-1 6-5q2 12-10 14Q0 21 2 9l6 5-2 1q0 3 4 3Z',
  magnet:'M2 2h7v5H2zm13 0h7v5h-7zM2 9h7v4a3 3 0 0 0 6 0V9h7v4a10 10 0 0 1-20 0Z',
  spikes:'M0 20l4-12 3 9 5-15 5 15 3-9 4 12Z',
  scythe:'M2 4Q20-1 23 18 18 9 10 9L7 23H3L6 8 2 8Z',
  thunder:'M11 1h10l-7 8h7L5 24l5-11H3Z',
}
const graphics=new Map(ITEMS.map(i=>[i.id,`<svg aria-hidden="true" viewBox="0 0 24 24" style="color:${i.color}"><path fill-rule="evenodd" fill="currentColor" d="${paths[i.id]}"/></svg>`]))
export const itemGlyph=(id:string)=>graphics.get(id)??''

export function createTower(root:HTMLElement){
  const board=root.querySelector<HTMLElement>('.tower')!
  const toggle=root.querySelector<HTMLButtonElement>('.hud-left')!
  const portrait=root.querySelector<HTMLCanvasElement>('.driver-loop canvas')!
  const plate=root.querySelector<HTMLElement>('.driver-loop b')!
  const status=root.querySelector<HTMLElement>('.driver-loop small')!
  const rows=Array.from({length:16},()=>{
    const row=document.createElement('li')
    row.innerHTML='<i></i><b></b><span></span><em></em>'
    board.append(row)
    const [place,no,name,power]=Array.from(row.children) as HTMLElement[]
    return {row,place,no,name,power,last:'',id:-1}
  })
  let expanded=false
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
        const short=full.length>11?full[0]+'. '+full.split(' ').at(-1):full
        put(row.name,self?'YOU':innerWidth<1150&&!expanded?short:full)
        row.name.title=full
        row.no.style.setProperty('--paint',car.look.primary)
        row.row.classList.toggle('player',self)
      }
      row.row.classList.toggle('boss',live.boss)
      row.row.classList.toggle('gap',i===1&&start>1)
      row.row.classList.toggle('out',live.eliminated)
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
  return {update,reset(){
    expand(false)
    reactUntil=0
    for(const row of rows)row.id=-1
  },react(now:number,win:boolean){
    winning=win
    reactUntil=now+(win?1.65:.6)
  }}
}
