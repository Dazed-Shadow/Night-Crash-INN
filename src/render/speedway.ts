import * as T from 'three'
import type {Track} from '../track/track.ts'
import {kit,site,type SectionWriter} from './daytona.ts'
import {pavilion} from './daytonaLap.ts'

export type Kit=ReturnType<typeof kit>
export type Effect=(channel:number)=>void
export type Anchor=Parameters<typeof site>[1]
export const sides=[-1,1],tau=2*Math.PI
export const black='#070d1e',ink='#1b1c34',steel='#54708a',pearl='#d4e9ef',cream='#fff2ba',gold='#ffc25b'
export const iron=[black,ink,steel,pearl],brass=['#39182b','#904225','#e48c36',cream]

// The last two circuits have different corner radii. Anchor every section
// on its own tangent, including the short chutes on the rectangular track.
export function galleries(spans:number[][],accent:string,trim:string){
  const stands=(i:number)=>spans.some(([a,b])=>i>=a&&i<=b)
  const seats=(track:Track)=>{
    const n=Math.round(track.length/32)
    return Array.from({length:n},(_,i)=>i).filter(stands).map(i=>({
      i,anchor:{s:i*track.length/n,out:9,angle:0},accent:i%3?accent:trim
    }))
  }
  function build(track:Track,w:SectionWriter,fx:Effect,city:boolean){
    for(const {i,anchor,accent} of seats(track)){
      const k=kit(w,site(track,anchor))
      pavilion(k,i,accent,true)
      for(let j=0;j<5;j++){
        const x=(j-2)*6.23,h=city?29-2*Math.abs(j):24
        if(city)k.box(x,21,2,5.9,h-21,3,ink,black,steel)
        else {
          k.beam([x-3.1,21.4,2],[x,24.9,2],.61,'#a7482d')
          k.beam([x,24.9,2],[x+3.1,21.4,2],.61,'#a7482d')
        }
        if(!city)k.box(x,21.51,1,2.1,2.86,1,ink)
        fx(20+j)
        k.face(x,21.7,.38,city?4.86:1.67,h-22,accent)
        fx(0)
      }
    }
  }
  return {stands,seats,build}
}

// Sections across a turned profile, with optional offsets for faces and cloth.
export function turn({p,quad}:Kit,x:number,z:number,rows:number[][],colors:string[],n=16,ruffle=0){
  const at=(i:number,j:number)=>{
    const [y,r,d=r,u=0,v=0]=rows[j],a=tau*i/n,f=i%2?1-ruffle:1
    return p(x+u+r*f*Math.sin(a),z+v-d*f*Math.cos(a),y)
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const l=Math.cos((i+.5)*tau/n+.7),s=ruffle&&i%2?1:l<-.32?0:l<.24?1:l<.87?2:3
    quad(colors[s],at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),'solid',colors[Math.min(3,s+Number(rows[j-1][1]>rows[j][1]))])
  }
}
export function ring({p,quad}:Kit,x:number,y:number,z:number,r:number,t:number,c:string,n=48,depth=0,squash=1){
  const at=(i:number,r:number,d=0)=>p(x+r*Math.sin(i*tau/n),z+d,y+r*squash*Math.cos(i*tau/n))
  for(let i=0;i<n;i++){
    quad(c,at(i,r),at(i+1,r),at(i+1,r-t),at(i,r-t))
    if(depth)quad(i%2?ink:steel,at(i,r),at(i+1,r),at(i+1,r,depth),at(i,r,depth))
  }
}
export function disk(k:Kit,x:number,y:number,z:number,r:number,tone:string){
  ring(k,x,y,z,r,r,black,32,2)
  ring(k,x,y,z-.12,r,.09*r,tone,32)
  k.face(x,y-.65*r,z-.2,r*1.22,r*1.28,cream,'seal')
  k.glow(x,y,z-.7,r*3,r*3,tone,.33)
}
export function shore(k:Kit,y:number,w:number,depth:number,water=false){
  turn(k,0,0,[[-17,w+3,depth+4],[y-2,w,depth],[y,w-2,depth-2],[y,0]],water?['#142336','#1a5663','#319592','#1d666e']:[black,ink,'#36314a','#343347'],24)
  if(water)for(let i=0;i<22;i++){
    const x=w*.67*Math.sin(i*2.7),z=depth*.64*Math.sin(i*4.72)
    k.quad(i%2?'#39aaa4':'#a6fcd9',k.p(x-5,z,y+.18),k.p(x+6,z,y+.18),k.p(x+4,z+.51,y+.18),k.p(x-7,z+.51,y+.18))
  }
}

// Reuse a single material and pass per circuit. The pivot plane is the local
// facade. The five goal lights are driven by the simulation, even when paused.
export function theatre(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[],anchors:Anchor[],motion:string){
  const clock={value:0},goal={value:0}
  const origins:T.Vector3[]=[],axes:T.Vector3[]=[]
  for(const anchor of anchors){
    const at=site(track,anchor),base=new T.Vector3(...at(0,0,0))
    origins.push(base)
    axes.push(new T.Vector3(...at(1,0,0)).sub(base))
  }
  geo.setAttribute('stage',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{clock,goal,origins:{value:origins},axes:{value:axes}})
    shader.vertexShader=`attribute float stage;
      uniform float clock,goal;
      uniform vec3 origins[${anchors.length}],axes[${anchors.length}];
      vec3 pivot(vec3 pos,int slot,vec2 pin,float a){
        vec3 axis=axes[slot],v=pos-origins[slot];
        vec2 p=vec2(dot(v,axis),v.y)-pin;
        vec2 diff=mat2(cos(a),sin(a),-sin(a),cos(a))*p-p;
        return pos+axis*diff.x+vec3(0.,diff.y,0.);
      }
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(stage>=20.&&stage<25.){
        float on=step(stage-19.,goal+.0001);
        vColor.rgb*=mix(.052,1.42,on);
      }else if(stage==25.){
        vColor.rgb*=mix(.16,1.4,step(5.,goal));
      }${motion}
    `)
  }
  return (time:number,progress=0)=>{clock.value=time;goal.value=progress}
}
