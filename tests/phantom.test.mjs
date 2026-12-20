import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/render/coachwork.ts'
import { Group, Scene } from 'three'
import { FORMS } from '../src/data/forms.ts'
import { createFormFx } from '../src/render/formFx.ts'
import { chassisSpec, tireRadius } from '../src/render/stockBody.ts'
import { distantPhantom, makePhantom, phantomDecal, phantomSockets } from '../src/render/phantom.ts'

const spec=chassisSpec('phantom-coupe')
const [axle,h,z]=spec.wheelMounts[1].position

test('both deployed Comet effects clear the rear body and exhaust tips',()=>{
  const scene=new Scene(),pose=new Group()
  pose.userData.spec=spec
  const fx=createFormFx(scene,()=>{},1)
  for(const variant of [false,true]){
    const active={def:FORMS.find(f=>f.id==='comet'),variant}
    fx.begin(0)
    fx.add({mc:{form:{active,left:6}},spin:0},pose)
    fx.end()
    const geo=scene.children.find(m=>m.visible).geometry
    const {position,chassis,surface}=geo.attributes
    const tips=new Set()
    for(let i=0;i<position.count;i++){
      if(surface.getX(i)!==1||position.getX(i)>-2.54)continue
      assert.ok(position.getX(i)*chassis.getX(0)<spec.exhaustMounts[0][0]-.13)
      tips.add(Math.sign(position.getZ(i)))
    }
    assert.equal(tips.size,2)
  }
  fx.dispose()
})

test('Phantom keeps the sculpted waist at both detail levels and clearance at steering lock',()=>{
  let high=0
  for(const hero of [true,false]){
    const b=new Batch()
    makePhantom(b,'#999999',hero,spec)
    if(hero)high=b.idx.length
    else assert.ok(b.idx.length<high*.35)
    assert.ok(b.hasAlpha)
    let waist=0,front=0,back=0
    for(let i=0;i<b.pos.length;i+=3){
      const x=b.pos[i],y=b.pos[i+1],w=Math.abs(b.pos[i+2])
      if(Math.abs(x)<.075)waist=Math.max(waist,w)
      if(Math.abs(x-axle)<.075)front=Math.max(front,w)
      if(Math.abs(x+axle)<.075)back=Math.max(back,w)
      if(w<.63)continue
      // Conservative cylinder around each spinning tire, sampled in wheel space.
      for(const turn of x>0?[-.4,-.2,0,.2,.4]:[0]){
        const dx=Math.abs(x)-axle,dz=w-Math.abs(z)
        if(Math.abs(dx*Math.sin(turn)+dz*Math.cos(turn))>.162)continue
        const radius=Math.hypot(dx*Math.cos(turn)-dz*Math.sin(turn),y-h)
        assert.ok(radius>tireRadius*spec.wheelMounts[1].radiusScale,`Wheel clearance at ${x},${y},${w}`)
      }
    }
    assert.ok(waist>.8&&waist<front*.80&&waist<back*.80)
  }
  const far=distantPhantom()
  assert.ok(far.index.count<high*.02)
  far.dispose()
})

test('Phantom reserves six named mounts clear of race numbers and mirrors both sides',()=>{
  const mounts=phantomSockets()
  assert.equal(new Set(mounts.map(m=>m.name)).size,6)
  for(const {point:[x,y,z]} of mounts){
    assert.ok([x,y,z].every(Number.isFinite))
    for(let i=0;i<6;i++)for(let s=0;s<=10;s++)for(let t=0;t<=10;t++){
      const [a,b,c]=phantomDecal(i,s/10,t/10)
      assert.ok(Math.hypot(x-a,y-b,z-c)>.075)
    }
  }
  for(let t=0;t<=10;t++){
    const [x,y,z]=phantomDecal(0,t/10,.51)
    const [a,b,c]=phantomDecal(1,1-t/10,.51)
    assert.ok(Math.hypot(x-a,y-b,z+c)<1e-8)
  }
})
