import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { blocksChase, updateCamera } from '../src/render/camera.ts'
import { defaultStudio, STUDIO_SECTIONS } from '../src/data/studio.ts'
import { CHASSIS } from '../src/data/chassis.ts'
import { Batch } from '../src/render/coachwork.ts'
import { makeHelmet, makeDriver } from '../src/render/pilot.ts'
import { drawLivery } from '../src/render/livery.ts'
import { chassisSpec, makeStockBody, addWheel, tireRadius } from '../src/render/stockBody.ts'
import { buildCar, disposeCar, updateShowCar, placeCar, setCarLow, lodNext } from '../src/render/carMesh.ts'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'

test('a drafting rival cannot eclipse the player, including across the finish line',()=>{
  const track=buildTrack(SHORT_TRACK)
  const cam=new THREE.PerspectiveCamera()
  updateCamera(cam,track,{s:2,x:3},'chase',0)
  const at=(s,x)=>new THREE.Vector3(...track.frame(s,x).pos)
  const player=at(2,3)
  assert(blocksChase(cam.position,player,at(track.length-3.2,3),false))
  assert(!blocksChase(cam.position,player,at(-3.2,0),true))
  assert(!blocksChase(cam.position,player,at(7.2,3),true))
  assert(!blocksChase(cam.position,player,at(2,5),false))
})

test('chase camera stays ~9.5 m from the car at 66 m/s (no speed-dependent lag)', () => {
  const track = buildTrack(SHORT_TRACK)
  const cam = new THREE.PerspectiveCamera()
  const car = { s: 5, x: 0, v: 66, vx: 0 }
  let min = Infinity, max = 0
  for (let i = 0; i < 180; i++) {
    car.s += 66 / 60
    updateCamera(cam, track, car, 'chase', 1 / 60)
    const p = track.frame(car.s, car.x).pos
    const d = Math.hypot(cam.position.x - p[0], cam.position.y - p[1], cam.position.z - p[2])
    if (i > 5) { min = Math.min(min, d); max = Math.max(max, d) }
  }
  assert.ok(min > 8.5 && max < 10.5, `distance ${min.toFixed(2)}..${max.toFixed(2)}`)
})

test('distance LOD has a hysteresis band at level 3', () => {
  assert.equal(lodNext(false, 126, 3), true)
  assert.equal(lodNext(true, 120, 3), true)   // inside the band: keep
  assert.equal(lodNext(false, 120, 3), false) // inside the band: keep
  assert.equal(lodNext(true, 114, 3), false)
  assert.equal(lodNext(true, 500, 2), false)
})

test('small projected rivals use silhouettes without reducing nearby or high-resolution cars',()=>{
  assert.equal(lodNext(false,100,1,360),true)
  assert.equal(lodNext(false,100,1,900),false)
  assert.equal(lodNext(false,78,1,360),false)
  assert.equal(lodNext(true,78,1,360),true)
  assert.equal(lodNext(true,40,3,120),false)
})

function finite(batch){
  assert.ok(batch.pos.length>0)
  assert.equal(batch.pos.length,batch.col.length)
  assert.ok(batch.pos.every(Number.isFinite))
  assert.ok(batch.col.every(Number.isFinite))
  assert.ok(batch.idx.every(i=>Number.isInteger(i)&&i>=0&&i*3<batch.pos.length))
}
const look={primary:'#ff2810',secondary:'#ff950e',number:13,label:'Test',sponsor:'Dead Heat'}
const parts=slot=>STUDIO_SECTIONS.find(c=>c.slot===slot).parts

test('six chassis fit all sockets, mounted hardware and atlas tiles to their own body',()=>{
  const bounds=new Set()
  for(const {id} of CHASSIS){
    const c=chassisSpec(id)
    assert.equal(c.id,id)
    for(const mount of [c.frontMount,c.hoodMount,c.rearMount,c.cockpitMount,...c.exhaustMounts]){
      assert.equal(mount.length,3);assert.ok(mount.every(Number.isFinite))
    }
    assert.ok(c.frontMount[0]>c.hoodMount[0]&&c.rearMount[0]<c.cockpitMount[0])
    assert.equal(c.wheelMounts.length,4)
    assert.equal(new Set(c.wheelMounts.map(w=>w.position.join(','))).size,4)
    for(const wheel of c.wheelMounts)assert.equal(wheel.position[1],wheel.radiusScale*tireRadius)
    bounds.add(c.underglowBounds.length)
    assert.equal(c.decalQuads.length,6)
    for(const {corners,uv:[x,y,w,h]} of c.decalQuads){
      assert.ok(corners.flat().every(Number.isFinite))
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1&&y+h<=1)
      const [a,b,d]=corners.map(p=>new THREE.Vector3(...p))
      assert.ok(b.sub(a).cross(d.sub(a)).length()>.01)
    }
    for(let i=0;i<10;i++){
      const studio=defaultStudio()
      for(const key of ['nose','hood','spoiler','rims','tires']){
        const options=parts(key)
        studio[key]=options[i%options.length].value
      }
      const b=new Batch()
      makeStockBody(b,{...look,chassisId:id,studio},true)
      addWheel(b,0,0,0,1,studio.secondary,true,studio.rims,studio.tires,id==='grave-rig')
      finite(b)
    }
  }
  assert.equal(bounds.size,6)
})

test('every roster helmet and selectable driver part builds valid colored geometry',()=>{
  const profiles=new Set()
  for(let i=0;i<8;i++){
    const b=new Batch()
    makeHelmet(b,i,false);makeDriver(b,i,false)
    finite(b)
    profiles.add(JSON.stringify(b.pos))
  }
  assert.equal(profiles.size,8)
  for(const {tab,slot,parts} of STUDIO_SECTIONS){
    if(tab!=='Driver')continue
    for(const p of parts){
      const studio={...defaultStudio(),[slot]:p.value}
      const b=new Batch()
      makeHelmet(b,studio,true);makeDriver(b,studio,true)
      finite(b)
    }
  }
})

// A recording canvas lets the Node suite verify the generated atlas and Three
// lifecycle without requiring WebGL, a server or a browser installation.
function mockCanvas(t){
  const previous=globalThis.document
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document})
  const ops=[]
  const ctx=new Proxy({},{
    get(obj,key){
      if(key==='createLinearGradient')return ()=>({addColorStop(){}})
      return obj[key]??((...args)=>ops.push([key,...args]))
    },
  })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  return ops
}
test('all 16 procedural patterns and all 100 block numbers paint distinct deterministic graphics',t=>{
  const ops=mockCanvas(t)
  function image(studio){
    ops.length=0
    const atlas=drawLivery({...look,studio},512)
    assert.equal(atlas.width,512)
    return JSON.stringify(ops)
  }
  assert.equal(new Set(parts('pattern').map(p=>image({pattern:p.value}))).size,16)
  assert.equal(new Set(parts('font').map(p=>image({font:p.value}))).size,4)
  assert.equal(new Set(Array.from({length:100},(_,i)=>image({number:String(i)}))).size,100)
  assert.equal(image({pattern:'zombie-camo'}),image({pattern:'zombie-camo'}))
  image({sponsor:'ABCDEFGHIJKLMN'})
  assert.ok(ops.filter(([k])=>k==='fillText').every(([,text])=>text==='ABCDEFGHIJKL'))
})

test('body load moves the cockpit without lifting the tire assembly or the contact patch',t=>{
  mockCanvas(t)
  const group=buildCar({...look,studio:defaultStudio()},true)
  const {instances,shadow,helmet}=group.userData
  const frame={pos:[0,0,0],tangent:[1,0,0],up:[0,1,0],right:[0,0,1],curvature:0}
  const car={s:25,v:72,vx:0,spin:0,steering:0,yaw:0,tireSlip:0,roll:.031,pitch:.018,mc:{stats:{}}}
  placeCar(group,frame,car,1)
  assert.ok(group.rotation.z>car.pitch)
  assert.ok(group.rotation.x>car.roll)
  assert.ok(helmet.rotation.z<0)
  for(const part of [instances,shadow]){
    const q=part.getWorldQuaternion(new THREE.Quaternion())
    assert.ok(q.angleTo(new THREE.Quaternion())<1e-6)
  }
  assert.ok(Math.abs(shadow.getWorldPosition(new THREE.Vector3()).y-.052)<1e-6)
  const normal=group.rotation.z
  placeCar(group,frame,car,0,true)
  assert.ok(group.rotation.z<normal)
  disposeCar(group)
})

test('preview swaps dispose every owned GPU resource exactly once, retaining only shared resources',t=>{
  mockCanvas(t)
  let shared
  for(let i=0;i<30;i++){
    const hero=i%3!==0
    const studio={...defaultStudio(),finish:parts('finish')[i%7].value,glow:parts('glow')[i%10].value,exhaust:parts('exhaust')[i%8].value}
    const group=buildCar({...look,studio},hero)
    const {high,low,owned,decals,wheels,instances,lights}=group.userData
    const atlas=high.children.find(m=>m.material===decals).geometry
    shared??=atlas
    assert.equal(atlas,shared)
    assert.ok(high.children.length<=(hero?6:3))
    assert.equal(wheels.length,hero?4:0)
    const resources=[...owned,decals,decals.map,low.material]
    if(hero){
      resources.push(instances)
      const before=lights.mesh.geometry.drawRange.count
      updateShowCar(group,1,true)
      assert.ok(lights.mesh.geometry.drawRange.count>before)
      assert.notEqual(wheels[0].rotation.z,0)
      assert.ok(instances.instanceMatrix.array.every(Number.isFinite))
      const state=Object.freeze({s:42,v:61,vx:-3,spin:0})
      placeCar(group,{pos:[1,2,3],tangent:[1,0,0],up:[0,1,0],right:[0,0,1]},state)
      assert.equal(lights.mesh.visible,false)
      assert.deepEqual(group.position.toArray(),[1,2,3])
      assert.ok(group.quaternion.toArray().every(Number.isFinite))
    }
    const events=new Map()
    for(const r of resources)r.addEventListener('dispose',()=>events.set(r,1+(events.get(r)??0)))
    const unexpected=()=>assert.fail('shared geometry disposed')
    shared.addEventListener('dispose',unexpected)
    setCarLow(group,true)
    assert.ok(low.visible&&!high.visible)
    disposeCar(group)
    disposeCar(group)
    assert.equal(events.size,resources.length)
    for(const r of resources)assert.equal(events.get(r),1)
    shared.removeEventListener('dispose',unexpected)
  }
})
