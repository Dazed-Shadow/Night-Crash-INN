import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {ITEMS,ITEM_MODES} from '../data/items.ts'
import {FORMS,FORM_TIME} from '../data/forms.ts'
import {PATCHES} from '../data/patches.ts'
import {TRACKS} from '../data/tracks.ts'
import {defaultStudio} from '../data/studio.ts'
import {buildTrack} from '../track/track.ts'
import {newCar} from '../sim/car.ts'
import {createWorld,stepWorld} from '../sim/world.ts'
import type {PowerId} from '../sim/types.ts'
import {buildCar,placeCar,updateShowCar} from '../render/carMesh.ts'
import {createFormFx} from '../render/formFx.ts'
import {createPocketDisplay,relicGeometry} from '../render/relics.ts'
import {createScene} from '../render/scene.ts'
import {buildTrackMesh} from '../render/trackMesh.ts'
import {createCrewFx} from '../render/crewFx.ts'
import {createLoot} from '../render/loot.ts'
import {createPowerFx} from '../ui/powerFx.ts'
import {updateCamera,resetCamera} from '../render/camera.ts'

const byId=(id:string)=>document.getElementById(id)!
const target=byId('target') as HTMLSelectElement
const select=byId('design') as HTMLSelectElement,slider=byId('time') as HTMLInputElement
const look={...defaultStudio(),spoiler:'clean-deck',rims:'star-mags',glow:'off',primary:'#654096',secondary:'#7ceee6'}
const paint={number:13,chassisId:'phantom-coupe',primary:look.primary,secondary:look.secondary,label:'Phantom Coupe',sponsor:'Dead Heat',studio:look}
const model=buildCar(paint,true),pilot=newCar(0,0,0,paint)
const kit=createScene(byId('studio') as HTMLCanvasElement)
const {renderer,camera}=kit
kit.setVenue('indy')
const controls=new OrbitControls(camera,renderer.domElement)
controls.enablePan=false
controls.maxPolarAngle=Math.PI*.5
controls.minDistance=2.1
controls.maxDistance=18
const scene=new T.Scene()
const forms=createFormFx(scene,()=>{},1)
const display=createPocketDisplay(scene)
scene.background=new T.Color('#0a1021')
scene.fog=new T.FogExp2('#131e39',.04)
scene.add(model,new T.HemisphereLight(0xd9f6ff,0x879bda,1.57))
const key=new T.DirectionalLight(0xffedda,2.32)
key.position.set(-5,9,3)
key.castShadow=true
key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4})
key.shadow.normalBias=.018
scene.add(key)
const edge=new T.DirectionalLight(0x70e5ff,2.8)
edge.position.set(4,3,-6)
scene.add(edge)
const deck=new T.Mesh(new T.CircleGeometry(48,128),new T.MeshStandardMaterial({color:'#18253b',roughness:.76}))
deck.rotation.x=-Math.PI/2
deck.position.y=-.023
deck.receiveShadow=true
scene.add(deck)
const inlay=new T.MeshBasicMaterial({color:0x7ceee6})
const rim=new T.Mesh(new T.RingGeometry(3.39,3.423,144),inlay)
rim.rotation.x=-Math.PI/2
scene.add(rim)
for(let i=0;i<64;i++){
  const a=i*Math.PI/32
  const mark=new T.Mesh(new T.BoxGeometry(.043,.027,i%4===0?.48:.16),inlay)
  mark.position.set(3.78*Math.sin(a),0,3.78*Math.cos(a))
  mark.rotation.y=a
  scene.add(mark)
}
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.31,roughness:.34,side:T.DoubleSide})
const relics=ITEMS.map(item=>{
  const mesh=new T.Mesh(relicGeometry(item.id as PowerId),metal)
  mesh.position.y=1.26
  mesh.castShadow=true
  scene.add(mesh)
  return mesh
})
const names=[...ITEMS.map(i=>i.name),...FORMS.flatMap(f=>[f.name,f.alt.name])]
for(const [index,label] of names.entries())select.add(new Option(label,String(index)))

const track=buildTrack(TRACKS.find(t=>t.id==='indy')!.track)
const looks=[paint,{...paint,number:44,primary:'#f88434',secondary:'#ffbc58',studio:undefined},{...paint,number:72,primary:'#26ffe6',secondary:'#cbffff',studio:undefined}]
const field=looks.map((look,i)=>buildCar(look,!i))
const cues=createPowerFx(byId('feedback'),byId('slot'),byId('slot'))
const crew=createCrewFx(kit.scene),loot=createLoot(kit.scene),pocket=createPocketDisplay(kit.scene)
let ready=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let index=0,seconds=0,playing=false,mode:'model'|'equipped'|'road'='model'
let trial:ReturnType<typeof prepare>|undefined
function prepare(alt:boolean){
  if(!ready){
    kit.scene.add(buildTrackMesh(track),...field)
    ready=true
  }
  const cars=looks.map((l,i)=>Object.assign(newCar(i,[105,122,88][i],0,l),{v:61,lap:0}))
  const world=createWorld(track,cars,417,{
    mode:'brawl',heat:0,driverId:'jason-vance',chassisId:'phantom-coupe',mods:[],ranks:{},perks:[],pact:'',
    patches:[0,0,0,0,0,0],items:ITEMS.map(i=>i.id),hull:1,spare:false,startPatches:0,bossId:''
  })
  world.mc.pickups.length=0
  cars[0].mc.queue=[ITEMS[index].id]
  const response=ITEMS[index].id==='pulse'?target.value:'hold'
  const opponent=alt?2:1
  if(response==='guard')cars[opponent].guard=3.5
  if(ITEMS[index].id==='magnet')for(let j=0;j<4;j++)world.mc.pickups.push({kind:'scrap',index:j,s:158+15*j,x:4,age:0})
  resetCamera(camera)
  return {world,playerId:0,alt,opponent,response,events:[] as string[]}
}
function road(){
  const r=trial!,w=r.world,c=w.cars[0],dt=1/120
  const input={steer:0,throttle:1,brake:false}
  while(w.time+dt*.5<seconds){
    const shoot=w.time>=.5&&w.time<.53
    const inputs=[{...input,useItem:shoot&&!r.alt,altItem:shoot&&r.alt},input,input]
    if(r.response==='steer'&&w.time>.55&&w.time<1.15)inputs[r.opponent]={...input,steer:1}
    stepWorld(w,inputs,dt)
    for(const e of w.events)if(e.power){
      cues.feedback(e,r,e.power)
      r.events.push(e.power.phase)
    }
  }
  const view=byId('camera').textContent,hood=view==='Hood'
  for(const car of w.cars)placeCar(field[car.id],track.frame(car.s,car.x),car,w.time)
  camera.fov=68
  camera.updateProjectionMatrix()
  updateCamera(camera,track,c,hood?'hood':'chase',0)
  if(view==='Overhead'){
    camera.up.set(1,0,0)
    camera.position.copy(field[0].position).add(new T.Vector3(-10,30,0))
    camera.lookAt(field[0].position)
  }
  kit.focus(...field[0].position.toArray())
  crew.update(w.cars,field,reduced.matches?0:w.time,false,0,-1,track)
  kit.setAtmosphere(false,0,reduced.matches?0:w.time)
  pocket.update(c,field[0],hood)
  loot.update(w,field,camera,0,view==='Overhead'?32:11)
  kit.render()
  cues.update(r,field,camera)
  byId('result').textContent=r.events.join(' → ')||'Ready'
}
function draw(){
  slider.value=String(seconds)
  byId('readout').textContent=seconds.toFixed(2)+' s'
  if(mode==='road'){road();return}
  const choice=FORMS[Math.floor((index-ITEMS.length)/2)]
  const isCar=!!choice||mode==='equipped'
  model.visible=isCar
  rim.visible=isCar
  for(const [i,mesh] of relics.entries())mesh.visible=i===index&&!isCar
  pilot.mc.queue=choice?[]:[ITEMS[index].id]
  pilot.mc.form.left=FORM_TIME-seconds
  pilot.mc.form.active=choice&&seconds<FORM_TIME&&seconds>0?{def:choice,variant:!!(index%2)}:null
  forms.begin(reduced.matches?0:seconds)
  forms.add(pilot,model)
  forms.end()
  display.update(pilot,model,false)
  updateShowCar(model,reduced.matches?0:seconds)
  renderer.render(scene,camera)
}
function reset(){
  const solo=mode==='model'&&index<ITEMS.length
  controls.enabled=mode!=='road'
  camera.up.set(0,1,0)
  camera.fov=Math.min(80,(solo?32:33)*Math.max(1,1.58/camera.aspect))
  camera.updateProjectionMatrix()
  if(solo)camera.position.set(.93,1.89,4.82)
  else camera.position.set(-7.6,3.53,-5.45)
  controls.target.set(0,solo?1.21:.97,0)
  controls.update()
}
function show(i:number,view:typeof mode='model',alt=false){
  index=i
  select.value=String(i)
  mode=view
  cues.reset()
  const power=i<ITEMS.length,item=ITEMS[i],choice=FORMS[Math.floor((i-ITEMS.length)/2)]
  const style=power?item:i%2?choice.alt:choice
  const action=power?ITEM_MODES[item.id]:undefined
  const isRoad=mode==='road'
  trial=isRoad?prepare(alt):undefined
  byId('slot').hidden=!isRoad
  target.hidden=!power||item.id!=='pulse'
  byId('camera').hidden=!isRoad
  byId('result').hidden=!isRoad
  byId('type').textContent=power?'Pocket power':(i%2?'Variant':'Base form')+'   /   '+choice.pair.map(p=>PATCHES[p].tag).join(' + ')
  byId('title').textContent=style.name
  byId('detail').textContent=power?item.description:(i%2?choice.alt:choice).perk+'    ·    '+(i%2?choice.alt:choice).penalty
  byId('mode').textContent=power?(view==='model'?'Equip':'Inspect'):(i%2?'Base':'Variant')
  byId('fire').hidden=byId('alt').hidden=!power
  if(action){
    byId('fire').textContent=action.primary
    byId('alt').hidden=!action.alt
    byId('alt').textContent=action.alt??''
  }
  byId('timeline').hidden=power&&!isRoad
  byId('weapons').setAttribute('aria-pressed',String(power))
  byId('forms').setAttribute('aria-pressed',String(!power))
  document.body.style.setProperty('--accent',style.color)
  inlay.color.set(style.color)
  seconds=power?0:2
  slider.max=String(isRoad?5:FORM_TIME)
  playing=isRoad
  reset()
  draw()
}
function play(){
  byId('play').textContent=playing?'Pause':'Play'
}
target.onchange=()=>{if(mode==='road'){show(index,mode,trial!.alt);play()}}
select.onchange=()=>{show(Number(select.value));play()}
byId('weapons').onclick=()=>show(0)
byId('forms').onclick=()=>{show(ITEMS.length);play()}
byId('mode').onclick=()=>{show(index<ITEMS.length?index:index%2?index-1:index+1,mode==='model'&&index<ITEMS.length?'equipped':'model');play()}
for(const id of ['fire','alt'])byId(id).onclick=()=>{show(index,'road',id==='alt');play()}
byId('reset').onclick=()=>{reset();draw()}
byId('camera').onclick=()=>{
  const b=byId('camera')
  b.textContent=b.textContent==='Chase'?'Hood':b.textContent==='Hood'?'Overhead':'Chase'
  resetCamera(camera)
  draw()
}
byId('play').onclick=()=>{
  if(seconds>=Number(slider.max)){
    if(mode==='road')show(index,mode,trial!.alt)
    seconds=0
    playing=true
  }else playing=!playing
  play()
}
byId('replay').onclick=()=>{if(mode==='road')show(index,mode,trial!.alt);seconds=0;playing=true;play()}
slider.oninput=()=>{
  const t=Number(slider.value)
  if(mode==='road'&&t<seconds)show(index,mode,trial!.alt)
  seconds=t;playing=false;play();draw()
}
controls.addEventListener('change',()=>{if(!playing&&mode!=='road')draw()})
window.onresize=()=>{kit.resize();reset();draw()}
let last=0
function tick(now:number){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(playing){
    seconds=Math.min(Number(slider.max),seconds+dt)
    draw()
    if(seconds>=Number(slider.max)){playing=false;play()}
  }
  requestAnimationFrame(tick)
}
show(4)
requestAnimationFrame(tick)
Object.assign(window,{bench:{names,frame(i:number,t:number,view:typeof mode='model',alt=false,angle=0){
  show(i,view,alt)
  playing=false;seconds=t
  if(angle){
    camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),angle).add(controls.target)
    controls.update()
  }
  play();draw()
  return trial?.events??[]
}}})
