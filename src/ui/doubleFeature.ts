import slip from './posters/slip.webp'
import circuit from './posters/circuit.webp'
import inn from './posters/inn.webp'
import reel from './posters/reel.webp'
import parlor from './posters/parlor.webp'
import type { Grounds } from '../meta/grounds.ts'
import { icon } from './art.ts'
import './doubleFeature.css'
import { inspectTicket, projector, roomLights } from './screening.ts'

// Media stays in the study. Only the three discoveries travel with a profile.
const studyArt=(id:string)=>document.querySelector<HTMLMetaElement>('meta[name="inn-'+id+'"]')?.content
export const familyPrint=import.meta.env.NCI_REVIEW?studyArt('first-reel'):undefined

export const features={
  brawl:{
    flag:'firstReel',title:'The Naked Gun',year:1988,print:familyPrint,
    printAlt:'The original stadium poster with a blimp in the evening sky.',
    caption:'A ballpark, a blimp and a detective on duty. Tonight the best seats in the house are ours.',
    game:'The Last Slip',gameArt:slip,route:'Midnight Brawl',gameAlt:'Pit Grim skates into the last turn on a banana peel.',
    story:'The banana peel made it out of the theater and onto the banking. Pit Grim never saw it coming.',
    item:'Film tin',art:import.meta.env.NCI_REVIEW?reel:'',alt:'A dusty film tin, a banana peel, a reel and a torn 1988 ticket.',
    find:'A dusty film tin',clue:'Somewhere under the grandstand, a projector clicks to life.',
    hint:'A torn ticket. A reel of film. And a banana peel that looks suspiciously fresh.',
    action:'Keep the reel',memory:'Dad, I saved you a seat.',
  },
  circuit:{
    flag:'ignitionKey',title:'Christine',year:1983,print:familyPrint&&studyArt('christine'),
    printAlt:'A scarlet No. 13 key over smoking tire marks and two headlights.',
    caption:'The garage is locked. The key is in your hand. So who just started the engine?',
    game:'Cursed Circuit',gameArt:circuit,route:'Cursed Circuit',gameAlt:'Carrie Clutch holds up a key as ghost cars close in.',
    story:'Carrie Clutch tried the key in every door at the Inn. Down on Pit Road, three engines answered.',
    item:'Ignition key',art:familyPrint&&studyArt('key'),alt:'A worn red ignition key stamped 13 on a wet tool tray.',
    find:'Ignition key',clue:'The last mechanic left hours ago.',
    hint:'Turn the key. Count the headlights in the empty garage.',
    action:'Keep the key',memory:'One more lap before we go home, Dad?',
  },
  grounds:{
    flag:'deskBell',title:'Psycho',year:1960,print:familyPrint&&studyArt('psycho'),
    printAlt:'A brass bell below the Inn, with a single light in an upstairs window.',
    caption:'A bell rings at the empty desk. Across the lot, somebody upstairs is still awake.',
    game:'Night Inn',gameArt:inn,route:'Night Inn',gameAlt:'Jack O’Apex rings a hotel desk bell as a ghost racer rushes out.',
    story:'Jack O’Apex asked for a late checkout. The clerk sent a getaway car.',
    item:'Desk bell',art:familyPrint&&studyArt('bell'),alt:'A brass bell and a room key on the night clerk’s register.',
    find:'The desk bell',clue:'The register is open to room 13.',
    hint:'Ring the bell. Watch the window across the parking lot.',
    action:'Keep the bell',memory:'I left the light on for you, Dad.',
  },
} as const
export type Feature=keyof typeof features
type Flag=typeof features[Feature]['flag']
const order:Feature[]=['brawl','circuit','grounds']
export const hasReel=(state:Grounds)=>order.some(id=>state[features[id].flag])

export function inspectPrint(host:HTMLElement,which:0|1,id:Feature){
  if(!familyPrint||host.querySelector('.reel-view'))return
  const f=features[id]
  const details=[
    {art:f.print,label:(id==='brawl'?'The movie':'Tribute print')+' · '+f.year,title:f.title,alt:f.printAlt,line:f.caption},
    {art:f.gameArt,label:'Night Crash Inn · '+f.route,title:f.game,alt:f.gameAlt,line:f.story},
  ]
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
  state:Grounds
  collect:(flag:Flag)=>void
  note:(pitch:number)=>void
  leave:()=>void
  lobby:()=>void
}

export function showReel(panel:HTMLElement,room:boolean,h:Screening){
  if(!familyPrint)return
  const kept=(id:Feature)=>h.state[features[id].flag]
  let selected:Feature=(room?order.find(kept):undefined)??'brawl'
  const button=(key:string)=>panel.querySelector<HTMLButtonElement>('[data-'+key+']')!
  const back=`<button class="reel-back" data-leave>${icon('back')} Grounds</button>`
  function mount(html:string,label:string){
    panel.setAttribute('aria-label',label)
    panel.innerHTML=html
    const scene=panel.querySelector<HTMLElement>('.reel-scene')!
    scene.dataset.reel=selected
    const nav=document.createElement('nav')
    nav.className='reel-rack'
    nav.setAttribute('aria-label','Crypt mementos')
    for(const [i,id] of order.entries()){
      const tab=document.createElement('button')
      const owned=kept(id)
      tab.dataset.pick=id
      tab.setAttribute('aria-current',String(selected===id))
      tab.setAttribute('aria-label',features[id].item+(owned?' · '+features[id].title:' · Find in the Crypt'))
      tab.innerHTML=`<b>${owned?'✓':'0'+(i+1)}</b>${features[id].item}`
      tab.onclick=()=>{
        selected=id
        if(kept(id))cinema()
        else memento()
      }
      nav.append(tab)
    }
    scene.append(nav)
    button('leave').onclick=h.leave
    panel.scrollTop=0
    return scene
  }
  function cinema(){
    const f=features[selected]
    const scene=mount(`<div class="reel-scene cinema">
      ${back}
      <button class="reel-side" data-memory>Memento</button>
      ${roomLights}
      <div class="cinema-wall">
        <div class="cinema-sign">Dad’s Double Feature</div>
        <button data-frame aria-label="Inspect ${f.title} and ${f.game}">
          <img alt="${f.title}, ${f.year}">
          <span>View both posters</span>
        </button>
      </div>
      <button class="cinema-exit" data-lobby-exit>Race lobby ${icon('next')}</button>
    </div>`,'Night Inn cinema · '+f.title)
    scene.style.backgroundImage='url('+parlor+')'
    panel.querySelector('img')!.src=f.print!
    projector(scene,h.note,selected)
    button('memory').onclick=()=>memento()
    button('frame').onclick=()=>inspectPrint(panel,0,selected)
    button('lobby-exit').onclick=h.lobby
    button('frame').focus({preventScroll:true})
  }
  function memento(fresh=false){
    const f=features[selected],owned=kept(selected),slot=order.indexOf(selected)+1
    const text=selected==='brawl'?'Now playing with <em>The Last Slip</em> before Midnight Brawl.':
      'Now playing with <em>'+f.game+'</em>. Visit the cinema for the short.'
    const effect=selected==='circuit'?'Turn key':'Ring bell'
    const scene=mount(`<div class="reel-scene memento">
      ${back}
      <div class="reel-art"><div class="tin">
        <img alt="${f.alt}">
        ${selected==='brawl'?'<button data-ticket aria-label="Inspect the 1988 ticket" title="Inspect ticket"><span>+</span></button>':
          `<button data-trigger aria-label="${effect}"><span>${effect}</span></button><i class="reply"></i>`}
      </div></div>
      <div class="film-dust" aria-hidden="true"></div>
      <div class="reel-story ${fresh?'fresh':''}">
        <div class="reel-tag">The Crypt <b>★</b> Bone Orchard</div>
        <small>${fresh?'Memento unlocked':owned?'Memento 0'+slot:'Lost property'} &nbsp; / &nbsp; ${f.year}</small>
        <h2>${owned?f.title:f.find}</h2>
        <blockquote>${owned?f.memory:f.clue}</blockquote>
        <p aria-live="polite">${owned?text:f.hint}</p>
        <button data-reel-next>${owned?'Visit Inn cinema':f.action} ${icon('next')}</button>
      </div>
    </div>`,owned?f.title+' memento':'The Crypt')
    panel.querySelector('img')!.src=f.art!
    if(selected==='brawl')button('ticket').onclick=()=>inspectTicket(panel,owned,h.note)
    else button('trigger').onclick=()=>{
      scene.classList.remove('answered')
      void scene.offsetWidth
      scene.classList.add('answered')
      const key=selected==='circuit'
      h.note(key?116:880)
      scene.querySelector('p')!.textContent=key?'Two pairs of lights. A third engine starts behind you.':'The bell falls quiet. A light comes on upstairs.'
    }
    button('reel-next').onclick=()=>{
      if(owned){cinema();return}
      h.collect(f.flag)
      memento(true)
    }
    button('reel-next').focus({preventScroll:true})
  }
  if(room&&kept(selected))cinema()
  else memento()
}
