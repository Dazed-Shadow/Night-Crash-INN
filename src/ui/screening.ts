import { icon } from './art.ts'
import { makeShort } from './short.ts'
import { makeGarage, makeNightDesk } from './hauntShorts.ts'
import type { Feature } from './doubleFeature.ts'
import './screening.css'

type Cue=(pitch:number)=>void

export function inspectTicket(host:HTMLElement,kept:boolean,note:Cue){
  const view=document.createElement('dialog')
  view.className='stub-view'
  view.setAttribute('aria-label','1988 cinema ticket')
  view.innerHTML=`<button data-turn aria-label="Turn ticket over">
    <span class="stub-face"><span class="stub-year">1988</span><span class="stub-body">
      <small>★ &nbsp; Night Crash Inn &nbsp; ★</small><b>Admit two</b><em>Row 1 &nbsp; / &nbsp; Seats 12 + 13</em>
    </span><span class="stub-code">№ 0013</span></span>
    <span class="stub-face reverse" aria-hidden="true"><span class="stub-body">
      <small>On the back</small><em>One seat for you.<br>One for me.</em>
      <strong>${kept?'The Naked Gun · 1988':'Keep the reel to see what’s playing.'}</strong>
    </span></span>
  </button>
  <div><button data-flip>${icon('swap')} Turn over</button><button data-return>Back</button></div>`
  const card=view.querySelector<HTMLButtonElement>('[data-turn]')!
  const flip=()=>{
    const back=card.classList.toggle('turned')
    card.children[0].setAttribute('aria-hidden',String(back))
    card.children[1].setAttribute('aria-hidden',String(!back))
    note(back?440:330)
  }
  card.onclick=flip
  view.querySelector<HTMLButtonElement>('[data-flip]')!.onclick=flip
  view.querySelector<HTMLButtonElement>('[data-return]')!.onclick=()=>view.close()
  view.onclick=e=>{if(e.target===view)view.close()}
  view.onclose=()=>view.remove()
  host.append(view)
  view.showModal()
  note(294)
}

export const roomLights=`<div class="parlor-lights" aria-hidden="true"><div>
  <i class="rain"></i><i class="sconce"></i><i class="sconce right"></i>
  <i class="spool"></i><i class="spool smaller"></i><i class="lens"></i><i class="beam"></i>
</div></div>
<div class="film-dust" aria-hidden="true"></div>`

const films={
  brawl:{name:'The Last Slip',make:makeShort},
  circuit:{name:'Last One Out',make:makeGarage},
  grounds:{name:'Room for Two',make:makeNightDesk},
}
export function projector(room:HTMLElement,note:Cue,id:Feature){
  const film=films[id]
  const button=document.createElement('button')
  button.dataset.project=''
  button.setAttribute('aria-pressed','false')
  button.innerHTML=icon('play')+' Run projector'
  room.append(button)
  const wall=room.querySelector<HTMLElement>('.cinema-wall')!
  let screen:HTMLElement|undefined
  button.onclick=()=>{
    if(screen){
      screen.remove()
      screen=undefined
      room.classList.remove('projecting','rolling')
      wall.hidden=false
      button.innerHTML=icon('play')+' Run projector'
      button.setAttribute('aria-pressed','false')
      note(196)
      return
    }
    wall.hidden=true
    room.classList.add('projecting')
    button.textContent='End show'
    button.setAttribute('aria-pressed','true')
    screen=document.createElement('section')
    screen.className='movie'
    screen.setAttribute('aria-label',film.name+' · Silent short')
    screen.innerHTML=`<div class="short"></div>
      <div class="movie-controls"><button data-play></button>
      <input aria-label="Film position in seconds" type="range" min="0" max="8" step=".05" value="0"></div>`
    room.append(screen)
    const render=film.make(screen.querySelector<HTMLElement>('.short')!)
    const play=screen.querySelector('button')!
    const seek=screen.querySelector('input')!
    const still=document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches
    let running=false,at=still?2:0,previous=0,frame=0
    const draw=()=>{seek.value=String(at);render(at)}
    const tick=(now:number)=>{
      if(!play.isConnected||!running)return
      // The film runs at 24 fps even on a high refresh display.
      const frames=Math.floor((now-previous)*24/1000)
      if(!previous||document.hidden)previous=now
      else if(frames>0){
        at=(at+Math.min(3,frames)/24)%8
        previous+=frames*1000/24
        draw()
      }
      frame=requestAnimationFrame(tick)
    }
    function run(on:boolean){
      cancelAnimationFrame(frame)
      running=on
      previous=0
      play.innerHTML=on?icon('pause')+' Pause':icon('play')+' Play'
      room.classList.toggle('rolling',on)
      if(on)frame=requestAnimationFrame(tick)
    }
    play.onclick=()=>run(!running)
    seek.oninput=()=>{run(false);at=Number(seek.value);draw()}
    draw()
    run(!still)
    note(262)
  }
}
