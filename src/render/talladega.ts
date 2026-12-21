import * as T from 'three'
import type {Track,Vec3} from '../track/track.ts'
import {kit,site,type SectionWriter} from './daytona.ts'
import {pavilion} from './daytonaLap.ts'

type Kit=ReturnType<typeof kit>
type Effect=(stage:number)=>void
const tau=Math.PI*2,sides=[-1,1]
const black='#08091a',ink='#17142b',plum='#32223f',slate='#544365',steel='#847995'
const pine='#10323a',sea='#1c6768',aqua='#4bffe2',ice='#c7fff2'
const rust='#803330',red='#e23637',fire='#ff5321',gold='#ffb54f',bone='#ffe1a5',ivory='#fff6db'
const ash=[ink,plum,slate,steel],oak=[ink,'#4e2533','#9c4631','#ea8151']
const ivoryShades=['#57364c','#a27568','#e6bb86',ivory]

export const pines={
  Pumps:{s:388,out:47,angle:32},
  Raven:{s:1080,out:54,angle:25},
  Mill:{s:1650,out:56,angle:24},
  Grip:{s:2500,out:54,angle:31},
  Barn:{s:3000,out:61,angle:25},
  Hound:{s:3740,out:58,angle:40}
}
// Break the galleries before each monument and at the three pickup gates.
const galleries=[[0,6],[15,20],[26,27],[37,42],[55,60],[69,71],[82,86],[98,102],[110,111],[122,133]]
export const talladegaStand=(i:number)=>galleries.some(([l,r])=>l<=i&&i<=r)
export function talladegaSections(track:Track){
  const n=Math.round(track.length/32)
  return Array.from({length:n},(_,i)=>i).filter(talladegaStand).map(i=>({
    i,anchor:{s:i*track.length/n,out:9,angle:0},accent:i%3?gold:aqua
  }))
}

// Horizontal sections [height, half width, half depth, drift across, drift back].
// The off-centre sections give the two animals their profiles from the banking.
function carve({p,quad}:Kit,x:number,z:number,rows:number[][],palette:string[],n=12){
  const at=(i:number,j:number)=>{
    const [y,r,d=r,u=0,v=0]=rows[j],a=i*tau/n
    return p(x+u+r*Math.sin(a),z+v-d*Math.cos(a),y)
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const light=Math.cos((i+.5)*tau/n+.73),shade=light<-.35?0:light<.18?1:light<.8?2:3
    quad(palette[shade],at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),'solid',palette[Math.min(3,shade+Number(rows[j][1]<rows[j-1][1]))])
  }
}
function band({quad,p}:Kit,x:number,y:number,z:number,r:number,w:number,c:string,n=48,depth=0){
  const pt=(i:number,a:number,d=0)=>p(x+a*Math.sin(i*tau/n),z+d,y+a*Math.cos(i*tau/n))
  for(let j=0;j<n;j++){
    quad(c,pt(j,r),pt(j+1,r),pt(j+1,r-w),pt(j,r-w))
    if(depth)quad(j%2?ink:plum,pt(j,r),pt(j+1,r),pt(j+1,r,depth),pt(j,r,depth))
  }
}
function flag(k:Kit,x:number,y:number,z:number,d:number){
  k.beam([x,y-32,z],[x+d*11,y+2,z],.74,steel,plum)
  const at=(i:number,j:number)=>k.p(x+d*(10-j*.55+i*2.1),z+2*Math.sin(i*.7),y-j*1.94+1.5*Math.sin(i*.72))
  for(let i=0;i<9;i++)for(let j=0;j<6;j++)
    k.quad((i+j)%2?ivory:black,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
}
function badge(k:Kit,x:number,y:number,z:number,r:number,c:string){
  band(k,x,y,z,r,r,black)
  band(k,x,y,z-.1,r,.085*r,c)
  k.face(x,y-r*.67,z-.22,r*1.3,r*1.34,ivory,'thirteen')
  k.glow(x,y,z-.5,3*r,3*r,c,.31)
}
function pumps(k:Kit,fx:Effect){
  const {face,box,glow,beam}=k
  box(0,-14,0,77,14,42,slate,plum,slate)
  box(7,0,9,57,15,17,rust,ink,red)
  for(let j=-1;j<=2;j++){
    const x=j*13
    box(x,1,0,11,10,1,ink)
    for(const a of sides)face(x+a*2.5,2,-.56,4.6,8,gold,'solid',rust)
    for(let i=3;i<10;i+=1.3)face(x,i,-.6,10,.14,ink)
  }
  for(const x of [-24,0,24]){
    box(x,0,-9,1.3,15,1.3,ivory,rust)
    box(x,0,-13,11,.6,5.8,steel,ink,ivory)
    for(const u of [-2.6,2.6]){
      const a=x+u
      box(a,.6,-13,3.7,4.6,2.8,red,rust,bone)
      box(a,5.2,-13,4,3.6,3,ivory,rust,red)
      face(a,6,-14.53,3,1.9,black)
      face(a,6.5,-14.56,2,.55,aqua)
      band(k,a,10,-13,1.38,1.38,red)
      band(k,a,10,-13.1,1,1,ivory)
      beam([a+1.86,7,-13],[a+2.5,1.7,-13],.34,black)
    }
    glow(x,10,-16,21,17,fire,.26)
    box(x,13.9,-11,15,.41,1.4,ivory)
  }
  box(0,14,-4,72,3,33,red,rust,ink)
  for(const y of [14,16.5])face(0,y,-20.55,72,.5,bone)
  box(0,17,-13,45,8,1,ink)
  face(0,17,-13.6,45,8,ivory,'lastStop')
  for(const d of sides)for(let i=0;i<4;i++){
    const h=29+i*2.76
    beam([d*10,h,-9],[d*(21+i*4),h+i*1.4,-9],1.56,i%2?fire:gold,rust)
  }
  fx(1)
  badge(k,0,35,-10,12,aqua)
  fx(0)
  for(const d of sides)glow(20*d,19,-21,35,16,red,.36)
}

function raven(k:Kit,fx:Effect){
  const {face,box,beam,glow}=k
  for(let i=0;i<3;i++)box(0,-11+i*6,0,53-6*i,6,28-i*4,i===2?steel:plum,ink,slate)
  carve(k,0,0,[[7,19,8],[34,19,8],[35,21,9],[37,21,9],[38,17,8],[44,13,7],[47,6,4],[47,0]],ash,24)
  box(0,8,-8,27,28,2,plum,slate,steel)
  for(const d of sides){
    box(14.2*d,7,-8,2.4,29,4,steel,slate,bone)
    face(14.2*d,9,-10.1,.49,25,aqua)
    beam([d*10,34,-9.2],[d*5,41,-8],.81,steel)
    for(let i=0;i<8;i++){
      const x=d*(17+i*1.74),h=5+3*Math.sin(i*7.45)
      box(x,-8,-11,1,h+8,1,bone,rust)
      glow(x,h,-11,4,6,gold,.5)
      box(x,h,-11,.64,1.3,.64,gold)
    }
  }
  face(0,10,-9.1,22,10,bone,'rip')
  face(0,20,-9.1,16,15,ice,'death')
  glow(0,25,-10,38,30,aqua,.26)
  for(const path of [[[9,38],[6,33],[8,28],[6,25]],[[-14,17],[-11,18],[-9,24],[-7,25]]])
    for(let j=1;j<path.length;j++)beam([path[j-1][0],path[j-1][1],-9.35],[path[j][0],path[j][1],-9.35],.55,black,black)

  const feathers=[black,'#11112a','#292443','#426080']
  for(const d of sides)beam([d*3,47,0],[1+d*2,52,0],.81,black)
  carve(k,0,0,[[49,0],[50,7,4],[55,11,6,3],[62,8,6,0],[65,5,4,-4],[69,6,5,-6],[73,4,4,-7],[74,0,0,-7]],feathers)
  carve(k,-11,0,[[66,0,0,-10],[69,5.8,2.4,-4],[71,1,2,0]],ash,6)
  for(const d of sides){
    band(k,-8.5,69.5,4.73*d,1,1,fire,10)
    glow(-8.5,69.5,5*d,6,6,red,.92)
    for(let j=0;j<5;j++){
      const z=d*(6-j*.32)
      k.quad(j%2?ink:plum,k.p(-1,z,62-j),k.p(7,z,62-j*1.75),k.p(25-j*2,z,48-j*1.8),k.p(4,z,55-j))
    }
  }
  for(let i=0;i<11;i++){
    const x=(i%2?1:-1)*(24+(i*13)%27),y=37+i*3
    for(const s of sides){
      fx(10+i)
      k.quad(black,k.p(x,5,y),k.p(x+s*2,5,y+2),k.p(x+s*4,6,y+1),k.p(x+s*1.7,6,y+.4))
    }
  }
  fx(0)
}

function shed(k:Kit,x:number,z:number,h:number,w:number,c:string){
  const {p,quad,box,face,beam,glow}=k
  box(x,-14,z+12,w*2,h+14,24,c,rust,ink)
  for(let i=-w+1;i<w;i+=1.65)face(x+i,0,z-.08,.18,h,plum)
  quad(c,p(x-w,z,h),p(x+w,z,h),p(x,z,h+16),p(x,z,h+16))
  for(const d of sides){
    const e=x+d*(w+3)
    quad(d===1?ink:slate,p(x,z-3,h+17),p(e,z-3,h-1),p(e,z+27,h-1),p(x,z+27,h+17))
    beam([x,h+17,z-3],[e,h-1,z-3],1.46,bone,steel)
    for(let j=-3;j<=3;j++)beam([x,h+17,z+11+j*4],[e,h-1,z+11+j*4],.45,steel)
    for(let j=0;j<2;j++){
      const a=x+d*(w-5),y=3+j*10
      face(a,y,z-.21,7,8,black)
      for(let i=0;i<2;i++)for(const u of sides)
        face(a+1.49*u,y+.67+3.56*i,z-.26,2.46,3,gold,'solid',red)
      glow(a,y+4,z-.4,17,15,fire,.5)
    }
    beam([x+d*w,0,z-.3],[x+d*w,h,z-.3],.76,bone)
  }
  face(x,h-.55,z-.34,w*2,1,bone)
  badge(k,x,h+5,z-.83,5,gold)
}
function mill(k:Kit,fx:Effect){
  const {box,beam,glow}=k
  shed(k,-11,4,30,22,'#97564a')
  box(-13,0,4,12,17,2,plum)
  for(const d of sides){
    box(-13+d*2.73,1,2.6,5.26,15,.4,oak[2],ink)
    k.face(-13+d*2.73,6,2.32,.81,3,bone)
    beam([-19,12,0],[-7,12,0],1.13,oak[1])
  }
  for(let i=0;i<4;i++)box(-13,i*.36,-4+1.92*i,14,.4,2,slate,plum,steel)
  box(-22,27,16,6,20,6,plum)
  box(-22,46,16,8,2,8,slate)
  box(17,-5,-7,46,5,34,pine,sea,sea)
  for(let j=0;j<13;j++)box(16+12*Math.sin(4*j),.11,-24+j*1.3,9,.06,1,ice,pine,aqua)
  for(let j=0;j<16;j++){
    const x=j%2?37:-5,z=-24+j*1.9
    carve(k,x,z,[[-3,5],[1+1.31*Math.sin(j*9),4],[3,0]],ash,7)
  }
  box(32,-8,5,13,42,10,sea,pine,sea)
  fx(6)
  for(let j=0;j<8;j++)box(27+j*1.5,-3,-.32,1.44,36-j%3,.6,j%3===0?ice:aqua,sea)
  fx(0)
  for(const d of sides)beam([16,18,-14],[16+d*10,-3,-14],2,oak[2],plum)
  fx(2)
  for(const z of [-11,-3]){
    for(const r of [6,16,18])band(k,16,18,z,r,1.45,r===18?bone:oak[2],32,1)
  }
  for(let i=0;i<24;i++){
    const x=Math.sin(i*tau/24),y=Math.cos(i*tau/24)
    if(!(i%2))beam([16,18,-10],[16+x*17,18+y*17,-10],1.51,oak[3],oak[1])
    beam([16+x*17.64,18+y*17.64,-11],[16+x*17.64,18+y*17.64,-3],2.75,rust,oak[2])
  }
  fx(0)
  badge(k,16,18,-16,3.7,aqua)
  glow(27,3,-19,50,20,aqua,.48)
}

// Faceted knuckles widen on either side of a narrower shaft. Each segment
// follows its own axis, including the fingertips curling over the tread.
function digit(k:Kit,path:Vec3[],r:number){
  for(let i=1;i<path.length;i++){
    const a=new T.Vector3(...path[i-1]),b=new T.Vector3(...path[i])
    const dir=b.clone().sub(a).normalize()
    const u=new T.Vector3(0,0,1).cross(dir).normalize(),v=dir.clone().cross(u)
    const width=r*(1-.075*i)
    const rings=[[-.1,.45],[.08,1.18],[.25,.91],[.63,.77],[.9,1.08],[1.09,.6]]
    const point=(j:number,t:number)=>{
      const [along,w]=rings[j],q=t*tau/8
      const h=a.clone().lerp(b,along).addScaledVector(u,Math.cos(q)*width*w).addScaledVector(v,Math.sin(q)*width*w)
      return k.p(h.x,h.z,h.y)
    }
    for(let j=1;j<rings.length;j++)for(let t=0;t<8;t++){
      const l=Math.sin((t+.5)*tau/8+.58),shade=l<-.64?3:l<0?2:l<.51?1:0
      k.quad(ivoryShades[shade],point(j-1,t),point(j-1,t+1),point(j,t+1),point(j,t),'solid',ivoryShades[j===5?1:shade])
    }
    for(let t=0;t<8;t++)k.quad(ivoryShades[1],point(5,t),point(5,t+1),k.p(b.x,b.z,b.y),k.p(b.x,b.z,b.y))
  }
}

function grip(k:Kit,fx:Effect){
  const {p,beam,glow,quad}=k
  for(const d of sides){
    flag(k,d*26,39,17,d)
    digit(k,[[-9+d*5,-3,10],[-1+d*6,21,12]],5.4)
  }
  carve(k,0,11,[[15,7,4,-1],[23,16,7,0],[37,20,6,2],[46,10,5,2],[48,0]],ivoryShades)
  for(let i=0;i<4;i++){
    const x=-16+i*11.4,h=66-1.6*(i-1.5)**2
    digit(k,[[x*.75,32,10],[x*1.36,h-13,9],[x*1.26,h,2],[x*1.08,h-2,-7],[x,h-10,-9]],3.96-.22*Math.abs(1-i))
  }
  digit(k,[[-12,24,9],[-26,28,4],[-24,38,-7],[-15,43,-10]],4.75)

  // The fingers hold the tyre. The alloy insert turns inside the sidewall.
  band(k,0,39,-5,22.6,7.4,black,64,11)
  for(let i=0;i<56;i++){
    const at=(a:number,z:number)=>p(Math.sin(a*tau/56)*22.78,z,39+Math.cos(a*tau/56)*22.78)
    quad(plum,at(i,-4),at(i+.67,-4),at(i+1,5),at(i+.32,5))
  }
  band(k,0,39,-5.13,21,.61,slate)
  band(k,0,39,-5.13,19,.42,steel)
  band(k,0,39,1,16,16,ink)
  band(k,0,39,-5.25,16.6,1.6,ivory)
  fx(3)
  for(let i=0;i<5;i++){
    const spoke=(r:number,f:number,z:number)=>p(r*Math.sin(tau*(i+f)/5),z,39+r*Math.cos(tau*(i+f)/5))
    for(const d of sides){
      quad(d===1?steel:ivory,spoke(3,0,-5.4),spoke(15,.19,-5.4),spoke(15,.19+d*.125,-4),spoke(3,.36*d,-4),'solid',d===1?slate:bone)
      quad(plum,spoke(3,.36*d,-4),spoke(15,.19+d*.125,-4),spoke(15,.19+d*.125,0),spoke(3,.36*d,0))
    }
  }
  fx(0)
  badge(k,0,39,-5.65,5.7,gold)
  fx(5)
  for(const r of [20,17.6,14.8])band(k,0,39,-5.45,r,.78,aqua)
  for(let i=0;i<32;i++){
    const phi=i*2.4,x=Math.sin(phi)*39,y=10+13*Math.cos(phi*.32)
    beam([x,y,-13],[x+.7,y+2.72,-13],.54,aqua,ice)
  }
  fx(0)
  for(const d of sides)glow(17*d,28,-12,29,41,fire,.29)
}
function barn(k:Kit,fx:Effect){
  const {beam,box,quad,p,glow}=k
  shed(k,-13,3,24,25,'#bf3531')
  box(-13,-1,3,22,20,2,rust)
  box(-13,18,1,24,1.36,2,ivory,oak[1])
  for(let j=-5;j<=5;j++)k.face(-13+1.9*j,0,1.95,.22,17.5,plum)
  for(const d of sides){
    for(let j=0;j<5;j++)box(-13+d*(14+4.21*j),-3,-9,1,8,1,oak[2],oak[1])
    for(let j=0;j<2;j++)beam([-13+d*14,1.4+j*2.53,-9],[-13+d*31,1.4+j*2.53,-9],.89,oak[3],rust)
  }
  for(const d of sides){
    beam([-13-10*d,0,1],[-13+10*d,18,1],.87,bone)
    beam([-13-10*d,0,1],[-13-10*d,18,1],1,bone)
    for(const t of sides)beam([21+d*8,-6,-5+5*t],[21+d,46,-5+t],1,steel,ink)
    for(let i=0;i<6;i++)beam([21+d*(7-i),7*i,-10+i*.63],[21-d*(6-i),7*i+7,-9.37+i*.63],.59,slate)
  }
  for(const x of [-33,-23]){
    carve(k,x,35,[[-8,8],[34,8],[39,5],[41,0]],ash)
    for(let j=0;j<4;j++)carve(k,x,35,[[29+2*j,8.2],[29.41+2*j,8.2]],ivoryShades)
    glow(x,41,35,12,12,red,.5)
  }
  fx(4)
  for(const r of [6,14])band(k,21,46,-11,r,.48,slate)
  for(let i=0;i<18;i++){
    const at=(t:number,r:number,z:number)=>p(21+r*Math.sin(t*tau/18),z,46+r*Math.cos(t*tau/18))
    quad(i%4?steel:rust,at(i,4,-11),at(i+.24,4,-13),at(i+.67,16,-13),at(i+.07,16,-11),'solid',i%4?ivory:red)
  }
  fx(0)
  badge(k,21,46,-14,3.5,fire)
}
function hound(k:Kit,fx:Effect){
  const {p,quad,beam,glow}=k
  // A broken amber halo behind a three-dimensional howling black dog.
  for(let j=0;j<3;j++)band(k,0,41,15+j*.3,35-j*1.6,j===2?32:.69,[fire,gold,'#f78732'][j],80)
  for(let j=0;j<11;j++){
    const y=16+j*2.51
    k.face(0,y,14.9,Math.sqrt(32**2-(y-41)**2)*2,1.86-j*.16,rust)
  }
  glow(0,44,14,117,112,fire,.44)
  const fur=[black,'#100e21','#211e37','#3f3c56']
  carve(k,0,0,[[3,0],[6,20,8,2],[13,20,9,1],[20,17,8,-1],[27,14,8,-5],[35,11,8,-8],[43,9,7,-8],[52,7,6,-11],[56,0,0,-11]],fur)
  carve(k,-13,0,[[41,6,6],[48,9,7],[53,8,6],[57,6,4,-3],[64,3.4,3,-9],[65,0,0,-10]],fur)
  carve(k,-24,0,[[61,0],[64,3,3],[66,2,2],[66,0]],fur,8)
  carve(k,-18,0,[[45,1],[47,4,5],[52,3.4,4,-3],[59,1.44,2,-9],[60,0,0,-10]],fur)
  carve(k,15,0,[[5,8,6],[12,11,8],[18,8,7,-2],[22,0,0,-5]],fur)
  for(const d of sides){
    carve(k,-8,3*d,[[49,5,3],[54,4.2,3,1],[61,0,0,6]],fur,7)
    for(let j=0;j<7;j++){
      const x=-3+j*.41,y=51-j*3.79
      quad(j%2?ink:black,p(x-6,d*4,y),p(x,d*2,y+2),p(x+10+j*.54,0,y-7),p(x,d*5,y-6))
    }
    carve(k,-15,4.7*d,[[4,5,3,-2],[7,3,3,1],[21,3,3],[31,5,3],[36,0]],fur)
    beam([-17,54,d*5.68],[-13.6,53.8,d*6.9],1.17,gold,fire)
    glow(-15,54,7*d,12,10,fire,.8)
  }
  for(let i=0;i<4;i++){
    const x=23+i*6
    fx(21+i)
    for(const d of sides)quad(ice,p(x,1,54+i*4),p(x+d*2,2,56+i*4),p(x+d*5,2,55+i*4),p(x+d*2,2,54.6+i*4))
  }
  fx(0)
}

function tower(k:Kit,fx:Effect){
  const {p,quad,face,beam,glow}=k
  for(let i=0;i<55;i++){
    const x=5*i-132,z=52+24*Math.sin(i*76),h=23+14*Math.cos(i*92)
    k.face(x,-12,z,h*.77,h,steel,'tree')
    if(i%5===0)glow(x,0,z,57,16,aqua,.23)
  }
  for(const d of sides)for(const s of sides){
    beam([d*11,-14,s*11],[d*7,25,s*7],1.39,steel,ink)
    for(let i=0;i<3;i++){
      const r=10-i,y=-6+i*10
      beam([d*r,y,s*r],[d*(1-r),y+10,s*(r-1)],.57,slate)
      beam([d*r,y,s*r],[d*(r-1),y+10,s*(1-r)],.57,slate)
      beam([d*r,y,s*r],[-d*r,y,s*r],.48,steel)
    }
  }
  for(let j=0;j<4;j++)carve(k,0,0,[[26+j*2.34,15.07],[26.32+j*2.34,15.07]],ash,32)
  carve(k,0,0,[[-14,2],[16,2],[23,15],[37,15],[39,16],[46,1],[47,0]],oak,32)
  for(const y of [23,36,38])carve(k,0,0,[[y,15.4],[y+.51,15.4]],ivoryShades,32)
  const at=(j:number,r:number,y:number)=>p(r*Math.sin(j*tau/32),r*Math.cos(j*tau/32),y)
  for(let j=0;j<32;j++){
    quad(slate,at(j,18,23),at(j+1,18,23),at(j+1,14,23),at(j,14,23))
    for(const y of [24,25])quad(steel,at(j,18,y),at(j+1,18,y),at(j+1,18,y+.16),at(j,18,y+.16))
    quad(steel,at(j,18,23),at(j,18,25),at(j+.09,18,25),at(j+.09,18,23))
  }
  for(const d of sides)beam([d,-9,-10],[d,23,-10],.24,bone)
  for(let i=0;i<29;i++)beam([-1,i-6,-10],[1,i-6,-10],.21,steel)
  face(0,26,-15.1,24,9,ivory,'water')
  fx(7)
  k.box(0,46,0,1.54,2,1.54,red,fire,ivory)
  fx(0)
  glow(0,47,0,15,15,red,.69)
}
function grave(k:Kit,x:number,h:number,z:number,plain=false){
  if(plain){
    k.box(x,-10,z,.83,10+h,1.05,slate,ink,steel)
    k.box(x,h-1.6,z,3.45,.71,1.24,slate,ink,steel)
    return
  }
  k.box(x,-10,z,3.4,10+h,1.3,slate,ink,steel)
  k.box(x,h,z,2.8,.68,1.2,steel)
  k.face(x,h-2.9,z-.73,2.8,2.88,bone,'death')
  k.glow(x,h-2,z-1,11,9,aqua,.32)
}
export function addTalladega(track:Track,w:SectionWriter,fx:Effect){
  if(track.def.id!=='talladega')return
  const models={Pumps:pumps,Raven:raven,Mill:mill,Grip:grip,Barn:barn,Hound:hound}
  for(const name of Object.keys(pines) as (keyof typeof pines)[]){
    const k=kit(w,site(track,pines[name]))
    models[name](k,fx)
    carve(k,0,0,[[-16,54,36],[-2,51,34],[-.19,47,31],[-.19,0]],['#0e1024','#142138','#233440','#375254'],21)
    for(const d of sides)for(let i=0;i<4;i++){
      const h=22+12*Math.sin(i*4.5)
      k.face(d*(44+i*4),-10,10+i*4,h*.71,h,ice,'tree')
    }
    if(name==='Grip'||name==='Hound'||name==='Raven'){
      for(let i=-6;i<=6;i++){
        const x=i*6,y=9-Math.abs(i)+3*Math.cos(32*i)
        carve(k,x,-7+4*Math.sin(i*4),[[-13,12],[1,10],[y,6,7,1],[y+2,0,0,-3]],ash,7)
        if(i%2)grave(k,x+2,7+Math.sin(i),-17)
      }
    }
    for(const d of sides)w.sprite(k.p(d*14,-20,3),73,14,aqua,1,.28)
  }
  tower(kit(w,(x,z,y)=>[-84+.8*x+.6*z,y,-106+.6*x-.8*z]),fx)
  for(const {i,anchor,accent} of talladegaSections(track)){
    const k=kit(w,site(track,anchor))
    pavilion(k,i,accent,true)
    for(const d of sides){
      k.beam([0,25,-.3],[15.98*d,21.3,-.3],.69,rust,plum)
      k.beam([0,24,-.3],[15.98*d,21.2,-.3],.25,bone)
      k.box(12*d,21,-1,1.7,5,1.7,plum)
      fx(5)
      k.face(12*d,21.5,-1.9,1,3.81,aqua)
      fx(0)
    }
    k.face(0,21,-1.16,5.87,5.65,bone,'death')
  }
  const n=Math.round(track.length/32)
  for(let i=0;i<n;i++){
    const s=track.length*i/n
    // A continuous tree line, then isolated groups of stones inside the apron.
    const k=kit(w,site(track,{s,out:115,angle:0}))
    const y=16+7*Math.sin(i*.74)
    k.face(0,-18,44,63,18+y,pine,'solid',plum)
    for(let j=0;j<5;j++){
      const h=33+12*Math.sin(i*8+j*24.82)
      k.face(-20+9*j,-5,50+j,h*.76,h,steel,'tree')
    }
    for(let j=0;j<6;j++){
      const h=25+15*Math.sin(34*i+4*j)+j*2
      k.face(j*6-16,-11,3*j,h*.66,h,j%2?steel:ice,'tree')
    }
    if(i<5||i>n-8)continue
    // Keep the ground near the inside edge level with the bottom of the bank.
    const drop=(at:number)=>track.frame(at,2*track.def.halfWidth).pos[1]
    const ridge=(a:number,d:number,h:number)=>{
      const at=s+a*track.length/n
      return site(track,{s:at,out:-d,angle:0})(0,0,h-drop(at))
    }
    for(const [near,h,far,y] of [[31,-15,41,-2],[41,-2,66,-1.31],[66,-1.31,90,-13]]){
      k.quad(near===41?'#1e2a39':black,ridge(-.5,near,h),ridge(.5,near,h),ridge(.5,far,y),ridge(-.5,far,y),'solid',near===66?black:'#213338')
    }
    const soil=site(track,{s,out:-55,angle:169}),offset=drop(s)
    const yard=kit(w,(x,z,y)=>soil(x,z,y-offset))
    for(let j=0;j<3;j++)grave(yard,j*9-9,2+1.18*Math.sin(8*i+j),6*Math.cos(i*9+j),j!==1||i%3===0)
    yard.face(-5,-11,13,19,26+7*Math.cos(i*43),steel,'tree')
    if(i%2)yard.face(7,-5,29,18,31+7*Math.sin(i*4),ice,'tree')
    if(i%3)continue
    yard.beam([5,-12,0],[6,18,1],1.1,ink)
    for(const d of sides)for(let j=0;j<3;j++){
      const y=5+j*4,x=6+d*(8-j)
      yard.beam([6,y,0],[x,y+3,0],.65,ink)
      yard.beam([x,y+3,0],[x+d,y+6,0],.41,ink)
    }
  }
}

// The race owns chain scoring. One uniform carries the best chain so far,
// independent of the animation clock and Charlotte's sky progression.
export function animateTalladega(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  const clock={value:0},awakened={value:0}
  const origins:T.Vector3[]=[],axes:T.Vector3[]=[]
  for(const a of [pines.Pumps,pines.Mill,pines.Grip,pines.Barn]){
    const at=site(track,a),origin=new T.Vector3(...at(0,0,0))
    origins.push(origin)
    axes.push(new T.Vector3(...at(1,0,0)).sub(origin))
  }
  geo.setAttribute('stage',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{clock,awakened,origins:{value:origins},axes:{value:axes}})
    shader.vertexShader=`attribute float stage;
      uniform float clock,awakened;
      uniform vec3 origins[4],axes[4];
      vec3 pivot(vec3 pos,int slot,vec2 pin,float a){
        vec3 axis=axes[slot],v=pos-origins[slot];
        vec2 p=vec2(dot(v,axis),v.y)-pin;
        vec2 delta=mat2(cos(a),sin(a),-sin(a),cos(a))*p-p;
        return pos+axis*delta.x+vec3(0.,delta.y,0.);
      }
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(stage==1.)transformed=pivot(position,0,vec2(0.,35.),.19*sin(clock*1.45));
      else if(stage==2.)transformed=pivot(position,1,vec2(16.,18.),-.45*clock);
      else if(stage==3.)transformed=pivot(position,2,vec2(0.,39.),clock*1.64);
      else if(stage==4.)transformed=pivot(position,3,vec2(21.,46.),-.91*clock);
      else if(stage==5.)vColor.rgb=mix(vColor.rgb,vec3(1.,.038,.007),awakened);
      else if(stage==6.)vColor.rgb*=.73+.26*sin(clock*3.+position.y);
      else if(stage==7.)vColor.rgb*=.68+.32*sin(clock*2.);
      else if(stage>=10.){
        transformed.x+=10.*sin(stage+clock*.61);
        transformed.z+=9.*cos(stage+clock*.61);
        transformed.y+=3.*sin(stage*3.+clock)+.7*sin(stage+clock*6.+position.y*1.6);
      }
    `)
  }
  return (t:number,best=0)=>{clock.value=t;awakened.value=best>=2?1:0}
}
