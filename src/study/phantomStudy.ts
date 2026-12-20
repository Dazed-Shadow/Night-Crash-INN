import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { defaultStudio } from '../data/studio.ts'
import { Batch } from '../render/coachwork.ts'
import { addWheel, chassisSpec, makeStockBody } from '../render/stockBody.ts'
import { makeDriver, makeHelmet, headPosition, makeSteeringWheel } from '../render/pilot.ts'
import { phantomSockets } from '../render/phantom.ts'

const studio={...defaultStudio(),spoiler:'clean-deck',rims:'star-mags',crest:'none',mask:'hockey-mask',
  visor:'classic-tint',primary:'#999999',secondary:'#7a7a7a',accent:'#bbbbbb',suitTrim:'#727272',
  helmetColor:'#909090',suitColor:'#383838',visorGlow:'#262626',glow:'off'}

function neutral(b:Batch,name:string,roughness:number,metalness:number){
  const geo=b.geometry(),col=geo.getAttribute('color')
  for(let i=0;i<col.count;i++){
    const gray=.30*col.getX(i)+.53*col.getY(i)+.17*col.getZ(i)
    col.setXYZ(i,gray,gray,gray)
  }
  const mat=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,side:T.DoubleSide})
  mat.name=name
  const finishes=[mat]
  const trim=mat.clone(),glass=mat.clone()
  trim.name='Satin trim'
  trim.roughness=.54
  trim.metalness=.16
  glass.name='Wind deflector'
  glass.transparent=true
  glass.forceSinglePass=true
  glass.roughness=.13
  glass.metalness=.05
  // The game batches by car. Separate the wind deflector and dark inserts for
  // material inspection and interoperable opaque surfaces in the GLB.
  const groups:number[][]=[[],[],[]]
  const pos=geo.getAttribute('position')
  const a=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3()
  for(let i=0;i<b.idx.length;i+=3){
    const x=b.idx[i],y=b.idx[i+1],z=b.idx[i+2]
    a.fromBufferAttribute(pos,x)
    d.fromBufferAttribute(pos,y).sub(a)
    e.fromBufferAttribute(pos,z).sub(a)
    if(d.cross(e).lengthSq()<1e-18)continue
    const group=b.hasAlpha&&col.getW(x)<1?2:name==='Coachwork'&&col.getX(x)<.07?1:0
    groups[group].push(x,y,z)
  }
  const order=groups.flat()
  geo.setIndex(order)
  if(groups[1].length||groups[2].length){
    finishes.push(trim,glass)
    let start=0
    groups.forEach((ids,i)=>{
      if(ids.length)geo.addGroup(start,ids.length,i)
      start+=ids.length
    })
  }
  const normals=geo.getAttribute('normal')
  for(let i=0;i<normals.count;i++){
    if(a.fromBufferAttribute(normals,i).lengthSq()<1e-9)normals.setXYZ(i,0,1,0)
  }
  const mesh=new T.Mesh(geo,finishes.length===1?mat:finishes)
  mesh.name=name
  mesh.castShadow=true
  mesh.receiveShadow=true
  return mesh
}

function assemble(id:string){
  const car=new T.Group(),driver=new T.Group(),spec=chassisSpec(id)
  car.name=id
  driver.name='Driver'
  const hull=new Batch(),wheel=new Batch(),pilot=new Batch(),head=new Batch()
  makeStockBody(hull,{...studio,studio,chassisId:id,number:13,label:'Study',sponsor:''},true)
  addWheel(wheel,0,0,0,1,studio.secondary,true,studio.rims,'classic',false,id==='phantom-coupe')
  const tire=neutral(wheel,'Wheel',.53,.18)
  for(const {position,radiusScale} of spec.wheelMounts){
    const part=tire.clone()
    part.name=(position[0]>0?'Front':'Rear')+(position[2]>0?' right':' left')
    part.position.set(...position)
    part.rotation.y=position[2]<0?Math.PI:0
    part.scale.setScalar(radiusScale)
    car.add(part)
  }
  makeDriver(pilot,studio,true,false)
  makeHelmet(head,studio,true)
  const helmet=neutral(head,'Helmet',.285,.32)
  helmet.position.set(...headPosition)
  driver.position.y=spec.cockpitMount[1]-.91
  driver.add(neutral(pilot,'Suit',.56,.08),helmet)
  const rim=new Batch()
  makeSteeringWheel(rim,studio,true)
  hull.append(rim,[0,driver.position.y,0])
  car.add(driver,neutral(hull,'Coachwork',.235,.49))
  if(id==='phantom-coupe')for(const {name,point} of phantomSockets()){
    const socket=new T.Object3D()
    socket.name=name
    socket.position.set(...point)
    car.add(socket)
  }
  return {car,driver}
}

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.92
document.body.prepend(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.05,90)
const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=3
controls.maxDistance=19
controls.maxPolarAngle=Math.PI*.495
controls.enablePan=false
const phantom=assemble('phantom-coupe'),classic=assemble('classic-stock')
classic.car.visible=false
scene.add(phantom.car,classic.car)

const rig=new T.Scene()
rig.background=new T.Color(.088,.088,.088)
function strip(x:number,y:number,z:number,w:number,h:number,intensity:number){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(intensity,intensity,intensity)}))
  mesh.position.set(x,y,z)
  mesh.lookAt(0,0,0)
  rig.add(mesh)
}
strip(0,4.6,2.8,11,.27,12)
strip(0,2.4,-4.6,12,1.25,7)
strip(-4.9,2.3,-1.4,4.4,1.6,3)
strip(5,1.3,2.8,2.1,5.8,3)
strip(-1,4,.2,6,1.5,1)
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(rig,.015,.1,28,{size:256}).texture
pmrem.dispose()
const sun=new T.DirectionalLight(0xffffff,.98)
sun.position.set(-3.4,6,2)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:.5,far:15})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.bias=-.00015
sun.shadow.normalBias=.009
sun.shadow.radius=5
scene.add(sun,new T.HemisphereLight(0xffffff,0x707070,.44))
scene.background=new T.Color(0x262626)
scene.fog=new T.FogExp2(0x262626,.032)
const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0x363636,roughness:1}))
floor.rotation.x=-Math.PI/2
floor.receiveShadow=true
scene.add(floor)
function shadow(x:number,z:number,w:number,h:number,opacity:number){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const g=c.getContext('2d')!,gradient=g.createRadialGradient(128,128,0,128,128,128)
  gradient.addColorStop(0,'black')
  gradient.addColorStop(.48,'rgba(0,0,0,.84)')
  gradient.addColorStop(1,'transparent')
  g.fillStyle=gradient
  g.fillRect(0,0,256,256)
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity,depthWrite:false}))
  m.rotation.x=-Math.PI/2
  m.position.set(x,.004,z)
  scene.add(m)
}
shadow(0,0,6.55,3.5,.88)
for(const s of [-1,1])for(const t of [-1,1])shadow(1.49*s,.962*t,1,.69,.96)

const views:Record<string,number[]>={
  'Three-quarter':[-1.04,.305,1,6.02],Profile:[0,.08,1,5.83],Rear:[-1,.105,0,5.19],
  Front:[1,.139,0,5.19],Nose:[.92,.36,1,6.02],Plan:[0,1,.001,5.7]
}
let angle='Three-quarter',running=false,markers=false
function frame(view:string){
  angle=view
  const [x,y,z,span]=views[view],pilot=phantom.driver.visible
  const headOn=view==='Rear'||view==='Front'
  const fit=Math.max(span/camera.aspect,pilot?3.42:2.6,view==='Plan'?3.28:0,headOn?3.58:0)
  controls.target.set(0,pilot?.965:.652,0)
  camera.position.set(x,y,z).setLength(fit/(2*Math.tan(camera.fov*Math.PI/360))).add(controls.target)
  controls.update()
  for(const button of document.querySelectorAll('button[data-view]'))button.setAttribute('aria-pressed',String(button.textContent===angle))
  render()
}
const tags=phantomSockets().map(({name,point})=>{
  const tag=document.createElement('span')
  tag.className='marker'
  tag.textContent=name
  document.body.append(tag)
  return {tag,pos:new T.Vector3(...point)}
})
function render(){
  renderer.render(scene,camera)
  for(const {tag,pos} of tags){
    tag.hidden=!markers||classic.car.visible||pos.z*camera.position.z<-.5
    const v=pos.clone().project(camera)
    tag.style.left=Math.max(6,Math.min(innerWidth-tag.offsetWidth-6,(1+v.x)*.5*innerWidth))+'px'
    tag.style.top=(1-v.y)*50+'%'
  }
}
function resize(){
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  frame(angle)
}
function button(id:string,label:string,action:()=>void,view=false){
  const el=document.createElement('button')
  el.textContent=label
  if(view)el.dataset.view=''
  el.onclick=action
  document.getElementById(id)!.append(el)
  return el
}
for(const key of Object.keys(views))button('views',key,()=>frame(key),true)
const swap=button('tools','Classic Stock',()=>{
  classic.car.visible=!classic.car.visible
  phantom.car.visible=!classic.car.visible
  document.querySelector('h1')!.textContent=classic.car.visible?'Classic Stock':'Phantom Coupe'
  swap.textContent=classic.car.visible?'Phantom Coupe':'Classic Stock'
  render()
})
const pilot=button('tools','Show driver',()=>{
  const visible=!phantom.driver.visible
  phantom.driver.visible=classic.driver.visible=visible
  pilot.textContent=visible?'Hide driver':'Show driver'
  frame(angle)
})
const pins=button('tools','Accent mounts',()=>{
  markers=!markers
  if(classic.car.visible)swap.click()
  pins.setAttribute('aria-pressed',String(markers))
  render()
})
function sweep(){
  if(!running)return
  scene.environmentRotation.y+=.014
  render()
  requestAnimationFrame(sweep)
}
const light=button('tools','Sweep light',()=>{
  running=!running
  light.setAttribute('aria-pressed',String(running))
  if(running)sweep()
  else{scene.environmentRotation.y=0;render()}
})
controls.addEventListener('change',render)
addEventListener('resize',resize)
phantom.driver.visible=classic.driver.visible=false
resize()
async function glb(){
  const binary=await new GLTFExporter().parseAsync(phantom.car,{binary:true}) as ArrayBuffer
  const file=new Blob([binary],{type:'model/gltf-binary'})
  const reader=new FileReader()
  return new Promise<string>((resolve,reject)=>{
    reader.onload=()=>resolve(String(reader.result).split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(file)
  })
}
Object.assign(window,{study:{frame,glb}})
