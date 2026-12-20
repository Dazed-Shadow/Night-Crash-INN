import { writeSave, type SaveData } from '../core/storage.ts'
import { appearance } from '../core/career.ts'
import { CHASSIS } from '../data/chassis.ts'
import { DRIVERS } from '../data/drivers.ts'
import { carNumber, defaultStudio, ownedStudio, sponsorTag } from '../data/studio.ts'
import { angles, galleryScene } from '../render/galleryScene.ts'
import { locations, rigs } from '../render/galleryRoom.ts'
import { editions, films, posterArt } from '../render/galleryPoster.ts'
import { bayOpen, decals, equipBuild, graphics, paints, readStyle, type Build } from '../render/galleryStyle.ts'
import { badges } from '../render/livery.ts'
import './gallery.css'

type Hooks = {back:()=>void;studio:()=>void;toast:(s:string)=>void}
const themes=[
  ['Blaze','#f82e12','#ffb332','#fff6c9'],['Ice','#19c9df','#1031a5','#d3ffff'],
  ['Venom','#9ce713','#191532','#ff49c0'],['Nova','#7c27fb','#ff3366','#ffdb35'],
  ['Frost','#f8efe8','#36cbb6','#861b4b'],['Void','#100e1d','#ff1b52','#fff4ea'],
]
const pad=(n:number)=>String(n).padStart(2,'0')

export function showGallery(screen:HTMLElement,save:SaveData,level:number,hooks:Hooks):()=>void{
  const root=document.createElement('section')
  root.className='nci-gallery'
  root.innerHTML=`
    <div class="gg-stage">
      <header><button data-back aria-label="Back">‹ Back</button><h2>Garage</h2>
        <span class="gg-level">Lv ${level}<i>${Array.from({length:5},(_,i)=>i<level?'<b></b>':'<u></u>').join('')}</i></span>
      </header>
      <div class="gg-viewport">
        <div class="gg-frame"><canvas class="gg-car" tabindex="0" aria-label="3D car. Drag or use arrows to rotate and tilt."></canvas>
          <canvas class="gg-art" hidden></canvas>
        </div>
        <div class="gg-info"><strong></strong><span></span></div>
      </div>
      <div class="gg-tools">
        <span>↔ Drag to orbit</span>
        <button class="gg-spin" aria-pressed="false">Spin</button><button class="gg-rev" aria-pressed="false">Rev</button>
        <button data-studio>Studio ↗</button>
      </div>
    </div>
    <aside>
      <nav><button>Bays</button><button>Design</button><button>Photo</button></nav>
      <div class="gg-body"></div>
      <footer><button class="gg-reset">Revert</button><button class="gg-action"></button></footer>
    </aside>
    <dialog><p></p><div class="gg-row"><button>Cancel</button><button class="gg-ok"></button></div></dialog>`
  screen.hidden=false
  screen.replaceChildren(root)
  const get=<E extends HTMLElement=HTMLButtonElement>(selector:string)=>root.querySelector<E>(selector)!
  const canvas=get<HTMLCanvasElement>('.gg-car'),art=get<HTMLCanvasElement>('.gg-art')
  const body=get<HTMLElement>('.gg-body'),action=get('.gg-action')
  const reduced=save.settings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches
  const l=save.loadout
  let bay=l.activePreset,tab=0,closed=false,spinning=false,busy=false
  let light=0,location=0,angle=0,film=0,edition=0,square=false,zoom=1
  const dirty=new Set<number>()
  const captureBuild=(i:number,live=false):Build=>{
    const p=live?l:l.presets[i]
    return {name:l.presets[i].name,driverId:p.driverId,chassisId:p.chassisId,
      studio:ownedStudio(save,p.studio,defaultStudio()),style:readStyle(save.garage[live?l.activePreset:i])}
  }
  const builds=l.presets.map((_,i)=>captureBuild(i,i===bay))
  const look=(b:Build)=>({...appearance(save,{...b.studio,...readStyle(b.style)}),driverId:b.driverId,chassisId:b.chassisId})
  const scene=galleryScene(canvas,look(builds[bay]),reduced)
  const portraits=new Map<string,HTMLCanvasElement>()
  const picture=(b:Build)=>{
    const car=look(b)
    const key=JSON.stringify(car)
    if(!portraits.has(key)){
      if(portraits.size>=8)portraits.delete(portraits.keys().next().value!)
      portraits.set(key,scene.thumbnail(car))
    }
    const c=document.createElement('canvas')
    c.width=280;c.height=142;c.getContext('2d')!.drawImage(portraits.get(key)!,0,0)
    return c
  }

  function confirm(text:string,verb:string,yes:()=>void){
    const dialog=get<HTMLDialogElement>('dialog')
    get('dialog p').textContent=text
    get('dialog button').onclick=()=>dialog.close()
    const ok=get('.gg-ok')
    ok.textContent=verb
    ok.onclick=()=>{dialog.close();yes()}
    dialog.showModal()
  }
  function leave(studio:boolean){
    const go=studio?hooks.studio:hooks.back
    if(dirty.size)confirm('Leave and discard unsaved designs in '+dirty.size+' '+(dirty.size===1?'bay?':'bays?'),'Discard',go)
    else if(studio&&bay!==l.activePreset)confirm('Studio will open your equipped build in bay '+pad(l.activePreset+1)+'.','Open Studio',go)
    else go()
  }
  get('[data-back]').onclick=()=>leave(false)
  get('[data-studio]').onclick=()=>leave(true)
  function spin(value:boolean){
    spinning=value;scene.setSpin(value)
    get('.gg-spin').setAttribute('aria-pressed',String(value))
  }
  get('.gg-spin').hidden=reduced
  get('.gg-spin').onclick=()=>spin(!spinning)
  const rev=get('.gg-rev')
  function revving(on:boolean){
    scene.rev(on);rev.setAttribute('aria-pressed',String(on))
  }
  rev.onpointerdown=e=>{rev.setPointerCapture(e.pointerId);revving(true)}
  rev.onlostpointercapture=rev.onblur=()=>revving(false)
  rev.onkeydown=e=>{if(e.key===' '||e.key==='Enter')revving(true)}
  rev.onkeyup=()=>revving(false)

  let pointer=-1,x=0,y=0
  function orbit(dx:number,dy:number){
    angle=-1;spin(false);scene.orbit(dx,dy)
    root.querySelectorAll('.gg-angles button').forEach(b=>b.setAttribute('aria-pressed','false'))
  }
  canvas.onpointerdown=e=>{
    if(pointer!==-1)return
    canvas.setPointerCapture(e.pointerId)
    pointer=e.pointerId;x=e.clientX;y=e.clientY
  }
  canvas.onpointermove=e=>{
    if(pointer!==e.pointerId)return
    orbit((e.clientX-x)/canvas.clientWidth,(e.clientY-y)/canvas.clientHeight)
    x=e.clientX;y=e.clientY
  }
  canvas.onlostpointercapture=()=>{pointer=-1}
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    orbit(e.key==='ArrowRight'?.04:e.key==='ArrowLeft'?-.04:0,e.key==='ArrowUp'?-.04:e.key==='ArrowDown'?.04:0)
  }

  function status(){
    const b=builds[bay]
    get('.gg-info strong').textContent='#'+b.studio.number+'  '+b.name
    get('.gg-info span').textContent=[DRIVERS.find(d=>d.id===b.driverId)?.name,CHASSIS.find(c=>c.id===b.chassisId)?.name].join('   /   ')
    get('.gg-reset').hidden=tab===2
    const stored=JSON.stringify(b)===JSON.stringify(captureBuild(bay))
    const equipped=bay===l.activePreset&&!dirty.has(bay)&&stored
    get('.gg-reset').disabled=stored&&!dirty.has(bay)
    action.textContent=tab===2?(busy?'Developing…':'↓ Download PNG'):!stored?'Save & equip':equipped?'✓ Equipped':'Equip for races'
    action.disabled=tab===2?busy:equipped
    if(tab===2)posterArt(art,b,save.driverName,film,edition,square)
  }
  function changed(model=true){
    dirty.add(bay)
    if(model)scene.setLook(look(builds[bay]))
    status()
  }
  function select(i:number){
    bay=i
    scene.setLook(look(builds[bay]))
    draw()
  }
  function equip(){
    if(!equipBuild(save,bay,level,builds[bay])){hooks.toast('Unlock this bay, driver and chassis first');return}
    const stored=writeSave(save)
    dirty.delete(bay)
    builds[bay]=captureBuild(bay)
    select(bay)
    hooks.toast(!stored?'Equipped for this session only':save.activeRun?'Equipped · Current Circuit keeps its driver and chassis':'Equipped for Brawl and Circuit')
  }
  get('.gg-reset').onclick=()=>{
    builds[bay]=captureBuild(bay)
    if(bay===l.activePreset&&JSON.stringify(builds[bay])!==JSON.stringify(captureBuild(bay,true)))dirty.add(bay)
    else dirty.delete(bay)
    select(bay)
    hooks.toast('Restored saved preset '+pad(bay+1)+' in preview')
  }

  function download(){
    if(busy)return
    busy=true;status()
    const filename='Night-Crash-Inn-'+pad(bay+1)+'-'+builds[bay].studio.number+'.png'
    const done=(blob:Blob|null)=>{
      busy=false
      if(closed)return
      status()
      if(!blob){hooks.toast('Could not create the PNG');return}
      const url=URL.createObjectURL(blob)
      const link=document.createElement('a')
      link.href=url;link.download=filename
      document.body.append(link);link.click();link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),30000)
      hooks.toast('PNG ready · '+art.width+' × '+art.height)
    }
    try{scene.capture(art,film).toBlob(done,'image/png')}catch{done(null)}
  }
  action.onclick=()=>tab===2?download():equip()

  function node<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:K,cls='',text=''){
    const el=document.createElement(tag)
    el.className=cls;el.textContent=text;parent.append(el)
    return el
  }
  const heading=(text:string)=>node(body,'h3','',text)
  function choices(items:readonly string[],index:number,apply:(i:number)=>void,cls=''){
    const row=node(body,'div','gg-grid '+cls)
    items.forEach((s,i)=>{
      const btn=node(row,'button','',s)
      btn.setAttribute('aria-pressed',String(index===i))
      btn.onclick=()=>{
        row.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
        apply(i)
      }
    })
    return row
  }
  function field(row:HTMLElement,label:string,value:string,max:number,change:(v:string)=>void){
    const input=node(node(row,'label','',label),'input')
    input.value=value;input.maxLength=max
    input.oninput=()=>change(input.value)
    input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
    return input
  }
  function bays(){
    const b=builds[bay]
    heading('Bay '+pad(bay+1)+'   /   '+(dirty.has(bay)?'Draft':l.activePreset===bay?'On the grid':'Preview'))
    const row=node(body,'div','gg-row')
    const name=field(row,'Build name',b.name,24,v=>{b.name=v;changed(false)})
    name.onblur=()=>{b.name=name.value=b.name.trim()||l.presets[bay].name;status()}
    const copy=node(row,'button','gg-copy','Copy equipped')
    copy.disabled=bay===l.activePreset
    copy.onclick=()=>{
      builds[bay]={...captureBuild(bay,true),name:b.name}
      dirty.add(bay);select(bay)
    }
    const fields=node(body,'div','gg-row')
    function picker(label:string,options:{name:string,id:string}[],key:'driverId'|'chassisId',owned:string[]){
      const el=node(node(fields,'label','',label),'select')
      for(const item of options)if(owned.includes(item.id))el.add(new Option(item.name,item.id))
      el.value=b[key];el.onchange=()=>{b[key]=el.value;changed()}
    }
    picker('Driver',DRIVERS,'driverId',save.unlocks.drivers)
    picker('Chassis',CHASSIS,'chassisId',save.unlocks.chassis)
    const hint=node(body,'p','gg-note',level<5?'Upgrade at the Motor Lodge on the Grounds to open more bays.':'All bays open  /  Garage level 5')
    const grid=node(body,'div','gg-bays')
    body.insertBefore(hint,row)
    body.insertBefore(grid,row)
    builds.forEach((build,i)=>{
      const button=node(grid,'button','gg-bay')
      button.setAttribute('aria-pressed',String(bay===i))
      button.dataset.bay=String(i)
      if(!bayOpen(save,i,level)){
        button.disabled=true
        button.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3M12 14v3"/></svg>Level '+i
      }else{
        button.append(picture(build))
        node(button,'span','',build.name)
        if(i===l.activePreset||dirty.has(i))node(button,'i','',dirty.has(i)?'Draft':'Active')
        button.onclick=()=>select(i)
      }
      node(button,'b','',pad(i+1))
    })
    node(body,'p','gg-note',save.activeRun?'Current Circuit keeps its driver and chassis.':'One build for Brawl and Circuit. Bays share your Studio presets.')
  }
  function design(){
    const b=builds[bay],s=b.style
    heading('Bay '+pad(bay+1)+'   /   Custom paint · Free')
    const colors=node(body,'div','gg-row')
    paints.forEach((key,i)=>{
      const label=node(colors,'label','',['Body','Stripe','Accent'][i])
      const input=node(label,'input')
      input.type='color';input.value=s[key]??b.studio[key]
      input.oninput=()=>{s[key]=input.value;changed()}
    })
    const palettes=node(body,'div','gg-palettes')
    for(const [name,...hex] of themes){
      const btn=node(palettes,'button')
      btn.setAttribute('aria-label',name+' palette');btn.title=name
      btn.style.setProperty('--swatch','linear-gradient(115deg,'+hex[0]+' 44%,'+hex[1]+' 44% 73%,'+hex[2]+' 73%)')
      btn.onclick=()=>{
        paints.forEach((key,i)=>s[key]=hex[i])
        changed();draw()
      }
    }
    heading('Graphics')
    choices(graphics,graphics.indexOf(s.graphic??'Studio'),i=>{s.graphic=graphics[i];changed()})
    heading('Hood & door decal')
    const row=choices(decals,decals.indexOf(s.decal??'None'),i=>{s.decal=decals[i];changed()},'gg-emblems')
    row.querySelectorAll('button').forEach((btn,i)=>{
      if(!i)return
      const [base,detail]=badges[decals[i]]
      btn.innerHTML='<svg width="32" height="28" viewBox="-52 -50 104 100" aria-hidden="true"><path fill="currentColor" d="'+base+'"/><path fill="#080819" fill-rule="evenodd" d="'+detail+'"/></svg>'+decals[i]
    })
    heading('Race lettering')
    const letters=node(body,'div','gg-row')
    const num=field(letters,'Number',b.studio.number,2,v=>{
      num.value=v.replace(/\D/g,'')
      b.studio.number=carNumber(num.value||'0');changed()
    })
    num.inputMode='numeric';num.onblur=()=>num.value=b.studio.number
    field(letters,'Sponsor',b.studio.sponsor,12,v=>{b.studio.sponsor=sponsorTag(v);changed()})
    node(body,'button','gg-clear','Use Studio paint & livery').onclick=()=>{b.style={};changed();draw()}
  }
  function photo(){
    heading('Composition')
    const lens=node(body,'label','gg-zoom','Zoom')
    const range=node(lens,'input')
    range.type='range';range.min='.76';range.max='1.5';range.step='.01';range.value=String(zoom)
    range.oninput=()=>{zoom=Number(range.value);scene.setZoom(zoom)}
    choices(angles.map(a=>a.name),angle,i=>{
      angle=i;spin(false);scene.angle(i);zoom=angles[i].zoom;range.value=String(zoom)
    },'gg-angles')
    heading('Backdrop')
    choices(locations,location,i=>{location=i;scene.setRoom(location,light)})
    heading('Lighting')
    choices(rigs.map(r=>r.name),light,i=>{light=i;scene.setRoom(location,light)},'gg-four')
    heading('Film')
    choices(films.map(f=>f.name),film,i=>{film=i;canvas.style.filter=films[i].filter;status()},'gg-four')
    heading('Print')
    choices(editions,edition,i=>{edition=i;status()})
    choices(['Wide · 2160 × 1440','Square · 1800²'],Number(square),i=>{
      square=!!i;root.classList.toggle('gg-square',square);status()
    },'gg-two')
    node(body,'p','gg-note','PNG saved on this device. Includes the design in preview.')
  }
  const tabs=root.querySelectorAll('nav button')
  function draw(reset=false){
    const scroll=reset?0:body.scrollTop
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)))
    root.classList.toggle('gg-photo',tab===2)
    art.hidden=tab!==2
    canvas.style.filter=tab===2?films[film].filter:'none'
    scene.setPhoto(tab===2)
    body.replaceChildren()
    ;[bays,design,photo][tab]()
    body.scrollTop=scroll
    status()
  }
  tabs.forEach((b,i)=>b.addEventListener('click',()=>{
    tab=i;spin(false);draw(true)
  }))
  draw()
  document.fonts.ready.then(()=>{if(!closed&&tab===2)status()})
  return ()=>{
    if(closed)return
    closed=true;scene.dispose();portraits.clear();root.remove()
  }
}
