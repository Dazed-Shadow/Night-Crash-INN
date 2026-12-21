import type { Track, Vec3 } from '../track/track.ts'
import * as T from 'three'
import { banks, DEADLIGHT, kit, palm, site, tread, type SectionWriter } from './daytona.ts'

type Kit=ReturnType<typeof kit>
type Location=typeof DEADLIGHT.stand
const ink='#0a1025',steel='#465676',bright='#97bfd9',cream='#ffedbd'
const sea='#2dfae7',rose='#ff355d',amber='#ffac46',orchid='#bd7dff'
const tau=2*Math.PI,sides=[-1,1]

// Station numbers follow the 126 catchfence bays. Keep the mouths of the
// five landmarks and the motor lodge clear of billboards and towers.
export const landmarks={
  Tower:{s:329,out:36,angle:24},
  Beacon:{s:1122,out:48,angle:32},
  Wreck:{s:1603,out:55,angle:30},
  Midway:{s:2276,out:62,angle:33},
  Chapel:{s:3141,out:48,angle:34},
  Hollow:{s:3622,out:54,angle:32},
}
const rise:Record<keyof typeof landmarks,number>={Tower:0,Beacon:6,Wreck:13,Midway:2,Chapel:6,Hollow:15}
export function landmarkSite(track:Track,name:keyof typeof landmarks){
  const at=site(track,landmarks[name])
  return (x:number,z:number,h:number)=>at(x,z,h+rise[name])
}
const grandstands=[[0,7],[13,17],[26,30],[41,45],[55,58],[62,66],[76,82],[87,91],[104,108],[118,125]]
export const isPavilion=(i:number)=>grandstands.some(([a,b])=>i>=a&&i<=b)
export const openVista=(i:number)=>[[8,12],[18,22],[31,39],[46,54],[67,75],[93,103],[109,117]].some(([a,b])=>i>=a&&i<=b)
export function sections(track:Track){
  const count=Math.round(track.length/32)
  return Array.from({length:count},(_,i)=>i).filter(isPavilion).map(i=>({
    i,anchor:i===17?DEADLIGHT.stand:{s:i*track.length/count,out:9,angle:0},
    accent:i<18||i>=118?sea:i<46?amber:i<67?sea:i<93?rose:orchid
  }))
}

// Repeat the Section 17 tread profile with a cheaper folded stair and
// cantilever. The exposed end walls give the last row a visible underside.
export function pavilion({p,quad,face,beam,glow}:Kit,i:number,c:string,covered=i<=17||i>=118||i>=76&&i<=82){
  const shore=c===sea
  const back=covered?16.8:14.6
  const w=15.98
  face(0,-9,-.54,w*2,11.32,'#07091c','solid','#26263d')
  face(0,1.74,-.56,w*2,.11,c)
  for(let j=0;j<14;j++){
    const {y,z}=tread(j),f=z-.51
    face(0,y-.78,f,w*2,.78,'#0c0d21','solid',j%3===1?'#352342':'#243150')
    quad('#343451',p(-w,f,y),p(w,f,y),p(w,f+.95,y),p(-w,f+.95,y),'solid',ink)
    for(const [l,r] of banks){
      quad('#0b0b23',p(l,z,y+.18),p(r,z,y+.18),p(r,z+.16,y+.76),p(l,z+.16,y+.76),'solid',shore?'#254b63':'#66264b')
    }
    for(const [x,width] of [[-4.5,2.2],[6.2,1]]){
      face(x,y-.098,f-.015,width,.088,j%3===0?cream:c)
    }
  }
  for(const x of [-15.92,-5.5,-3.52,6.19,15.92]){
    beam([x,3.37,-.22],[x,13.98,12.92],.081,amber,steel)
    for(const z of [0,4,8,12])face(x,2.28+.806*z,z,.11,1.38,bright)
  }
  for(const s of sides){
    const x=s*w
    quad('#141631',p(x,0,-5),p(x,15,-5),p(x,15,back),p(x,0,2.33))
    beam([x,2.35,-.18],[x,13.2,13.22],.2,c,steel)
    beam([x,2,13.44],[x,back+.41,14.05],.44,steel,ink)
  }
  face(0,12.3,13.2,32,back-12.3,ink)
  for(let j=0;j<8;j++){
    face(j*4-14,13,13.12,3.72,back-13.37,'#191535','solid',(i+j)%4?'#48788c':'#e78864')
  }
  for(const h of [12.7,back-.27])face(0,h,13,32,.115,c)
  if(covered){
    quad('#243354',p(-16,-2,21.45),p(16,-2,21.45),p(16,16.7,17.55),p(-16,16.7,17.55),'solid','#090c22')
    for(const x of [-15.7,-5.5,5.5,15.7]){
      beam([x,21.44,-2],[x,17.45,16.6],.18,bright,steel)
      beam([x,16.6,14],[x,20,2],.23,steel,ink)
    }
    for(const x of [-10,0,10]){
      face(x,19.91,1.8,8.5,.16,cream)
      glow(x,19.82,1.45,13,3.8,c,.24)
    }
    face(0,20.12,-2.05,32,1.52,ink)
    face(0,20.17,-2.08,32,.13,c)
    if(i%3===0)face(0,20.29,-2.1,10,1.27,'#ffffff','venue')
  }
  const y=covered?21.52:back,z=covered?-2.12:13.21
  for(const x of [-11,0,11]){
    face(x,y,z,.075,2.93,bright)
    quad((i+x)%2?c:cream,p(x,z,y+2.91),p(x+2,z+.3,y+2.74),p(x+1.54,z+.3,y+2.14),p(x,z,y+1.76))
  }
}

function drum({p,quad}:Kit,x:number,z:number,base:number,top:number,r:number,R:number,c:string,n=16){
  const at=(i:number,h:number,d:number)=>p(x+Math.sin(i*tau/n)*d,z-Math.cos(i*tau/n)*d,h)
  for(let i=0;i<n;i++){
    const shade=Math.cos((i+1)*tau/n)
    quad(shade<-.22?ink:shade<.25?steel:c,at(i,base,r),at(i+1,base,r),at(i+1,top,R),at(i,top,R))
  }
}

// Build up the shoreline rather than leaving landmarks suspended beyond
// the banked wall. All rings taper toward the service road.
function shoreline(k:Kit,name:keyof typeof landmarks,writer:SectionWriter){
  const {p,quad,beam,box,glow}=k
  const port=name==='Beacon'||name==='Wreck'
  const water=name==='Wreck',fair=name==='Midway',trees=name==='Hollow'
  const w=fair?70:trees?64:name==='Tower'?34:55,d=fair?36:name==='Tower'?22:31
  const tint=port?'#15334b':trees?'#231738':'#271d37'
  const edge=port?sea:fair?rose:orchid
  const rim=(i:number,s:number,h:number)=>p(Math.sin(i*tau/48)*w*s,-Math.cos(i*tau/48)*d*s,h)
  for(let i=0;i<48;i++){
    quad(i%2?'#11172d':'#14122d',rim(i,1.16,-31),rim(i+1,1.16,-31),rim(i+1,1,0),rim(i,1,0),'solid',tint)
    quad(tint,rim(i,1,0),rim(i+1,1,0),rim(0,0,0),rim(0,0,0),'solid',water?'#1b787e':'#100e22')
    quad(i%4?steel:edge,rim(i,1.002,-.58),rim(i+1,1.002,-.58),rim(i+1,1.002,0),rim(i,1.002,0))
    if(i%3===0){
      const x=Math.sin(i*tau/48)*w*.94,z=-Math.cos(i*tau/48)*d*.94
      box(x,0,z,.42,1.91,.43,steel)
      box(x,1.91,z,.54,.44,.54,cream)
      glow(x,2.1,z,6,6,edge,.35)
    }
    if(port||trees){
      const x=.78*w*Math.sin(15.5*i),z=.26*d*Math.cos(i*7.5)-d*.47
      if(water)quad(i%3?'#278a94':'#41ddcd',p(x-2,z,.04),p(x+3,z,.04),p(x+3,z+.19,.04),p(x-2,z+.19,.04))
      if(i%3===0)writer.sprite(p(x,z,1.47+Math.sin(i)),28,6,edge,1,.15)
    }
  }
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=s*w*(.54+.103*j),z=d*(.28-.18*j)
      if(port||trees){
        const h=4+2*Math.cos(j*2)
        drum(k,x,z,-2,h,9,3,'#253552',7)
        drum(k,x,z,h,h+2,3,0,steel,7)
      }
      if(!trees&&!water){
        const h=16+4.5*Math.sin(j*6.98)
        palm(kit(writer,(u,v,y)=>p(x+u,z+v,y)),h,s*3)
      }
    }
    if(fair||name==='Chapel'){
      for(let i=0;i<17;i++){
        const x=s*(9+i*1.52),y=9-4*Math.sin(Math.PI*i/16)
        const x2=x+1.52*s,y2=9-4*Math.sin(Math.PI*(i+1)/16)
        beam([x,y,-19],[x2,y2,-19],.062,bright)
        box(x,y-.35,-19,.37,.52,.41,i%2?cream:edge)
        glow(x,y,-19,5,5,i%2?amber:edge,.33)
        if(i%16===0)beam([x,0,-19],[x,y+.45,-19],.2,steel)
      }
    }
  }
}

function tower(k:Kit){
  const {box,face,beam,glow}=k
  box(0,-8,0,10,38,9,'#201932',ink)
  for(let i=0;i<8;i++)face(0,4+2.95*i,-4.65,9,.13,i%2?rose:cream)
  for(const a of sides){
    beam([a*4,0,-4.9],[a*4,41,-4.9],.42,sea,steel)
    for(let j=0;j<8;j++)for(let t=0;t<4;t++){
      face(a*(.56+t*.86),4.79+2.95*j,-4.66,.54,1.33,(j+t+(a<0?1:0))%4===0?amber:j%3===0?sea:'#415478')
    }
  }
  for(const [y,w] of [[28,17],[32,21],[36,25]]){
    box(0,y,-1,w,3.94,13,'#23203c',steel)
    for(let u=-w/2+1;u<w/2;u+=2)face(u,y+.61,-7.56,1.73,2.73,ink,'solid','#5898aa')
    face(0,y,-7.61,w,.29,sea)
    glow(0,y,-7.8,w*1.43,4.8,sea,.29)
  }
  box(0,40,-1,28,.6,16,rose)
  face(0,36.47,-7.72,16,3.08,'#ffffff','venue')
  for(const x of [-7,0,7]){
    const h=x?46:52
    beam([x,40,-1],[x,h,-1],.24,steel)
    box(x,h,-1,.49,.7,.42,rose)
    glow(x,h,-1,5,5,rose)
  }
}

function lighthouse(k:Kit,writer:SectionWriter){
  const {p,box,face,beam,glow,quad}=k
  for(let i=0;i<7;i++){
    const y=i*6.5-4
    drum(k,0,0,y,y+6.5,8.5-i*.61,7.89-i*.61,i%2?'#a32849':'#dfc6a7',22)
    for(const a of [-1,0,1]){
      const r=8.54-i*.61
      const at=(s:number,h:number)=>p((r-.095*h)*Math.sin(a+s),(h*.095-r)*Math.cos(a+s),y+h)
      quad(ink,at(-.13,1.4),at(.13,1.4),at(.13,4.74),at(-.13,4.74))
      if((i+a)%3===0)quad(amber,at(-.076,1.81),at(.076,1.81),at(.076,4.31),at(-.076,4.31))
    }
  }
  drum(k,0,0,41.5,43.7,4.23,7,rose)
  drum(k,0,0,43.7,44.1,7,7,cream)
  drum(k,0,0,44,50.21,4,4,amber)
  for(let i=0;i<12;i++){
    const at=(j:number,r:number,y:number):Vec3=>[r*Math.sin(j*tau/12),y,-r*Math.cos(j*tau/12)]
    beam(at(i,6.85,44),at(i,6.85,45.8),.14,bright)
    beam(at(i,6.85,45.8),at(i+1,6.85,45.8),.15,cream)
    beam(at(i,4.09,44),at(i,4.09,50.21),.25,ink)
    quad(cream,p(...swap(at(i,4.03,46))),p(...swap(at(i+1,4.03,46))),p(...swap(at(i+1,4.03,48))),p(...swap(at(i,4.03,48))))
  }
  drum(k,0,0,50,51,6,6,rose)
  drum(k,0,0,51,56,6,.3,'#92374d')
  beam([0,55,0],[0,60,0],.26,cream)
  glow(0,47,-4.6,29,19,amber,.87)
  writer.sprite(p(0,-5,47),82,9,cream,4,.89)
  for(const s of sides){
    box(16*s,-3,1,15,13,12,'#462440')
    face(16*s,9.7,-5.23,16,.31,rose)
    for(let i=-1;i<=1;i++)face(16*s+3.4*i,4,-5.11,1.64,3.5,'#9d354b','solid',amber)
    for(const t of sides)quad('#292343',p(16*s+t*8,-6,10),p(16*s+t*8,8,10),p(16*s,8,14),p(16*s,-6,14))
  }
}

// Beams take [x,height,depth], while site() takes (x,depth,height).
const swap=([x,y,z]:Vec3):Vec3=>[x,z,y]


function wreck({p,box,beam,quad,glow}:Kit){
  // A bowed hull with a broken rail. Staggered spars and cut cloth give
  // the ship a different outline from the two directions of the curve.
  const deck=(u:number)=>10.5+.006*u*u+.044*u
  const flank=(u:number,r:number,h:number,s:number)=>p(u,s*r*(1-.00074*u*u),deck(u)+h)
  for(const s of sides)for(let j=-8;j<8;j++){
    const x=j*4
    for(const [lo,hi,r,R,c] of [[-19,-6,2,7,'#192540'],[-6,-5.68,7,7.14,'#56788b'],[-5.68,-4,7.14,7.45,'#312237'],[-4,0,7.45,9,'#472438'],[0,.38,9,9,amber]] as const)
      quad(c,flank(x,r,lo,s),flank(x+4,r,lo,s),flank(x+4,R,hi,s),flank(x,R,hi,s))
    quad(sea,flank(x+.3,8.38,-2.2,s),flank(x+1.6,8.38,-2.2,s),flank(x+1.6,8.83,-1.14,s),flank(x+.3,8.83,-1.14,s))
    quad('#362a48',flank(x,0,.03,s),flank(x+4,0,.03,s),flank(x+4,9,.03,s),flank(x,9,.03,s))
    if(j===-8||j===7){
      const end=j===-8?-32:32
      quad('#271c30',flank(end,0,-19,s),flank(end,2,-19,s),flank(end,9,0,s),flank(end,0,0,s))
    }
  }
  beam([-31,15,0],[-48,26,0],.66,steel)
  for(const [x,h,r] of [[-19,37,9],[0,53,12],[20,42,8]]){
    const lean=(y:number)=>x+.148*(y-10)
    beam([x,9,0],[lean(h),h,0],.8,'#674056',ink)
    for(const s of sides)beam([lean(h),h,0],[x+s*r*1.18,deck(x),-5],.122,bright)
    const count=x===0?3:2
    for(let b=0;b<count;b++){
      const y=h-4-b*11,w=r-2+b
      beam([lean(y)-w,y,0],[lean(y)+w,y,0],.31,amber)
      for(let j=0;j<14;j++){
        const sail=(a:number,t:number)=>{
          const u=a/7-1
          const bottom=8.5+.89*Math.cos(a*2.84)+(a%5===0?2.3:0)
          return p(lean(y)+w*u*(1-.12*t)-2.43*t,-.34-3.15*Math.sin(t*2.68)*(1-.6*u*u),y-t*bottom)
        }
        if((j+b+x)%11===0)continue
        for(let t=0;t<4;t++){
          quad(['#298795','#65c6be','#49a7ac','#267181'][t],sail(j,t/4),sail(j+1,t/4),sail(j+1,(t+1)/4),sail(j,(t+1)/4),'solid',['#65c6be','#49a7ac','#267181','#182841'][t])
        }
      }
    }
    const u=lean(h)
    quad(rose,p(u,0,h),p(u+8,1,h-.5),p(u+4,0,h-1.73),p(u,0,h-2.61))
    glow(x,16,-8,34,17,sea,.27)
  }
  for(let i=-6;i<=6;i++){
    box(i*5,-4,-11+Math.sin(i)*3,.48,11+2*Math.cos(i),.58,steel)
    glow(i*5,3,-12,19,6,sea,.18)
  }
  for(let i=0;i<40;i++)box(-30+i*1.5,1.83,-12,1.43,.28,3.2,'#573441',ink,'#8c5461')
  for(const x of [-30,-20,-10,0,10,20])beam([x,4.71,-12],[x+10,4.71,-12],.1,bright)
}

// Zero is fixed scenery, -1 is the rim. A cabin receives its original
// pivot angle plus one so it travels with the rim while staying upright.
type Pivot=(value:number)=>void
function midway(k:Kit,writer:SectionWriter,pivot:Pivot){
  const {p,quad,beam,glow,box,face}=k
  const point=(i:number,r:number,z:number):Vec3=>[r*Math.cos(i*tau/48),36+r*Math.sin(i*tau/48),z]
  for(const z of [-3,3]){
    for(const s of sides)beam([s*17,-5,z*2],[0,36,z],1.56,'#c23158',ink)
    for(let i=0;i<48;i++){
      pivot(-1)
      const c=i%2?amber:rose
      for(const r of [25,29.5])beam(point(i,r,z),point(i+1,r,z),.31,c,rose)
      beam(point(i,i%2?25:29.5,z),point(i+1,i%2?29.5:25,z),.23,cream,steel)
      if(i%2)continue
      beam(point(i,3,z),point(i,29.5,z),.14,i%4?orchid:sea)
      if(z>0)continue
      const [x,y]=point(i,29.5,z)
      pivot(1+i*tau/48)
      beam([x,y,z],[x,y,-z],.25,amber)
      box(x,y-3.31,0,3.41,1.47,4.36,i%4?rose:'#247787')
      box(x,y-.49,0,3.95,.34,4.6,amber)
      for(const s of sides)face(x+1.45*s,y-1.94,-2.15,.15,1.46,cream)
      writer.sprite(p(x,-3.9,y),10,10,i%4?rose:amber,5,.77)
    }
  }
  pivot(0)
  // A grinning crescent at the axle.
  for(let i=0;i<48;i++){
    const rim=(u:number,r:number,z:number)=>p(...swap(point(u,r,z)))
    quad(amber,rim(i,6,-4),rim(i+1,6,-4),rim(i+1,5.42,-4),rim(i,5.42,-4))
    quad(ink,rim(i,5.48,-3.9),rim(i+1,5.48,-3.9),rim(0,0,-3.9),rim(0,0,-3.9))
    if(i>=27&&i<=44){
      const radius=3.96-.96*Math.sin((i-27)*Math.PI/17)
      quad(cream,rim(i,4,-4.15),rim(i+1,4,-4.15),rim(i+1,radius,-4.15),rim(i,radius,-4.15))
    }
  }
  for(const s of sides){
    for(let i=0;i<5;i++){
      const u=s*(3+i*2.31)
      box(u,0,-14,2.23,.4*(5-i),2.45,'#4d355a')
    }
    quad(rose,p(s*.47,-4.14,36),p(s*3.86,-4.14,38.5),p(s*2.42,-4.14,35.83),p(s*.47,-4.14,36))
    for(const [x,z,r,h] of [[36,-7,14,24],[51,9,12,19],[18,-15,8,13]]){
      const u=s*x
      for(let i=0;i<20;i++){
        const tent=(j:number,t:number)=>p(u+r*(1-t)*Math.cos(j*tau/20),z+r*(1-t)*Math.sin(j*tau/20),h*(.46+.54*t*t))
        const ground=(j:number)=>p(u+r*Math.cos(j*tau/20),z+r*Math.sin(j*tau/20),-5)
        quad(ink,ground(i),ground(i+1),tent(i+1,0),tent(i,0),'solid',i%2?'#932041':'#563044')
        for(const t of [0,.5])quad(i%2?'#dc3053':cream,tent(i,t),tent(i+1,t),tent(i+1,t+.5),tent(i,t+.5),'solid',i%2?'#801339':'#d39d82')
        const tip=tent(i,0)
        writer.sprite(tip,4,4,amber,5,.59)
      }
      beam([u,h,z],[u,h+5,z],.17,cream)
      quad(rose,p(u,z,h+5),p(u+5,z,h+4.23),p(u+3,z,h+3.97),p(u,z,h+3.42))
    }
  }
  glow(0,36,-5,23,23,rose,.48)
}

function chapel(k:Kit){
  const {p,box,face,beam,quad,glow}=k
  box(0,-6,0,42,32,20,'#241937',ink)
  for(const s of sides){
    for(const [d,h,w,z] of [[16,42,9,-10],[25,26,6,-6],[9,32,4,-8]]){
      const x=s*d
      box(x,-5,z,w,h+5,w,'#352246','#18132b')
      for(const a of sides){
        const u=x+a*w*.46
        face(u,.1,z-w*.51,.58,h,steel)
        drum(k,u,z-w*.48,h,h+6,1.36,0,orchid,6)
      }
      for(const y of [h-12,h-1.4])box(x,y,z,w+.91,.72,w+.91,'#855884')
      drum(k,x,z,h,h+w*2.37,w*.73,.07,'#63365f',8)
      for(const a of [-1,0,1]){
        const u=x+a*w*.24,f=z-w*.52
        face(u,h-10,f,w*.12,6,'#68368a','solid',orchid)
        quad(orchid,p(u-w*.06,f,h-4),p(u+w*.06,f,h-4),p(u,f,h-2.25),p(u,f,h-2.25))
      }
      glow(x,h-6,z-w*.56,10,15,orchid,.43)
    }
    beam([s*13,24,-11],[0,43,-11],1.43,'#aa779f',steel)
    quad('#291b43',p(s*13,-10.3,24),p(0,-10.3,24),p(0,-10.3,43),p(s*13,-10.3,24))
    for(let j=0;j<4;j++)face(s*(2.04+j*2.4),2,-10.16,1.03,14,'#491f62','solid','#ff527d')
  }
  for(let i=0;i<32;i++){
    const at=(a:number,r:number)=>p(...swap([r*Math.sin(a*tau/32),26+r*Math.cos(a*tau/32),-11.54]))
    for(const [r,d,c] of [[.2,2,cream],[2.1,5.9,i%2?rose:orchid],[6.1,6.43,amber],[6.5,7.1,steel]] as const)
      quad(c,at(i,r),at(i+.88,r),at(i+.88,d),at(i,d))
  }
  glow(0,26,-12,25,25,orchid,.55)
}

function hollow(k:Kit,writer:SectionWriter){
  const {p,beam,box,quad,glow}=k
  // A grove of bare cypresses with amber eyes and suspended lanterns.
  for(let j=-3;j<=3;j++){
    const x=j*14,z=7*Math.cos(j*2.1),h=26+8*Math.cos(j*2)
    const b=(a:Vec3,d:Vec3,r:number)=>beam(a,d,r,'#301835','#0c0e24')
    b([x,-7,z],[x+2,h*.54,z],4.3)
    b([x+2,h*.54,z],[x-1,h*.79,z],2.8)
    for(const s of sides){
      for(let r=0;r<3;r++){
        const u=x+s*(9-r*2),y=h*(.49+.19*r)
        b([x+1-r,y-4,z],[u,y,z+3*r],1.59-r*.33)
        b([u,y,z+3*r],[u+s*(r+1),y+7,z-2],.73)
        b([u+s*1.23,y+4,z],[u+s*6,y+4.96,z-1],.55)
        if(r===1){
          beam([u,y,z],[u,y-6,z],.064,bright)
          box(u,y-8,z,1.64,2.16,1.42,amber)
          writer.sprite(p(u,z-1,y-7),9,13,amber,5,.89)
        }
      }
      const y=h*.4
      quad(amber,p(x+1.5,z-2.3,y),p(x+1.5+s*1.58,z-2.3,y+1.51),p(x+1.5+s*1.36,z-2.3,y+.21),p(x+1.5,z-2.3,y))
    }
    for(let i=-2;i<=2;i++){
      const u=x+i*3.1
      box(u,-6,-14+i%2,1.89,10+Math.sin(u),.77,'#473253',ink)
      box(u,2,-14.48+i%2,.79,.18,.19,bright)
    }
    glow(x,4,-15,32,13,orchid,.48)
  }
}

export function animateWheel(track:Track,geometry:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  const at=landmarkSite(track,'Midway')
  const centre=new T.Vector3(...at(0,0,36)),right=new T.Vector3(...at(1,0,36)).sub(centre)
  const rotation={value:new T.Vector2(1,0)}
  geometry.setAttribute('pivot',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{hub:{value:centre},axis:{value:right},turn:rotation})
    shader.vertexShader=`attribute float pivot;
      uniform vec3 hub,axis;
      uniform vec2 turn;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(pivot!=0.){
        vec3 offset=position-hub;
        vec2 arm=pivot<0.?vec2(dot(offset,axis),offset.y)
          :29.5*vec2(cos(pivot-1.),sin(pivot-1.));
        vec2 delta=mat2(turn.x,turn.y,-turn.y,turn.x)*arm-arm;
        transformed+=axis*delta.x+vec3(0.,delta.y,0.);
      }
    `)
  }
  return (time:number)=>rotation.value.set(Math.cos(.158*time),Math.sin(.158*time))
}

export function addDaytonaLap(track:Track,writer:SectionWriter,pivot:Pivot=()=>{}){
  if(track.def.id!=='daytona')return
  const local=(anchor:Location)=>kit(writer,site(track,anchor))
  for(const {i,anchor,accent} of sections(track)){
    if(i!==17)pavilion(local(anchor),i,accent)
  }
  const builders={Tower:tower,Beacon:lighthouse,Wreck:wreck,Midway:midway,Chapel:chapel,Hollow:hollow}
  for(const name of Object.keys(landmarks) as (keyof typeof landmarks)[]){
    const k=kit(writer,landmarkSite(track,name))
    shoreline(k,name,writer)
    builders[name](k,writer,pivot)
  }
  // Two depths of low hotels beyond the waterfront. Leave open sky
  // between groups and preserve the Inn's original silhouette.
  for(let i=0;i<124;i++){
    const s=track.length*i/124
    if(s>450&&s<810||i%11>7)continue
    const far=i%3===0
    const k=local({s,out:far?170:122,angle:0})
    const w=21+9*Math.sin(4.7*i),h=(far?24:13)+8*Math.cos(i*1.46)
    k.box(0,-19,0,w,h+19,17,'#14132c','#191830')
    k.face(0,h-.41,-8.58,w,.33,i%3===1?'#b15377':'#388498')
    for(let j=0;j<5;j++)for(let t=0;t<4;t++){
      if((i*7+j+t*2)%5===1)continue
      k.face((t-1.5)*w*.22,h-2.81-j*2.8,-8.58,w*.13,.86,(i+t+j)%3?'#3b7893':'#ac6371')
    }
    writer.sprite(k.p(0,-14,1),71,9,'#488fb8',1,.17)
  }
  // Low island clusters along the lagoon leave gaps in the moon reflection.
  for(let j=0;j<38;j++){
    const s=278+j*97,base=site(track,{s,out:-68,angle:0})
    const h=14+4*Math.cos(j)
    const top=-2-track.frame(s,track.def.halfWidth).pos[1]
    const island=kit(writer,(x,z,y)=>base(x,z,y+top))
    drum(island,0,0,-14,.01,13,9,'#1c2841',10)
    drum(island,0,0,0,.13,9,0,'#275052',10)
    palm(island,h,j%2?-3:3)
    for(const side of sides){
      const x=side*5
      island.box(x,0,0,.26,1.33,.28,steel)
      island.glow(x,1.34,0,7,5,sea,.6)
    }
  }
}
