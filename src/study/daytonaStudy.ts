import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TRACKS } from '../data/tracks.ts'
import { buildTrack } from '../track/track.ts'
import { createScene } from '../render/scene.ts'
import { DEADLIGHT, site } from '../render/daytona.ts'
import { landmarkSite, landmarks } from '../render/daytonaLap.ts'
import { speedway } from '../render/indy.ts'
import { marsh } from '../render/darlington.ts'
import { pines } from '../render/talladega.ts'
import { crypt,type CryptView } from '../render/charlotte.ts'
import { bowl,type BowlView } from '../render/bristol.ts'
import { vegasSite,type VegasView } from '../render/vegas.ts'
import { createWorld } from '../sim/world.ts'
import { newCar } from '../sim/car.ts'
import { gates } from '../sim/patches.ts'
import { createLoot } from '../render/loot.ts'
import { buildTrackMesh } from '../render/trackMesh.ts'
import { buildCar,placeCar } from '../render/carMesh.ts'
import { updateCamera } from '../render/camera.ts'
import { defaultStudio } from '../data/studio.ts'
import { DRIVERS } from '../data/drivers.ts'
import { driverStage } from './driverStage.ts'
import type { CarState } from '../sim/types.ts'

const canvas=document.querySelector('canvas')!
const kit=createScene(canvas)
const {scene,camera,renderer}=kit
const stop=canvas.dataset.stop??'daytona'
const vegas=stop==='vegas',bristol=stop==='bristol',charlotte=stop==='charlotte',talladega=stop==='talladega'
const indy=stop==='indy',darlington=stop==='darlington',tour=indy||darlington
const hasGates=stop!=='daytona'
const track=buildTrack(TRACKS.find(t=>t.id===stop)!.track)
kit.setVenue(stop)
const course=buildTrackMesh(track)
scene.add(course)
const district=course.children.find(c=>c.userData[stop]) as T.Mesh
const drivers=driverStage()
const controls=new OrbitControls(camera,canvas)
controls.maxPolarAngle=Math.PI*.5
controls.minDistance=3
controls.maxDistance=200
controls.enablePan=false
const studio={...defaultStudio(),spoiler:'clean-deck',rims:'star-mags',glow:'off'}
const look={primary:vegas?'#db126d':'#ff2810',secondary:vegas?'#ffdf74':'#ff950e',label:'Phantom Coupe',chassisId:'phantom-coupe',number:13,sponsor:'Dead Heat',studio}
const phantom=buildCar(look,true)
const pilot=newCar(0,0,-4,look)
const world=createWorld(track,[pilot])
const loot=hasGates?createLoot(scene):null
if(hasGates)gates(world)
scene.add(phantom)

// The gray study uses the game's indexed section without the rest of the
// oval or atmospheric sprites. Keep sign lettering and cutouts in grayscale.
const gray=new T.Scene()
gray.background=new T.Color('#6d7178')
gray.fog=new T.Fog('#8c9097',143,298)
const geo=district.geometry.clone()
const start=district.userData[stop].lap
geo.setIndex(Array.from(geo.index!.array.slice(start)))
geo.computeVertexNormals()
const shades=geo.getAttribute('color')
for(let i=0;i<shades.count;i++){
  const value=.47+.53*Math.sqrt((shades.getX(i)+shades.getY(i)+shades.getZ(i))/3)
  shades.setXYZ(i,value,value,value)
}
const model=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xdadada,vertexColors:true,roughness:.78,side:T.DoubleSide}))
if(hasGates){
  model.material.map=(district.material as T.MeshBasicMaterial).map
  model.material.alphaTest=.42
  model.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=vec3(.14+.86*dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
    `)
  }
}
model.castShadow=model.receiveShadow=true
gray.add(model)
const pad=new T.Mesh(new T.PlaneGeometry(680,680),new T.MeshStandardMaterial({color:0x76787a}))
pad.rotation.x=-Math.PI/2
pad.position.set(604,-.09,20)
pad.receiveShadow=true
gray.add(pad)
const key=new T.DirectionalLight(0xfff9f1,2.3)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
key.shadow.bias=-.00045
key.shadow.normalBias=.049
key.shadow.radius=3
const fill=new T.DirectionalLight(0xe4efff,.86)
fill.position.set(-50,13,-15)
gray.add(key,key.target,fill,new T.HemisphereLight(0xe9f1ff,0xb9bdce,1.22))
function gallery(x:number,d:number,h:number,focus:number,level:number,fov:number){
  const at=site(track,DEADLIGHT.inn)
  const [a,b,c]=at(x,d,h),[u,v,w]=at(focus,-1,level)
  return [a,c,b,u,w,v,fov]
}
function vista(name:keyof typeof landmarks,range:number,h:number,shift=0){
  const at=landmarkSite(track,name)
  const [x,y,z]=at(shift,-range,h*1.27),[u,v,w]=at(0,0,h)
  return [x,z,y,u,w,v,39]
}
function stripView(name:VegasView,range:number,h:number,shift:number){
  const at=vegasSite(track,name)
  const [x,y,z]=at(shift,-range,h*1.21),[u,v,w]=at(0,0,h)
  return [x,z,y,u,w,v,38]
}
function bowlView(name:BowlView,range:number,h:number,shift:number){
  const at=site(track,bowl[name])
  const [x,y,z]=at(shift,-range,h+7),[u,v,w]=at(0,0,h)
  return [x,z,y,u,w,v,41]
}
function cryptView(name:CryptView,range:number,h:number,shift:number){
  return monument(crypt[name],range,h,shift)
}
function monument(anchor:Parameters<typeof site>[1],range:number,h:number,shift:number){
  const at=site(track,anchor)
  const [x,y,z]=at(shift,-range,h+6),[u,v,w]=at(0,0,h)
  return [x,z,y,u,w,v,41]
}
const home={
  Finish:[-67,-9,12,14,4,10,35],
  Grandstand:[42,-42,15,88,24,15,35],
  Crowd:[57,6,6.4,64,21,6.6,34]
}
const views:Record<string,number[]>=indy?{
  ...home,
  Pagoda:[-136,1,36,-72,-96,31,41],
  Pylon:[28,4,25,87,-36,25,43],
  Wings:monument(speedway.Wings,102,29,19),
  Banshee:monument(speedway.Banshee,125,40,12),
  Airship:monument(speedway.Airship,96,31,15),
  Engine:monument(speedway.Engine,112,30,22),
  Cup:monument(speedway.Cup,111,32,16),
  Chimes:monument(speedway.Chimes,122,36,-19)
}:darlington?{
  ...home,
  Mill:[-151,-3,35,-74,-90,26,38],
  Loom:monument(marsh.Loom,89,24,23),
  Jaws:monument(marsh.Jaws,93,27,11),
  House:monument(marsh.House,87,21,-22),
  Queen:monument(marsh.Queen,98,25,24),
  Crane:monument(marsh.Crane,103,26,-19),
  Harvest:monument(marsh.Harvest,116,35,16)
}:talladega?{
  Finish:[-65,-12,12,14,5,10,34],
  Tower:[-157,-44,35,-84,-106,23,37],
  Pumps:monument(pines.Pumps,84,21,23),
  Raven:monument(pines.Raven,120,37,16),
  Mill:monument(pines.Mill,87,20,-27),
  Grip:monument(pines.Grip,111,32,17),
  Barn:monument(pines.Barn,106,30,22),
  Hound:monument(pines.Hound,118,36,-16),
  Grandstand:[40,-43,16,90,26,14,34],
  Crowd:[58,8,6.4,64,22,6.6,34],
}:charlotte?{
  Finish:[-62,-10,12,14,5,10,34],
  Clock:cryptView('Clock',130,39,17),
  Cathedral:cryptView('Cathedral',124,39,-22),
  Rail:cryptView('Rail',113,32,37),
  Queen:cryptView('Queen',124,37,-15),
  Orrery:cryptView('Orrery',112,32,14),
  Vault:cryptView('Vault',101,26,17),
  Grandstand:[40,-43,16,90,26,14,34],
  Crowd:[58,8,6.4,64,22,6.6,34],
}:bristol?{
  Finish:[-64,-9,12,15,6,9,33],
  Foundry:bowlView('Foundry',113,36,-29),
  Bell:bowlView('Bell',110,42,18),
  Warden:bowlView('Warden',117,42,-15),
  Sands:bowlView('Sands',104,40,14),
  Box:bowlView('Box',103,34,-16),
  Colossus:[-25,-46,64,77,-176,37,43],
  Grandstand:[33,-36,15,82,27,19,37],
  Crowd:[59,7,6.4,64,21,6.6,34],
  Overview:[244,-32,207,73,-180,9,65],
}:vegas?{
  Finish:[-68,-11,11,17,5,9,32],
  Marquee:stripView('Marquee',100,26,-14),
  Dice:stripView('Dice',92,23,17),
  Palace:stripView('Palace',155,32,-24),
  Roulette:stripView('Roulette',108,28,-26),
  Fountains:stripView('Fountains',120,24,-29),
  Aces:stripView('Aces',115,29,-6),
  Grandstand:[35,-29,13,68,24,13,33],
  Crowd:[59,8,6.4,64,22,6.6,34],
}:{
  Finish:[-72,-12,14,14,8,9,32],
  Tower:vista('Tower',97,24,-28),
  Beacon:vista('Beacon',108,26,-23),
  Wreck:vista('Wreck',114,25,-17),
  Midway:vista('Midway',112,30,-12),
  Chapel:vista('Chapel',124,30,-24),
  Hollow:vista('Hollow',83,15,26),
  Grandstand:[509,-29,13,545,24,13,33],
  Crowd:[539,9,6.4,544,23,6.6,34],
  Inn:[626,-7,10.2,670,52,8.56,30.5],
  Rooms:gallery(-13.85,-11.8,10.55,-13.4,10.25,25),
  Sign:[573,18,5.5,600,35,12.4,46],
  Reveal:[571,-4,5.4,633,42,12,33],
  Overview:[595,-137,76,619,33,8,39],
}
const lineup=document.querySelector<HTMLSelectElement>('#lineup')!
for(const [i,d] of DRIVERS.entries())lineup.add(new Option('#'+String(d.number).padStart(2,'0')+'  '+d.name,String(i)))
lineup.onchange=()=>select('Drivers')
const distance=document.querySelector<HTMLInputElement>('#distance')!
const output=document.querySelector('output')!
const controlsPanel=document.querySelector('footer')!
distance.min='0'
distance.max=String(Math.floor(track.length))
const lapSelect=document.querySelector<HTMLSelectElement>('#shift')!
let lap=charlotte?track.def.laps-1:0
if(charlotte){
  lapSelect.hidden=false
  for(let i=0;i<track.def.laps;i++)lapSelect.add(new Option('Lap '+(i+1)+' · '+(8+i)+':00',String(i)))
  lapSelect.value=String(lap)
  lapSelect.onchange=()=>{lap=Number(lapSelect.value);draw()}
}
let progress=0
if(talladega){
  lapSelect.hidden=false
  lapSelect.setAttribute('aria-label','Best chain')
  lapSelect.add(new Option('No chain','0'))
  lapSelect.add(new Option('The Big One ×2','2'))
  lapSelect.onchange=()=>{progress=Number(lapSelect.value);draw()}
}
if(tour){
  lapSelect.hidden=false
  lapSelect.setAttribute('aria-label','Track goal')
  if(indy){
    lapSelect.add(new Option('Before bricks','0'))
    lapSelect.add(new Option('Bricks earned','5'))
  }else for(let i=0;i<=5;i++)lapSelect.add(new Option('Stripe · '+i+' s',String(i)))
  lapSelect.onchange=()=>{progress=Number(lapSelect.value);draw()}
}
let view=indy?'Banshee':darlington?'Harvest':talladega?'Grip':charlotte?'Queen':bristol?'Warden':vegas?'Marquee':'Midway',night=true,lane=-4,playing=false,s=550,last=0
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,time=0
const race=()=>view==='Chase'||view==='Hood'

function draw(){
  if(view==='Drivers'){
    drivers.pose(lineup.selectedIndex,time)
    renderer.render(drivers.scene,camera)
  }else if(night||race()){
    kit.setAtmosphere(false,lap/(track.def.laps-1),time,progress)
    if(loot){
      if(race()){
        pilot.s=s
        pilot.x=lane
        pilot.lap=lap
        world.time=time
        loot.update(world,[phantom],camera,kit.level)
      }else loot.clear()
    }
    kit.render()
  }
  else renderer.render(gray,camera)
}
function position(dolly=0){
  const moving=race()
  controls.enabled=!moving
  controlsPanel.hidden=!moving
  lineup.hidden=view!=='Drivers'
  controls.minDistance=view==='Drivers'?1.15:3
  phantom.visible=moving
  if(moving){
    camera.fov=68
    const state={s,x:lane,v:70,vx:0,spin:0,yaw:0,roll:0,pitch:0} as CarState
    updateCamera(camera,track,state,view==='Chase'?'chase':'hood',0)
    const frame=track.frame(s,lane)
    placeCar(phantom,frame,state,0)
    kit.focus(...frame.pos)
    distance.value=String(s)
    output.value=Math.round(s)+' m'
  }else if(view==='Drivers'){
    camera.up.set(0,1,0)
    const angle=.48+dolly
    camera.position.set(-.2+Math.cos(angle)*3.85,2.02,Math.sin(angle)*3.85)
    controls.target.set(-.2,1.57,0)
    camera.fov=36*Math.max(1,1/camera.aspect)
    controls.update()
  }else{
    const [x,z,y,u,v,h,fov]=views[view]
    camera.up.set(0,1,0)
    camera.position.set(x,y,z).lerp(new T.Vector3(u,h,v),dolly)
    camera.fov=Math.min(87,fov*Math.max(1,1.55/camera.aspect))
    controls.target.set(u,h,v)
    controls.update()
    if(hasGates)pad.position.set(u,bristol?-6:-.09,v)
    const r=view==='Overview'?122:view==='Reveal'?67:42
    key.target.position.set(u,h,v)
    key.position.set(u-47,h+102,v-69)
    Object.assign(key.shadow.camera,{near:1,far:286,left:-r,right:r,top:r,bottom:-r})
    key.shadow.camera.updateProjectionMatrix()
  }
  camera.updateProjectionMatrix()
  draw()
}
function select(name:string){
  view=name
  vistas.value=Object.hasOwn(views,name)&&name!=='Crowd'&&name!=='Rooms'?name:''
  if(!race())playing=false
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-view]'))b.setAttribute('aria-pressed',String(b.textContent===name))
  light.disabled=race()||view==='Drivers'
  light.textContent=light.disabled||night?'Night':'Clay'
  motion.disabled=!night&&!light.disabled
  lapSelect.disabled=motion.disabled||view==='Drivers'
  play.textContent=playing?'Pause':'Drive'
  position()
}
function button(id:string,label:string,action:()=>void){
  const el=document.createElement('button')
  el.textContent=label
  el.onclick=action
  document.getElementById(id)!.append(el)
  return el
}
const vistas=document.querySelector<HTMLSelectElement>('#vistas')!
for(const name of Object.keys(views))if(name!=='Rooms'&&name!=='Crowd')vistas.add(new Option(name,name))
if(hasGates)for(let i=0;i<(vegas?2:3);i++)vistas.add(new Option('Gate '+(i+1),'gate'+i))
vistas.onchange=()=>{
  if(vistas.value.startsWith('gate')){
    s=world.mc.pickups[Number(vistas.value.slice(-1))*(vegas?2:1)].s-40
    playing=false
    select(view==='Hood'?'Hood':'Chase')
  }else select(vistas.value)
}
for(const name of ['Crowd',...(hasGates?[]:['Rooms']),'Drivers','Chase','Hood'])button('views',name,()=>select(name)).dataset.view=''
const light=button('light','Clay',()=>{night=!night;select(view)})
const motion=button('light',running?'Freeze':'Animate',()=>{
  running=!running
  motion.textContent=running?'Freeze':'Animate'
})
const side=button('transport','Inside',()=>{
  lane=-lane
  side.textContent=lane>0?'Outside':'Inside'
  position()
})
function tick(t:number){
  const dt=last?Math.min(.09,(t-last)/1000):0
  last=t
  if(running)time+=dt
  if(playing){
    const next=s+dt*(charlotte||talladega||tour?track.def.topSpeed:bristol?47:76)
    if(charlotte&&next>=track.length){
      lap=(lap+1)%track.def.laps
      lapSelect.value=String(lap)
    }
    s=track.wrap(next)
    position()
  }else if(running&&(night||light.disabled))draw()
  requestAnimationFrame(tick)
}
const play=button('transport','Drive',()=>{
  playing=!playing
  play.textContent=playing?'Pause':'Drive'
  last=0
})
distance.oninput=()=>{
  s=Number(distance.value)
  playing=false
  select(view)
}
controls.addEventListener('change',()=>{if(controls.enabled)draw()})
window.addEventListener('resize',()=>{kit.resize();position()})
select(view)
requestAnimationFrame(tick)
function frame(name:string,t:number,dolly=0,lit=true,station=550,x=-4,stage=talladega||tour?progress:lap){
  if(charlotte)lap=stage
  if(talladega||tour)progress=stage
  running=playing=false
  time=t
  night=lit
  s=station
  lane=x
  if(name.startsWith('Driver-')){
    lineup.selectedIndex=Number(name.slice(7))
    view='Drivers'
  }else view=name
  position(dolly)
}
Object.assign(window,{study:{
  frame,
  length:track.length,
  drivers:DRIVERS.map(d=>[String(d.number).padStart(2,'0'),d.name]),
  render(name:string,lit:boolean,station=550,x=-4,t=1.1,stage=talladega||tour?progress:lap){
    frame(name,t,0,lit,station,x,stage)
    return canvas.toDataURL()
  },
  triangles:geo.index!.count/3
}})
