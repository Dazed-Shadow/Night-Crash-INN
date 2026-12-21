import type * as T from 'three'
import type {Track} from '../track/track.ts'
import {kit,site,type SectionWriter} from './daytona.ts'
import {galleries,turn,ring,disk,shore,theatre,black,ink,steel,pearl,cream,gold,iron,brass,sides,tau,type Kit,type Effect} from './speedway.ts'

const green='#a6ff37',mint='#67ffde',ice='#eeffff',jade='#24626a'
const ghost=[jade,'#339d9f',mint,ice]
export const speedway={
  Wings:{s:394,out:54,angle:30},
  Banshee:{s:1055,out:59,angle:31},
  Airship:{s:1510,out:55,angle:28},
  Engine:{s:2270,out:55,angle:31},
  Cup:{s:2780,out:50,angle:28},
  Chimes:{s:3520,out:57,angle:30}
}
const gallery=galleries([[0,7],[15,19],[25,27],[37,40],[51,57],[65,66],[75,80],[91,96],[102,104],[115,124]],green,mint)
export const indyStand=gallery.stands,indySections=gallery.seats

function pagoda(k:Kit,fx:Effect){
  const {box,face,glow,beam}=k
  box(0,-13,0,65,16,36,ink,black,steel)
  for(let j=0;j<8;j++){
    const y=3+5.86*j,w=64-j*4.64,d=w*.56
    box(0,y,0,w-5,5.7,d-3,jade,ink)
    box(0,y+4,0,w,1.7,d,pearl,steel,ink)
    face(0,y+5,-d*.5-.1,w,.55,j%2?mint:cream)
    for(let i=-5;i<=5;i++){
      const dx=(w-6)/11
      face(i*dx,y+.19,1.45-d*.5,dx-.33,3.46,ink,'solid',j===3&&i>0?gold:'#3d91af')
      if((i+j)%3===0)face(i*dx,y+2.92,1.37-d*.5,dx*.8,.24,cream)
    }
    for(const a of sides){
      beam([a*w*.38,y+4,-d*.5],[a*(w*.5+1.6),y+7,-d*.5],.54,pearl)
      if(j%2)glow(a*w*.42,y+4,-d*.5,14,8,mint,.26)
    }
  }
  box(0,48,0,9,7,9,black)
  box(0,55,0,.86,14,.86,pearl)
  fx(15)
  box(0,69,0,2,2,2,green,ice)
  fx(0)
  glow(0,70,0,14,17,green)
  for(let j=0;j<5;j++){
    fx(20+j)
    face((j-2)*2.61,50,-6,2,4,green)
    fx(0)
  }
  face(0,6,-19,45,7,ice,'venue')
}
function pylon(k:Kit,fx:Effect){
  k.box(0,-15,0,6,57,6,black)
  for(let i=0;i<10;i++){
    const y=3.45*i+3
    k.box(0,y,0,8,.38,8,steel)
    if(i===0||i===9)k.face(0,y+.5,-3.15,5.83,2.68,ice,'timing')
    else for(const d of sides){
      k.beam([0,y+.59,-3.2],[d*2.55,y+2.68,-3.2],.56,i%2?mint:pearl,steel)
    }
  }
  for(const d of sides)k.box(d*3.71,-10,0,.55,51,6,steel,ink,pearl)
  k.box(0,-15,0,19,16,16,jade)
  fx(25)
  k.box(0,39,0,9,2,9,green,mint,cream)
  fx(0)
  disk(k,0,46,-4,5.7,green)
}

function wings(k:Kit,fx:Effect){
  for(const d of sides){
    for(let i=0;i<6;i++){
      const x=24+i*4.8,y=26+i*5.3
      const at=(u:number,h:number)=>k.p(d*u,2+i*.11,h)
      k.quad(i%2?steel:jade,at(9,y-6),at(x-6,y),at(x,y+8),at(8,y),'solid',i%2?ice:mint)
      k.beam([9*d,y,1],[x*d,y+8,1],.69,cream)
    }
    k.beam([d*5,-4,2],[d*18,30,2],4,steel,ink)
  }
  ring(k,0,32,-5,20,8,black,56,8)
  for(const r of [18,14,12])ring(k,0,32,-5.12,r,.67,r===18?green:pearl)
  fx(1)
  for(let i=0;i<12;i++){
    const at=(a:number,r:number,z:number)=>k.p(Math.sin(a*tau/12)*r,z,32+Math.cos(a*tau/12)*r)
    k.quad(i%2?mint:gold,at(i,2,-7),at(i+.6,12,-5),at(i+1,12,-5),at(i+.71,2,-7),'solid',steel)
  }
  fx(0)
  disk(k,0,32,-8,5.6,green)
  k.face(0,3,-6,39,7,ice,'venue')
}

// A full head and shroud surrounded by windblown locks. The split mouth
// stays open as the arms lift, leaving the face readable around the corner.
function banshee(k:Kit,fx:Effect){
  const {beam,quad,p,glow}=k
  turn(k,0,0,[[-12,27],[5,23],[7,24],[10,18],[12,16]],iron,24)
  ring(k,0,53,12,27,1.28,green,64)
  ring(k,0,53,12.3,29,.42,mint,64)
  for(let i=0;i<24;i++){
    const at=(r:number)=>[r*Math.cos(i*tau/24),53+r*Math.sin(i*tau/24),11] as [number,number,number]
    beam(at(24),at(i%3?28:32),.74,cream)
  }
  fx(2)
  turn(k,0,0,[[8,2],[16,8],[23,21,9],[32,12,8],[41,16,8],[45,20,7],[48,7,6],[55,6]],ghost,32,.24)
  turn(k,0,0,[[45,3,7],[48,8,9],[56,11,10],[62,11,9],[68,8,6],[70,0]],['#398097','#86d3ce','#d1ffed',ice],22)
  for(const d of sides){
    for(let i=0;i<7;i++){
      const x=d*(4+i*1.44),z=i-4
      const path=[[x*.4,68,z],[x,71-i*.4,z],[x*1.4,63-i,z],[d*(22+i*2),59-i,z+3],[d*(27+i*2),62-i,z+3],[d*(34+i*1.6),62-i*2,z+5]]
      for(let j=1;j<path.length;j++){
        const [a,b,c]=path[j-1],[u,h,v]=path[j]
        quad(i%2?jade:steel,p(a,c,b),p(u,v,h),p(u,v,h+6-j),p(a,c,b+7-j),'solid',i%2?mint:ice)
      }
    }
    quad(black,p(d*1,-10.5,57),p(d*8.8,-10.5,60.7),p(d*7,-10.5,56.6),p(d*3,-10.5,55.3))
    beam([d*3,56.6,-10.75],[d*6.4,58.1,-10.75],1,green,green)
    glow(5*d,57,-11,9,7,green,.6)
    for(let i=0;i<3;i++){
      const x=d*(1+3.4*i)
      quad(i%2?cream:gold,p(x-2.4,-10,63),p(x,-9,76-i*3),p(x,-9,76-i*3),p(x+2.4,-10,63))
    }
  }
  for(const d of sides){
    for(let i=0;i<5;i++){
      const x=(3+i*2.6)*d
      beam([x,43,-7.4],[x*.6,33,-8.42],.55,cream,jade)
      quad(i%2?jade:ink,p(x*.54,-8,32),p(x*.54+2*d,-8,32),p(x*1.15,-9,21),p(x*1.51,-7,9-i%3*2),'solid',i%2?mint:steel)
    }
    beam([d*2,53,-10.71],[d*6,54.5,-10.73],.32,jade)
    for(let i=0;i<4;i++)beam([d*(3+i),55.8,-10.72],[d*(3+i),54-i%2,-10.72],.28,jade,jade)
  }
  ring(k,0,51,-10.61,2.91,2.91,black,20,0,1.36)
  ring(k,0,51,-10.72,3.21,.38,jade,20,0,1.39)
  for(const d of sides){
    fx(d===1?3:4)
    beam([d*13,43,0],[d*26,36,-5],5.36,pearl,jade)
    beam([d*26,36,-5],[d*35,45,-9],3.45,ice,mint)
    for(let j=0;j<5;j++)beam([d*35,44,-9],[d*(31+2.24*j),50+3*Math.sin(j*.82),-11],1.08,ice,mint)
    for(let j=0;j<5;j++){
      const x=14+3*j
      quad(j%2?jade:steel,p(d*x,0,43-j),p(d*(x+3),0,42-j),p(d*(x+10),0,14+j),p(d*(x+10),0,14+j),'solid',mint)
    }
  }
  fx(25)
  disk(k,0,33,-10,5,green)
  fx(0)
  glow(0,26,-14,58,64,mint,.22)
}

function airship(k:Kit,fx:Effect){
  fx(5)
  const {p,quad,beam,box}=k
  const section=(i:number,j:number)=>{
    const a=i*tau/40,b=j*tau/20,r=Math.sin(a)
    return p(41*Math.cos(a),r*13*Math.cos(b),39+13*r*Math.sin(b))
  }
  for(let i=0;i<20;i++)for(let j=0;j<20;j++){
    const c=j%5===0?gold:[steel,pearl,ice,pearl,steel][j%5]
    quad(i===4||i===15?jade:c,section(i,j),section(i+1,j),section(i+1,j+1),section(i,j+1),'solid',j>10?ink:c)
  }
  for(const d of sides){
    quad(jade,p(26,0,39),p(40,0,39+d*16),p(49,0,39+d*15),p(41,0,39),'solid',green)
    for(const x of [6,14])beam([x*d,29,0],[x*d,21,0],.6,steel)
  }
  box(0,19,0,31,6,8,black)
  for(let j=-5;j<=5;j++)k.face(j*2.63,20,-4.1,2,3.7,cream,'solid',gold)
  k.face(0,34,-13.1,49,10,ice,'venue')
  fx(0)
  for(const d of sides){
    k.box(34*d,-7,0,3,23,3,ink)
    k.box(34*d,16,0,4,1.7,4,mint)
    k.glow(34*d,17,0,17,16,mint)
  }
}
function engine(k:Kit,fx:Effect){
  const {box,beam,glow}=k
  box(0,-12,0,76,25,19,ink)
  k.face(0,3,-9.7,52,8,ice,'bricks')
  for(let i=-2;i<=2;i++){
    const x=14*i,y=29+6*(2-Math.abs(i))
    for(const d of sides){
      beam([x+d*5.7,12,5],[x+d*5.7,y+20,5],1.77,steel)
      beam([x+d*5.7,12,-6],[x+d*5.7,y+19,-6],.86,pearl,steel)
    }
    box(x,y+18,0,13,2,14,steel,ink)
    if(i!==0)beam([x,15,0],[x-Math.sign(i)*14,15,0],2.4,jade)
    for(const d of sides)k.face(x+5.7*d,12,-6.5,.42,y-5,mint)
    ring(k,x,17,-5,6.7,2.6,steel,24,5)
    fx(8+i)
    turn(k,x,0,[[y-17,2],[y-1,2],[y,5.84],[y+10,5.84],[y+10,0]],iron)
    for(let j=1;j<=3;j++)turn(k,x,0,[[y+j*2,6],[y+j*2+.89,6]],j===2?ghost:brass)
    fx(0)
    fx(20+i+2)
    box(x,y+20,0,11,1.4,11,green,mint,cream)
    fx(0)
    glow(x,20,-7,11,16,mint,.31)
  }
}
function cup(k:Kit,fx:Effect){
  const {box,p,quad,beam}=k
  box(0,-14,0,36,21,25,black)
  for(const d of sides){
    ring(k,d*17,44,0,12,2.36,gold,40,1,1.24)
    for(let i=0;i<15;i++){
      const at=(j:number,r:number)=>p(r*d*Math.sin(j*.132),5,37-r*Math.cos(j*.132))
      quad(jade,at(i,36),at(i+1,36),at(i+1,37),at(i,37),'solid',green)
      quad(jade,at(i,37),at(i+.49,42),at(i+1.96,46),at(i+1,38),'solid',green)
    }
  }
  turn(k,0,0,[[7,15],[10,14],[12,6],[21,4],[25,8],[29,6],[33,15],[39,19],[54,21],[56,23],[57,18],[53,17],[46,0]],brass,32)
  disk(k,0,43,-22,8,green)
  fx(11)
  for(let i=-4;i<=4;i++){
    const x=i*3.39
    beam([x,51,0],[x,64-1.7*Math.abs(i),0],1.3,mint,jade)
    k.glow(x,60,0,11,25,green,.51)
  }
  fx(0)
}
function chimes(k:Kit,fx:Effect){
  for(let i=-1;i<=1;i++){
    const x=i*25,h=66-12*Math.abs(i)
    for(const d of sides){
      k.box(x+d*11,-11,4,3,h+11,5,steel,ink,pearl)
      k.beam([x+d*11,h-3,0],[x,h+10,0],2.7,cream,steel)
    }
    k.box(x,h-3,0,24,3,6,jade)
    fx(13+i)
    k.beam([x,h,0],[x,h-22,0],1.6,steel)
    turn(k,x,0,[[h-24,10],[h-22,10],[h-18,7],[h-10,5],[h-8,1]],brass,20)
    turn(k,x,0,[[h-29,0],[h-27,2.5],[h-24,2],[h-24,0]],iron)
    fx(0)
    k.glow(x,h-21,-4,25,26,gold,.28)
    k.box(x,-9,5,23,22,5,ink)
    k.face(x,4,2,19,6,ice,'bricks')
  }
}
export function addIndy(track:Track,w:SectionWriter,fx:Effect){
  if(track.def.id!=='indy')return
  gallery.build(track,w,fx,true)
  pagoda(kit(w,(x,z,y)=>[-72+.91*x+.414*z,y,-96+.414*x-.91*z]),fx)
  pylon(kit(w,(x,z,y)=>[87+.7*x+.714*z,y,-36+.714*x-.7*z]),fx)
  const models={Wings:wings,Banshee:banshee,Airship:airship,Engine:engine,Cup:cup,Chimes:chimes}
  for(const name of Object.keys(models) as (keyof typeof models)[]){
    const k=kit(w,site(track,speedway[name]))
    shore(k,0,48,24)
    models[name](k,fx)
    w.sprite(k.p(0,-17,4),106,18,mint,1,.26)
  }
  const n=Math.round(track.length/32)
  for(let i=0;i<n;i++){
    const s=track.length*i/n,k=kit(w,site(track,{s,out:117,angle:0}))
    for(let j=0;j<3;j++){
      const x=j*15-13,h=12+31*Math.pow(Math.sin(17*i+19*j),4),z=j*19
      k.box(x,-16,z,18,h+16,16,ink,black,steel)
      k.face(x,2,z-8.1,17,h-3,j%2?pearl:mint,'windows')
      k.box(x,h,z,18,1,16,j===0?mint:jade)
    }
    if(i<6||i>116)continue
    if(i%4===0){
      k.box(1,-14,72,29,78,24,ink,black)
      k.face(1,5,59.9,27,56,pearl,'windows')
      for(let j=0;j<4;j++)k.box(1,63+3*j,72,30-7*j,3,24-5*j,jade,ink,steel)
      k.glow(1,76,71,14,15,green)
    }
    const pit=kit(w,site(track,{s,out:-53,angle:180}))
    pit.box(0,-14,0,30,19,16,ink,black,steel)
    pit.box(0,-14,-12,32,13,8,black,ink,steel)
    for(const d of sides)pit.box(d*14,0,-8.3,.52,6,1,steel)
    if(i%3===1)pit.face(0,5,-6,24,4.58,pearl,'bricks')
    for(let j=-2;j<=2;j++){
      pit.face(5.8*j,0,-8.1,5.2,4.5,jade,'solid',ink)
      for(let r=1;r<4;r++)pit.face(5.8*j,r,-8.15,5.1,.09,black)
      pit.face(5.8*j,4.7,-8.3,5.2,.44,j%2?mint:cream)
    }
    if(i%4===0){
      pit.box(0,5,0,2,15,2,steel)
      pit.face(0,18,-1.2,14,6,ice,'lamp')
      pit.glow(0,20,-2,25,14,green,.5)
    }
  }
}
export function animateIndy(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  return theatre(track,geo,material,weights,[speedway.Wings,speedway.Banshee,speedway.Chimes],`
    else if(stage==1.)transformed=pivot(position,0,vec2(0.,32.),clock*1.46);
    else if(stage>=2.&&stage<=4.){
      if(stage>2.){
        float side=stage==3.?1.:-1.;
        transformed=pivot(position,1,vec2(13.*side,43.),side*(.095*sin(clock*1.69)+goal*.081));
      }
      transformed.y+=1.52*sin(clock*1.69);
    }else if(stage==5.)transformed.y+=3.4*sin(clock*1.12);
    else if(stage>=6.&&stage<=10.)transformed.y+=5.*sin(clock*3.4+stage*2.35);
    else if(stage==11.)transformed.y+=1.66*sin(clock*2.54+position.x);
    else if(stage>=12.&&stage<=14.){
      float x=(stage-13.)*25.;
      transformed=pivot(position,2,vec2(x,x==0.?66.:54.),.29*sin(clock*2.7+stage*2.));
    }else if(stage==15.)vColor.rgb*=.71+.28*sin(clock*2.);
  `)
}
