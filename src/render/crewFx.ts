import * as THREE from 'three'
import type { CarState } from '../sim/types.ts'
import { shiftMarks, MAX_SHIFT_QUADS } from './shiftMarks.ts'
import type { Track } from '../track/track.ts'
import { createFormFx } from './formFx.ts'

// One additive batch for exhaust, guard rings, lens glows and incoming pulse markers.
// Points are in car space and follow the same banked, interpolated pose as the body.
export function createCrewFx(scene:THREE.Scene){
  const capacity=16
  const forms=createFormFx(scene,pt,capacity)
  const limit=capacity*(210+MAX_SHIFT_QUADS)
  const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
  const positions=new THREE.BufferAttribute(new Float32Array(limit*12),3).setUsage(THREE.DynamicDrawUsage)
  const colors=new THREE.BufferAttribute(new Float32Array(limit*16),4).setUsage(THREE.DynamicDrawUsage)
  const geo=new THREE.BufferGeometry()
  const indices:number[]=[]
  for(let i=0;i<4*limit;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  geo.setAttribute('position',positions)
  geo.setAttribute('color',colors)
  geo.setIndex(indices)
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,
    forceSinglePass:true,
  }))
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=2
  scene.add(mesh)
  const p=new THREE.Vector3()
  let n=0
  let pose:THREE.Group
  function pt(x:number,y:number,z:number,r:number,g:number,b:number,a:number){
    p.set(x,y,z).applyQuaternion(pose.quaternion).add(pose.position)
    vertex(p.x,p.y,p.z,r,g,b,a)
  }
  function vertex(x:number,y:number,z:number,r:number,g:number,b:number,a:number){
    positions.setXYZ(n,x,y,z)
    colors.setXYZW(n++,r,g,b,a)
  }
  function ring(warning:boolean,clock:number,tone=0){
    const r=warning||tone?1:.05, g=warning||tone===1?.045:tone===2?.67:.8, b=warning||tone?.07:1
    const h=warning?1.25+.13*Math.cos(clock*14):.35+.12*Math.cos(clock*5)
    for(let i=0;i<26;i++){
      const a=Math.PI*i/13, end=a+Math.PI/13
      const x=2.65*Math.cos(a), z=1.32*Math.sin(a), x2=2.65*Math.cos(end), z2=1.32*Math.sin(end)
      pt(x,h,z,r,g,b,.95);pt(x2,h,z2,r,g,b,.95)
      pt(x2,h+.37,z2,r,g,b,0);pt(x,h+.37,z,r,g,b,0)
    }
  }
  const flame = new THREE.Color()
  const colorsById:Record<string,string>={
    'classic-blue':'#4d72ff','hellfire-orange':'#ff6416','ecto-green':'#17ff82','soul-purple':'#ae4aff',
    'lightning-arcs':'#4ce6ff','ash-embers':'#ffac69','neon-crimson':'#ff163e','white-hot-afterburner':'#fff',
  }
  function beam(z:number,power:number){
    pt(2.35,.4,z-.17,.82,1,.81,power)
    pt(2.35,.4,z+.17,.82,1,.81,power)
    pt(13,.08,z+1.75,.44,.8,1,0)
    pt(13,.08,z-1.75,.44,.8,1,0)
  }
  function wing(dir:number,r:number,g:number,b:number){
    pt(.88,.5,dir,r,g,b,.9)
    pt(-.88,.5,dir,r,g,b,.9)
    pt(-2.45,1.65,dir*2.1,r,g,b,.56)
    pt(-1.78,1.24,dir*2.15,r,g,b,.2)
  }
  // Twin bumper rails, upright teeth and side braces on the legendary Hearse.
  function ram(){
    const {center,length,width}=pose.userData.spec.underglowBounds
    const x=center[0]+length*.56,w=width*.58
    for(const y of [.34,.74]){
      pt(x,y,w,1,.06,.04,1);pt(x,y,-w,1,.06,.04,1)
      pt(x+.05,y+.1,-w,1,.01,.02,.9);pt(x+.05,y+.1,w,1,.01,.02,.9)
      for(const z of [-w,w]){
        pt(x,y,z,1,.05,.03,1);pt(-x*.7,y,z,1,.02,.04,.94)
        pt(-x*.76,y+.09,z,1,.01,.01,.74);pt(x,y+.09,z,1,.02,.02,1)
      }
    }
    for(let i=-2;i<=2;i++){
      const z=w*i*.44
      pt(x+.06,.18,z-.058,1,.08,0,.95);pt(x+.06,.18,z+.058,1,.08,0,.95)
      pt(x-.3,1.24,z+.016,1,.01,.03,1);pt(x-.3,1.24,z-.016,1,.01,.03,1)
    }
  }
  function jet(z:number, length:number){
    for(let side=-1;side<=1;side+=2){
      pt(-2.35,.35,z,.55,1,1,.95)
      pt(-2.35,.42,z+.19*side,flame.r,flame.g,flame.b,.99)
      pt(-2.48-length,.3,z+.035*side,flame.r,flame.g,flame.b,0)
      pt(-2.48-length,.3,z,.1,.5,1,0)
    }
  }
  return {
    clear(){mesh.visible=false;forms.clear()},
    dispose(){
      forms.dispose()
      mesh.removeFromParent()
      mesh.material.dispose()
      geo.dispose()
    },
    update(cars:CarState[],groups:THREE.Group[],time:number, fog=false, level=0,bounty=-1,track?:Track){
      forms.begin(time)
      n=0
      for(const c of cars){
        pose=groups[c.id]
        if(!pose.visible)continue
        const m=c.mc
        forms.add(c,pose)
        if(track&&m.form?.active)shiftMarks(track,c,m.form.active,!time||!!reduced?.matches,vertex)
        if(!pose.userData.low?.visible || (fog && level < 3)){
          beam(-.68,fog?.66:.23);beam(.68,fog?.66:.23)
        }
        if(m.ghost||m.phase||m.soul||m.magnet||m.aftertouch||c.id===bounty)
          ring(false,time,c.id===bounty?2:m.soul==='iron-juggernaut'||m.breakdown?1:0)
        if(m.parts===3){
          if(m.legend.includes('hellcat'))ram()
          else {wing(1,0,1,1);wing(-1,0,1,1)}
        }
        if(m.scythe){
          for(const sign of [-1,1]){
            for(let i=0;i<6;i++){
              const a=time*11+Math.PI*i/3
              for(let k=0;k<4;k++){
                const u=a+[0,.8,1.05,.24][k], radius=[.28,.38,1.38,1.52][k]
                pt(Math.cos(u)*radius,.7,sign*1.35+Math.sin(u)*radius,.33,1,.87,k===3?1:.35)
              }
            }
          }
        }
        if(c.guard>0)ring(false,time)
        if(c.incoming>0)ring(true,time)
        if(m.aftertouch){
          flame.set(m.breakdown?'#ff1832':'#21ffee')
          jet(.65,1.45);jet(-.65,1.45)
        }
        if((c.boost>0||c.slingshot>0||m.parts===3||m.burning)&&c.spin<=0){
          flame.set(m.parts===3?(m.legend.includes('hellcat')?'#ff3804':'#26ffe6'):c.slingshot>0?'#26ffe6':colorsById[c.look.studio?.exhaust??'']??'#23fbea')
          const length=(m.parts===3||c.slingshot>0?4.6:m.burning?3:1.65)+.32*Math.sin(time*51+c.id)
          jet(.63,length);jet(-.63,length)
        }
      }
      forms.end()
      mesh.visible=n>0
      if(n>0){positions.needsUpdate=colors.needsUpdate=true;geo.setDrawRange(0,n*1.5)}
    },
  }
}
