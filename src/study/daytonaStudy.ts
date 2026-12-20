import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TRACKS } from '../data/tracks.ts'
import { buildTrack } from '../track/track.ts'
import { createScene } from '../render/scene.ts'
import { DEADLIGHT, site } from '../render/daytona.ts'
import { buildTrackMesh } from '../render/trackMesh.ts'
import { buildCar,placeCar } from '../render/carMesh.ts'
import { updateCamera } from '../render/camera.ts'
import { defaultStudio } from '../data/studio.ts'
import type { CarState } from '../sim/types.ts'

const canvas=document.querySelector('canvas')!
const kit=createScene(canvas)
const {scene,camera,renderer}=kit
const track=buildTrack(TRACKS.find(t=>t.id==='daytona')!.track)
const course=buildTrackMesh(track)
scene.add(course)
const district=course.children.find(c=>c.userData.daytona) as T.Mesh
const sky=scene.children.find(c=>c instanceof T.Mesh&&c.material instanceof T.ShaderMaterial)!
const controls=new OrbitControls(camera,canvas)
controls.maxPolarAngle=Math.PI*.5
controls.minDistance=3
controls.maxDistance=200
controls.enablePan=false
const studio={...defaultStudio(),spoiler:'clean-deck',rims:'star-mags',glow:'off'}
const phantom=buildCar({primary:'#ff2810',secondary:'#ff950e',label:'Phantom Coupe',chassisId:'phantom-coupe',number:13,sponsor:'Dead Heat',studio},true)
scene.add(phantom)

// The gray study shares the game's actual indexed section, excluding the rest
// of the oval, texture, luminous inserts and atmospheric sprites.
const gray=new T.Scene()
gray.background=new T.Color('#6d7178')
gray.fog=new T.Fog('#8c9097',143,298)
const geo=district.geometry.clone()
const start=district.userData.daytona.grounds
geo.setIndex(Array.from(geo.index!.array.slice(start)))
geo.computeVertexNormals()
const shades=geo.getAttribute('color')
for(let i=0;i<shades.count;i++){
  const value=.47+.53*Math.sqrt((shades.getX(i)+shades.getY(i)+shades.getZ(i))/3)
  shades.setXYZ(i,value,value,value)
}
const model=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xdadada,vertexColors:true,roughness:.78,side:T.DoubleSide}))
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
const views:Record<string,number[]>={
  Grandstand:[509,-29,13,545,24,13,33],
  Crowd:[539,9,6.4,544,23,6.6,34],
  Inn:[626,-7,10.2,670,52,8.56,30.5],
  Rooms:gallery(-13.85,-11.8,10.55,-13.4,10.25,25),
  Sign:[573,18,5.5,600,35,12.4,46],
  Reveal:[571,-4,5.4,633,42,12,33],
  Overview:[595,-137,76,619,33,8,39],
}
const distance=document.querySelector<HTMLInputElement>('#distance')!
const output=document.querySelector('output')!
const controlsPanel=document.querySelector('footer')!
let view='Grandstand',night=true,lane=-4,playing=false,s=550,last=0
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,time=0
const race=()=>view==='Chase'||view==='Hood'

function draw(){
  if(night||race()){
    kit.setAtmosphere(false,0,time)
    kit.render()
  }
  else renderer.render(gray,camera)
}
function position(dolly=0){
  const moving=race()
  controls.enabled=!moving
  controlsPanel.hidden=!moving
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
  }else{
    const [x,z,y,u,v,h,fov]=views[view]
    camera.up.set(0,1,0)
    camera.position.set(x,y,z).lerp(new T.Vector3(u,h,v),dolly)
    camera.fov=Math.min(87,fov*Math.max(1,1.55/camera.aspect))
    controls.target.set(u,h,v)
    controls.update()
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
  if(!race())playing=false
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-view]'))b.setAttribute('aria-pressed',String(b.textContent===name))
  light.disabled=race()
  light.textContent=race()||night?'Night':'Clay'
  motion.disabled=!night&&!race()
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
for(const name of [...Object.keys(views),'Chase','Hood'])button('views',name,()=>select(name)).dataset.view=''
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
    s+=dt*15
    if(s>675)s=450
    position()
  }else if(running&&(night||race()))draw()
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
function frame(name:string,t:number,dolly=0,lit=true,station=550,x=-4){
  running=playing=false
  time=t
  night=lit
  s=station
  lane=x
  view=name
  position(dolly)
}
Object.assign(window,{study:{
  frame,
  render(name:string,lit:boolean,station=550,x=-4,t=1.1){
    frame(name,t,0,lit,station,x)
    return canvas.toDataURL()
  },
  triangles:geo.index!.count/3
}})
