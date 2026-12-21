import * as T from 'three'
import type {Track,Vec3} from '../track/track.ts'
import {kit,site,type Point,type SectionWriter} from './daytona.ts'
import {pavilion} from './daytonaLap.ts'

type Kit=ReturnType<typeof kit>
type Effect=(id:number)=>void
const sides=[-1,1],tau=Math.PI*2
const night='#0e0e21',iron='#24233e',slate='#514565',steel='#8e90ad',ox='#721937'
const red='#ff2448',pearl='#fff2cb',brass='#b35732',gold='#ffbd59',hot='#ff6a1a',ice='#98f2ff'
const stone='#594260',soot='#1b112c',blood='#b6153b'

// Angles turn the monuments slightly toward approaching cars. Leave the
// lower tier continuous, including the two steep end turns.
export const bowl={
  Foundry:{s:203,out:49,angle:15},
  Bell:{s:568,out:46,angle:13},
  Warden:{s:940,out:48,angle:14},
  Sands:{s:1293,out:48,angle:10},
  Box:{s:1583,out:41,angle:9}
}
export type BowlView=keyof typeof bowl
export const center:Vec3=[77,0,-176]
export function bristolSections(track:Track){
  const count=Math.round(track.length/32)
  return Array.from({length:count},(_,i)=>({
    i,anchor:{s:i*track.length/count,out:8,angle:0},accent:i%4===0?gold:red
  }))
}

// Turned bronze profiles. Coordinates in each ring are height and radius.
function turn({p,quad}:Kit,x:number,z:number,rings:number[][],palette:string[],n=16){
  const at=(i:number,j:number)=>p(x+rings[j][1]*Math.sin(i*tau/n),z-rings[j][1]*Math.cos(i*tau/n),rings[j][0])
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    const a=Math.cos((i+.5)*tau/n+.53),c=a<-.45?night:a<.06?iron:a<.48?palette[0]:a>.93?palette[2]:palette[1]
    quad(c,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),'solid',rings[j+1][1]<rings[j][1]?palette[2]:c)
  }
}
const metal=[ox,brass,gold],rock=[iron,stone,steel]
function arch({p,quad}:Kit,x:number,z:number,y:number,r:number,t:number,c:string,n=12){
  const v=(j:number,d:number)=>p(x+d*Math.cos(Math.PI*j/n),z,y+d*Math.sin(Math.PI*j/n))
  for(let i=0;i<n;i++)quad(i%2?c:stone,v(i,r),v(i+1,r),v(i+1,r+t),v(i,r+t),'solid',i===n/2?gold:c)
}
function lance(k:Kit,x:number,z:number,base:number,h:number,r:number){
  const {face,glow}=k
  turn(k,x,z,[[base,r],[h-7,r],[h-6,r*1.22],[h-5,r],[h+3,0]],rock,8)
  face(x,h-10,z-r-.04,r*.5,4,red)
  glow(x,h-7,z-r,6,7,red,.38)
}
function fire(k:Kit,fx:Effect,x:number,z:number,y:number,r:number,seed:number){
  turn(k,x,z,[[y-r*1.3,r*.22],[y-r*.42,r],[y-r*.1,r],[y,r*.98],[y,0]],metal,12)
  const {p,quad,glow}=k
  // Interleaved tongues of flame with independent tips anchored to the grate.
  for(let j=0;j<9;j++){
    const a=j*tau/9+seed,u=x+.57*r*Math.sin(a),d=z-.57*r*Math.cos(a)
    const h=r*(1.55+1.7*Math.sin(j*34+seed)**2)
    for(let i=0;i<5;i++){
      const v=(b:number,f:number)=>p(u+r*f*Math.sin(b*tau/5),d+r*f*Math.cos(b*tau/5),y-.06)
      fx(20+(j+seed)%7)
      quad(red,v(i,.46),v(i+1,.46),p(u+.3*r,d,y+h),p(u+.3*r,d,y+h),'solid',gold)
      quad(hot,v(i,.54),v(i+1,.54),p(u-.14*r,d,y+h*.57),p(u-.14*r,d,y+h*.57),'solid',pearl)
    }
  }
  fx(0)
  glow(x,y+r,z-r,7*r,6*r,hot,.54)
  glow(x,y+.5*r,z-r,2.8*r,2.1*r,gold,.61)
}

function gallery(k:Kit,i:number,low:boolean,fx:Effect){
  const {p,face,box,beam,glow,quad}=k
  const w=21
  face(0,-12,16,w*2,28,iron,'solid',stone)
  face(0,14.8,15.85,w*2,1.26,night)
  face(0,15.72,15.7,w*2,.16,red)
  if(low){
    // Stepped parapet below the monuments, clear of the moving parts.
    face(0,14.5,16.45,42,5,night,'solid',slate)
    for(let j=-3;j<=3;j++){
      face(j*6,16.45,16.3,5.25,2.33,night,'solid',j%2?blood:brass)
      face(j*6,18.56,16.2,5.25,.12,gold)
    }
    face(0,19.25,16.2,42,.19,red)
    return
  }
  // A second, steeper bank, behind the animated spectators.
  quad('#ce99b4',p(-w,16,16),p(w,16,16),p(w,24,24),p(-w,24,24),'crowd')
  face(0,22.8,24,w*2,13,stone,'solid',iron)
  for(const h of [24,25.4,34.2])face(0,h,23.8,w*2,.52,h===25.4?brass:night)
  for(let j=-1;j<=1;j++){
    const x=j*13
    face(x,26,23.76,8,4,night)
    arch(k,x,23.75,30,0,4,night,8)
    arch(k,x,23.6,30,4,1.18,steel,8)
    fx(10+(i+j+2)%8)
    for(const s of [-1,0,1])face(x+s*2.4,26,23.57,1.39,4.18-Math.abs(s)*.84,ox,'solid',i%3?hot:ice)
    fx(0)
    for(const s of sides)face(x+s*4.57,25.5,23.58,1.13,4.68,slate,'solid',steel)
    box(x,35,24,6.7,2.68,2.1,iron,night,slate)
    face(x,35.22,22.87,6.7,.14,red)
    if(i%2===0&&j===0)face(x,23.99,23.62,11.8,1.35,'#ffffff','venue')
  }
  if(i%2===0){
    for(const x of [-5,5])beam([x,35,24],[x*.5,42,21],.48,slate,iron)
    face(0,40,20,12,4.2,'#fffffa','lamp')
    glow(0,42,19,29,13,'#abaaff',.69)
    glow(0,42,18,43,2.2,ice,.46)
  }else{
    for(const x of [-13,13])lance(k,x,24,34,44,1.2)
    box(0,35,23,.28,12,.28,steel)
    fx(6)
    quad(red,p(0,23,47),p(9,23,45.2),p(6.3,23,43.6),p(0,23,42),'solid',ox)
    fx(0)
  }
}

function foundry(k:Kit,fx:Effect){
  const {face,box,beam,glow}=k
  box(0,-6,4,63,33,17,iron,night)
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(19+j*7),h=62-j*8
      turn(k,x,2,[[18,5],[32,5],[h-8,3],[h-7,4],[h-2,4],[h,4.5]],rock,12)
      for(let n=0;n<3;n++)turn(k,x,2,[[h-6+n*2,4.16],[h-5+n*2,4.16]],[blood,red,gold],12)
      for(let n=-1;n<=1;n++)face(x+n*1.36,31,-2.62,1,12-3*j,hot,'solid',ox)
      fire(k,fx,x,2,h,3.97,j+2*s+2)
    }
    for(let j=0;j<5;j++)beam([s*12,26+j*3,0],[s*(27-j*2),26+j*4,2],1.3,brass)
  }
  turn(k,0,-1,[[11,16],[29,16],[33,13],[36,13],[38,9]],metal)
  box(0,18,-17,26,15,3,night)
  for(let j=-5;j<=5;j++){
    fx(15+j%4)
    face(j*2.13,18.4,-18.7,1.77,13-Math.abs(j)**1.4,pearl,'solid',red)
  }
  fx(0)
  for(const h of [19,23,27])face(0,h,-18.91,24,.44,iron)
  glow(0,23,-19,51,24,hot,.47)
  fire(k,fx,0,-1,38,8.5,1)
}

// Swing the bell and its clapper around separate pins in the same local plane.
const bellPivot=60
function belfry(k:Kit,fx:Effect){
  const {face,box,beam,glow}=k
  box(0,-10,9,63,33,21,iron,soot)
  for(const s of sides){
    const u=22*s
    box(u,22,3,8,31,10,slate,iron)
    for(const dx of [-3,3])box(u+dx,20,-2.5,1,34,2,steel)
    for(let j=-1;j<=1;j++)face(u+j*1.64,25,-2.12,.9,21-Math.abs(j)*5,ox,'solid',gold)
    lance(k,u,3,51,74,5)
    for(const y of [22,49,53])box(u,y,3,10,1.22,12,brass,iron,gold)
    fire(k,fx,30*s,-2,29,3,2+s)
  }
  for(const z of [-2,7]){
    arch(k,0,z,49,18,4,brass,24)
    arch(k,0,z-.13,49,17.5,.65,gold,24)
  }
  beam([-20,bellPivot,1],[20,bellPivot,1],1.83,iron,steel)
  box(0,bellPivot-1.45,0,8,3,7,brass)
  fx(1)
  turn(k,0,0,[[33,12.7],[34,13.5],[35,13.5],[36,11.7],[38,10.3],[44,8.4],[51,7.9],[53,7.6],[55,5.6],[56,2.7],[56,1.44],[60,1.44]],metal,32)
  for(const [y,r] of [[35.4,13.35],[37.1,11.5],[49,8.38],[51.7,8.34]])turn(k,0,0,[[y,r],[y+.57,r]],[brass,gold,pearl],32)
  face(0,40,-9.84,6,6,'#ffffff','gargoyle')
  fx(2)
  turn(k,0,0,[[26,0],[27,2.24],[29,3.4],[31,2.92],[32,.93],[44,.93]],metal)
  fx(0)
  glow(0,31,4,39,28,hot,.39)
}

// The Warden. Each cheek and temple wraps a recessed eye. Fluted horn
// sections follow a swept centreline and taper back to a sharp tip.
function warden(k:Kit,fx:Effect){
  const {p,quad,box,face,glow}=k
  box(0,-8,9,59,31,19,soot,iron)
  turn(k,0,5,[[20,13],[31,17],[49,19],[54,17],[58,12],[60,0]],rock,28)
  for(const s of sides){
    const v=([x,y,z]:number[])=>p(x*s,z,y)
    const head=[[0,54,-16],[6,59,-12],[15,56,-7],[19,49,-7],[20,40,-9],[17,34,-10],[12,30,-13],[4,32,-16],[0,39,-17]]
    const eye=[[2,44,-16],[6,46,-16],[12,49,-14],[16,49,-12],[16,43,-13],[13,39,-14],[9,37,-15],[5,38,-16],[2,40,-16]]
    for(let i=0;i<9;i++){
      const j=(i+1)%9
      quad([pearl,'#e7a576','#b06450','#763447','#c68063','#f0b57c',brass,'#d78059',gold][i],v(head[i]),v(head[j]),v(eye[j]),v(eye[i]),'solid',i<3?gold:'#803243')
      quad(night,v(eye[i]),v(eye[j]),v([9,42,-13]),v([9,42,-13]))
    }
    fx(3)
    quad(red,v([3.5,42,-16.5]),v([14,47.5,-14.4]),v([11,41,-15.75]),v([6,40,-16.38]),'solid',gold)
    quad(pearl,v([7,42,-16.55]),v([12,45,-15.5]),v([10,42,-16.18]),v([8,41,-16.62]))
    fx(0)
    glow(s*9,43,-17,19,15,red,.65)
    quad(soot,v([0,39,-17.4]),v([3.7,32,-17.9]),v([2,30,-18]),v([0,32,-18]))
    // Crest blades and ridged ivory horns.
    for(let j=0;j<3;j++){
      const x=2+5*j,h=69-j*4
      quad(brass,v([x-2.5,53,-14]),v([x+2,53,-12]),v([x+j*2,h,-9]),v([x+j*2,h,-9]),'solid',pearl)
    }
    const arc=[[15,50,-3,7],[23,52,-5,6],[30,57,-6,4.8],[34,63,-6,3.1],[34,69,-8,1.77],[30,77,-11,0]]
    const rim=(j:number,i:number)=>{
      const [x,y,z,r]=arc[j],t=i*tau/12,a=.28+j*.38
      return v([x-r*Math.sin(a)*Math.cos(t),y+r*Math.cos(a)*Math.cos(t),z+r*Math.sin(t)])
    }
    for(let j=0;j<5;j++)for(let i=0;i<12;i++){
      const c=i<5?stone:i<8?brass:i<10?gold:pearl
      quad(j===0?ox:c,rim(j,i),rim(j,i+1),rim(j+1,i+1),rim(j+1,i),'solid',j===0?gold:c)
    }
    for(let i=0;i<4;i++){
      const x=(i+.5)*3*s
      turn(k,x,-14+i*.34,[[i===3?22.8:27,0],[30,1.53],[33,1.59]],[brass,'#ffd19b',pearl],8)
    }
    lance(k,s*31,6,16,45,3.6)
    fire(k,fx,s*22,-6,28,3.7,s+1)
  }
  box(0,18,-10,28,13,4,night)
  fx(4)
  box(0,17,-12,27,3.6,7,brass,ox,gold)
  for(let j=-4;j<=4;j++)turn(k,j*2.77,-14,[[20,1.29],[23,1.27],[24,0]],metal,8)
  fx(0)
  for(const s of sides){
    k.beam([s*12,16,-12],[s*19,27,-7],1.8,brass,ox)
    k.beam([s*19,27,-7],[s*19,36,-5],1.25,brass,ox)
  }
  glow(0,25,-13,29,14,red,.41)
}

function sands(k:Kit,fx:Effect){
  const {p,quad,box,beam,glow}=k
  box(0,-12,9,39,34,22,iron,night)
  for(const s of sides){
    // Paired fan of swept, overlapping blade feathers.
    for(let j=0;j<7;j++){
      const at=(x:number,y:number,z:number)=>p(x*s,z+j*.24,y)
      const h=68-j*5,u=48-j*3
      const root=at(10,47-j*2.3,1),tip=at(u,h,5)
      const mid=at(u*.74,h-8+j*.66,1.5)
      quad('#83384f',root,at(u*.61,h-7+j*.42,2),tip,mid,'solid',j%2?gold:steel)
      quad(iron,root,mid,tip,at(u*.69,h-13+j*.66,3),'solid',j%2?blood:slate)
      beam([11*s,47-j*2.3,1],[u*.74*s,h-8+j*.66,1.5+j*.24],.36,j%2?red:pearl)
    }
    for(const z of [-5,5]){
      turn(k,s*13,z,[[23,2.5],[28,1.12],[53,1.12],[59,2.5]],metal)
      for(let i=0;i<16;i++){
        const t=i/15
        const x=(.45+Math.sin(t*Math.PI*.5)*9.63)*s,y=16*t
        const u=(.45+Math.sin((t+1/15)*Math.PI*.5)*9.63)*s
        for(const b of sides)beam([x,41+y*b,z*.2],[u,41+(y+1.07)*b,z*.2],.4,ice)
      }
    }
  }
  for(const y of [22,57])turn(k,0,0,[[y,16],[y+1,17],[y+2,16],[y+3,14],[y+3,0]],metal,24)
  turn(k,0,0,[[41,.48],[47,4],[51,7.38],[54,9.4],[54,0]],[brass,hot,gold],24)
  turn(k,0,0,[[25,10],[27,9],[32,0]],[brass,hot,gold],24)
  for(let j=0;j<26;j++){
    fx(40+j)
    box(.4*Math.sin(j*5),31,-.45,.24,.47,.26,pearl)
  }
  fx(0)
  glow(0,41,0,36,48,hot,.46)
  glow(0,37,-.7,5,24,gold,.61)
}

function royal(k:Kit,fx:Effect){
  const {p,quad,box,face,glow}=k
  for(let j=-4;j<=4;j++){
    const x=j*7,z=j*j*.45,h=54-Math.abs(j)*5
    box(x,-2,z,7,27,13,iron,night)
    box(x,24,z,6.98,h-24,10,soot,iron)
    for(let i=0;i<4;i++){
      fx(10+(i+j+6)%7)
      face(x+i*1.54-2.3,25,z-5.1,1.26,5,ox,'solid',gold)
      fx(0)
    }
    face(x,31,z-5.2,7,.36,pearl)
    quad(j%2?ox:blood,p(x-3,z-5.11,h),p(x+3,z-5.11,h),p(x+2.8,z-5.2,34),p(x,z-5.2,31),'solid',night)
    face(x,h-6,z-5.31,5,5,'#ffffff','gargoyle')
    lance(k,x,z,h-1,h+8,2.3)
  }
  box(0,17,-6,40,7,4,brass)
  face(0,17.4,-8.05,39.5,6.1,'#ffffff','venue')
  for(const s of sides){
    fire(k,fx,s*23,-3,24,4,2+s)
    glow(s*9,26,-6,20,8,hot,.3)
  }
}

// Four faces hung from steel cables over a recessed infield fire pit.
// Orient each front toward its own straight or turn.
function screen(track:Track,w:SectionWriter,fx:Effect){
  const [cx,,cz]=center
  const base=kit(w,(x,z,h)=>[cx+x,h,cz+z])
  turn(base,0,0,[[-16,59],[0,56],[1,56],[2,46],[3,45],[4,36],[5,36],[6,0]],rock,48)
  turn(base,0,0,[[16,0],[18,33],[23,38],[58,38],[59,46],[61,46],[62,34],[68,16],[69,0]],rock,8)
  for(const h of [3,17,60,65])turn(base,0,0,[[h,h===3?46:h===65?26:44],[h+.65,h===3?46:h===65?26:44]],[red,red,gold],32)
  for(let n=0;n<4;n++){
    const sn=Math.sin(n*tau/4),cs=Math.cos(n*tau/4)
    const k=kit(w,(x,z,y)=>[cx+cs*x-sn*z,y,cz-sn*x-cs*z])
    const {face,box,beam,glow,p,quad}=k
    box(0,20,-39,68,40,9,night,iron,steel)
    face(0,23,-43.58,59,34,'#ffffff','movie')
    for(let i=0;i<24;i++){
      const x=(i-11.5)*2.57
      for(const h of [21.1,58]){
        fx(10+i%8)
        face(x,h,-43.74,2.11,1,red)
        fx(0)
      }
    }
    for(const s of sides){
      const x=31*s
      beam([x,19,-44],[x,61,-44],1,steel,slate)
      face(x,24,-44.6,.24,32,red)
      for(let i=0;i<8;i++)beam([x,22+4*i,-44],[x+s*3,26+4*i,-43],.43,gold,iron)
      fire(k,fx,s*26,-26,7.8,3.7,3+s)
    }
    glow(0,37,-44,102,67,red,.18)
    // A low ring of glowing wedges around the pit reads from the banking.
    for(let j=-9;j<=9;j++)quad(j%2?red:brass,p(j*2.6,48,1),p(j*2.6+1.7,48,1),p(j*2.3+1.7,41,4),p(j*2.3,41,4))
    const st=[264,789,1163,1689][n]
    const anchor=site(track,{s:st,out:35,angle:0})
    const pier=kit(w,anchor)
    for(const s of sides)pier.beam([s*6,-10,0],[s*1.3,75,0],1.52,slate,iron)
    for(let i=0;i<9;i++)pier.beam([(-1)**i*(5-i*.41),i*8,0],[-((-1)**i)*(5-(i+1)*.41),i*8+8,0],.61,steel)
    pier.glow(0,75,0,12,12,red)
    const [x,y,z]=anchor(0,0,75)
    for(const s of sides)base.beam([s*7,68,0],[x-cx+s,y,z-cz],.43,steel,iron)
  }
}

// A service road, the pit boxes and a sunken ring of lights on the inside
// of the wall give the banking a visible drop. No playable road is added.
function pits(track:Track,w:SectionWriter,fx:Effect,s:number,i:number,span:number){
  const f=track.frame(s),[dx,,dz]=f.tangent
  const point=(u:number,z:number,y:number):Vec3=>[f.pos[0]+dx*u+dz*z,y,f.pos[2]+dz*u-dx*z]
  const k=kit(w,point)
  const {face,box,beam,glow}=k
  const hub:Vec3=[center[0],-4,center[2]]
  const edge=(j:number,z:number,h:number):Vec3=>{
    const f=track.frame(s+span*j/4),[a,,b]=f.tangent
    return [f.pos[0]+b*z,h,f.pos[2]-a*z]
  }
  for(let j=-2;j<2;j++){
    for(const [a,b,h,r,c] of [
      [14,25,-7,-5,iron],[25,25.22,-4.99,-4.99,brass],[25.22,39,-5,-5,'#282033'],
      [39,39,-5,-2,soot],[39,39,-2,-1.75,i%3?red:gold],[39,87,-1.75,-4,night],
    ] as const)w.quad(c,edge(j,a,h),edge(j+1,a,h),edge(j+1,b,r),edge(j,b,r))
    w.quad(slate,edge(j,32,-4.96),edge(j+.65,32,-4.96),edge(j+.65,32.15,-4.96),edge(j,32.15,-4.96))
    w.quad('#191326',edge(j,87,-4),edge(j+1,87,-4),hub,hub)
  }
  if(f.curvature===0){
    box(0,-4,51,31.8,7.5,19,iron,night,slate)
    box(0,3.4,50,32,1.2,22,ox,night,iron)
    for(const x of [-10,0,10]){
      face(x,-1.9,41.4,9,4.9,night)
      face(x,2.9,41.3,9,.23,pearl)
      face(x,-1.8,41.24,8.7,1.3,i%2?brass:blood)
      for(const a of [-4,4])beam([x+a,-2,39],[x+a,3.4,39],.26,steel)
      glow(x,2,40,13,6,i%2?red:ice,.23)
    }
    face(0,3.62,38.94,31,.22,red)
    if(i%3===0){
      box(0,4.5,51,18,4,10,soot)
      for(let j=-3;j<=3;j++)face(j*2.48,5.4,45.87,2.2,2.4,iron,'solid',j%3?steel:gold)
      face(0,8.4,45.8,18,.27,pearl)
    }
  }else if(i%3===0){
    turn(k,0,63,[[-5,7],[1,4],[6,3]],rock,10)
    fire(k,fx,0,63,8,3,i%5)
  }
}

export function addBristol(track:Track,w:SectionWriter,fx:Effect){
  if(track.def.id!=='bristol')return
  const seats=bristolSections(track)
  for(const {anchor,i,accent} of seats){
    const here=site(track,anchor),next=site(track,seats[(i+1)%seats.length].anchor)
    const k=kit(w,here)
    pavilion(k,i,accent,false)
    // Fill the expanding angle between two tangent seating modules with
    // an access stair. Its two edges also follow the change of banking.
    const edge=(j:number,z:number)=>j?next(15.97,z,2.24+z*.81):here(-15.97,z,2.24+z*.81)
    for(let j=0;j<14;j++){
      const z=j*.94
      w.quad(j%2?slate:iron,edge(0,z),edge(1,z),edge(1,z+.94),edge(0,z+.94))
    }
    w.quad(night,here(-15.97,0,-9),next(15.97,0,-9),edge(1,0),edge(0,0))
    const low=Object.values(bowl).some(a=>Math.abs(a.s-anchor.s)<55)
    gallery(k,i,low,fx)
    pits(track,w,fx,anchor.s,i,track.length/seats.length)
    // The outer fortress stays continuous behind the open sightlines.
    const rear=kit(w,site(track,{...anchor,out:86}))
    rear.face(0,-24,0,56,45,night,'solid','#46263c')
    for(const y of [8,19,20.7])rear.face(0,y,-.1,56,.42,y===19?brass:soot)
    for(let j=-2;j<=2;j++){
      const x=10*j
      rear.box(x,21,0,6.4,2.7,4,iron,soot,slate)
      rear.box(x-4.9,-4,0,2.4,25,3.3,iron,night,stone)
      rear.face(x,9,-.1,6,9,soot)
      arch(rear,x,-.15,15,3,.8,stone,6)
      for(const a of [-1,0,1])rear.face(x+1.45*a,10,-.28,.76,6-Math.abs(a)*2,ox,'solid',gold)
      if(low&&j%2)lance(rear,x,13,20,34+8*Math.sin(i+j),2.8)
    }
  }
  const builders={Foundry:foundry,Bell:belfry,Warden:warden,Sands:sands,Box:royal}
  for(const name of Object.keys(bowl) as BowlView[])builders[name](kit(w,site(track,bowl[name])),fx)
  screen(track,w,fx)
}

// Bake the local animation channel per vertex. Motion is a pure function
// of the existing scene clock, including paused and reduced motion views.
export function animateBristol(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  const at=site(track,bowl.Bell)
  const pivot=new T.Vector3(...at(0,0,bellPivot)),axis=new T.Vector3(...at(1,0,bellPivot)).sub(pivot)
  const clock={value:0}
  geo.setAttribute('stage',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{pivot:{value:pivot},axis:{value:axis},clock})
    shader.vertexShader=`attribute float stage;
      uniform vec3 pivot,axis;
      uniform float clock;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(stage==1.||stage==2.){
        float a=.29*sin(clock*1.72);
        vec3 v=position-pivot;
        vec2 p=vec2(dot(v,axis),v.y);
        if(stage==2.){
          float b=.39*sin(clock*1.72-1.36);
          p=mat2(cos(b),sin(b),-sin(b),cos(b))*(p+vec2(0.,16.))-vec2(0.,16.);
        }
        vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*p-vec2(dot(v,axis),v.y);
        transformed+=axis*d.x+vec3(0.,d.y,0.);
      }else if(stage==3.){
        vColor.rgb*=.62+.38*sin(clock*2.5);
      }else if(stage==4.){
        transformed.y-=1.95*pow(max(0.,sin(clock*1.25)),4.);
      }else if(stage==6.){
        transformed.z+=.75*sin(position.y*1.3-clock*3.5);
      }else if(stage>=40.){
        transformed.y+=mod(stage*.386-clock*7.,10.);
      }else if(stage>=20.){
        float w=sin(clock*5.7+stage+position.y*.38);
        transformed.x+=.52*w;
        transformed.y+=.86*sin(clock*4.6+stage*3.73+position.y*.29);
        vColor.rgb*=.85+.15*w;
      }else if(stage>=10.){
        vColor.rgb*=.54+.46*sin(clock*2.4-stage*.79);
      }
    `)
  }
  return (time:number)=>{clock.value=time}
}
