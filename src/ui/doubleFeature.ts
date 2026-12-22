import slip from './posters/slip.webp'
import reel from './posters/reel.webp'
import parlor from './posters/parlor.webp'
import { icon } from './art.ts'
import './doubleFeature.css'

// No private image or family text belongs in the save. The optional print
// travels only with the local, full study, including when it runs offline.
export const familyPrint=import.meta.env.NCI_REVIEW
  ? document.querySelector<HTMLMetaElement>('meta[name="inn-first-reel"]')?.content
  : undefined

const film='The Naked Gun'
const details=[
  {art:familyPrint, label:'The movie · 1988', title:film, alt:'The original stadium poster with a blimp in the evening sky.',
    line:'A ballpark, a blimp and a detective on duty. Tonight the best seats in the house are ours.'},
  {art:slip, label:'Night Crash Inn · Midnight Brawl', title:'The Last Slip', alt:'Pit Grim skates into the last turn on a banana peel.',
    line:'The banana peel made it out of the theater and onto the banking. Pit Grim never saw it coming.'},
]

export function inspectPrint(host:HTMLElement,which:0|1){
  if(!familyPrint||host.querySelector('.reel-view'))return
  const viewer=document.createElement('dialog')
  viewer.className='reel-view'
  viewer.setAttribute('aria-label','Dad’s Double Feature')
  viewer.innerHTML=`<img><div aria-live="polite"><small></small><h2></h2><p></p>
    <button data-swap></button><button data-done>Back</button></div>`
  const img=viewer.querySelector('img')!
  const swap=viewer.querySelector('button')!
  function show(){
    const item=details[which]
    img.src=item.art!
    img.alt=item.alt
    viewer.querySelector('small')!.textContent=item.label
    viewer.querySelector('h2')!.textContent=item.title
    viewer.querySelector('p')!.textContent=item.line
    swap.textContent='See '+details[1-which].title
  }
  show()
  swap.onclick=()=>{which=which===0?1:0;show()}
  viewer.querySelector<HTMLButtonElement>('[data-done]')!.onclick=()=>viewer.close()
  viewer.onclose=()=>viewer.remove()
  host.append(viewer)
  viewer.showModal()
}

type Screening={
  collected:boolean
  collect:()=>void
  leave:()=>void
  lobby:()=>void
}

export function showReel(panel:HTMLElement,room:boolean,h:Screening){
  if(!familyPrint)return
  const button=(key:string)=>panel.querySelector<HTMLButtonElement>('[data-'+key+']')!
  const back=`<button class="reel-back" data-leave>${icon('back')} Grounds</button>`
  function mount(html:string,label:string){
    panel.setAttribute('aria-label',label)
    panel.innerHTML=html
    button('leave').onclick=h.leave
    panel.scrollTop=0
  }
  function cinema(){
    mount(`<div class="reel-scene cinema">
      ${back}
      <button class="reel-side" data-memory>Memento</button>
      <div class="cinema-wall">
        <div class="cinema-sign">Dad’s Double Feature</div>
        <button data-frame aria-label="Inspect The Naked Gun and The Last Slip">
          <img alt="The Naked Gun, 1988">
          <span>View both posters</span>
        </button>
      </div>
      <button class="cinema-exit" data-lobby-exit>Race lobby ${icon('next')}</button>
    </div>`,'Night Inn cinema')
    panel.querySelector<HTMLElement>('.cinema')!.style.backgroundImage='url('+parlor+')'
    panel.querySelector('img')!.src=familyPrint!
    button('memory').onclick=()=>memento(false)
    button('frame').onclick=()=>inspectPrint(panel,0)
    button('lobby-exit').onclick=h.lobby
    button('frame').focus({preventScroll:true})
  }
  function memento(fresh:boolean){
    mount(`<div class="reel-scene memento">
      ${back}
      <img class="reel-art" alt="A dusty film tin, a banana peel, a reel and a torn 1988 ticket.">
      <div class="reel-story">
        <div class="reel-tag">The Crypt <b>★</b> Bone Orchard</div>
        <small>${fresh?'Memento unlocked':h.collected?'Memento 01':'Lost property'} &nbsp; / &nbsp; 1988</small>
        <h2>${h.collected?film:'A dusty film tin'}</h2>
        <blockquote>${h.collected?'Dad, I saved you a seat.':'Somewhere under the grandstand, a projector clicks to life.'}</blockquote>
        <p>${h.collected?'Now playing with <em>The Last Slip</em> before Midnight Brawl.':'A torn ticket. A reel of film. And a banana peel that looks suspiciously fresh.'}</p>
        <button data-reel-next>${h.collected?'Visit Inn cinema':'Keep the reel'} ${icon('next')}</button>
      </div>
    </div>`,h.collected?'The Naked Gun memento':'The Crypt')
    panel.querySelector('img')!.src=reel
    button('reel-next').onclick=()=>{
      if(h.collected){cinema();return}
      h.collected=true
      h.collect()
      memento(true)
    }
    button('reel-next').focus({preventScroll:true})
  }
  if(room&&h.collected)cinema()
  else memento(false)
}
