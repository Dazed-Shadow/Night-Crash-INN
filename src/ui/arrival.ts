import slip from './posters/slip.webp'
import circuit from './posters/circuit.webp'
import inn from './posters/inn.webp'
import { icon } from './art.ts'
import './arrival.css'
import { familyPrint, inspectPrint, features, type Feature } from './doubleFeature.ts'
import type { Grounds } from '../meta/grounds.ts'

const posters={
  brawl:{art:slip,alt:'The Last Slip. Pit Grim skids on a banana peel with the checkered flag in hand.',
    actor:'Pit Grim',line:'I said to peel out.'},
  circuit:{art:circuit,alt:'Cursed Circuit. Carrie Clutch raises the key to room 13 above a pack of ghost cars.',
    actor:'Carrie Clutch',line:'Five heats and they still want a deposit.'},
  grounds:{art:inn,alt:'Night Inn. Jack O’Apex rings the desk bell and a ghost car races out.',
    actor:'Jack O’Apex',line:'Checkout’s at dawn. Good luck.'},
}
export type { Feature } from './doubleFeature.ts'
const duration=3000

// Only the arrival clock runs here. The race and its countdown start on exit.
export function showArrival(destination:string,mode:string,feature:Feature,state:Grounds){
  const panel=document.createElement('section')
  panel.className='arrival'
  panel.dataset.feature=feature
  panel.setAttribute('aria-label','Now showing')
  const poster=posters[feature]
  panel.innerHTML=`<div class="feature-print"><img alt=""></div>
    <div class="feature-info">
      <header><span>Night Crash Inn</span>Drive-in</header>
      <h1></h1>
      <h2></h2>
      <blockquote>“${poster.line}”<cite>${poster.actor}</cite></blockquote>
      <footer>
        <div class="feature-meter" aria-hidden="true"><i></i></div>
        <div class="feature-buttons">
          <button data-hold aria-pressed="false">Hold poster</button>
          <button data-continue>Continue ${icon('next')}</button>
        </div>
      </footer>
    </div>`
  const image=panel.querySelector('img')!
  image.src=poster.art
  image.alt=poster.alt
  panel.querySelector('h1')!.textContent=mode
  panel.querySelector('h2')!.textContent=destination
  const film=features[feature]
  const paired=familyPrint&&state[film.flag]
  if(paired&&feature==='circuit'){
    const [title,heat]=mode.split(' · ')
    panel.querySelector('h1')!.textContent=title
    panel.querySelector('h2')!.textContent=(heat?heat+' · ':'')+destination
  }
  let second:HTMLImageElement|undefined
  if(paired){
    panel.classList.add('paired')
    const print=panel.querySelector('.feature-print')!
    const main=document.createElement('button')
    main.dataset.gamePrint=''
    if(feature==='brawl')main.dataset.slip=''
    main.setAttribute('aria-label','Inspect '+film.game)
    main.append(image)
    print.append(main)
    panel.querySelector('header')!.innerHTML='<span>Tonight’s</span> Double Feature'
    const guest=document.createElement('button')
    guest.className='feature-guest'
    guest.setAttribute('aria-label','Inspect '+film.title)
    guest.innerHTML=`<img alt="${film.title}"><span>Dad’s pick &nbsp; · &nbsp; ${film.year}</span>`
    second=guest.querySelector('img')!
    second.src=film.print!
    panel.append(guest)
    const inspect=(which:0|1)=>{
      if(!held)hold.click()
      inspectPrint(panel,which,feature)
    }
    main.onclick=()=>inspect(1)
    guest.onclick=()=>inspect(0)
  }
  const hold=panel.querySelector<HTMLButtonElement>('[data-hold]')!
  const next=panel.querySelector<HTMLButtonElement>('[data-continue]')!
  const meter=panel.querySelector('i')!
  const steady=document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches
  let held=false,skip=false,start=0,elapsed=0
  const proceed=()=>{if(!panel.querySelector('dialog[open]'))skip=true}
  hold.onclick=()=>{
    held=!held
    panel.classList.toggle('holding',held)
    hold.setAttribute('aria-pressed',String(held))
    hold.textContent=held?'Resume timer':paired?'Hold posters':'Hold poster'
    if(paired)panel.querySelector('blockquote')!.innerHTML=held
      ?'Pick a poster to compare.<cite>Dad’s Double Feature</cite>'
      :`“${poster.line}”<cite>${poster.actor}</cite>`
    start=0
  }
  if(paired)hold.textContent='Hold posters'
  next.onclick=proceed
  const key=(e:KeyboardEvent)=>{
    if(panel.querySelector('dialog[open]'))return
    if(!e.repeat&&(e.key==='Escape'||(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)))){
      e.preventDefault()
      proceed()
    }
  }
  window.addEventListener('keydown',key)
  document.body.append(panel)
  return {proceed,update(now:number){
    // Wait for the local poster before timing it. Continue works immediately.
    if(!skip){
      if(held||!image.complete||(second&&!second.complete))return false
      if(start)elapsed+=now-start
      start=now
      const t=Math.min(1,elapsed/duration)
      if(second&&t>=.5)panel.classList.add('second-print')
      if(!steady)meter.style.transform='scaleX('+t+')'
      if(t<1)return false
    }
    panel.inert=true
    panel.classList.add('arr-leave')
    window.removeEventListener('keydown',key)
    if(steady)panel.remove()
    else window.setTimeout(()=>panel.remove(),240)
    return true
  }}
}
