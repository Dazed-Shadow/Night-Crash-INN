import * as T from 'three'
import type { CarLook } from '../sim/types.ts'
import { buildCar, disposeCar, updateShowCar } from './carMesh.ts'
import type { CarGroup } from './carMesh.ts'
import { galleryRoom, rigs } from './galleryRoom.ts'
import { composePoster } from './galleryPoster.ts'

export const angles = [
  { name:'Hero', yaw:-.67, tilt:.18, zoom:1 },
  { name:'Side', yaw:0, tilt:.08, zoom:1.06 },
  { name:'Tail', yaw:-2.31, tilt:.11, zoom:1 },
  { name:'High', yaw:-.83, tilt:.79, zoom:.95 },
  { name:'Rider', yaw:-1.08, tilt:.12, zoom:1 },
]
const clamp=T.MathUtils.clamp

export function galleryScene(canvas:HTMLCanvasElement,look:CarLook,reduced:boolean){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const scene=new T.Scene()
  scene.background=new T.Color('#0a081b')
  let room=galleryRoom(0,rigs[0])
  const camera=new T.PerspectiveCamera(31,1,.08,55)
  let car:CarGroup
  const mirror=new T.Group()
  mirror.scale.y=-1
  scene.add(room.group,mirror)
  function mount(model:CarGroup){
    car=model
    scene.add(car)
    mirror.clear()
    // Only mirror solid surfaces. The reflected meshes borrow the model's
    // buffers and materials, and never own or dispose the global car palette.
    const {body,instances,helmet,wheels}=car.userData
    mirror.add(new T.Mesh(body.geometry,body.material))
    if(helmet){
      const head=new T.Mesh(helmet.geometry,helmet.material)
      head.position.copy(helmet.position)
      mirror.add(head)
    }
    if(instances)for(const wheel of wheels){
      const tire=new T.Mesh(instances.geometry,instances.material)
      tire.position.copy(wheel.position);tire.scale.copy(wheel.scale);tire.rotation.copy(wheel.rotation)
      mirror.add(tire)
    }
  }
  mount(buildCar(look,true))
  let {yaw,tilt,zoom}=angles[0]
  let rider=false,rev=false,photo=false,spin=false,closed=false
  let width=1,height=1,time=0,frame=0,last=0,dirty=true
  function render(w:number,h:number,thumbnail=false){
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
    const aspect=w/h,close=rider&&!thumbnail
    const pitch=thumbnail?.15:tilt
    const a=thumbnail?-.48:yaw+(!photo&&!reduced&&!spin?.045*Math.sin(time*.58):0)
    const {spec,helmet}=car.userData
    const span=spec.underglowBounds.length/4.74
    const size=thumbnail?Math.max(3.1,6.35/aspect):
      close?Math.max(1.98,2.35/aspect):Math.max(photo?4.68:4.08,6.6*span/aspect,3.56+pitch*2.54)
    const distance=size/(2*Math.tan(31*Math.PI/360))/(thumbnail?1:zoom)
    const focus=close&&helmet?helmet.position.y+.08:1.09+(spec.cockpitMount[1]-.91)*.56
    const x=close?-.23*Math.cos(a):0,z=close?.23*Math.sin(a):0
    camera.aspect=aspect;camera.updateProjectionMatrix()
    camera.position.set(x,focus+distance*Math.sin(pitch),z+distance*Math.cos(pitch))
    camera.lookAt(x,focus,z)
    car.rotation.y=mirror.rotation.y=a
    updateShowCar(car,time,rev&&!thumbnail)
    if(helmet&&!reduced){
      helmet.rotation.y+=.1*Math.sin(time*.81)
      helmet.rotation.z+=.023*Math.sin(time*2.45)
    }
    renderer.render(scene,camera)
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio||1,2,1700/Math.max(canvas.clientWidth,1))
    width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    height=Math.max(1,Math.round(canvas.clientHeight*ratio))
    dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  function tick(now:number){
    if(closed)return
    frame=requestAnimationFrame(tick)
    if(!dirty&&(reduced||now-last<1000/35))return
    const dt=Math.min(.1,(now-last)/1000)
    last=now
    if(!reduced){
      time+=dt
      if(spin)yaw-=dt*.48
    }
    render(width,height)
    dirty=false
  }
  resize()
  frame=requestAnimationFrame(tick)
  return {
    setLook(look:CarLook){
      const next=buildCar(look,true)
      car.removeFromParent();disposeCar(car);mount(next);dirty=true
    },
    setRoom(location:number,light:number){
      room.dispose()
      room=galleryRoom(location,rigs[light])
      scene.add(room.group);dirty=true
    },
    setPhoto(value:boolean){photo=value;dirty=true},
    angle(i:number){
      const preset=angles[i]
      yaw=preset.yaw;tilt=preset.tilt;zoom=preset.zoom
      rider=i===4;dirty=true
    },
    setZoom(n:number){zoom=n;dirty=true},
    orbit(dx:number,dy:number){
      yaw+=dx*5
      tilt=clamp(tilt+dy*1.9,.015,1.05)
      dirty=true
    },
    setSpin(value:boolean){spin=value;dirty=true},
    rev(value:boolean){rev=value;dirty=true},
    thumbnail(look:CarLook){
      const picture=document.createElement('canvas')
      picture.width=280;picture.height=142
      const original=car,model=buildCar(look,true)
      original.removeFromParent()
      try{
        mount(model);render(picture.width,picture.height,true)
        picture.getContext('2d')!.drawImage(canvas,0,0)
      }finally{
        model.removeFromParent();disposeCar(model)
        mount(original);dirty=true
      }
      return picture
    },
    capture(art:HTMLCanvasElement,film:number){
      try{
        render(art.width,art.height)
        if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
        return composePoster(canvas,art,film)
      }finally{render(width,height)}
    },
    dispose(){
      if(closed)return
      closed=true
      cancelAnimationFrame(frame);observer.disconnect()
      room.dispose();mirror.clear();disposeCar(car);scene.clear()
      renderer.dispose();renderer.forceContextLoss()
    },
  }
}
