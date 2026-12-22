import { DRIVERS } from '../data/drivers.ts'
import { CHASSIS } from '../data/chassis.ts'
import { ITEMS } from '../data/items.ts'
import { MODS } from '../data/modulators.ts'
import { STUDIO_SECTIONS } from '../data/studio.ts'
import { SKILL_LABELS } from '../data/tracks.ts'
import { TOUR } from '../track/tour.ts'
import { writeSave, parseSave, exportSave } from '../core/storage.ts'
import type { SaveData } from '../core/storage.ts'
import { purchase } from '../meta/economy.ts'
import { dedication, mountCocoon } from './welcome.ts'
import { poster, title, icon } from './art.ts'
import { itemGlyph } from './raceTower.ts'
import { formGuide, cupProgress } from './formGuide.ts'

type Mode='brawl'|'circuit'
export type HomeActions={
 welcome:()=>void
 preview:()=>void
 start:(mode:Mode)=>void
 settings:()=>void
 radio:()=>void
 nowPlaying:()=>string
 subscribe:(refresh:()=>void)=>()=>void
 studio:()=>void
 grounds:()=>void
 meta:(name:'shop'|'heat',mode:Mode)=>void
 toast:(msg:string)=>void
 restored:()=>void
}
const stars=(n=0)=>'★'.repeat(n)+'☆'.repeat(3-n)
const fmt=(n:number)=>n.toLocaleString('en-US')
export function showTour(root:HTMLElement,s:SaveData,a:HomeActions){
 root.hidden=false
 root.className='hub'
 const listeners=new AbortController()
 let page='home'
 function nowPlaying(){
   const button=get('[data-radio]')
   if(!button)return
   button.title='After Hours · '+a.nowPlaying()
   button.setAttribute('aria-label',button.title)
   button.querySelector('small')!.textContent=a.nowPlaying()
 }
 const unsubscribe=a.subscribe(nowPlaying)
 const get=<T extends HTMLElement=HTMLButtonElement>(q:string)=>root.querySelector<T>(q)!
 const click=(q:string,action:()=>void)=>{get(q).onclick=action}
 const store=()=>writeSave(s)
 const go=(mode:Mode)=>{store();a.start(mode)}
 const driver=()=>DRIVERS.find(d=>d.id===s.loadout.driverId)??DRIVERS[0]
 const chassis=()=>CHASSIS.find(c=>c.id===s.loadout.chassisId)??CHASSIS[0]
 const available=()=>STUDIO_SECTIONS.some(c=>c.parts.some(p=>p.goal?.ready(s)&&!s.unlocks.studioParts.includes(p.id)))
 function home(){
  page='home'
  a.preview()
  const c=s.currencies,v=TOUR[s.stop],run=s.activeRun
  root.innerHTML=`
  <header class="top">
    <button data-dedication title="Read the welcome letter"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M1 1h30v22H1zM1 1l15 13L31 1M1 23l11-12m19 12L20 11" fill="none" stroke="currentColor" stroke-width="2"/></svg><span></span></button>
    <button data-profile aria-label="Driver profile and backups">${icon('helmet')}<span></span></button>
    <div class="bank"><span title="Scrap">${icon('scrap')}${fmt(c.scrap)}</span><span title="Screams">${icon('skull')}${fmt(c.screams)}</span><span title="Midnight Trophies">${icon('trophy')}${c.trophies}</span></div>
    <button data-radio aria-label="After Hours radio">${icon('sound')}<span>After Hours<small></small></span></button>
    <button data-settings aria-label="Settings">${icon('gear')}</button>
  </header>
  ${title()}
  <div class="modes">
    <button class="bill brawl" data-brawl>
      ${poster()}<span class="copy"><small><i></i>QUICK RACE</small><strong>MIDNIGHT<br>BRAWL</strong>
      <span class="go">RACE NOW ${icon('next')}</span></span>
    </button>
    <button class="bill circuit" data-circuit>
      ${poster(true)}<span class="copy"><small><i></i>${run?'HEAT '+run.heat+' / 5':'5 HEATS'}</small><strong>CURSED<br>CIRCUIT</strong>
      <span class="go">${run?(run.inPit?'PIT ROAD':'RESUME RUN'):'START RUN'} ${icon('next')}</span></span>
    </button>
    <button class="bill inn" data-grounds aria-label="Night Inn · Haunted Grounds and Garage">
      <svg viewBox="0 0 220 128" class="poster" aria-hidden="true">
        <path d="M5 42L214 5L202 24L77 44ZM8 109L219 44V87Z" fill="#ffacd7" opacity=".52"/>
        <circle cx="127" cy="62" r="69" fill="#190c32"/><circle cx="127" cy="62" r="65" fill="#ffdfaa"/>
        <path d="M63 84H192L145 55L190 42L92 48L62 60L114 68Z" fill="#ffb473"/>
        <g fill="#180e30" stroke="#180e30" stroke-linejoin="round" stroke-width="2">
          <path d="M9 128L44 90L44 99L69 89L69 64L59 67L83 32L99 63L92 61V83L104 77V47L96 52L124 5L147 50L140 46V76L156 67V57L149 62L173 23L193 62L184 58V92L219 123L219 137H2Z"/>
          <path d="M20 52L40 54L47 60L61 49L49 66L39 63ZM151 13L157 16L164 11L158 21ZM197 75L205 80L216 70L206 87Z"/>
        </g>
        <path fill="#7d44ad" d="M83 35L83 61L96 64ZM123 11L126 42L144 47ZM172 31L174 53L188 57ZM148 65L130 55L126 80L107 83L131 62Z"/>
        <path fill="#ffad5e" d="M77 65H84V74H77ZM111 46H117V55H111ZM126 45H132V54H126ZM161 59H166V72H161ZM172 59H177V72H172Z"/>
        <path fill="#d996ff" d="M47 119L115 79L152 92L167 78L212 119L148 100L113 93Z"/>
        <path d="M98 116L106 98L124 105L140 98L148 116L124 123Z" fill="#ffcc87"/>
      </svg>
      <span class="copy"><small><i></i>EXPLORE</small><strong>NIGHT INN</strong>
      <span class="go">GROUNDS + GARAGE ${icon('next')}</span></span>
    </button>
  </div>
  <div class="trackSelect">
    <button data-prev aria-label="Previous speedway">${icon('back')}</button>
    <button data-tracks><small>BRAWL TRACK <b>${s.stop+1} / 7</b></small><strong>${v.venue}</strong><em>${stars(s.records.trackBests[v.id]?.stars)}</em></button>
    <button data-next aria-label="Next speedway">${icon('next')}</button>
  </div>
  <nav class="dock">
    <button data-ride>${icon('helmet')}<span><small>${driver().name}</small>${chassis().name}</span>${icon('next')}</button>
    <button data-studio>${icon('garage')}Studio${available()?'<sup>!</sup>':''}</button>
    <button data-shop>${icon('tool')}Chop Shop</button>
    <button data-heat>${icon('heat')}Blood Moon</button>
    <button data-guide aria-label="Field guide">${icon('book')}<span>Field Guide</span></button>
  </nav>`
  mountCocoon(root)
  nowPlaying()
  get('[data-profile] span').textContent=s.driverName||'Player 1'
  get('[data-dedication] span').textContent=dedication
  click('[data-dedication]',a.welcome)
  click('[data-profile]',profile)
  click('[data-radio]',a.radio)
  click('[data-settings]',a.settings)
  click('[data-brawl]',()=>go('brawl'))
  click('[data-circuit]',()=>run?go('circuit'):panelSetup('circuit'))
  click('[data-ride]',()=>choose('driver'))
  click('[data-tracks]',()=>panelSetup('brawl'))
  click('[data-prev]',()=>cycle(-1))
  click('[data-next]',()=>cycle(1))
  click('[data-studio]',()=>a.studio())
  click('[data-grounds]',a.grounds)
  click('[data-shop]',()=>a.meta('shop','brawl'))
  click('[data-heat]',()=>a.meta('heat','brawl'))
  click('[data-guide]',guide)
 }
 function cycle(dir:number){
   s.stop=(s.stop+dir+TOUR.length)%TOUR.length
   store()
   home()
 }
 function sheet(name:string,inside:string,back=home){
   page='panel'
   root.innerHTML=`<section class="drawer"><div class="deck"><header><button class="square" data-close aria-label="Back">${icon('back')}</button><h2>${name}</h2></header><div class="sheet">${inside}</div></div></section>`
   click('[data-close]',back)
 }
 function profile(){
   sheet('Driver file',`<form class="profile"><label>Driver name<input maxlength="16" autocomplete="off" placeholder="Driver name"></label><button class="btn primary" type="submit">Save</button></form>
   <div class="records">${[[s.records.totalRaces,'Races'],[s.records.totalTakedowns,'Takedowns'],[s.records.aftertouchKOs,'Aftertouch KOs'],[s.records.biggestBigOne,'Biggest pileup'],[s.records.circuitsCleared,'Circuits'],[s.currencies.spectralStars,'Spectral stars']].map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('')}</div>
   <details class="best-times">
     <summary>Speedway records <span>${TOUR.reduce((sum,t)=>sum+(s.records.trackBests[t.id]?.stars??0),0)} / 21 ★</span></summary>
     <table><thead><tr><th>Speedway</th><th>Stars</th><th>Best finish</th><th>Heat</th><th>Brawl score</th></tr></thead>
     <tbody>${TOUR.map(t=>{
       const best=s.records.trackBests[t.id]
       return `<tr data-record="${t.id}"><th>${t.venue}</th><td>${stars(best?.stars)}</td><td>${best?'P'+best.bestPos:'—'}</td><td>${best?.bestHeat??'—'}</td><td>${best?.bestBrawlScore?fmt(best.bestBrawlScore):'—'}</td></tr>`
     }).join('')}</tbody></table>
     <p>Best finish and Blood Moon heat include both modes. For a family challenge, compare scores after racing the same speedway in Pure Arcade.</p>
   </details>
   <p>Progress stays in this browser. Export a backup before moving to another device. Imported music stays on this device.</p>
   <div class="actions"><button class="btn" data-export>Export save</button><button class="btn" data-import>Import save</button></div>
   <input type="file" accept=".json,application/json" hidden>`)
   const input=get<HTMLInputElement>('.profile input')
   input.value=s.driverName
   get<HTMLFormElement>('form').onsubmit=e=>{e.preventDefault();s.driverName=input.value.trim();store();home()}
   click('[data-export]',()=>{
     s.driverName=input.value.trim()
     store()
     const url=URL.createObjectURL(new Blob([exportSave(s)],{type:'application/json'}))
     const link=document.createElement('a')
     link.download='night-crash-inn.json';link.href=url;link.click()
     setTimeout(()=>URL.revokeObjectURL(url),2000)
   })
   const file=get<HTMLInputElement>('input[type=file]')
   click('[data-import]',()=>file.click())
   file.onchange=async()=>{
     const selected=file.files?.[0]
     file.value=''
     if(!selected)return
     try{
       const save=selected.size<2000000?parseSave(await selected.text()):null
       if(!save)throw Error()
       if(!file.isConnected)return
       if(!confirm('Replace your local progress with this backup?'))return
       Object.assign(s,save);a.restored()
       a.toast(store()?'Backup restored':'Restored for this session only')
       home()
     }catch{a.toast('Choose a valid Night Crash Inn backup. Your progress is unchanged.')}
   }
 }
 function choose(kind:'driver'|'chassis',back=home){
   const pilot=kind==='driver'
   const unlocked=pilot?s.unlocks.drivers:s.unlocks.chassis
   const current=pilot?s.loadout.driverId:s.loadout.chassisId
   const options=pilot?DRIVERS:CHASSIS
   sheet(pilot?'Choose driver':'Choose chassis',`
   <div class="actions"><button class="btn ${pilot?'primary':''}" data-pilot>Driver</button><button class="btn ${pilot?'':'primary'}" data-body>Chassis</button></div>
   <p>${icon('skull')} ${s.currencies.screams} Screams · ${s.currencies.trophies} trophies. Studio styling stays equipped.</p>
   <div class="picks">${options.map(d=>`<button data-pick="${d.id}" class="${d.id===current?'chosen':''}">
   <b>${'number' in d?'#'+String(d.number).padStart(2,'0')+' ':''}${d.name}</b>
   <span>${'passive'in d?d.passive:d.description}</span>
   <small>${d.id===current?'Selected':unlocked.includes(d.id)?'Equip':(d.cost?'Unlock · '+d.cost+(d.id==='grave-rig'?' trophies':' Screams'):'')+('requirement'in d?(d.cost?' or ':'')+d.requirement:'')}</small></button>`).join('')}</div>`,back)
   click('[data-pilot]',()=>choose('driver',back))
   click('[data-body]',()=>choose('chassis',back))
   for(const d of options)click(`[data-pick="${d.id}"]`,()=>{
     if(!unlocked.includes(d.id)){
       if(!d.cost||!confirm('Unlock '+d.name+' for '+d.cost+(d.id==='grave-rig'?' trophies?':' Screams?')))return
       if(!purchase(s,kind,d.id)){a.toast('Keep racing to unlock this selection');return}
     }
     if(pilot)s.loadout.driverId=d.id
     else s.loadout.chassisId=d.id
     store();a.preview();back()
   })
 }
 function gridChoice(){
   return `<button class="btn fc-open" data-forms>${cupProgress(s.records.circuitsCleared)}</button>
    <div class="grid-weapon"><label>Starting power-up
     <select data-grid-item>${ITEMS.filter(d=>d.id!=='thunder'&&s.unlocks.items.includes(d.id)).map(d=>`<option value="${d.id}">${d.name}</option>`).join('')}</select>
     </label><div><i></i><span></span></div></div>`
 }
 function wireGridChoice(back:()=>void){
   click('[data-forms]',()=>sheet('Transformations',formGuide(s.records.circuitsCleared),back))
   const selection=get<HTMLSelectElement>('[data-grid-item]')
   const describe=()=>{
     const item=ITEMS.find(d=>d.id===selection.value)!
     get('.grid-weapon i').innerHTML=itemGlyph(item.id)
     get('.grid-weapon span').textContent=item.description
   }
   selection.value=s.settings.gridItem
   describe()
   selection.onchange=()=>{s.settings.gridItem=selection.value;store();describe()}
 }
 function panelSetup(mode:Mode){
   const circuit=mode==='circuit'
   const heat=MODS.filter(m=>s.heat.includes(m.id)&&m.modes.some(v=>v===mode)).reduce((n,m)=>n+m.heat,0)
   sheet(circuit?'Cursed Circuit':'Midnight Brawl',`
   <div class="actions"><button data-change class="btn">${driver().name} · ${chassis().name} ›</button>
   <button class="btn" data-risk>Heat ${heat} ›</button></div>
   ${circuit?`<p>Carry your hull, perks and half your patches between races. The crew saves your run at each stop.</p><div class="cuts">${['Top 12','Top 9','Top 6','Top 4','Boss'].map((t,i)=>`<div><small>HEAT ${i+1}</small>${t}</div>`).join('')}</div><p>Beat the boss to the line or break its hull. Wreck out and your crew salvages what they can.</p>`:`
   <p>Grab patches and wreck rivals. A final Showdown decides the winner.</p>
   <div class="actions"><button class="btn ${s.settings.brawlRule==='loaded'?'primary':''}" data-loaded>Garage Loaded</button><button class="btn ${s.settings.brawlRule==='arcade'?'primary':''}" data-pure>Pure Arcade</button></div><p>${s.settings.brawlRule==='loaded'?'Use Chop Shop upgrades and starting bonuses.':'Race without permanent stats or starting patches.'}</p>`}
   ${gridChoice()}
   <button class="btn primary full" data-launch>${circuit?'Start Heat 1':'Race '+TOUR[s.stop].venue} ›</button>
   ${circuit?'':`<div class="picks">${TOUR.map((t,i)=>`<button class="${i===s.stop?'chosen':''}" data-stop="${i}"><b>${t.venue}</b><span>${t.event} · ${t.theme}</span><small>${stars(s.records.trackBests[t.id]?.stars)} &nbsp; ${t.track.laps} LAPS · ${SKILL_LABELS[t.id]}</small></button>`).join('')}</div>`}`)
   wireGridChoice(()=>panelSetup(mode))
   click('[data-change]',()=>choose('driver',()=>panelSetup(mode)))
   click('[data-risk]',()=>a.meta('heat',mode))
   click('[data-launch]',()=>go(mode))
   if(!circuit){
     click('[data-loaded]',()=>{s.settings.brawlRule='loaded';store();panelSetup(mode)})
     click('[data-pure]',()=>{s.settings.brawlRule='arcade';store();panelSetup(mode)})
     TOUR.forEach((_,i)=>click('[data-stop="'+i+'"]',()=>{s.stop=i;store();home()}))
   }
 }
 function guide(){
   sheet('Field guide',`${gridChoice()}<h3>Race the pack</h3>
   <p>Hold farther from the center for stronger steering. On desktop, use A / D, arrows or drag. Ease off before you reach your line. Slip behind a rival, then pull out when the draft bar fills.</p>
   <p>Tap your position to toggle all 16 drivers. Each symbol shows the item that driver is holding.</p>
   <p><b>Shunt</b> · Tap ← Shunt or Shunt →, or steer and press Q. You trade a little speed for the hit. Miss or hit the rail and you lose more. Drive them into the wall to grow your boost tank. A takedown refills every segment. Tap Boost or hold Shift to burn it.</p>
   <p><b>Corner charge</b> · Hold Brake or Space through a bend. Release as the bar fills for an exit kick. A long hold slows the car.</p>
   <p><b>Aftertouch</b> · Steer your wreck into a rival to recover. If your hull broke, that hit also steals their power until the next break.</p>
   <p>Pick a lane in each stat row. Four chips bank a transformation. Tap the lit form or press T when ready. Three red Crypt parts still grant a separate legendary ride.</p>
   <h3>Cursed arsenal</h3><p>Hit a ? gate to refill. Tap the item or press E. For a rear attack or a wide spike row, tap the adjacent action or press X. A target number means you have a lock. Tap the spare or press R to swap. Thunder comes from gates in P11–16. Blood Draft replaces a starting Shield with Nitro.</p>
   ${ITEMS.map(d=>`<p class="arsenal-row">${itemGlyph(d.id)} <b style="color:${d.color}">${d.name}</b> · ${d.description}</p>`).join('')}
   <h3>Gamepad</h3><p>Stick or D-pad to steer · A to brake · X to shunt · Y to boost · B for item · Left stick click for alternate · Select for camera · Start to pause.</p>`)
   wireGridChoice(guide)
 }
 window.addEventListener('keydown',e=>{
   if(e.defaultPrevented||root.querySelector('dialog[open]')||e.repeat||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||root.inert||document.querySelector('#settings-card'))return
   if(page==='home'){
     if(e.code==='ArrowLeft'||e.code==='ArrowRight')cycle(e.code==='ArrowLeft'?-1:1)
     if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();go('brawl')}
   }else if(e.code==='Escape')home()
 },{signal:listeners.signal})
 home()
 return ()=>{unsubscribe();listeners.abort();root.replaceChildren();root.hidden=true;root.className=''}
}
