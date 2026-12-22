import './style.css'
import './ui/tour.css'
import './ui/race.css'
import type * as THREE from 'three'
import { registerDebug } from './debug.ts'
import { defaultSave, loadSave, writeSave, type Settings } from './core/storage.ts'
import { createPractice } from './study/recoveryRun.ts'
import { createLoop } from './core/loop.ts'
import { fwd } from './sim/draft.ts'
import { createRecoveryClock } from './core/recoveryClock.ts'
import { motorRevs } from './sim/handling.ts'
import { TOUR } from './track/tour.ts'
import { appearance } from './core/career.ts'
import { showTour } from './ui/tourMenu.ts'
import { buildTrack, type TrackFrame } from './track/track.ts'
import { createRace, type Race } from './race/race.ts'
import type { RaceConfig, SimEvent } from './sim/types.ts'
import { createInput } from './input/input.ts'
import { createScene } from './render/scene.ts'
import { driveIn } from './render/driveIn.ts'
import { buildTrackMesh, disposeTrackMesh } from './render/trackMesh.ts'
import { applyCarLod, buildCar, placeCar, disposeCar, updateShowCar } from './render/carMesh.ts'
import { blocksChase, drivingFov, resetCamera, updateCamera } from './render/camera.ts'
import { lerp, lerpWrap } from './render/interp.ts'
import { createFx } from './render/fx.ts'
import { createCrewFx } from './render/crewFx.ts'
import { createPocketDisplay } from './render/relics.ts'
import { createLoot } from './render/loot.ts'
import { createAudio } from './audio/audio.ts'
import { createQualityGovernor, QUALITY_PROFILES } from './render/quality.ts'
import { createHud } from './ui/hud.ts'
import { createControlCard } from './ui/controlCard.ts'
import { createOverlays } from './ui/overlays.ts'
import { showResults } from './ui/results.ts'
import { settingsOpen, showSettings } from './ui/settings.ts'
import { showMeta } from './ui/meta.ts'
import { showRadio } from './ui/radio.ts'
import { showStudio } from './ui/studio.ts'
import { showGrounds } from './ui/grounds.ts'
import { showWelcome } from './ui/welcome.ts'
import { showArrival } from './ui/arrival.ts'
import { predictForm } from './data/forms.ts'
import { showGallery } from './ui/gallery.ts'
import { garageStudio } from './render/galleryStyle.ts'
import { CIRCUIT_LAPS } from './meta/brawl.ts'
import { startRun, settle, CUTOFFS, makeConfig } from './meta/run.ts'
import { grantUnlocks, salvage } from './meta/economy.ts'

type Phase='welcome'|'hub'|'countdown'|'green'|'results'|'pit'|'shop'|'heat'|'studio'|'grounds'|'gallery'|'loading'
let grounds:ReturnType<typeof showGrounds>|undefined
type Mode=RaceConfig['mode']
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const canvas=el<HTMLCanvasElement>('track')
const screen=el('screen'), touch=el('touch')
const testing=new URLSearchParams(location.search).has('verify')
const isTouch=matchMedia('(pointer: coarse) and (hover: none)').matches&&!matchMedia('(any-pointer: fine)').matches
document.body.classList.toggle('desktop',!isTouch)
const portrait=matchMedia('(orientation: portrait)')
const upright=()=>isTouch&&portrait.matches
const ov=createOverlays(el('card'),el('notice'))
const practice=import.meta.env.NCI_REVIEW&&document.querySelector('meta[name="aftertouch-practice"]')?createPractice():null
document.body.classList.toggle('drill',!!practice)
const save=practice?defaultSave():loadSave(undefined,ov.toast)
grantUnlocks(save)
const found=practice?0:salvage(save,Date.now())
if(found)ov.toast('Welcome back! Your pit crew salvaged +'+found+' Scrap')
const audio=createAudio()
const kit=createScene(canvas)
const stage=driveIn()
const gov=createQualityGovernor()
let venue=TOUR[save.stop],track=buildTrack(venue.track)
let scenery:THREE.Group|undefined
const fx=createFx(kit.scene,track)
const crew=createCrewFx(kit.scene)
const loot=createLoot(kit.scene)
const pocketDisplay=createPocketDisplay(kit.scene)
let race:Race
let mode:Mode='brawl',phase:Phase='hub',seed=0,radioOpen=false
let lastDraw=0,frames=0,punch=0,level=-1
let groups:THREE.Group[]=[]
let closeScreen:()=>void=()=>{}
const frame:TrackFrame={pos:[0,0,0],tangent:[0,0,0],right:[0,0,0],up:[0,0,0],bank:0,curvature:0}
const events:SimEvent[]=[]
const prevS=new Float64Array(16),prevX=new Float64Array(16)
const view={s:0,x:0,yaw:0,roll:0,pitch:0,pace:0,wreck:false,steady:false}
const recoveryClock=createRecoveryClock()
let recovering=false
const playing=()=>phase==='green'||phase==='countdown'
const player=()=>race.world.cars[race.playerId]
const lapOf=()=>Math.min(race.world.track.def.laps,Math.max(1,player().lap+1))
const posOf=()=>race.standings().indexOf(race.playerId)+1
function applyLevel(l:number){
  kit.setQuality(l)
  level=kit.level
  fx.setDensity(QUALITY_PROFILES[level].particleDensity)
  fx.setViewportHeight(canvas.height)
}
applyLevel(gov.level)
function refreshSettings(){
  document.body.classList.toggle('reduce',save.settings.reducedMotion)
  audio.setEnabled(save.settings.sound)
  audio.setMix(save.settings.sfxVolume,save.settings.musicVolume)
}
function settings(patch:Partial<Settings>){
  Object.assign(save.settings,patch)
  refreshSettings()
  if(patch.camera)resetCamera(kit.camera)
  if(playing())player().mc.loadout.autoBoost=save.settings.autoBoost
  if(!practice)writeSave(save)
}
const input=createInput(touch,()=>save.settings,settings,ov.toast)
function restored(){
  refreshSettings()
  audio.bindSave(save)
  input.verifyTilt()
}
restored()
const unlock=new AbortController()
for(const type of ['pointerup','touchend','click','keydown']){
  addEventListener(type,()=>{
    if(!loop.paused||radioOpen)audio.unlock()
    if(audio.running)unlock.abort()
  },{signal:unlock.signal})
}
const camera=()=>settings({camera:save.settings.camera==='chase'?'hood':'chase'})
const hud=createHud(el('hud'),pause,camera)
const count=createControlCard(el('countdown'),isTouch)
function changeTrack(index:number){
  if(scenery&&venue===TOUR[index])return
  if(scenery){kit.scene.remove(scenery);disposeTrackMesh(scenery)}
  venue=TOUR[index]
  track=buildTrack(venue.track)
  kit.setVenue(venue.id)
  scenery=buildTrackMesh(track)
  kit.scene.add(scenery)
  fx.reset(track)
}
let hero:THREE.Group|undefined,heroKey='',zoom=false,rev=false,orbit=1,angle=1
function removeCar(car:THREE.Group){car.removeFromParent();disposeCar(car)}
function preview(studio=save.loadout.studio,turn=1,helmet=false,index=save.stop,revving=false){
  const onStage=phase==='hub'||phase==='heat'||phase==='shop'
  if(!onStage)changeTrack(index)
  const look=appearance(save,garageStudio(save,studio))
  if(phase==='pit'&&save.activeRun)look.chassisId=save.activeRun.chassisId
  const damage=phase==='pit'&&save.activeRun?1-save.activeRun.hull:0
  const key=JSON.stringify([look,damage,index])
  angle=turn;zoom=helmet;rev=revving
  if(!hero||key!==heroKey){
    if(hero)removeCar(hero)
    heroKey=key
    hero=buildCar(look,true,damage)
    if(onStage)stage.add(hero)
    else{
      kit.scene.add(hero)
      const pose=track.frame(60)
      hero.position.set(...pose.pos)
      hero.rotation.x=-pose.bank*Math.PI/180
    }
  }
}
function showroom(dt:number,now:number){
  if(!hero)return
  const {camera:cam}=kit
  const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h
  const home=hero.parent===stage,small=h<=540||w<=980
  const t=save.settings.reducedMotion?0:now/1000
  orbit+=(angle-orbit)*(save.settings.reducedMotion?1:1-Math.exp(-10*dt))
  const a=orbit+(phase==='hub'?.055*Math.sin(t*.57):0)
  const dist=practice?Math.max(9.7,17/aspect):zoom?3.15:home?Math.max(small?13.7:12.4,16.6/aspect):Math.max(9.5,(phase==='pit'?25:18)/aspect)
  const x=hero.position.x-(zoom?.23:0),y=zoom?1.65:1.05,z=hero.position.z
  cam.position.set(x+dist*Math.cos(a),y+dist*(zoom?.09:.16),z+dist*Math.sin(a))
  cam.up.set(0,1,0)
  cam.fov=34
  cam.lookAt(x,y,z)
  cam.setViewOffset(w,h,w*(practice?-.208:home?.21:phase==='pit'?.317:.235),home?-h*(small?.03:.054):0,w,h)
  updateShowCar(hero,t,rev)
  if(home)kit.renderer.render(stage,cam)
  else{
    kit.focus(x,0,z)
    kit.setAtmosphere(false,0,t)
    kit.render()
  }
  if(phase==='studio')audio.setEngine(rev?.84:0,0,rev,save.loadout.chassisId)
}
function clearScreen(){
  if(practice){
    delete document.body.dataset.pass
    delete document.body.dataset.bristol
  }
  ignition=0
  closeScreen()
  closeScreen=()=>{}
  screen.replaceChildren()
  screen.className=''
  screen.hidden=true
  input.cancel()
  ov.hidePause()
  count.hide()
  hud.hide()
  touch.hidden=true
  groups.forEach(removeCar)
  groups=[]
  if(hero)removeCar(hero)
  hero=undefined;heroKey=''
  crew.clear()
  loot.clear()
  pocketDisplay.clear()
  fx.reset(track)
  events.length=0
  lastDraw=0
  if(!upright()&&!document.hidden){loop.resume();audio.resume();audio.setEngine(0,0,false);audio.setScrape(false)}
}
function openRadio(){
  if(practice)return
  if(radioOpen)return
  radioOpen=true
  const layer=document.createElement('div')
  layer.className='radio-overlay'
  document.body.append(layer)
  const behind=ov.pauseVisible?el('card'):screen
  behind.inert=true
  audio.resume()
  if(playing()){audio.setEngine(0,0,false);audio.setScrape(false)}
  showRadio(layer,save,audio,()=>{
    radioOpen=false
    layer.remove()
    behind.inert=false
    if(loop.paused)audio.suspend()
  })
}
const openSettings=()=>showSettings(()=>save.settings,settings,input.requestTilt,()=>{},practice?undefined:openRadio)
function openWelcome(){
  clearScreen()
  phase='welcome'
  showWelcome(screen,enterLobby,()=>{audio.unlock();ignition=performance.now()})
}
let ignition=0
function enterLobby(){
  if(phase!=='welcome'||upright())return
  audio.unlock()
  openHub()
  ignition=performance.now()
}
function openHub(){
  clearScreen();phase='hub'
  orbit=1
  if(practice){
    preview()
    practice.menu(screen,save.settings,()=>start('brawl'))
    return
  }
  closeScreen=showTour(screen,save,{welcome:openWelcome,preview:()=>preview(),start,studio:openStudio,grounds:openGrounds,settings:openSettings,meta:openMeta,nowPlaying:()=>audio.radio.title,subscribe:audio.radio.subscribe,radio:openRadio,toast:ov.toast,restored})
}
let arrival:(ReturnType<typeof showArrival>&{ready:()=>void})|undefined
function enter(slot:string,place:string,label:string,ready:()=>void){
  if(arrival)return
  clearScreen()
  phase='loading'
  arrival={...showArrival(place,label,slot==='grounds'?'grounds':mode,save.grounds),ready}
  audio.setMusic(slot,slot==='grounds'?1:2)
}
function openGrounds(){
  if(phase==='hub'){
    enter('grounds','Haunted Grounds','Night Inn',mountGrounds)
    return
  }
  mountGrounds()
}
function mountGrounds(){
  clearScreen();phase='grounds'
  grounds=showGrounds(screen,save,kit.renderer,{back:openHub,gallery:openGallery,toast:ov.toast,radio:openRadio,note:audio.discovery})
  closeScreen=()=>{grounds?.dispose();grounds=undefined}
}
function openGallery(){
  clearScreen();phase='gallery';screen.hidden=false
  closeScreen=showGallery(screen,save,save.grounds.level,{back:openGrounds,studio:()=>openStudio(openGallery),toast:ov.toast})
}
function openStudio(back:()=>void=openHub){
  clearScreen();phase='studio'
  screen.hidden=false
  closeScreen=showStudio(screen,save,{back,toast:ov.toast,preview})
}
function openMeta(page:'shop'|'heat'|'pit',scope:Mode){
  clearScreen();phase=page
  preview(save.loadout.studio,1,false,page==='pit'?TOUR.findIndex(t=>t.id===save.activeRun!.trackId):save.stop)
  closeScreen=showMeta(screen,save,page,scope,{back:openHub,start:()=>start(scope),toast:ov.toast})
}
function snapPrev(){
  for(const c of race.world.cars){prevS[c.id]=c.s;prevX[c.id]=c.x}
}
function start(next:Mode){
  mode=next
  if(practice){clearScreen();mountRace(practice.bristol?TOUR.findIndex(t=>t.id==='bristol'):0);return}
  if(mode==='circuit'){
    if(!save.activeRun)startRun(save)
    if(save.activeRun!.inPit){openMeta('pit','circuit');return}
  }
  const index=mode==='circuit'?TOUR.findIndex(t=>t.id===save.activeRun!.trackId):save.stop
  const label=mode==='brawl'?'Midnight Brawl':'Cursed Circuit · Heat '+save.activeRun!.heat
  enter('track_'+TOUR[index].id,TOUR[index].venue,label,()=>mountRace(index))
}
function mountRace(index:number){
  changeTrack(index)
  const config=makeConfig(save,mode)
  seed=practice?417:mode==='circuit'?save.activeRun!.seed:crypto.getRandomValues(new Uint32Array(1))[0]
  const laps=mode==='brawl'?venue.track.laps:CIRCUIT_LAPS[config.heat]
  const look=appearance(save)
  look.chassisId=config.chassisId;look.driverId=config.driverId
  race=createRace({track:{...venue.track,laps},seed,playerGrid:12,playerLook:look,config})
  phase='countdown'
  if(practice){practice.begin(race);phase='green'}
  if(practice?.bristol)document.body.dataset.bristol=practice.trial
  if(practice?.pass)document.body.dataset.pass=practice.pass===1?'Pass A':'Pass B'
  groups=race.world.cars.map(c=>{
    const g=buildCar(c.look,c.id===race.playerId)
    kit.scene.add(g)
    placeCar(g,track.frameInto(frame,c.s,c.x),c)
    return g
  })
  kit.camera.clearViewOffset()
  kit.camera.fov=58
  kit.camera.updateProjectionMatrix()
  resetCamera(kit.camera)
  snapPrev();frames=punch=0
  recoveryClock.reset()
  recovering=false
  const goal=mode==='brawl'?venue.event:config.heat===5?'Beat the boss':'Finish top '+CUTOFFS[config.heat-1]
  if(!practice)count.start(venue.venue,goal)
  hud.show()
  hud.update(race)
  touch.hidden=false
  touch.inert=el('hud').inert=false
  if(upright())pause()
}
function finish(){
  if(!playing())return
  if(practice){openHub();return}
  phase='results'
  const best=save.records.trackBests[venue.id]?.bestBrawlScore??0
  const payout=settle(save,mode,venue.id,race.summary())
  const pit=mode==='circuit'&&!!save.activeRun
  hud.hide();count.hide();touch.hidden=true;input.cancel()
  audio.setEngine(0,0,false);audio.setScrape(false)
  if(!writeSave(save))ov.toast('Progress will last for this session only')
  closeScreen=showResults(screen,race,payout,pit,save.records.trackBests[venue.id]?.stars??0,best,openHub,()=>start(mode))
}
function pause(){
  if(!playing())return
  input.cancel()
  touch.inert=el('hud').inert=true
  loop.pause();audio.suspend()
  if(!upright())ov.showPause({onResume:resume,onRestart:()=>start(mode),onTour:openHub,onSettings:openSettings,onRadio:practice?undefined:openRadio})
}
function resume(){
  if(upright()||document.hidden||radioOpen||settingsOpen()||document.querySelector('dialog[open]'))return
  ov.hidePause()
  touch.inert=el('hud').inert=false
  lastDraw=0;loop.resume();audio.resume()
}
function advance(dt:number){
  if(!playing())return
  const i=input.read()
  if(i.camToggle)camera()
  snapPrev()
  const green=race.phase==='green'
  if(practice?.before(race)){
    snapPrev()
    for(const e of race.world.events)if(e.kind==='wreck'){events.push(e);hud.feedback(e,race)}
  }
  race.step(dt,practice?practice.input(race,i):i)
  const m=player().mc
  if(!practice||practice.slow){
    const hit=race.world.events.find(e=>e.aftertouchHit&&e.a===race.playerId)
    recoveryClock.advance(m.aftertouch,m.wreckAge,dt,hit?.b)
  }
  if(practice?.done(race)){finish();return}
  if(green){
    for(const e of race.world.events){
      events.push(e)
      hud.feedback(e,race)
      if(e.a===race.playerId&&e.kind==='takedown')punch=.18
    }
  }
  if(race.phase==='green')phase='green'
  if(race.phase==='finished')finish()
}
function render(alpha:number){
  const now=performance.now()
  const ms=lastDraw?now-lastDraw:0
  lastDraw=now
  const dt=ms>0&&ms<250?ms/1000:1/60
  if(arrival){
    if(arrival.update(now)){
      const {ready}=arrival
      arrival=undefined
      input.cancel()
      ready()
    }
    return
  }
  if(ignition&&(phase==='hub'||phase==='welcome')){
    const t=(now-ignition)/900
    if(t>=1){ignition=0;audio.setEngine(0,0,false)}
    else audio.setEngine(.1+.62*Math.sin(t*Math.PI),0,true,save.loadout.chassisId)
  }
  if(phase==='welcome')return
  if(!playing()){
    if(phase==='grounds'){grounds?.draw(now);return}
    if(phase==='gallery')return
    if(phase!=='results')showroom(dt,now)
    return
  }
  if(phase==='green'&&ms>0&&ms<250)gov.sample(ms)
  if(gov.level!==level)applyLevel(gov.level)
  const w=race.world,c=player(),m=c.mc
  const reduced=save.settings.reducedMotion
  const {camera:cam}=kit
  for(const car of w.cars){
    const id=car.id
    const s=Math.abs(prevS[id]-car.s)>3?car.s:lerpWrap(prevS[id],car.s,alpha,track.length)
    const x=lerp(prevX[id],car.x,alpha)
    if(car===c){view.s=s;view.x=x}
    placeCar(groups[id],track.frameInto(frame,s,x),car,reduced?0:w.time,reduced)
  }
  const rival=w.cars[recoveryClock.target()]
  if(rival&&!reduced){
    // Frame both cars across the finish seam. Keep the horizon aligned to the track.
    const mix=.46*recoveryClock.focus()
    view.s+=mix*Math.max(-8,Math.min(8,fwd(track,c,rival)))
    view.x+=mix*(rival.x-c.x)
  }
  const hood=save.settings.camera==='hood'&&!m.aftertouch&&!rival
  punch=Math.max(0,punch-dt)
  view.pace=c.v/track.def.topSpeed
  view.wreck=!!m.aftertouch||!!rival
  view.steady=reduced
  const fov=drivingFov(hood,view.pace,(m.burning?6:c.boost?4:0)-punch*22,view.wreck,reduced)
  if(Math.abs(cam.fov-fov)>.04){cam.fov+=(fov-cam.fov)*(1-Math.exp(-dt*14));cam.updateProjectionMatrix()}
  view.yaw=reduced?0:c.yaw
  view.pitch=reduced?0:c.pitch
  view.roll=reduced?0:c.roll
  updateCamera(cam,track,view,hood?'hood':'chase',dt)
  for(const car of w.cars){
    const g=groups[car.id]
    g.visible=!car.mc.eliminated&&(car===c||car===rival||hood||!blocksChase(cam.position,groups[c.id].position,g.position,!g.visible))
  }
  applyCarLod(groups,cam.position,level,canvas.height * cam.projectionMatrix.elements[5] * .5)
  crew.update(w.cars,groups,reduced?0:w.time,w.mc.fog,level,w.mc.bounty,track)
  loot.update(w,groups,cam,level)
  pocketDisplay.update(c,groups[c.id],hood)
  fx.onEvents(events,w.cars,c.id)
  audio.onEvents(events,c.id,w.cars,track)
  if(frames%6===0||!!m.aftertouch!==recovering)hud.update(race)
  recovering=!!m.aftertouch
  audio.setEngine(motorRevs(c.v/track.def.topSpeed),c.draft,true,c)
  const rolling=c.v>1&&!c.spin&&!m.respawn&&!m.eliminated
  audio.setScrape(rolling&&c.onWall,rolling&&c.v>14?c.tireSlip:0,rolling?Math.abs(c.doorLoad):0)
  events.length=0
  fx.update(dt)
  if(!reduced&&!view.wreck){
    const [sx,sy]=fx.shakeOffset()
    cam.translateX(sx);cam.translateY(sy)
  }
  const pos=groups[c.id].position
  kit.focus(pos.x,pos.y,pos.z)
  const id=w.track.def.id
  const progress=id==='indy'?(m.bricks>0?5:0):id==='darlington'?Math.min(5,m.stripe):id==='talladega'?m.bigOne:0
  kit.setAtmosphere(w.mc.fog,Math.max(0,c.lap)/Math.max(1,w.track.def.laps-1),reduced?0:w.time,progress)
  kit.render()
  hud.aim(race,groups,cam)
  frames++
  count.step(phase==='countdown'?Math.min(2,Math.max(0,3-Math.ceil(race.countdown))):w.time<.7?3:4)
}
const loop=createLoop({step:advance,render,rate:()=>playing()?recoveryClock.rate():1})
loop.onHidden=()=>{
  audio.suspend()
  if(!practice){save.lastVisitMs=Date.now();writeSave(save)}
  pause()
}
function resize(){
  kit.resize()
  fx.setViewportHeight(canvas.height)
  if(loop.paused||phase==='results')kit.render()
}
portrait.addEventListener('change',()=>{
  resize()
  if(!isTouch)return
  if(upright()){loop.pause();audio.suspend();pause();ov.showRotate()}
  else{
    ov.hideRotate()
    if(playing())pause()
    else{loop.resume();audio.resume()}
  }
})
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||upright())return
  if(!playing()&&!practice){
    const amount=salvage(save,Date.now())
    if(amount)ov.toast('Welcome back! +'+amount+' Scrap')
    if(phase==='hub'&&amount)openHub()
    loop.resume()
  }
  if(!loop.paused||radioOpen)audio.resume()
})
if(!isTouch)window.addEventListener('blur',()=>{if(!radioOpen)pause()})
window.addEventListener('pagehide',()=>{if(!practice){save.lastVisitMs=Date.now();writeSave(save)}})
window.addEventListener('keydown',e=>{
  if(settingsOpen()||radioOpen||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return
  if(e.code==='KeyF'&&document.fullscreenEnabled){
    e.preventDefault()
    void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>ov.toast('Fullscreen unavailable'))
  }
  if(e.code==='Escape'&&phase==='results'){openHub();return}
  if(e.code!=='Escape'&&e.code!=='KeyP')return
  if(ov.pauseVisible)resume()
  else if(playing())pause()
})
// Poll Start outside the simulation so the player can resume with the gamepad.
function checkStart(e:GamepadEvent){
  let held=false
  const poll=()=>{
    const pad=navigator.getGamepads()[e.gamepad.index]
    if(!pad)return
    const down=!!pad.buttons[9]?.pressed
    if(down&&!held&&!radioOpen&&!settingsOpen()&&!screen.querySelector('dialog[open]')){
      if(phase==='welcome')enterLobby()
      else if(arrival)arrival.proceed()
      else if(phase==='hub')start('brawl')
      else if(playing())loop.paused?resume():pause()
    }
    held=down
    requestAnimationFrame(poll)
  }
  poll()
}
window.addEventListener('gamepadconnected',checkStart)
// The driving drill and existing race probes open directly at the hub.
if(practice||testing)openHub()
else openWelcome()
if(upright()){loop.pause();ov.showRotate()}
loop.start()
registerDebug('ready',()=>true)
// Include the nearest gate even when the player pauses just past a miss.
registerDebug('gateContext',()=>{
  if(!playing()&&phase!=='results')return
  const c=player()
  return race.world.mc.pickups.filter(p=>p.kind==='gate'&&!p.risk).map(p=>({
    index:p.index+1,metres:Math.ceil(p.s-c.s),taken:c.mc.gateVisits[p.index]===c.lap,
  })).sort((a,b)=>Math.abs(a.metres)-Math.abs(b.metres))[0]
})
registerDebug('state',()=>({
  phase,mode,seed,paused:loop.paused,quality:level,stop:phase==='hub'?TOUR[save.stop].id:venue.id,
  camera:save.settings.camera,run:save.activeRun?.heat,
  ...(playing()||phase==='results'?{
    lap:lapOf(),laps:race.world.track.def.laps,playerPos:posOf(),playerX:player().x,elapsed:race.world.time,
    playerS:player().s,fieldSize:race.world.cars.length,chassis:player().look.chassisId,
    speed:player().v,mph:Math.round(player().v*2.23694),spin:player().spin,countdown:race.countdown,
    wheel:player().steering,yaw:player().yaw,lateral:player().vx,roll:player().roll,
    aftertouch:player().mc.aftertouch,recoveries:player().mc.aftertouchKOs,follow:recoveryClock.target(),rate:recoveryClock.rate(),
    pitch:player().pitch,fov:kit.camera.fov,viewDistance:kit.camera.position.distanceTo(groups[race.playerId].position),
    kicks:player().mc.kicks,charge:player().charge,boost:player().boost,tank:player().mc.tank,shunt:player().mc.shuntCooldown,doorLoad:player().doorLoad,
    patches:player().mc.patches,bank:player().mc.form.bank,form:player().mc.form.active?.def.id,
    formLeft:player().mc.form.left,variant:player().mc.form.active?.variant,formUses:player().mc.form.uses,
    forecast:predictForm(player().mc.patches,player().mc.loadout.cupClears,player().mc.form.chips),
    cpuForms:race.world.cars.reduce((n,c)=>n+(c===player()?0:c.mc.form.uses),0),
    item:player().mc.queue[0],pickups:race.world.mc.pickups.length,twist:race.world.mc.twist,event:race.world.mc.event,
    takedowns:player().mc.takedowns,score:player().mc.score,hull:player().mc.hull,soul:player().mc.soul
  }:{})
}))
registerDebug('renderInfo',()=>({
  level,profile:QUALITY_PROFILES[level].name,pixelRatio:kit.renderer.getPixelRatio(),
  calls:kit.renderer.info.render.calls,triangles:kit.renderer.info.render.triangles,...kit.renderer.info.memory,
}))
if(testing){
  registerDebug('corner',()=>{
    const c=player()
    const first=track.def.segments[0]
    c.s=(first.kind==='straight'?first.length:0)+80;c.x=0;c.v=track.def.topSpeed;c.vx=0
    c.mc.ghost=2;c.chargeSpent=c.onWall=c.onApron=false
    snapPrev()
  })
  registerDebug('simulate',(seconds:number,shift=true,seek=false)=>{
    for(let i=0;i<seconds*120&&playing();i++){
      const c=player(), tick=Math.round(race.world.time*120)+1
      // The Circuit test drives to the speed and boost rows with normal inputs.
      const fraction=c.s/race.world.track.length
      const pair=fraction<.32?0:fraction<.9?1:2
      const line=(3-((Math.max(0,c.lap)+pair)%3))%3
      const aim=seek?(line-1)*4.6:-3
      race.step(1/120,{steer:Math.max(-1,Math.min(1,(aim-c.x)*.8-c.vx*.14)),brake:false,throttle:1,useItem:tick%60===0,boost:tick%360<100,transform:shift&&tick%60===0})
      if(race.phase==='finished')finish()
      else if(race.phase==='green')phase='green'
    }
  })
}
