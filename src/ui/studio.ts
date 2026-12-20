import { writeSave, type SaveData } from '../core/storage.ts'
import { CHASSIS } from '../data/chassis.ts'
import { DRIVERS } from '../data/drivers.ts'
import { TRACKS } from '../data/tracks.ts'
import {
  STUDIO_PARTS, STUDIO_SECTIONS, carNumber, claimableParts, equipPart, loadPreset,
  ownedStudio, ownsPart, renamePreset, savePreset, sponsorTag,
  type StudioLoadout, type StudioPart,
} from '../data/studio.ts'
import { icon } from './art.ts'
import { drawPortrait } from './portrait.ts'
import { savePortraitGif } from './portraitGif.ts'
import './studio.css'

type Callbacks={
  back:()=>void
  toast:(s:string)=>void
  preview:(studio:StudioLoadout,angle:number,zoom:boolean,trackIndex:number,rev:boolean)=>void
}
const tabs=['Car','Driver','Rewards','Presets'] as const
type Tab=typeof tabs[number]
const cameras=[
  {name:'Front ¾',title:'Front 3/4',angle:.84},
  {name:'Rear',title:'Rear Deck',angle:2.68},
  {name:'Helmet',title:'Helmet Close-Up',angle:.28},
  {name:'Side',title:'Full Side',angle:Math.PI/2},
]
const bySlot=(slot:string)=>STUDIO_SECTIONS.find(c=>c.slot===slot)!
const price=(p:StudioPart)=>p.cost+' '+(p.route==='scrap'?'Scrap':'Screams')

export function showStudio(root:HTMLElement,save:SaveData,callbacks:Callbacks):()=>void{
  let draft=ownedStudio(save,save.loadout.studio)
  let tab:Tab='Car',slot='pattern',angle=cameras[0].angle,zoom=false,rev=false
  let track=TRACKS[save.stop]?save.stop:0
  let active:StudioPart|undefined
  let drag:number|undefined,lastX=0,closed=false
  const last={Car:'pattern',Driver:'mask'}
  let exhaustTimer:number|undefined
  const preview=()=>callbacks.preview({...draft},angle,zoom,track,rev||exhaustTimer!==undefined)
  function endExhaustPreview(){
    window.clearTimeout(exhaustTimer)
    exhaustTimer=undefined
  }
  const pending=()=>STUDIO_SECTIONS.filter(c=>draft[c.slot]!==save.loadout.studio[c.slot]).length
  const persist=()=>writeSave(save)
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  root.hidden=false
  root.className='rt-studio'
  root.innerHTML=`
    <section class="st-stage" aria-label="3D preview">
      <header>
        <button data-back aria-label="Back">${icon('back')}</button>
        <h2>Horror <i>Studio</i></h2>
        <span class="st-number"></span>
      </header>
      <div class="st-orbit" tabindex="0" role="slider" aria-label="Rotate car" aria-valuemin="0" aria-valuemax="360">
        <span>${icon('swap')} Drag to rotate</span>
      </div>
      <div class="st-avatar" hidden>
        <canvas width="224" height="224" aria-label="Animated race portrait"></canvas>
        <button data-gif>Save GIF</button>
      </div>
      <div class="st-camera">
        <div class="st-road">
          <label>${icon('finish')}<select aria-label="Track backdrop">${TRACKS.map((t,i)=>`<option value="${i}">${t.venue}</option>`).join('')}</select></label>
          <button class="st-rev" aria-label="Rev Engine" aria-pressed="false">${icon('flash')} Rev <span>engine</span></button>
        </div>
        <div class="st-angles">${cameras.map((c,i)=>`<button data-cam="${i}" aria-label="${c.title}">${c.name}</button>`).join('')}</div>
      </div>
    </section>
    <section class="st-panel" aria-label="Studio catalog">
      <header class="st-bank">
        <span class="st-count"></span>
        <span>${icon('scrap')}<b data-scrap></b> Scrap</span>
        <span>${icon('skull')}<b data-screams></b> Screams</span>
      </header>
      <nav aria-label="Studio tabs">${tabs.map(t=>`<button data-tab="${t}">${t}${t==='Rewards'?'<b class="st-badge"></b>':''}</button>`).join('')}</nav>
      <div class="st-category">
        <button aria-label="Previous category" data-step="-1">${icon('back')}</button>
        <select aria-label="Part category"></select>
        <button aria-label="Next category" data-step="1">${icon('next')}</button>
      </div>
      <div class="st-list"></div>
      <footer aria-live="polite"></footer>
    </section>`
  const road=get<HTMLSelectElement>('.st-road select')
  const portrait=get<HTMLCanvasElement>('.st-avatar canvas')
  const avatar=get('.st-avatar')
  const gif=get<HTMLButtonElement>('[data-gif]')
  const renderPortrait=()=>{
    if (!avatar.hidden && !document.hidden) drawPortrait(portrait,draft,save.settings.reducedMotion?0:performance.now()/1000,'idle')
  }
  const portraitTimer=window.setInterval(renderPortrait,100)
  gif.onclick=()=>{
    if(pending())return
    savePortraitGif(save.loadout.studio)
    callbacks.toast('Driver GIF saved')
  }
  road.value=String(track)
  road.onchange=()=>{track=Number(road.value);preview()}
  const orbit=get('.st-orbit')
  function view(){
    orbit.setAttribute('aria-valuenow',String(Math.round((angle*180/Math.PI%360+360)%360)))
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-cam]')){
      const i=Number(b.dataset.cam)
      b.setAttribute('aria-pressed',String(zoom?i===2:i!==2&&angle===cameras[i].angle))
    }
    preview()
  }
  function camera(i:number){
    angle=cameras[i].angle
    zoom=i===2
    view()
  }
  function focusPart(key:string){
    if(['mask','crest','visor','helmetColor','visorGlow'].includes(key))camera(2)
    else if(['suit','suitColor','suitTrim','gloves'].includes(key)){zoom=true;angle=1.22;view()}
    else if(['spoiler','exhaust'].includes(key))camera(1)
    else if(['rims','tires','font','pattern'].includes(key))camera(3)
    else camera(0)
  }
  orbit.onpointerdown=e=>{
    if(drag!==undefined)return
    drag=e.pointerId;lastX=e.clientX;orbit.setPointerCapture(drag)
  }
  orbit.onpointermove=e=>{
    if(drag!==e.pointerId)return
    angle+=(e.clientX-lastX)*Math.PI*2/orbit.clientWidth
    lastX=e.clientX
    view()
  }
  orbit.onlostpointercapture=()=>{drag=undefined}
  orbit.onkeydown=e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault();angle+=e.key==='ArrowLeft'?-.18:.18;view()
  }
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-cam]'))b.onclick=()=>camera(Number(b.dataset.cam))
  const engine=get<HTMLButtonElement>('.st-rev')
  engine.onclick=()=>{
    endExhaustPreview()
    rev=!rev;engine.setAttribute('aria-pressed',String(rev))
    preview()
  }
  function back(){
    if(closed)return
    if(pending()||rev||exhaustTimer!==undefined){
      endExhaustPreview()
      draft={...save.loadout.studio};rev=false;preview()
    }
    callbacks.back()
  }
  get('[data-back]').onclick=back
  const keydown=(e:KeyboardEvent)=>{
    if(e.key!=='Escape'||e.repeat||root.hidden||root.inert)return
    e.preventDefault()
    if(e.target instanceof HTMLInputElement){e.target.blur();return}
    back()
  }

  const list=get('.st-list')
  const footer=get('footer')
  const category=get<HTMLSelectElement>('.st-category select')
  function select(key:string){
    slot=key
    if(tab==='Car'||tab==='Driver')last[tab]=key
    active=bySlot(slot).parts.find(p=>p.value===draft[slot])
    draw(true)
    focusPart(key)
  }
  category.onchange=()=>select(category.value)
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-step]'))b.onclick=()=>{
    const index=(category.selectedIndex+Number(b.dataset.step)+category.length)%category.length
    select(category.options[index].value)
  }
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-tab]'))b.onclick=()=>{
    tab=b.dataset.tab as Tab
    if(tab==='Car'||tab==='Driver')select(last[tab])
    else {active=undefined;draw(true)}
  }
  function choose(p:StudioPart,acquire=false){
    active=p
    draft[p.slot]=p.value
    // A short burst makes locked exhaust effects visible even at idle.
    endExhaustPreview()
    if(p.slot==='exhaust'&&!rev&&!save.settings.reducedMotion){
      exhaustTimer=window.setTimeout(()=>{exhaustTimer=undefined;preview()},950)
    }
    const done=equipPart(save,p.id,acquire)
    if(done){
      persist()
      if(acquire)callbacks.toast(p.name+' equipped')
    }
    if(tab==='Rewards')focusPart(p.slot)
    else preview()
    draw()
  }
  function partButton(p:StudioPart,reward=false){
    const owned=ownsPart(save,p)
    const ready=!owned&&p.goal?.ready(save)
    const color=p.value.startsWith('#')
    const b=document.createElement('button')
    b.className='st-part'
    b.dataset.part=p.id
    const layer=save.garage[save.loadout.activePreset]
    const custom=p.slot==='pattern'?layer?.graphic:
      p.slot==='primary'||p.slot==='secondary'||p.slot==='accent'?layer?.[p.slot]:undefined
    b.setAttribute('aria-pressed',String(draft[p.slot]===p.value&&(!custom||draft[p.slot]!==save.loadout.studio[p.slot])))
    const state=owned?(!custom&&save.loadout.studio[p.slot]===p.value?'Equipped':'Owned'):
      ready?'Claim & equip':p.goal?(reward?p.goal.label:'Milestone'):p.route==='crypt'?'Crypt drop':price(p)
    const title=color&&!reward?p.name.slice(0,-bySlot(p.slot).label.length-1):p.name
    b.innerHTML=`${color?'<i></i>':''}<span>${title}<small>${state}</small></span>`
    b.classList.toggle('st-ready',Boolean(ready))
    if(color)b.querySelector('i')!.style.background=p.value
    b.onclick=()=>choose(p,Boolean(ready&&reward))
    list.append(b)
  }

  function fields(){
    const labels=document.createElement('div')
    labels.className='st-fields'
    labels.innerHTML='<label>Number<input aria-label="Car number" inputmode="numeric" maxlength="2" placeholder="00"></label><label>Sponsor tag<input aria-label="Sponsor tag" maxlength="12" placeholder="Up to 12 characters"></label>'
    list.append(labels)
    const [digits,tag]=labels.querySelectorAll('input')
    digits.value=draft.number;tag.value=draft.sponsor
    const update=()=>{
      digits.value=digits.value.replace(/\D/g,'').slice(0,2)
      save.loadout.studio.number=draft.number=carNumber(digits.value||'0')
      save.loadout.studio.sponsor=draft.sponsor=sponsorTag(tag.value)
      get('.st-number').textContent='#'+draft.number
      persist();preview()
    }
    digits.oninput=tag.oninput=update
    digits.onblur=()=>{digits.value=draft.number}
    tag.onblur=()=>{tag.value=draft.sponsor}
  }

  function presets(){
    save.loadout.presets.slice(0,6).forEach((p,i)=>{
      const row=document.createElement('div')
      row.className='st-preset'
      row.innerHTML=`<button class="st-load" aria-label="Load preset ${i+1}" aria-pressed="${save.loadout.activePreset===i}">${i+1}</button>
        <label><input aria-label="Preset ${i+1} name" maxlength="24"><small></small></label>
        <button class="st-store" aria-label="Save preset ${i+1}">Save</button>`
      const input=row.querySelector('input')!
      input.value=p.name
      input.onchange=()=>{
        if(renamePreset(save,i,input.value))persist()
        input.value=p.name
      }
      input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
      const info=row.querySelector('small')!
      info.textContent='#'+carNumber(p.studio.number)+' · '+(DRIVERS.find(d=>d.id===p.driverId)?.name??'Driver')+' · '+(CHASSIS.find(c=>c.id===p.chassisId)?.name??'Chassis')
      row.querySelector<HTMLButtonElement>('.st-load')!.onclick=()=>{
        if(!loadPreset(save,i)){callbacks.toast('Unlock this driver and chassis first');return}
        draft={...save.loadout.studio}
        persist();draw();camera(0)
        callbacks.toast('Preset '+(i+1)+' loaded')
      }
      row.querySelector<HTMLButtonElement>('.st-store')!.onclick=()=>{
        const skipped=pending()
        savePreset(save,i);persist();draw()
        callbacks.toast(skipped?'Saved owned parts only':'Preset '+(i+1)+' saved')
      }
      list.append(row)
    })
  }

  function actions(){
    const count=pending()
    const p=active
    const hint=document.createElement('span')
    footer.replaceChildren(hint)
    if(p&&!ownsPart(save,p)){
      const buy=p.route==='scrap'||p.route==='screams'
      const ready=p.goal?.ready(save)
      const enough=buy&&save.currencies[p.route as 'scrap'|'screams']>=p.cost
      hint.textContent=buy?(enough?'Preview · '+p.name:'Need '+price(p)):ready?p.name:p.goal?.label??'Find this part in a Crypt Crate'
      if(buy||ready){
        const b=document.createElement('button')
        b.className='st-buy'
        b.textContent=ready?'Claim & equip':'Buy · '+price(p)
        b.disabled=!ready&&!enough
        b.onclick=()=>choose(p,true)
        footer.append(b)
      }
    }else if(tab==='Presets'){
      hint.textContent='Tap a number to load. Edit the name or save your current setup.'
    }else if(tab==='Rewards'){
      hint.textContent='Tap a ready reward to claim and equip it.'
    }else hint.textContent=p?.name?('Equipped · '+p.name):'Owned parts equip automatically'
    if(count){
      const b=document.createElement('button')
      b.textContent='Undo '+count
      b.setAttribute('aria-label','Clear unowned previews')
      b.onclick=()=>{
        draft={...save.loadout.studio}
        active=undefined
        preview();draw()
      }
      footer.append(b)
    }
  }

  function draw(reset=false){
    const portraitSlot=tab==='Rewards'?active?.slot:slot
    avatar.hidden=tab!=='Driver' && !(tab==='Rewards'&&['pose','backdrop'].includes(portraitSlot??''))
    avatar.classList.toggle('full',portraitSlot==='pose'||portraitSlot==='backdrop')
    gif.disabled=!!pending()
    gif.textContent=gif.disabled?'Preview':'Save GIF'
    renderPortrait()
    const scroll=reset?0:list.scrollTop
    const focused=document.activeElement
    const key=focused instanceof HTMLButtonElement?focused.dataset.part:undefined
    const ready=claimableParts(save)
    const badge=get('.st-badge')
    badge.textContent=String(ready.length);badge.hidden=!ready.length
    get('.st-count').textContent=STUDIO_PARTS.filter(p=>ownsPart(save,p)).length+' / '+STUDIO_PARTS.length+' owned'
    get('[data-scrap]').textContent=String(save.currencies.scrap)
    get('[data-screams]').textContent=String(save.currencies.screams)
    get('.st-number').textContent='#'+draft.number
    for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String((b as HTMLElement).dataset.tab===tab))
    get('.st-category').hidden=tab==='Rewards'||tab==='Presets'
    list.replaceChildren()
    list.className='st-list st-'+tab.toLowerCase()
    if(tab==='Presets')presets()
    else if(tab==='Rewards'){
      const rewards=STUDIO_PARTS.filter(p=>p.goal)
      const rank=(p:StudioPart)=>ownsPart(save,p)?2:ready.includes(p)?0:1
      rewards.sort((a,b)=>rank(a)-rank(b)).forEach(p=>partButton(p,true))
    }else{
      category.innerHTML=STUDIO_SECTIONS.filter(s=>s.tab===tab).map(s=>`<option value="${s.slot}">${s.label}</option>`).join('')
      category.value=slot
      if(slot==='font')fields()
      bySlot(slot).parts.forEach(p=>partButton(p))
    }
    actions()
    list.scrollTop=scroll
    if(!reset&&key)for(const b of list.querySelectorAll<HTMLButtonElement>('[data-part]')){
      if(b.dataset.part===key)b.focus({preventScroll:true})
    }
  }
  window.addEventListener('keydown',keydown)
  active=bySlot(slot).parts.find(p=>p.value===draft[slot])
  draw();view()
  return ()=>{
    closed=true
    window.clearInterval(portraitTimer)
    endExhaustPreview()
    window.removeEventListener('keydown',keydown)
    root.replaceChildren()
    root.className=''
    root.hidden=true
  }
}
