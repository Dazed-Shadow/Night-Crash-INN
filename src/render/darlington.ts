import type * as T from 'three'
import type {Track} from '../track/track.ts'
import {kit,site,type SectionWriter} from './daytona.ts'
import {galleries,turn,ring,disk,shore,theatre,black,ink,steel,pearl,cream,gold,iron,brass,sides,tau,type Kit,type Effect} from './speedway.ts'

const ember='#ff862e',rust='#95372c',teal='#48f9db',red='#f13728'
const wood=['#180d20','#562637','#904733','#df8653']
const moss=['#0c1723','#174343','#3c7962','#8ab177']
export const marsh={
  Loom:{s:254,out:46,angle:28},
  Jaws:{s:648,out:49,angle:20},
  House:{s:995,out:51,angle:22},
  Queen:{s:1420,out:52,angle:26},
  Crane:{s:1760,out:52,angle:23},
  Harvest:{s:2112,out:52,angle:21}
}
const gallery=galleries([[0,3],[11,13],[23,26],[34,39],[48,49],[58,61],[70,73]],ember,gold)
export const darlingtonStand=gallery.stands,darlingtonSections=gallery.seats

function mill(k:Kit,fx:Effect){
  k.box(0,-14,0,74,29,31,rust,ink,black)
  for(let i=-6;i<=6;i++){
    const x=i*5.4
    k.face(x,2,-15.62,4.7,10,black)
    for(let j=0;j<3;j++)for(const d of sides)
      k.face(x+d*1.03,2.4+j*3.11,-15.75,1.75,2.86,i%4?gold:teal,'solid',rust)
  }
  for(let j=0;j<3;j++)k.box(0,12+j*.93,0,77,1,33,j===1?wood[3]:wood[1])
  for(const d of sides){
    k.beam([d*27,5,-16],[d*27,26,-16],1.1,steel)
    for(let i=0;i<15;i++)k.beam([d*32,7+i,-16],[d*27,7+i,-16],.38,steel)
    k.beam([d*32,5,-16],[d*32,26,-16],1.1,steel)
  }
  for(let i=0;i<4;i++){
    const x=i*17-25.5,h=i%2?45:56
    turn(k,x,0,[[13,6],[h,3.54],[h,2.86],[h-3,2.86]],wood)
    for(let j=0;j<4;j++)turn(k,x,0,[[h-j*3-1,4.21],[h-j*3,4.21]],brass)
    k.glow(x,h,0,17,19,ember,.7)
    for(let j=0;j<6;j++)k.glow(x-j*2,h+2.5*j,0,9+j*1.9,14,steel,.35-j*.04)
  }
  k.face(0,15,-14.6,55,10,pearl,'mill')
  for(let j=-2;j<=2;j++){
    fx(22+j)
    k.face(10.8*j,25,-14.6,9,1.54,ember)
    fx(0)
  }
}
function loom(k:Kit,fx:Effect){
  for(const d of sides){
    const x=23*d
    turn(k,x,0,[[-4,12],[5,12],[5,8],[34,8],[34,12],[37,12],[37,3],[42,3],[42,0]],wood)
    for(let i=0;i<16;i++)turn(k,x,0,[[6+i*1.71,9],[7.26+i*1.71,9]],i%5===1?iron:brass)
    for(let j=0;j<11;j++)k.beam([x,10+2*j,-9],[0,17+j*1.44,-2],.38,j%2?cream:ember,rust)
  }
  k.box(0,-8,0,18,24,11,ink)
  k.face(0,5,-6,31,7,pearl,'mill')
  fx(1)
  ring(k,0,33,-11,15,2.44,gold,32,2)
  for(let i=0;i<16;i++){
    const x=Math.sin(i*tau/16),y=Math.cos(i*tau/16)
    k.beam([x*14,33+y*14,-11],[x*17,33+y*17,-11],3,steel,ink)
    if(i%2)k.beam([x*14,33+y*14,-11],[x*4,33+y*4,-11],1.47,ember,rust)
  }
  fx(0)
  disk(k,0,33,-13,6,teal)
}

function jaws(k:Kit,fx:Effect){
  const {p,quad,glow}=k
  // A long-jawed lake monster heaves out of the millpond.
  ring(k,2,30,16,26,26,'#ffac45',64)
  ring(k,2,30,16,28,.6,cream,64)
  for(let i=0;i<11;i++)k.face(2,12+i*1.9,15.56,2*Math.sqrt(26**2-(18-i*1.9)**2),1.41-.09*i,rust)
  turn(k,14,0,[[-4,24,14],[9,22,13],[22,15,12,3],[31,12,8,5],[36,6,6,6],[37,0]],moss)
  for(let i=0;i<7;i++){
    const x=21+i*3.5,y=31-3.9*i
    quad(ink,p(x,0,y),p(x+4,0,y-5),p(x+10,0,y+7),p(x+10,0,y+7),'solid',teal)
  }
  for(const d of sides){
    fx(d===1?2:3)
    const h=d>0?30:15
    turn(k,-6,0,d>0?[[30,27,7],[33,29,7],[37,28,7],[41,14,8,10],[46,7,7,17],[47,0,0,17]]:[[8,0],[9,16,6],[12,28,7],[15,28,7],[15,0]],moss)
    for(let j=0;j<13;j++){
      const x=-31+3.57*j,y=h-d*(j%3===1?7:4)
      quad(cream,p(x-1.63,-4,h),p(x+1.63,-4,h),p(x+1,-5,y),p(x+1,-5,y),'solid',pearl)
    }
    for(let j=0;j<14;j++){
      const x=3*j-27
      const y=h+1.76*d
      quad(j%3?moss[1]:moss[2],p(x,-7.1,y),p(x+1.47,-7.16,y+1.52),p(x+3,-7.1,y),p(x+1.5,-7.12,y-1.31))
    }
    if(d===1){
      k.beam([-30,30,-5],[9,30,-5],.76,rust)
      ring(k,10,41,-8,3.7,3.7,black,24)
      ring(k,10,41,-8.1,2.46,2.46,gold,24)
      k.face(10,39,-8.2,.91,4.24,black)
      glow(10,41,-9,13,12,ember,.6)
      k.beam([-33,36,-5],[-29,37,-6],1.46,black,black)
    }
    fx(0)
  }
  for(let i=0;i<11;i++){
    const x=3.26*i-4,h=4+10*Math.sin(i*2.3)**2
    quad(i%2?moss[1]:moss[2],p(x,-12,0),p(x+5,-12,0),p(x+7,-11,h),p(x+4,-11,h-3),'solid',moss[0])
  }
  for(let i=0;i<6;i++){
    const x=12*i-30
    glow(x,4,-11,23,9,teal,.33)
  }
}

function willow(k:Kit,x:number,z:number,h:number){
  turn(k,x,z,[[-8,5],[9,2.7],[h*.7,2,2,-3],[h,1,1]],wood,7)
  for(let i=0;i<9;i++){
    const a=tau*i/9,u=x+13*Math.cos(a),v=z+9*Math.sin(a),y=h+4*Math.sin(91*i)
    k.beam([x-2,h*.68,z],[u,y,v],1.41,ink)
    turn(k,u,v,[[y-5,0],[y,7],[y+5,0]],moss,7)
    for(let j=-2;j<=2;j++){
      const t=u+j*2.53
      k.quad(moss[1],k.p(t-1.43,v,y),k.p(t+1.29,v,y),k.p(t+1,v,y-8-12*Math.cos(6*i+j)**2),k.p(t,v,y-11),'solid',moss[2])
    }
  }
}
function house(k:Kit,fx:Effect){
  const {box,beam,face,glow,quad,p}=k
  willow(k,31,4,38)
  willow(k,-31,6,31)
  for(const d of sides)for(let j=-2;j<=2;j++)box(j*9.6,-10,d*10,1.58,20,1.58,wood[2],ink)
  box(0,8,0,45,2,29,ink)
  box(0,10,1,38,16,20,rust,ink)
  for(let i=-7;i<=7;i++)face(i*2.4,10,-9.2,.4,16,wood[1])
  for(const d of sides){
    quad(wood[2],p(d*20,-10,26),p(0,-10,26),p(0,-10,39),p(0,-10,39))
    quad(ink,p(d*23,-12,24),p(d*23,15,24),p(0,15,40),p(0,-12,40),'solid',steel)
    beam([0,40,-12],[d*23,24,-12],1.15,cream)
    face(d*11,13,-9.51,9,10,black)
    for(let j=0;j<2;j++)for(const u of sides)
      face(d*11+2*u,13.41+4.64*j,-9.64,3.47,4.12,gold,'solid',ember)
    glow(11*d,17,-12,17,18,gold,.41)
    for(let i=0;i<4;i++)box(d*(6+i*4.76),10,-13,.6,4,.6,cream)
    box(d*13,14,-13,15,.5,.5,cream)
  }
  ring(k,0,31,-10.5,3.5,3.5,teal)
  ring(k,0,31,-10.6,3,.69,ink)
  face(0,10,-9.55,8,13,black)
  fx(4)
  turn(k,0,-11,[[11,3,1],[18,1.7,1],[19,2,1],[21,0]],iron,8)
  for(const d of sides)face(.7*d,19,-12.1,.64,.43,teal)
  fx(0)
  for(let i=0;i<7;i++)box(0,7-i,-15-i*1.67,9,1.2,1.76,wood[2],ink,wood[3])
}

// The paddle wheel and bucket boards rotate about the same axle.
function queen(k:Kit,fx:Effect){
  const {box,face,glow,beam,p,quad}=k
  box(-3,1,0,68,8,24,rust)
  quad(ink,p(-36,-12,1),p(-35,-12,9),p(-46,-12,9),p(-42,-12,3))
  for(let i=0;i<3;i++){
    const w=57-i*11,y=9+i*8
    box(-6,y,0,w,8,19,cream,steel)
    box(-6,y+7,0,w+6,1,23,rust)
    for(let j=-Math.floor(w/8)+1;j<=Math.floor(w/8)-1;j++){
      face(-6+j*4,y+1.4,-9.67,3,5,black)
      face(-6+j*4,y+1.81,-9.72,2,4,gold,'solid',ember)
      beam([-8+j*4,y,-11],[-8+j*4,y+7,-11],.36,wood[2])
    }
  }
  for(const x of [-18,3]){
    turn(k,x,0,[[33,3],[48,3],[52,5],[53,5],[53,3]],iron,12)
    turn(k,x,0,[[46,3.2],[49,3.2]],brass)
    glow(x,53,0,16,16,ember,.47)
  }
  face(-9,3,-12.2,39,6,cream,'river')
  fx(5)
  for(const r of [4,13,15])ring(k,22,13,-19,r,1.18,r===13?gold:red,40,1)
  for(let i=0;i<16;i++){
    const [u,v]=[Math.sin(i*tau/16),Math.cos(i*tau/16)]
    beam([22,13,-18],[22+15*u,13+15*v,-18],1.05,rust,ember)
    beam([22+15*u,13+15*v,-20],[22+15*u,13+15*v,-10],2.3,wood[2],wood[3])
  }
  fx(0)
  disk(k,22,13,-21,3.8,gold)
}
function crane(k:Kit,fx:Effect){
  const {box,beam,face}=k
  box(23,-6,4,23,21,16,rust)
  box(23,15,4,19,14,16,wood[2])
  face(23,19,-4.1,16,8,teal,'solid',ink)
  for(const x of [18,26])beam([x,26,4],[x-39,55,4],2.4,ember,rust)
  for(let j=0;j<9;j++){
    const x=18-j*4.3,y=26+j*3.22
    beam([x,y,4],[x+8-4.3,y+3.22,4],1.1,steel)
  }
  fx(6)
  for(const d of sides)beam([-17,55,4],[-17+10*d,26,0],.6,pearl)
  box(-17,21,0,32,5,11,rust)
  box(-17,26,0,31,1,10,ink)
  const {quad,p}=k
  for(const d of sides){
    const z=d*5.13
    quad(steel,p(-28,z,21),p(-22,z,15.1),p(-9,z,15.1),p(-5,z,21))
    quad(ink,p(-26,z*1.014,21),p(-21.6,z*1.014,16.2),p(-9.5,z*1.014,16.2),p(-6,z*1.014,21))
    beam([-15,15,z],[-15,21,z],.73,rust)
    box(-17+15*d,21.2,0,1.3,4,13,steel)
    box(-17+14*d,23.5,-5.8,3,1.5,1,d===1?red:cream)
  }
  box(-16,15,0,14,.8,10,rust)
  face(-17,21.1,-5.64,4.2,4,cream,'seal')
  for(let j=0;j<3;j++)face(-25,21.5+j*1.5,-5.6,13,.4,ember)
  box(-30,19,0,1,4,9,steel)
  box(-30,17,0,5,1,11,ink)
  for(const d of sides){
    ring(k,-17+d*10,26,-6,4.36,4.36,black,24,11)
    ring(k,-17+d*10,26,-6.1,2.52,1.27,pearl,24)
    box(-17+d*16,21,0,1.34,1.2,11,steel)
  }
  fx(0)
  for(let i=0;i<5;i++){
    const x=10+6*i
    ring(k,x,5,-8,4.46,4.46,black,20,9)
    ring(k,x,5,-8.1,3.17,2.11,steel,16)
  }
  box(22,10,0,36,2,17,wood[2])
  for(let i=0;i<9;i++)face(16+i*1.82,12,-4.11,1.06,3,ink)
  for(let i=-3;i<=0;i++)for(let j=0;j<2+i%2;j++)box(i*11,5*j,0,10,4.84,17,wood[2+j],steel)
}
function harvest(k:Kit,fx:Effect){
  const {beam,p,quad,glow}=k
  ring(k,0,39,14,29,29,'#ffb24b',72)
  ring(k,0,39,13.8,31,.69,ember,72)
  for(const d of sides)for(let j=0;j<40;j++){
    const x=d*(j+.54),y=5+7*Math.cos(j*75)**2
    beam([x,0,-7],[x+d*3,y,-7],.35,wood[2])
    beam([x+d*3,y,-7],[x+d*4,y+3,-7],1,gold,wood[3])
  }
  beam([0,-8,0],[0,50,0],3.81,wood[1])
  beam([-37,41,0],[37,41,0],2.4,wood[2])
  turn(k,0,0,[[10,15,8],[19,11,6],[26,10,6],[41,15,7],[45,6,5]],['#25112b','#722431','#be3832','#e45d35'],16,.17)
  for(const d of sides){
    for(let j=0;j<8;j++){
      const x=d*(8+j*3)
      quad(j%2?rust:wood[1],p(x,0,44),p(x+4*d,0,44),p(x+6*d,0,19+j*2),p(x+6*d,0,19+j*2),'solid',ink)
    }
    for(let i=0;i<6;i++)beam([d*26,41,0],[d*(33+i),36+i*1.7,-3],.7,gold)
    beam([d*6,41,-6],[-d*8,14,-6],1.4,ink)
  }
  for(let i=0;i<9;i++){
    const x=i*3-12
    quad(wood[1],p(x-2,-5,16),p(x+2,-5,16),p(x,-4,3+i%3*3),p(x,-4,3+i%3*3),'solid',rust)
  }
  fx(7)
  turn(k,0,0,[[43,4],[45,10],[51,12],[57,11],[61,6],[61,0]],brass,24,.12)
  turn(k,0,0,[[58,18,15],[60,18,15],[61,11],[70,7,8,4],[71,0,0,4]],iron,16)
  turn(k,0,0,[[61,11.3],[63,10.3]],wood,16)
  for(const d of sides){
    quad(black,p(d,-12,53),p(9*d,-12,57),p(7*d,-12,51),p(3*d,-12,51))
    beam([d*4,53,-12.3],[d*6,54,-12.3],1.13,teal,teal)
    glow(d*5,53,-13,9,8,teal,.8)
    beam([0,47,-12],[8*d,49,-12],1.14,black,black)
    for(let j=0;j<4;j++)beam([d*(1+2*j),46+j*.5,-12.3],[d*(1+2*j),48.5+j*.5,-12.3],.48,ink,black)
  }
  fx(0)
  for(let i=0;i<5;i++){
    fx(20+i)
    k.box(0,17+i*4,-8,2.62,2.62,1,gold,ember)
    fx(0)
  }
}
export function addDarlington(track:Track,w:SectionWriter,fx:Effect){
  if(track.def.id!=='darlington')return
  gallery.build(track,w,fx,false)
  mill(kit(w,(x,z,y)=>[-74+.8*x+.6*z,y,-90+.6*x-.8*z]),fx)
  const models={Loom:loom,Jaws:jaws,House:house,Queen:queen,Crane:crane,Harvest:harvest}
  for(const name of Object.keys(models) as (keyof typeof models)[]){
    const k=kit(w,site(track,marsh[name]))
    shore(k,0,46,30,name==='Jaws'||name==='House'||name==='Queen')
    models[name](k,fx)
    for(const d of sides)w.sprite(k.p(25*d,-21,4),60,15,teal,1,.28)
  }
  const n=Math.round(track.length/32)
  for(let i=0;i<n;i++){
    const s=track.length*i/n,k=kit(w,site(track,{s,out:112,angle:0}))
    for(let j=0;j<7;j++){
      const h=28+14*Math.sin(72*i+j*43)
      k.face(j*8-24,-13,7*j,h*.75,h,j%2?pearl:steel,'tree')
    }
    k.face(0,-12,54,81,24+7*Math.sin(76*i),ink,'solid',moss[1])
    if(i<6||i>=n-7)continue
    const yard=kit(w,site(track,{s,out:-64,angle:180}))
    for(let j=-2;j<=2;j++){
      const h=21+5*Math.sin(5*i+j*66)
      yard.face(j*9,-14,34+j*3,17,h,wood[3],'tree')
    }
    if(i%4===0)willow(yard,0,17,18+4*Math.sin(i*43))
    if(track.curvature(s)>0){
      const edge=kit(w,site(track,{s,out:6.5,angle:0}))
      for(let j=0;j<5;j++){
        edge.box(j*5.83-11.66,-3,0,1,6,1,black)
        fx(20+j)
        edge.face(j*5.83-11.66,1.41,-.6,.9,1.46,gold)
        fx(0)
      }
    }
  }
}
export function animateDarlington(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  return theatre(track,geo,material,weights,[marsh.Loom,marsh.Jaws,marsh.Queen,marsh.Crane,marsh.Harvest],`
    else if(stage==1.)transformed=pivot(position,0,vec2(0.,33.),clock*.86);
    else if(stage==2.||stage==3.)transformed=pivot(position,1,vec2(12.,21.),(stage==2.?-1.:1.)*(.064+.108*sin(clock*2.3)));
    else if(stage==4.)transformed+=vec3(2.7*sin(clock*1.6),.65*sin(clock*1.8),0.);
    else if(stage==5.)transformed=pivot(position,2,vec2(22.,13.),-.73*clock);
    else if(stage==6.)transformed=pivot(position,3,vec2(-17.,55.),.146*sin(clock*1.49));
    else if(stage==7.)transformed=pivot(position,4,vec2(0.,43.),.137*sin(clock*1.93));
  `)
}
