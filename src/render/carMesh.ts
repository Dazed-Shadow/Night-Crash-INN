import * as THREE from 'three'
import type { CarLook, CarState } from '../sim/types.ts'
import type { TrackFrame } from '../track/track.ts'
import { DRIVERS } from '../data/drivers.ts'
import type { StudioLoadout } from '../data/studio.ts'
import { carStudio, drawLivery } from './livery.ts'
import { Batch, ink, carbon } from './coachwork.ts'
import type { Pt } from './coachwork.ts'
import { driverStudio, headPosition, makeDriver, makeHelmet } from './pilot.ts'
import { addWheel, chassisSpec, makeStockBody, tireRadius } from './stockBody.ts'
import type { ChassisRenderSpec } from './stockBody.ts'
import { distantPhantom, phantomDecal } from './phantom.ts'

const finish=(specular:string,shininess:number)=>new THREE.MeshPhongMaterial({
  vertexColors:true,specular,shininess,side:THREE.DoubleSide
})
const finishes=new Map([
  ['gloss-lacquer',finish('#757294',52)],
  ['matte-primer',finish('#161722',8)],
  ['metallic-flake',finish('#cacde8',82)],
  ['spectral-chrome',finish('#e1fbff',44)],
  ['neon-edge-glow',finish('#492351',26)],
  ['cursed-iridescent',finish('#ffcafa',65)],
])
const gloss=finish('#90a7ba',67)
const ectoGlass=finish('#91ffff',72)
// The dark backing precedes the translucent pane in the index buffer. Keep
// depth writes for the opaque shell and render both face orientations together.
ectoGlass.transparent=true
ectoGlass.forceSinglePass=true
const rubber=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})

// Bake paint-only reflections into the hull vertices. Avoid tinting glass, lights,
// rubber and the driver, even when a finish shares a single batch with them.
function paintBody(b:Batch,s:StudioLoadout){
  const color=new THREE.Color(s.primary)
  const silver=s.finish==='spectral-chrome',gold=s.finish==='haunted-gold'
  for(let i=0;i<b.col.length;i+=3){
    if(b.col[i]!==color.r||b.col[i+1]!==color.g||b.col[i+2]!==color.b)continue
    const x=b.pos[i],y=b.pos[i+1],z=b.pos[i+2]
    let r=color.r,g=color.g,bl=color.b
    const wave=.5+.5*Math.sin(x*1.9+y*4+z*2)
    if(silver||gold){
      const band=.42+.58*Math.cos(10*y-1.4*x)**2
      r=band*(gold?1.72:.64);g=band*(gold?.71:1.02);bl=band*(gold?.038:1.34)
    }else if(s.finish==='cursed-iridescent'){
      r+=.63*wave;g+=.25*(1-wave);bl+=.87
    }else if(s.finish==='metallic-flake'){
      const k=.16*Math.sin(137*x+y*19)**2
      r+=k;g+=k;bl+=k
    }else if(s.finish==='neon-edge-glow'){
      const k=Math.abs(z)>.8&&y>.86?2.5:.38
      r*=k;g*=k;bl*=k
    }
    const k=s.finish==='matte-primer'?1:1.06+.45*Math.min(1,y)
    b.col[i]=r*k;b.col[i+1]=g*k;b.col[i+2]=bl*k
  }
}

function distantCar():THREE.BufferGeometry{
  const b=new Batch()
  b.plate('#ffffff',0,.575,0,4.65,.744,1.947,.315)
  b.plate(carbon,-2.158,1.234,0,.409,.094,1.992)
  b.orb('#ffffff',-.214,1.458,0,.479,.561,.482,6)
  b.plate(ink,0,.15,0,3.73,.194,1.809)
  return b.geometry()
}
const lowGeo=distantCar()
let lowPhantom:THREE.BufferGeometry|undefined


const atlasMeshes=new Map<string,THREE.BufferGeometry>()
function decalGeometry(spec:ChassisRenderSpec):THREE.BufferGeometry{
  const old=atlasMeshes.get(spec.id)
  if(old)return old
  const p:number[]=[],uv:number[]=[],idx:number[]=[]
  for(const [tile,{corners:[a,b,c,d],uv:[u,v,w,h]}] of spec.decalQuads.entries()){
    if(spec.id==='phantom-coupe'){
      const n=tile<4?12:1,m=tile<4?10:1
      for(let row=0;row<=m;row++)for(let col=0;col<=n;col++){
        const i=p.length/3,s=col/n,t=row/m
        p.push(...phantomDecal(tile,s,t))
        uv.push(u+w*s,v+h*t)
        if(row&&col)idx.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
      }
      continue
    }
    const i=p.length/3
    p.push(...a,...b,...c,...d)
    uv.push(u,v,u+w,v,u+w,v+h,u,v+h)
    idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  atlasMeshes.set(spec.id,g)
  return g
}

// A shared, feathered contact patch keeps all tires grounded even with shadows disabled.
const shadowGeo=new THREE.PlaneGeometry(5.974,2.914).rotateX(-Math.PI/2)
let shadowMat:THREE.MeshBasicMaterial|undefined
function contactShadow():THREE.Mesh {
  if(!shadowMat){
    const c=document.createElement('canvas')
    c.width=256;c.height=128
    const g=c.getContext('2d')!
    g.filter='blur(8px)'
    g.fillRect(25,21,206,86)
    g.filter='blur(3px)'
    for(const x of [62,192]) for(const y of [25,103])g.fillRect(x-12,y-8,24,16)
    shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.65,depthWrite:false})
  }
  const plane=new THREE.Mesh(shadowGeo,shadowMat)
  plane.position.y=.052
  return plane
}


export const GLOW_COLORS:Record<string,string>={
  off:'#000000','blood-crimson':'#ff113a','ecto-cyan':'#26ffe6','pumpkin-orange':'#ff6a1a','toxic-lime':'#8dff2b',
  'midnight-violet':'#9645ff','bone-white':'#fff8dc','fire-flicker':'#ff5511','police-caution-flash':'#ff1536','spectral-rainbow':'#12ffeb'
}
export const EXHAUST_COLORS:Record<string,string>={
  'classic-blue':'#208aff','hellfire-orange':'#ff600d','ecto-green':'#1aff75','soul-purple':'#ac45ff',
  'lightning-arcs':'#7ceaff','ash-embers':'#ffac59','neon-crimson':'#ff0a42','white-hot-afterburner':'#fff8de'
}

// Reuse a small bank of crossed flame ribbons, headlight flares and neon ground
// rings for the lifetime of the model. All lights share one additive draw.
const lightMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,
  blending:THREE.AdditiveBlending,depthWrite:false,forceSinglePass:true})
function showLights(spec:ChassisRenderSpec,s:StudioLoadout){
  const g=new THREE.BufferGeometry()
  const pos=new THREE.BufferAttribute(new Float32Array(3*384),3).setUsage(THREE.DynamicDrawUsage)
  const col=new THREE.BufferAttribute(new Float32Array(4*384),4).setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position',pos);g.setAttribute('color',col)
  const idx:number[]=[]
  for(let i=0;i<384;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
  g.setIndex(idx)
  const mesh=new THREE.Mesh(g,lightMat)
  mesh.frustumCulled=false
  mesh.renderOrder=1
  const neon=new THREE.Color(GLOW_COLORS[s.glow]??'#000000')
  const hot=new THREE.Color(EXHAUST_COLORS[s.exhaust]??'#238cff')
  const white=new THREE.Color('#f5ffff')
  const {center:[cx,cy],length,width}=spec.underglowBounds
  const lamps:Pt[]=spec.id==='phantom-coupe'?[[2.38,.48,-.66],[2.38,.48,.66]]:
    [spec.mapPoint(2.421,.667,-.523),spec.mapPoint(2.421,.667,.523)]
  let i=0
  function point(x:number,y:number,z:number,c:THREE.Color,a:number){
    pos.setXYZ(i,x,y,z)
    col.setXYZW(i++,c.r,c.g,c.b,a)
  }
  const update=(time:number,rev:boolean)=>{
    i=0
    const pulse=.5+.5*Math.sin(34*time)
    if(s.glow==='spectral-rainbow')neon.setHSL(time*.22%1,1,.5)
    if(s.glow==='police-caution-flash')neon.set(Math.sin(time*6)>0?'#ff1141':'#156aff')
    const power=rev?.95+.36*pulse:s.glow==='fire-flicker'?.62+.27*pulse:.54+.12*Math.sin(time*3)
    if(s.glow!=='off')for(let j=0;j<20;j++){
      const [[a,d],[b,e]]=ground[j]
      point(cx+length*.53*a,cy,width*.541*d,neon,power)
      point(cx+length*.674*a,cy,width*.867*d,neon,0)
      point(cx+length*.674*b,cy,width*.867*e,neon,0)
      point(cx+length*.53*b,cy,width*.541*e,neon,power)
    }
    for(const [x,y,z] of lamps){
      const a=rev?.91+.29*pulse:.33
      for(let j=0;j<12;j++){
        const t=j*Math.PI/6,u=(j+1)*Math.PI/6
        point(x,y,z,white,a)
        point(x,y+Math.sin(t)*.235,z+Math.cos(t)*.578,white,0)
        point(x,y+Math.sin(u)*.235,z+Math.cos(u)*.578,white,0)
        point(x,y,z,white,a)
      }
    }
    if(rev)for(const [x,y,z] of spec.exhaustMounts){
      const ash=s.exhaust==='ash-embers',arc=s.exhaust==='lightning-arcs'
      for(let j=0;j<12;j++){
        const t=(time*3.3+j/12)%1
        const wave=Math.sin(42*time+5*j)
        const len=(.48+.39*t+.17*wave)*(s.exhaust==='white-hot-afterburner'?1.5:1)
        const r=ash?.017:arc?.031:.104*(1-.4*t)
        const dx=ash?x-len:x,dy=y+(ash?.22*t:arc?.121*wave:.018*wave)
        const dz=z+wave*.056
        point(dx,dy+r,dz,white,.84)
        point(dx,dy-r,dz-r,hot,.88)
        point(x-len-.151,dy+wave*.099,dz+.071,hot,0)
        point(x-len-.073,dy+wave*.099+r,dz,hot,.13)
      }
    }
    g.setDrawRange(0,i*1.5)
    pos.needsUpdate=col.needsUpdate=true
  }
  update(0,false)
  return {mesh,update}
}

// Two vertices per spoke, in winding order for the ring strips.
const ground=Array.from({length:20},(_,i)=>[i,i+1].map(j=>{
  const t=j*Math.PI/10
  const shape=(v:number)=>Math.sign(v)*Math.sqrt(Math.abs(v))
  return [shape(Math.cos(t)),shape(Math.sin(t))]
}))

const spectralBody=new THREE.MeshLambertMaterial({color:0x21ffea,emissive:0x087f8f,vertexColors:true,side:THREE.DoubleSide})

type Parts={
  shadow: THREE.Object3D
  body:THREE.Mesh
  stockFinish:THREE.Material
  high:THREE.Group
  low:THREE.Mesh<THREE.BufferGeometry,THREE.MeshLambertMaterial>
  helmet?:THREE.Mesh
  wheels:THREE.Object3D[]
  instances?:THREE.InstancedMesh
  lights?:ReturnType<typeof showLights>
  owned:THREE.BufferGeometry[]
  decals:THREE.MeshBasicMaterial
  spec:ChassisRenderSpec
  disposed:boolean
}
export type CarGroup=THREE.Group & {userData:Parts}

function turnWheels(u:Parts,rotation:number,steer:number){
  if(!u.instances)return
  for(let i=0;i<u.wheels.length;i++){
    const w=u.wheels[i]
    w.rotation.set(0,(w.position.z<0?Math.PI:0)+(w.position.x>0?steer:0),rotation*Math.sign(w.position.z),'YXZ')
    w.updateMatrix()
    u.instances.setMatrixAt(i,w.matrix)
  }
  u.instances.instanceMatrix.needsUpdate=true
}

export function buildCar(look:CarLook,isPlayer=false,damage=0):CarGroup{
  const group=new THREE.Group() as CarGroup
  const high=new THREE.Group()
  const owned:THREE.BufferGeometry[]=[]
  const spec=chassisSpec(look.chassisId)
  const s=carStudio(look)
  const batch=new Batch()
  makeStockBody(batch,look,isPlayer)
  paintBody(batch,s)
  const driver=look.driverId?DRIVERS.findIndex(d=>d.id===look.driverId):-1
  const pilot=look.studio?s:driverStudio(look.pilot??(driver>=0?driver:look.number%8))
  const bodyOffset:Pt=[spec.cockpitMount[0],spec.cockpitMount[1]-.91,spec.cockpitMount[2]]
  const headOffset:Pt=[bodyOffset[0]+headPosition[0],bodyOffset[1]+headPosition[1],bodyOffset[2]]
  const suit=new Batch()
  makeDriver(suit,pilot,isPlayer)
  batch.append(suit,bodyOffset)
  const head=new Batch()
  makeHelmet(head,pilot,isPlayer)
  let helmet:THREE.Mesh|undefined,instances:THREE.InstancedMesh|undefined
  let lights:Parts['lights']
  if(isPlayer){
    helmet=new THREE.Mesh(head.geometry(),head.hasAlpha?ectoGlass:gloss)
    helmet.position.set(...headOffset)
    helmet.castShadow=true
    lights=showLights(spec,s)
    owned.push(helmet.geometry,lights.mesh.geometry)
    high.add(helmet,lights.mesh)
  }else batch.append(head,headOffset)

  const wheels:THREE.Object3D[]=[]
  const wheel=new Batch()
  addWheel(wheel,0,0,0,1,s.secondary,isPlayer,s.rims,s.tires,spec.id==='grave-rig',spec.id==='phantom-coupe')
  if(isPlayer){
    instances=new THREE.InstancedMesh(wheel.geometry(),rubber,4)
    instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    owned.push(instances.geometry)
    high.add(instances)
  }
  for(const {position,radiusScale:r} of spec.wheelMounts){
    if(isPlayer){
      const w=new THREE.Object3D()
      w.position.set(...position);w.scale.setScalar(r)
      wheels.push(w)
    }else batch.append(wheel,position,[r,r,Math.sign(position[2])*r])
  }
  const mat=finishes.get(s.finish==='haunted-gold'?'spectral-chrome':s.finish)??finishes.get('gloss-lacquer')!
  const body=new THREE.Mesh(batch.geometry(),batch.hasAlpha?ectoGlass:mat)
  body.castShadow=true
  owned.push(body.geometry)
  const tex=new THREE.CanvasTexture(drawLivery(look,isPlayer?1024:256,damage))
  tex.colorSpace=THREE.SRGBColorSpace
  tex.anisotropy=4
  const decals=new THREE.MeshBasicMaterial({map:tex,alphaTest:.39,side:THREE.DoubleSide})
  const shadow=contactShadow()
  const {center,length,width}=spec.underglowBounds
  shadow.scale.set(length/4.74,1,width/2)
  shadow.position.x=center[0]
  high.add(body,new THREE.Mesh(decalGeometry(spec),decals),shadow)
  const phantom=spec.id==='phantom-coupe'
  const low=new THREE.Mesh(phantom?(lowPhantom??=distantPhantom()):lowGeo,new THREE.MeshLambertMaterial({color:s.primary,vertexColors:true,side:THREE.DoubleSide}))
  if(!phantom)low.scale.set(length/4.74,1+spec.cockpitMount[1]-.91,width/2)
  low.visible=false
  group.add(high,low)
  group.userData={body,stockFinish:body.material,high,low,helmet,wheels,instances,lights,owned,decals,spec,disposed:false,shadow}
  turnWheels(group.userData,0,0)
  return group
}

export function updateShowCar(group:THREE.Group,timeSeconds:number,rev=false):void{
  const u=group.userData as Parts
  if(u.disposed||!u.helmet)return
  u.helmet.rotation.y=.068*Math.sin(timeSeconds*1.25)
  u.helmet.rotation.z=rev?.029*Math.sin(timeSeconds*36):0
  turnWheels(u,rev?-timeSeconds*21:0,0)
  if(u.lights){
    u.lights.mesh.visible=true
    u.lights.update(timeSeconds,rev)
  }
}

// The only shared GPU resources are geometry for the six UV layouts, one shadow,
// distant silhouettes and the fixed material palette.
export function disposeCar(group:THREE.Group):void{
  const u=group.userData as Parts
  if(u.disposed)return
  u.disposed=true
  u.instances?.dispose()
  for(const geo of u.owned)geo.dispose()
  u.decals.map?.dispose()
  u.decals.dispose()
  u.low.material.dispose()
}

// Under load, simplify cars beyond 125 m. At every level, skip rendering fine
// mechanical detail when even a two-metre helmet-to-road silhouette is tiny.
export const LOD_FAR = 125
export const LOD_NEAR = 115

export function lodNext(isLow: boolean, dist: number, level: number, focalPx = Infinity): boolean {
  const far = Math.min(level >= 3 ? LOD_FAR : Infinity, Math.max(60, 2 * focalPx / 9))
  if (dist > far) return true
  if (dist < far * (LOD_NEAR / LOD_FAR)) return false
  return isLow
}

export function setCarLow(group: THREE.Group, low: boolean): void {
  const u = group.userData as CarGroup['userData']
  if (u.low.visible === low) return
  u.low.visible = low
  u.high.visible = !low
}

export function applyCarLod(groups: THREE.Group[], camPos: THREE.Vector3, level: number, focalPx = Infinity): void {
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i]
    setCarLow(g, lodNext((g.userData as CarGroup['userData']).low.visible, g.position.distanceTo(camPos), level, focalPx))
  }
}

const basis = new THREE.Matrix4()
const qBase = new THREE.Quaternion()
const qLocal = new THREE.Quaternion()
const eLocal = new THREE.Euler()
const vT = new THREE.Vector3()
const vU = new THREE.Vector3()
const vR = new THREE.Vector3()

// The nose follows the steering rack. Sideways motion can lag or even
// oppose that heading as the driver catches a slide or takes a hit.
export function placeCar(group: THREE.Group, frame: TrackFrame, car: CarState,time=0,reduced=false): void {
  group.position.set(frame.pos[0], frame.pos[1], frame.pos[2])
  vT.set(frame.tangent[0], frame.tangent[1], frame.tangent[2])
  vU.set(frame.up[0], frame.up[1], frame.up[2])
  vR.set(frame.right[0], frame.right[1], frame.right[2])
  basis.makeBasis(vT, vU, vR)
  qBase.setFromRotationMatrix(basis)
  // +vx moves toward the track's right; a positive rotation about +Y turns toward the left, hence the minus
  const driving=!!car.mc?.stats
  const slip=driving?Math.max(-.062,Math.min(.062,car.tireSlip*.009)):0
  const yaw = -(driving?car.yaw+slip:Math.atan2(car.vx,Math.max(car.v,1))) + (car.spin > 0 ? car.spin * 9 : 0)
  const u=group.userData as Parts
  const sprung=driving && !!u.instances
  const load=sprung && !reduced
  const roll = driving ? (load ? Math.tanh(car.roll*25)*.076 : car.roll) : Math.max(-.07,Math.min(.07,-car.vx*.012))
  const pitch = driving ? (load ? Math.tanh(car.pitch*60)*.044 : car.pitch) : 0
  eLocal.set(roll, yaw, pitch, 'YXZ')
  qLocal.setFromEuler(eLocal)
  group.quaternion.copy(qBase).multiply(qLocal)
  // Cancel body load on the unsprung assembly. Steering, wheel spin and
  // contact shadow still follow the track bank and the car's heading.
  if(u.instances){
    eLocal.set(roll,0,pitch,'YXZ')
    u.instances.quaternion.setFromEuler(eLocal).invert()
    u.shadow.quaternion.copy(u.instances.quaternion)
    u.shadow.position.set(u.spec.underglowBounds.center[0],.052,0).applyQuaternion(u.shadow.quaternion)
  }
  const dragon=car.mc?.parts===3&&car.mc.legend==='the-phantom-dragoon'
  u.body.material=dragon?spectralBody:u.stockFinish
  if(u.helmet){
    const turn=driving ? -car.steering + Math.min(.1,frame.curvature*3) : -car.vx*.026
    u.helmet.rotation.y=Math.min(.4,Math.max(-.4,turn*1.6-car.vx*.028))
    u.helmet.rotation.x=driving?-roll*.55:0
    u.helmet.rotation.z=driving?-pitch*.7:0
    turnWheels(u,-car.s/(tireRadius*u.spec.wheelMounts[0].radiusScale),turn)
    if(u.lights){
      u.lights.mesh.visible=!!car.look?.studio&&car.look.studio.glow!=='off'
      if(u.lights.mesh.visible)u.lights.update(time,false)
    }
  }
}
