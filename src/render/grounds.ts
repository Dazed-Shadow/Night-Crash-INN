import * as T from 'three'
import { Batch,ink,carbon,steel } from './coachwork.ts'
import { makeHelmet } from './pilot.ts'
import { W,H,village,dusk } from './groundsArt.ts'
import type { StudioLoadout } from '../core/storage.ts'

function walker(style:StudioLoadout){
  const body=new T.Group()
  const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:24,specular:0x333044})
  function part(batch:Batch,x:number,y:number,z:number){
    const m=new T.Mesh(batch.geometry(),paint)
    m.position.set(x,y,z);body.add(m);return m
  }
  const {suitColor:suit,suitTrim:trim,visorGlow:light}=style
  const vest=new Batch()
  vest.orb(suit,0,.96,0,.287,.46,.344,14)
  vest.orb(suit,0,1.13,0,.257,.215,.418,14)
  vest.rod(ink,[0,.665,0],[0,.78,0],.31,14)
  vest.plate(steel,.301,.73,0,.044,.097,.12)
  vest.plate(trim,.28,.98,0,.025,.388,.05)
  for(const sign of [1,-1]){
    vest.rod(trim,[.187,1.24,.269*sign],[.219,.974,.207*sign],.049)
    vest.plate(carbon,.142,.706,.29*sign,.19,.177,.098)
    if(style.suit==='ribcage-skeleton-suit'){
      for(let i=0;i<3;i++)vest.rod('#fff5d7',[.29,.92+.097*i,0],[.208,.97+.09*i,.207*sign],.035)
    }
    if(style.suit==='tattered-vampire-cape')vest.face('#b81e48',[-.141,1.41,.4*sign],[-.57,.32,.62*sign],[-.42,.4,0],[-.127,1.41,0])
  }
  const torso=part(vest,0,0,0),helmet=new Batch()
  makeHelmet(helmet,style,true)
  const head=part(helmet,.032,1.78,0)
  head.scale.setScalar(1.11)
  const limbs=[-1,1].map(k=>{
    const leg=new Batch()
    leg.rod(suit,[0,0,0],[0,-.466,0],.144,10)
    leg.rod(trim,[0,-.29,0],[0,-.34,0],.15)
    leg.orb(ink,.078,-.502,0,.219,.149,.171)
    leg.plate(trim,.097,-.607,0,.374,.044,.318)
    const arm=new Batch()
    arm.orb(suit,0,0,0,.148,.157,.137)
    arm.rod(suit,[0,0,0],[.012,-.284,.021*k],.117)
    arm.rod(trim,[.01,-.15,.012*k],[.011,-.21,.015*k],.123)
    arm.rod(suit,[.012,-.275,.021*k],[.167,-.453,.027*k],.115)
    arm.rod(steel,[.12,-.387,.02*k],[.149,-.419,.026*k],.121)
    arm.orb(style.gloves==='skeleton-bone-gloves'?'#ffffd8':carbon,.199,-.499,.025*k,.162,.153,.122)
    if(k===1){
      arm.rod('#ffcb6e',[.197,-.55,.025],[.197,-.701,.025],.019)
      arm.plate(ink,.197,-.717,.025,.24,.05,.24)
      arm.plate('#ffcf74',.197,-.839,.025,.175,.21,.175)
      arm.plate(ink,.197,-.96,.025,.22,.048,.22)
      arm.plate(light,.194,-.97,.025,.213,.026,.21)
    }
    return {k,leg:part(leg,0,.65,k*.158),arm:part(arm,.01,1.174,k*.4)}
  })
  const lamp=new T.PointLight(0xffb548,.51,1.6)
  lamp.position.set(.39,.41,.71);body.add(lamp)
  let stride=0,turn=-.96
  return {body,step(dt:number,t:number,speed:number,face:number,reduced:boolean){
    const target=face>0?-.84:-2.30
    turn+=(target-turn)*(reduced?1:1-Math.exp(-13*dt))
    body.rotation.y=turn
    if(speed>.1)stride+=dt*11
    const swing=reduced?0:Math.sin(stride)*speed
    const bob=reduced?0:.056*Math.abs(swing)+.018*Math.sin(t*2.8)
    torso.position.y=bob
    head.position.y=1.78+bob
    head.rotation.z=.024*Math.sin(t*2.1)-.085*speed
    head.rotation.y=.14*Math.sin(t*1.3)*(1-speed)
    for(const {k,leg,arm} of limbs){
      leg.rotation.z=k*.58*swing;leg.position.y=.65+.103*Math.max(0,Math.cos(stride)*k)*speed
      arm.position.y=1.174+bob
      arm.rotation.z=-k*.41*swing+.108+.049*Math.sin(t*2.8)
    }
  }}
}

export function groundsSet(renderer:T.WebGLRenderer,style:StudioLoadout,level:number){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,0,-H,.1,2000)
  cam.position.z=900
  const hero=walker(style)
  const sun=new T.DirectionalLight(0xffe4c9,2.27),rim=new T.DirectionalLight(0x7bcaff,2.8)
  sun.position.set(3,6,4);rim.position.set(-2,2,-2)
  scene.add(sun,rim,hero.body,new T.HemisphereLight(0xffe7ff,0xffba9b,1.44))
  const maps:T.Texture[]=[]
  function flat(canvas:HTMLCanvasElement,w:number,h:number,z:number){
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false;map.minFilter=T.LinearFilter
    maps.push(map)
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    m.renderOrder=z
    m.position.set(w/2,-h/2,z);scene.add(m)
    return m
  }
  const sky=flat(dusk(),1920,H,-180)
  flat(village(level),W,H,-150)
  sky.material.transparent=false
  const shade=document.createElement('canvas')
  shade.width=256;shade.height=64
  const ctx=shade.getContext('2d')!
  ctx.scale(4,1)
  const g=ctx.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#0a0723ed');g.addColorStop(1,'#0a072300')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  const shadow=flat(shade,171,42,-84)
  const dots=new Float32Array(100*3)
  const sparks=new T.BufferGeometry(),points=new T.BufferAttribute(dots,3)
  sparks.setAttribute('position',points)
  const flies=new T.Points(sparks,new T.PointsMaterial({color:0xffeb88,transparent:true,opacity:.8,size:2.8,sizeAttenuation:false,depthWrite:false}))
  flies.frustumCulled=false
  scene.add(flies)
  const width=()=>Math.min(2400,Math.max(700,H*renderer.domElement.clientWidth/renderer.domElement.clientHeight))
  const limit=(x:number)=>Math.min(W-width(),Math.max(0,x-width()*.5))
  const clamp=(v:number,l:number,h:number)=>Math.min(h,Math.max(v,l))
  let scroll=0,first=true
  function draw(x:number,y:number,t:number,dt:number,speed:number,face:number,reduced:boolean){
    const wide=width()
    scroll+= (limit(x)-scroll)*(reduced||first?1:1-Math.exp(-7*dt))
    scroll=clamp(scroll,0,W-wide)
    first=false
    cam.left=scroll;cam.right=scroll+wide
    cam.updateProjectionMatrix()
    // Keep the moon in the upper right as the nearer road slides past.
    sky.scale.x=wide/1660
    sky.position.x=scroll+wide*.5-(scroll/(W-wide)-.5)*wide*.135
    const scale=67+(y-470)*.081
    hero.body.scale.setScalar(scale)
    hero.body.position.set(x,-y,0)
    hero.step(dt,t,speed,face,reduced)
    shadow.position.set(x,-y,-84)
    for(let i=0;i<100;i++){
      dots[i*3]=(i*311)%W+12*Math.sin(t+i);dots[i*3+1]=-405-(i*19)%142+16*Math.cos(i*7+t*.61)
      dots[i*3+2]=-120
    }
    points.needsUpdate=true
    renderer.render(scene,cam)
    return {scroll,wide}
  }
  function dispose(){
    const mats=new Set<T.Material>()
    scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();mats.add(o.material)}
    })
    mats.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());scene.clear()
  }
  return {draw,dispose}
}
