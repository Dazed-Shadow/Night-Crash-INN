import './grounds.css'
import { familyPrint, hasReel, showReel } from './doubleFeature.ts'
import { writeSave, type SaveData } from '../core/storage.ts'
import { STOPS, cacheStops, claimTrial, trialReady, unseal, buildBay, garageNeeds, garagePlans, fitTreasure, treasure, type Stop } from '../meta/grounds.ts'
import { groundsSet } from '../render/grounds.ts'
import { H,W } from '../render/groundsArt.ts'
import { icon } from './art.ts'
import { itemGlyph } from '../render/powerArt.ts'
import { drawPortrait } from './portrait.ts'
import type { WebGLRenderer } from 'three'

type Hooks={back:()=>void;gallery:()=>void;toast:(s:string)=>void;radio:()=>void;note:(pitch:number)=>void}
const ember='<svg class="ico ember" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff6c38" d="M10 1C15 10 2 9 4 17Q6 25 15 23Q24 20 20 7L17 11Q17 5 10 1"/><path fill="#fff18c" d="M13 11Q5 19 12 22Q19 21 13 11"/></svg>'
const chest=`<svg class="trunk" viewBox="0 0 100 78" aria-hidden="true">
<ellipse cx="50" cy="68" rx="48" ry="8" fill="#120a27ac"/>
<g stroke="#110d29" stroke-width="4" stroke-linejoin="round"><path d="M8 32H92V62L84 69H15L8 62Z" fill="#753955"/>
<path d="M10 43H90V50H10Z" fill="#3c1b46" stroke-width="1"/>
<path d="M15 30H25V68H15ZM75 30H85V68H75Z" fill="#ed8a45"/>
<g class="lid"><path d="M6 36V24Q6 6 25 6H75Q94 6 94 24V36Z" fill="#b6493b"/>
<path fill="#ffde83" d="M12 32V20L18 7H28L23 21V32ZM76 32V19L72 7H82L87 20V32Z"/>
<path d="M28 13H70M29 20H69" stroke-width="3" stroke="#ff834b"/></g>
<path d="M7 32H93V40H7Z" fill="#ffe080"/><path d="M50 25L63 35L55 52H45L37 35Z" fill="#ffcf63"/><path d="M50 33V43" stroke-width="6"/></g></svg>`

export function showGrounds(root:HTMLElement,save:SaveData,renderer:WebGLRenderer,h:Hooks){
  root.hidden=false
  root.className='grounds'
  const state=save.grounds,reduced=save.settings.reducedMotion
  const listener=new AbortController(),signal=listener.signal
  const el=<T extends HTMLElement=HTMLElement>(q:string)=>root.querySelector<T>(q)!
  const on=(q:string,fn:()=>void)=>el(q).onclick=fn
  const store=()=>{if(!writeSave(save))h.toast('Session only · Export your save before leaving')}
  const opened=(stop:Stop)=>state.opened.includes(stop.id)
  let set=groundsSet(renderer,save.loadout.studio,state.level)
  const initial=STOPS.find(s=>s.id===state.station)??STOPS[1]
  let x=initial.x-125,y=initial.y,face=1,speed=0,t=0,last=0
  let tx=x,ty=y,active:Stop|undefined,auto:Stop|undefined
  let reelVisit=false
  let scroll=0,wide=1400,showing=false,spinning=false,progress=0,attempt=0
  const keys=new Set<string>()
  const refreshSet=()=>{set.dispose();set=groundsSet(renderer,save.loadout.studio,state.level)}
  root.innerHTML=`
    <div class="g-field">
      <div class="g-mist"></div>
      ${STOPS.map(s=>`<button data-cache="${s.id}" class="g-pin ${s.kind}" aria-label="${s.name}">
        <span>${s.name}</span>${s.prize?chest:`<b>${icon(s.kind==='trial'?'flash':'tool')}</b>`}
      </button>`).join('')}
    </div>
    <header class="g-top"><button data-lobby aria-label="Return to lobby">${icon('back')}</button>
      <h2><small>Night Inn’s</small>Haunted Grounds</h2>
      <div class="g-stats"></div>
      <button data-sound aria-label="After Hours Radio">${icon('sound')}</button>
      <button data-gallery>${icon('garage')}<span>Garage</span></button>
    </header>
    <div class="g-controls">
      <div class="g-walk"><button data-walk="left" aria-label="Walk left">${icon('back')}</button>
      <button data-walk="right" aria-label="Walk right">${icon('next')}</button></div>
      ${familyPrint?'<button data-cinema></button>':''}
      <button data-map>${icon('book')}<span></span></button>
      <button data-search></button>
    </div>
    <div class="g-shade" hidden><section class="g-panel" role="dialog" aria-modal="true" aria-label="Grounds activity"></section></div>`
  const overlay=el('.g-shade'),panel=el('.g-panel'),action=el<HTMLButtonElement>('[data-search]')
  const pins=STOPS.map(stop=>({stop,button:el<HTMLButtonElement>('[data-cache="'+stop.id+'"]')}))
  function update(){
    el('.g-stats').innerHTML=`<span>${icon('scrap')}${save.currencies.scrap}</span><span>${ember}${state.embers}</span>`
    if(familyPrint)el('[data-cinema]').textContent=hasReel(state)?'Inn cinema':'Crypt'
    el('[data-map] span').textContent='Map · '+state.opened.length+'/'+cacheStops.length
    el('[data-gallery] span').textContent='Garage · '+state.level
    for(const {stop,button} of pins){
      const done=opened(stop)||stop.kind==='trial'&&!trialReady(save)
      button.classList.toggle('done',done)
      button.querySelector('span')!.textContent=(done?'✓ ':'')+stop.name
    }
  }
  function close(){
    spinning=showing=false;overlay.hidden=true;panel.replaceChildren()
    for(const child of root.children)if(child!==overlay)(child as HTMLElement).inert=false
    panel.setAttribute('aria-label','Grounds activity')
    active=undefined;action.textContent='';update()
    if(familyPrint&&reelVisit){el('[data-cinema]').focus({preventScroll:true});reelVisit=false}
  }
  function openPanel(reel=false){
    tx=x;ty=y;auto=undefined;keys.clear()
    overlay.hidden=false;showing=true;spinning=false;reelVisit=reel
    for(const child of root.children)if(child!==overlay)(child as HTMLElement).inert=true
  }
  function dialog(title:string,tag:string,contents:string){
    openPanel()
    panel.innerHTML=`<header><div><small>${tag}</small><h3>${title}</h3></div><button data-dismiss aria-label="Close">×</button></header>${contents}`
    on('[data-dismiss]',close)
    el('[data-dismiss]').focus({preventScroll:true})
    panel.scrollTop=0
  }
  function screenReel(room:boolean){
    if(!familyPrint)return
    openPanel(true)
    showReel(panel,room,{state,leave:close,lobby:h.back,note:h.note,collect:flag=>{
      if(state[flag])return
      state[flag]=true
      store();update();h.note(660)
    }})
  }
  function go(s:Stop){
    close()
    keys.clear();auto=s;tx=s.x-125;ty=s.y
    if(reduced){x=tx;y=ty}
  }
  function map(){
    dialog('The night road','Travel to a landmark',`<div class="g-atlas">${STOPS.map((s,i)=>{
      const done=opened(s)
      const text=s.kind==='garage'?'Build level '+(state.level+1):s.kind==='trial'?(trialReady(save)?'Win 2 Embers':'Race to refill'):done?treasure(save,s).name:s.kind==='gear'?'Gear cache':'Weapon cache'
      return `<button data-stop-id="${s.id}"><b>${done?'✓':String(i+1).padStart(2,'0')}</b><span>${s.name}<small>${s.kind==='garage'&&state.level===5?'Fully built':text}</small></span></button>`
    }).join('')}</div><p>Walk with the arrows or tap the road. Visit a chest to see its cost. Race in either mode to earn Scrap and Embers. Finish, meet a skill goal or get three takedowns for one Ember each.</p>`)
    for(const s of STOPS)on('[data-stop-id="'+s.id+'"]',()=>go(s))
  }
  function workshop(){
    const plan=garagePlans[state.level],needs=garageNeeds(save)
    dialog(garagePlans[state.level-1].name,'Motor Lodge · Level '+state.level+' / 5',`
      <div class="g-bays">${garagePlans.map((_,i)=>`<span class="${state.level>i?'lit':''}">${icon('garage')}</span>`).join('')}</div>
      ${plan?`<p>Next · ${plan.name} · ${plan.cost} Scrap</p>
        <p>${needs.length?'Needs '+needs.join(' · '):'Materials ready. Add another display bay.'}</p>`:'<p>The museum is complete. All six builds are on display.</p>'}
      <div class="g-actions"><button data-open-bay>Gallery</button>${plan?`<button class="g-hot" data-build ${needs.length?'disabled':''}>Build · ${plan.cost} Scrap</button>`:''}</div>`)
    on('[data-open-bay]',h.gallery)
    if(plan)on('[data-build]',()=>{
      if(!buildBay(save))return
      store();refreshSet();update();workshop();h.note(630)
      h.toast(garagePlans[state.level-1].name+' built')
    })
  }
  function trial(){
    const ready=trialReady(save)
    progress=attempt=0
    dialog('Wisp Well',ready?'Challenge · Win 2 Embers':'Challenge cleared',ready?
      `<p>Catch the wisp inside the gold band three times. A miss costs nothing.</p>
      <div class="g-meter"><i></i><b></b></div><button class="g-hot" data-catch>Catch · 0 / 3</button>`:
      '<p>The well is quiet. Complete another race or Circuit heat to bring the wisps back.</p><button data-walk-on>Keep exploring</button>')
    if(!ready){on('[data-walk-on]',close);return}
    spinning=true
    on('[data-catch]',()=>{
      if(!spinning)return
      const hit=Math.abs(progress-.5)<=.16
      if(hit){attempt++;h.note(360+130*attempt)}else h.note(100)
      el('[data-catch]').textContent=(hit?'Caught! ':'Try again · ')+attempt+' / 3'
      if(claimTrial(save,attempt)){
        store();update()
        dialog('Two Embers','Well restored','<div class="g-spark">'+ember+'</div><p>Your lantern burns brighter. Try the Scrap Yard for a weapon.</p><button class="g-hot" data-next-cache>Visit Scrap Yard</button>')
        on('[data-next-cache]',()=>go(STOPS[3]))
      }else if(hit){timer=0;progress=0}
    })
    timer=0
  }
  let timer=0
  function find(s:Stop,justOpened=false){
    const {gear,weapon,name,owned,found,active:equipped,affordable}=treasure(save,s)
    const locked=!owned&&!affordable
    const price=owned?'Already owned · Free discovery':s.scrap+s.embers===0?'Welcome gift · Free':s.scrap+' Scrap  +  '+s.embers+' Ember'+(s.embers===1?'':'s')
    const info=weapon?.description??(gear?.slot==='backdrop'?'Driver portrait background':gear?.slot==='finish'?'Car finish · Studio':'Driver helmet · Studio')
    dialog(found?name:s.name,justOpened?'New discovery':found?'Discovered · '+s.name:s.kind+' cache',`
      ${familyPrint&&s.id==='crypt'?'<button data-film>Crypt · '+(hasReel(state)?'View mementos':'Inspect film tin')+'</button>':''}
      ${familyPrint&&hasReel(state)&&s.id==='porch'?'<button data-film>Enter Inn cinema</button>':''}
      <div class="g-reward ${justOpened?'new':''}">
        ${weapon?itemGlyph(weapon.id):gear?.slot==='finish'?icon('car'):'<canvas width="224" height="224"></canvas>'}
        <div><strong>${found?info:price}</strong><p>${found?(s.prize==='thunder'?'Available at gates in positions 11–16.':equipped?'Equipped for your next race.':'Available in both race modes.'):s.story}</p></div>
      </div>
      ${!found&&locked?'<p>Earn Scrap on the track. Find Embers at Wisp Well or by racing.</p>':''}
      <div class="g-actions"><button data-walk-on>${found?'Continue':'Back'}</button>
      ${!found?`<button data-unseal class="g-hot" ${locked?'disabled':''}>Open cache</button>`:!equipped&&s.prize!=='thunder'?`<button data-fit class="g-hot">${gear?'Equip':'Start with this'}</button>`:''}</div>`)
    if(el('[data-film]'))on('[data-film]',()=>screenReel(s.id==='porch'))
    if(gear&&gear.slot!=='finish')drawPortrait(el('canvas'),{...save.loadout.studio,[gear.slot]:gear.value},0,justOpened?'win':'idle')
    on('[data-walk-on]',close)
    if(!found)on('[data-unseal]',()=>{
      if(unseal(save,s.id)){store();update();find(s,true);h.note(740)}
    })
    else if(!equipped&&s.prize!=='thunder')on('[data-fit]',()=>{
      if(fitTreasure(save,s.id)){
        store();if(gear)refreshSet()
        close();h.note(520);h.toast(name+' equipped')
      }
    })
  }
  function visit(s:Stop){
    auto=undefined;state.station=s.id;store()
    if(reelVisit&&s.id==='crypt')screenReel(false)
    else if(s.kind==='garage')workshop()
    else if(s.kind==='trial')trial()
    else find(s)
  }
  on('[data-gallery]',h.gallery);on('[data-sound]',h.radio);on('[data-lobby]',h.back)
  if(familyPrint)on('[data-cinema]',()=>{
    if(hasReel(state)){screenReel(true);return}
    go(STOPS.find(s=>s.id==='crypt')!)
    reelVisit=true
  })
  on('[data-map]',map);on('[data-search]',()=>{if(active)visit(active);else map()})
  overlay.onclick=e=>{if(e.target===overlay)close()}
  for(const {stop,button} of pins)button.onclick=()=>go(stop)
  el('.g-field').onpointerdown=e=>{
    if((e.target as HTMLElement).closest('button'))return
    reelVisit=false
    auto=undefined;tx=scroll+e.clientX/innerWidth*wide;ty=Math.max(455,Math.min(570,e.clientY/innerHeight*H))
  }
  for(const dir of ['left','right']){
    const b=el('[data-walk="'+dir+'"]')
    b.onpointerdown=e=>{keys.add(dir);b.setPointerCapture(e.pointerId)}
    b.onlostpointercapture=()=>{keys.delete(dir)}
    b.onclick=e=>{if(!e.detail){tx=x+(dir==='left'?-205:205);auto=undefined}}
  }
  const movement:Record<string,string>={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down'}
  window.addEventListener('keydown',e=>{
    if((showing&&panel.querySelector('dialog[open]'))||root.inert||e.ctrlKey||e.metaKey||document.hidden)return
    if(e.code==='Escape'&&!e.repeat){if(showing)close();else h.back();return}
    if(showing){
      if(spinning&&['Space','KeyE'].includes(e.code)){e.preventDefault();if(!e.repeat)el('[data-catch]').click()}
      return
    }
    if(movement[e.code]){e.preventDefault();keys.add(movement[e.code])}
    if(e.repeat)return
    if(e.code==='KeyM')map()
    if(e.code==='KeyE'||e.code==='Space'&&document.activeElement===document.body){e.preventDefault();action.click()}
  },{signal})
  window.addEventListener('keyup',e=>{keys.delete(movement[e.code])},{signal})
  window.addEventListener('blur',()=>keys.clear(),{signal})
  function draw(now:number){
    const dt=Math.min(.05,Math.max(0,(now-last)/1000))
    last=now
    if(root.inert){keys.clear();return}
    if(spinning){
      timer+=dt
      progress=reduced?(timer%2.1<1?.5:.88):.5-.478*Math.cos(timer*(2.5+attempt*.55))
      el('.g-meter b').style.left=progress*100+'%'
    }
    const dx=Number(keys.has('right'))-Number(keys.has('left')),dy=Number(keys.has('down'))-Number(keys.has('up'))
    if(showing&&reelVisit)return
    if(dx||dy){reelVisit=false;auto=undefined;tx=x+dx*52;ty=y+dy*52}
    tx=Math.max(83,Math.min(W-100,tx));ty=Math.max(455,Math.min(570,ty))
    const left=tx-x,down=ty-y,dist=Math.hypot(left,down)
    const amount=Math.min(1,dt*(auto?Math.max(510,dist*2.85):397)/Math.max(dist,.01))
    x+=left*amount;y+=down*amount
    speed+=(Number(dist>.5)-speed)*Math.min(1,dt*16)
    if(Math.abs(left)>1)face=Math.sign(left)
    if(auto&&dist<1){face=1;visit(auto)}
    t+=dt
    const view=set.draw(x,y,reduced?0:t,dt,speed,face,reduced)
    scroll=view.scroll;wide=view.wide
    let near:Stop|undefined
    for(const {stop,button} of pins){
      const u=(stop.x-scroll)/wide
      button.hidden=u<.061||u>.939
      if(button.hidden)continue
      button.style.left=u*100+'%';button.style.top=stop.y/H*100+'%'
      const yes=Math.hypot(stop.x-x,(stop.y-y)*.6)<157
      if(yes)near=stop
      button.classList.toggle('near',yes)
    }
    if(active!==near||!action.textContent){
      active=near
      action.textContent=near?near.kind==='garage'?'Build garage':near.kind==='trial'?'Wisp Well':opened(near)?'View find':'Search':'Open map'
      if(near&&state.station!==near.id){state.station=near.id;store()}
    }
  }
  update();draw(performance.now())
  return {draw,dispose(){listener.abort();set.dispose()}}
}
