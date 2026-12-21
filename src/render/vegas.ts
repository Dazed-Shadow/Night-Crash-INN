import * as T from 'three'
import type { Track,Vec3 } from '../track/track.ts'
import { kit,palm,site,type Point,type SectionWriter } from './daytona.ts'
import { pavilion } from './daytonaLap.ts'

type Kit=ReturnType<typeof kit>
type Effect=(value:number)=>void
const ink='#100e29',plum='#331a42',pink='#ff49a6',ruby='#b51952',gold='#ffaa42'
const lilac='#ba81ff',pearl='#fff2ce',brass='#915034',mint='#83ffe5'
const tau=Math.PI*2,sides=[-1,1]

// The roulette choices sit on the banking at 24% and 71% of the lap.
// Leave the outside of both approaches dark and keep the skyline behind them low.
export const strip={
  Marquee:{s:235,out:45,angle:37},
  Dice:{s:493,out:47,angle:31},
  Palace:{s:1051,out:59,angle:28},
  Roulette:{s:1544,out:53,angle:33},
  Fountains:{s:1857,out:54,angle:26},
  Aces:{s:2528,out:57,angle:34}
}
export type VegasView=keyof typeof strip
export function vegasSite(track:Track,name:VegasView):Point{
  const p=site(track,strip[name])
  const rise=name==='Palace'||name==='Aces'?7:1
  return (x,z,y)=>p(x,z,y+rise)
}

const stands=[[0,3],[11,12],[19,20],[26,29],[37,44],[52,54],[62,64],[72,75],[84,94]]
export const vegasStand=(i:number)=>stands.some(([l,r])=>l<=i&&i<=r)
export const vegasVista=(i:number)=>!vegasStand(i)
export function vegasSections(track:Track){
  const n=Math.round(track.length/32)
  return Array.from({length:n},(_,i)=>i).filter(vegasStand).map(i=>({
    i,anchor:{s:i*track.length/n,out:9,angle:0},accent:i%3===2?gold:pink
  }))
}

// A bendable local frame keeps the tilted dice, card faces and their inlays
// together. Local axes are across the front, into the object and vertical.
function tilt(p:Point,x:number,z:number,y:number,roll:number,yaw=0,pitch=0):Point{
  return (u,v,h)=>{
    const b=h*Math.cos(pitch)-v*Math.sin(pitch),d=v*Math.cos(pitch)+h*Math.sin(pitch)
    const a=u*Math.cos(roll)-b*Math.sin(roll),c=u*Math.sin(roll)+b*Math.cos(roll)
    return p(x+a*Math.cos(yaw)-d*Math.sin(yaw),z+d*Math.cos(yaw)+a*Math.sin(yaw),y+c)
  }
}

function disc({p,quad}:Kit,x:number,y:number,z:number,r:number,c:string,inner=0,n=24){
  const v=(j:number,d:number)=>p(x+Math.cos(j*tau/n)*d,z,y+Math.sin(j*tau/n)*d)
  for(let i=0;i<n;i++)quad(c,v(i,r),v(i+1,r),v(i+1,inner),v(i,inner))
}
function drum({p,quad}:Kit,x:number,z:number,y:number,r:number,h:number,c:string,n=32){
  const at=(i:number,v:number,d=r)=>p(x+Math.sin(i*tau/n)*d,z-Math.cos(i*tau/n)*d,y+v)
  for(let i=0;i<n;i++){
    const shade=Math.cos(i*tau/n-.48)
    quad(shade<-.23?ink:shade<.3?plum:c,at(i,0),at(i+1,0),at(i+1,h),at(i,h))
    quad(c,at(i,h),at(i+1,h),at(0,h,0),at(0,h,0))
  }
}

function jewel(k:Kit,writer:SectionWriter,effect:Effect,x:number,y:number,z:number,i:number){
  effect(10+(i%24)*tau/24)
  k.box(x,y-.19,z,.4,.4,.38,pearl,gold,pearl)
  effect(0)
  if(i%4===0)writer.sprite(k.p(x,z-.4,y),4.8,4.8,gold,0,.25)
}

// A faceted domino mask with separate brows, recessed eyes and swept wings.
function phantom(k:Kit,effect:Effect){
  const {p,quad,beam,glow}=k
  for(const s of sides){
    const edge=[[0,4.5,-2],[3,8,-1],[9,8,0],[15,11,1],[12,1,0],[7,-3,-2],[3,-3.8,-2],[0,-7,-4]]
    const lid=[[1.9,.66,-3],[3.7,2,-3],[6,2.5,-2.8],[10,4,-2],[8.8,.64,-2.5],[6,-.54,-3],[4,-.77,-3],[2,-.32,-3.3]]
    const at=([x,y,z]:number[])=>p(s*x,z,y)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      quad(i<3?pearl:i%2?'#d89958':'#ffca87',at(edge[i]),at(edge[j]),at(lid[j]),at(lid[i]))
      quad(ink,at(lid[i]),at(lid[j]),p(s*5.9,-1.6,1),p(s*5.9,-1.6,1))
      if(i<7){
        const end=([x,y,z]:number[]):Vec3=>[s*x,y,z]
        beam(end(edge[i]),end(edge[j]),.35,gold,brass)
      }
    }
    effect(4)
    quad(pink,p(s*2.72,-3.2,.34),p(s*8.87,-3,2.48),p(s*6,-3.2,.58),p(s*4.81,-3.22,.23))
    effect(0)
    glow(s*5.3,1,-3.6,9,5,pink,.38)
    for(let i=0;i<4;i++){
      const y=1.6-i*1.63
      beam([s*8,y,1],[s*(23-2*i),y+4.72,2],1.04,i%2?pink:gold,brass)
    }
  }
}

function marquee(k:Kit,w:SectionWriter,fx:Effect){
  const {box,face,beam,glow,p}=k
  for(const s of sides){
    for(const [x,h] of [[11,37],[15,31],[18,24]]){
      box(s*x,-1,1,2,h,3,plum,ink)
      face(s*x,1,-.61,.24,h-2,x===15?pink:gold)
    }
    for(let j=0;j<6;j++){
      const a=(j+.5)*.23
      beam([s*2,34,1],[s*24*Math.sin(a),34+22*Math.cos(a),1],.71,j%2?pink:gold,brass)
    }
  }
  for(const [d,c,r] of [[-1.2,brass,1.12],[-1.83,pink,1.08],[-2.14,gold,1.035],[-2.44,ink,1]] as const){
    const profile=[[-21,0],[-17,-8],[0,-11],[17,-8],[21,0],[17,8],[0,11],[-17,8]]
    for(let i=0;i<8;i++){
      const at=(j:number)=>p(profile[j%8][0]*r,d,21+profile[j%8][1]*r)
      k.quad(c,at(i),at(i+1),p(0,d,21),p(0,d,21))
    }
  }
  face(0,19.8,-2.57,32,8.8,'#ffffff','vegas')
  face(0,14.3,-2.57,28,5.7,'#ffffff','phantom')
  for(let i=0;i<25;i++){
    const x=i*.706
    for(const s of sides){
      jewel(k,w,fx,s*x,21+10.85-.174*x,-2.77,i)
      jewel(k,w,fx,s*x,21-10.85+.174*x,-2.77,25-i)
    }
  }
  phantom(kit(w,tilt(p,0,-1,37,0)),fx)
  glow(0,21,-3,58,23,pink,.16)
  box(0,0,0,37,3,12,plum)
  face(0,2,-6.1,37,.21,pink)
}

function chips(k:Kit,x:number,z:number,count:number){
  for(let j=0;j<count;j++){
    const c=j%4===0?pearl:j%4===1?ruby:ink
    drum(k,x,z,j*1.23,7,1.18,c,20)
    for(let i=-3;i<=3;i++){
      const a=i*.54+.12*j
      const edge=(t:number,h:number)=>k.p(x+7.06*Math.sin(t),z-7.06*Math.cos(t),j*1.23+h)
      k.quad(c===pearl?ink:pearl,edge(a,0),edge(a+.17,0),edge(a+.17,1.18),edge(a,1.18))
    }
  }
}
function die(k:Kit,light:boolean){
  const {p,beam,box,face,glow}=k
  const shell=light?pearl:ruby,pip=light?ink:pearl
  box(0,-10,0,20,20,20,shell,light?'#e1b27f':'#7f194b',light?'#fff1dc':'#ef537c')
  for(const s of sides){
    beam([s*9.7,-9.72,-10.1],[s*9.7,9.72,-10.1],.39,gold,brass)
    face(0,s*9.73-.18,-10.14,19.7,.36,gold)
  }
  const grid=[[-5,-5],[5,5],[-5,5],[5,-5],[0,0]]
  for(const [x,y] of grid.slice(0,light?5:2)){
    disc(k,x,y,-10.09,2.16,light?brass:ink,0,16)
    disc(k,x,y,-10.21,1.79,pip,0,16)
    if(!light)glow(x,y,-10.53,9,9,pink,.33)
  }
  const patch=(fn:Point,x:number,y:number)=>{
    const pt=(i:number)=>fn(x+1.86*Math.sin(i*tau/14),0,y+1.86*Math.cos(i*tau/14))
    for(let i=0;i<14;i++)k.quad(pip,pt(i),pt(i+1),fn(x,0,y),fn(x,0,y))
  }
  // The two dice are half a turn apart. Opposite faces always total seven.
  for(const [x,y] of grid.slice(0,light?2:5))patch((u,_,h)=>p(u,10.17,h),x,y)
  const side=light?10.17:-10.17
  for(const [x,y] of grid.slice(0,4))patch((u,_,h)=>p(side,u,h),x,y)
  for(const x of [-5,0,5])patch((u,_,h)=>p(-side,u,h),x,x)
  patch((u,_,h)=>p(u,h,10.17),0,0)
  for(const x of [-5,5])for(const z of [-5,0,5])patch((u,_,h)=>p(u,h,-10.17),x,z)
}

function dice(k:Kit,w:SectionWriter){
  const {p,glow}=k
  for(const s of sides){
    chips(k,s*23,1,s===1?9:6)
    chips(k,s*8,-11,s===1?5:3)
    chips(k,s*13,2,s===1?9:6)
    const tiltDie=tilt(p,s*13,0,s===1?23:18,s*.36,-s*.51,.34)
    die(kit(w,tiltDie),s<0)
    glow(s*9,4,-16,21,8,pink,.5)
  }
  drum(k,0,4,0,20,2,plum)
  drum(k,0,4,2,20,.39,gold)
  disc(k,0,24,14,24,pink,23,64)
  disc(k,0,24,14,22.25,gold,21.95,64)
  for(let i=0;i<16;i++)glow(24*Math.sin(i*tau/16),24+24*Math.cos(i*tau/16),13,14,14,pink,.2)
}


// Curved banks of suites step back from a central theatre entrance.
function hotel(k:Kit,w:SectionWriter,fx:Effect){
  const {p,face,beam,quad,box,glow}=k
  for(const s of sides){
    const arc=(i:number,h:number,lip=0)=>p(s*(9+36*Math.sin(i*.072)),10-27*Math.cos(i*.072)-lip,h)
    for(let j=0;j<19;j++){
      const height=44-5*Math.floor(j/6)
      const panel=(h:number,top:number,lip:number,c:string,upper?:string)=>
        quad(c,arc(j,h,lip),arc(j+1,h,lip),arc(j+1,top,lip),arc(j,top,lip),'solid',upper)
      panel(0,height,0,ink,'#70284f')
      for(let h=4;h<height-2;h+=3.8){
        panel(h,h+.25,.18,gold)
        const light=Math.cos(j*23+h*17)
        fx(light>.38?20+j*.52+h*.25:0)
        panel(h+.42,h+2.91,.22,light<0?'#26183a':'#894859',light>.38?'#ffce82':'#53619a')
        fx(0)
      }
      panel(height-.1,height+.65,.5,pink)
      quad(brass,arc(j,0,.34),arc(j+.12,0,.34),arc(j+.12,height,.34),arc(j,height,.34))
    }
    for(let j=0;j<3;j++){
      const h=68-j*6,u=s*(4+j*3.3)
      box(u,0,-13,3.4,h,19,'#512044',ink,brass)
      face(u,5,-22.7,.4,h-5,gold)
      beam([u,h,-14],[u,h+5,-14],.28,pearl)
      glow(u,h,-23,9,8,pink,.4)
    }
  }
  box(0,0,-12,7,73,22,plum)
  face(0,3,-23.18,.39,70,pink)
  box(0,0,-20,28,16,12,'#3a1731',ink)
  for(let i=-3;i<=3;i++)face(i*3,1,-26.08,2.63,9,ink,'solid','#efa365')
  box(0,11,-24,36,6.36,12,ink,ruby)
  face(0,11.1,-30.1,18,6,'#ffffff','hotel')
  for(const h of [11,17.4])for(let j=-16;j<=16;j++)jewel(k,w,fx,j,h,-30.25,j+16)
  face(0,22,-23.55,25,10,'#ffffff','casino')
  phantom(kit(w,tilt(p,0,-23.43,43,0)),fx)
  for(const s of sides)for(let j=0;j<3;j++){
    beam([s*(2+j*3),51,-23.43],[s*(1+j*2.3),67-j*4,-23.43],.39,pink)
  }
}

function roulette(k:Kit,w:SectionWriter,fx:Effect){
  const {p,quad,beam,glow}=k
  const v=(a:number,r:number,z:number)=>p(r*Math.sin(a),z,30+r*Math.cos(a))
  for(const s of sides){
    beam([s*20,0,3],[s*5,31,3],3.2,ruby,brass)
    chips(k,s*31,3,7)
    chips(k,s*24,-7,4)
  }
  disc(k,0,30,2,27,ink,0,96)
  for(const [r,c,d] of [[27,gold,1.25],[25.3,pink,.31],[22.8,pearl,.42],[14.6,gold,.6]] as const){
    disc(k,0,30,-.17,r,c,r-d,96)
  }
  for(let i=0;i<72;i++){
    const a=i*tau/72
    jewel(k,w,fx,26.4*Math.sin(a),30+26.4*Math.cos(a),-.68,i)
    quad(brass,v(a,27,2),v(a,27,0),v(a+tau/72,27,0),v(a+tau/72,27,2))
  }
  fx(1)
  for(let i=0;i<37;i++){
    const a=tau*i/37,b=tau*(i+1)/37
    quad(!i?'#15b577':i%2?'#ed315f':'#291536',v(a,15,0),v(a,22.6,0),v(b,22.6,0),v(b,15,0))
    quad(gold,v(a,15,-.11),v(a,22.6,-.11),v(a+.009,22.6,-.11),v(a+.009,15,-.11))
    quad(i%2?'#ff9584':'#895a77',v(a+.042,20.6,-.16),v(a+.042,21.6,-.16),v(b-.042,21.6,-.16),v(b-.042,20.6,-.16))
    quad(i%2?'#5a233b':'#38172a',v(a,14,-.12),v(a,3,-3),v(b,3,-3),v(b,14,-.12))
  }
  beam([-11,30,-3],[11,30,-3],.86,gold)
  beam([0,19,-3],[0,41,-3],.86,gold)
  for(const s of sides){
    disc(k,s*11,30,-3.65,1.66,pearl)
    disc(k,0,30+s*11,-3.65,1.66,pearl)
  }
  disc(k,0,30,-4,4.3,gold)
  disc(k,0,30,-4.3,3.51,brass)
  disc(k,0,30,-4.6,2.84,pearl)
  fx(2)
  disc(k,0,54,-1,1.22,'#acbdeb')
  disc(k,-.17,54.19,-1.06,.94,'#ffffff')
  fx(0)
  glow(0,30,-6,18,18,gold,.27)
}

function fountains(k:Kit,w:SectionWriter,fx:Effect){
  const {p,quad,face,box,glow}=k
  for(let i=-4;i<=4;i++){
    const x=i*9,h=54-Math.abs(i)*8
    box(x,0,12,8.83,h,12,plum,ink)
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*1.28
      face(u,2,5.87,.82,h-3,'#161637','solid',j%2?'#644591':'#5367b6')
      for(let t=0;t<h/6;t++)face(u,1+t*5.7,5.74,.79,.29,(t+i+j)%2?gold:lilac)
    }
    face(x,h-1,5.68,8.86,.57,lilac)
    glow(x,h,5,14,9,lilac,.33)
  }
  for(let j=0;j<3;j++){
    const r=30-j*6
    drum(k,0,0,j*1.6,r,1.6,ink)
    drum(k,0,0,j*1.6+1,r+.16,.22,j%2?pink:mint)
    drum(k,0,0,j*1.6+1.41,r-.38,.17,'#265075')
  }
  // Quadratic paths share the same floor and endpoints throughout a cycle.
  for(let j=-16;j<=16;j++){
    const z=-16+Math.abs(j)*.59
    const x=j*1.51,h=12+22*Math.cos(j*.102)**2
    const point=(t:number,d:number)=>p(x*(1-.66*t)+d,z+4*t,5+4*t*(1-t)*h)
    fx(60+(j+16)*.44)
    for(let a=0;a<14;a++){
      const t=a/14,b=(a+1)/14,r=.177+.18*t
      quad(j%3?mint:lilac,point(t,-r),point(t,r),point(b,r),point(b,-r),'solid',pearl)
    }
    fx(0)
    if(j%2===0)w.sprite(p(x,z,5),15,13,j%3?mint:lilac,5,.57)
  }
  for(const s of sides)for(let j=0;j<6;j++)
    palm(kit(w,(x,z,h)=>p(s*(26+3*j)+x,z-j*2,h)),14+2*j,s*3)
}

function ace(k:Kit,suit:'club'|'heart'|'spade'|'diamond'){
  const red=suit==='heart'||suit==='diamond'
  const {p,box,face,quad}=k,c=red?'#b72349':ink
  box(0,-16,0,21.5,32,1.16,pearl,'#ca9c76',gold)
  for(const s of sides){
    face(s*9.93,-15.27,-.64,.18,30.54,c)
    face(0,s*15.18-.09,-.64,19.95,.18,c)
  }
  face(-7.17,9.38,-.69,4.59,5.21,'#ffffff',red?'suit':'ace')
  quad('#ffffff',p(9.48,-.69,-9.38),p(4.89,-.69,-9.38),p(4.89,-.69,-14.59),p(9.48,-.69,-14.59),red?'suit':'ace')
  if(suit==='diamond'){
    quad(c,p(0,-.78,8.5),p(5.6,-.78,0),p(0,-.78,-8.5),p(-5.6,-.78,0))
  }else if(suit==='club'){
    for(const s of sides)disc(k,s*3.08,-1,-.78,3.61,c)
    disc(k,0,4.11,-.78,3.66,c)
  }else for(const s of sides){
    const d=red?1:-1
    disc(k,s*3,2*d,-.78,3.78,c,0,24)
    quad(c,p(s*6.1,-.78,0),p(0,-.78,-7.61*d),p(0,-.78,2*d),p(s*6.1,-.78,0))
  }
  if(!red)quad(c,p(-.35,-.86,-2),p(.35,-.86,-2),p(2.3,-.86,-7.49),p(-2.3,-.86,-7.49))
}

function aces(k:Kit,w:SectionWriter,fx:Effect){
  const {beam,p,glow}=k
  for(const [j,suit] of (['club','heart','spade','diamond'] as const).entries()){
    const i=j-1.5
    ace(kit(w,tilt(p,i*14.3,j*1.7,37-3.24*i*i,-i*.504,0)),suit)
  }
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(3.2+j*3.92),y=11-j*.97
      beam([x*.45,0,-3],[x,y,-4],3.5,'#4c3168',ink)
      beam([x,y,-4],[x*1.31,y+7,-6],3.41,'#ac81bd',plum)
      beam([x*1.31,y+7,-6],[x*1.05,y+12-j,-7],2.42,pearl,lilac)
      beam([x*1.05,y+12-j,-7],[x*1.01,y+14.2-j,-7.68],1.3,brass)
    }
    chips(k,s*26,-7,s<0?6:9)
    glow(s*9,16,-8,32,23,lilac,.3)
  }
  for(let i=0;i<30;i++){
    const t=(i-14.5)*.097
    beam([13*Math.sin(t),19+13*Math.cos(t),8],[42*Math.sin(t),19+42*Math.cos(t),8],.38,i%3?lilac:gold)
    jewel(k,w,fx,42*Math.sin(t),19+42*Math.cos(t),7.76,i)
  }
}

function plaza(k:Kit,w:SectionWriter,name:VegasView){
  const {p,quad,box,glow}=k
  const a=name==='Marquee'?37:55,b=name==='Palace'?36:32
  const rim=(i:number,t:number,y:number)=>p(a*Math.sin(tau*i/40)*t,-b*Math.cos(tau*i/40)*t,y)
  for(let i=0;i<40;i++){
    quad('#211734',rim(i,1,0),rim(i+1,1,0),p(0,0,0),p(0,0,0),'solid','#853352')
    quad(ink,rim(i,1,-25),rim(i+1,1,-25),rim(i+1,1,0),rim(i,1,0),'solid',plum)
    quad(i%5?pink:pearl,rim(i,1.002,-.6),rim(i+1,1.002,-.6),rim(i+1,1.002,-.24),rim(i,1.002,-.24))
    if(i%2===0){
      const x=a*.965*Math.sin(tau*i/40),z=-b*.965*Math.cos(tau*i/40)
      box(x,0,z,.38,2,.38,brass)
      box(x,2,z,.61,.68,.61,pearl)
      glow(x,2.1,z,6,6,gold,.35)
    }
  }
  if(name!=='Fountains')for(const s of sides)for(let j=0;j<3;j++){
    const u=s*(a*.81-j*1.65)
    palm(kit(w,(x,z,y)=>p(x+u,z+9-j*6,y)),14+j*3,s*4)
    glow(u,2,9-j*6,13,9,lilac,.42)
  }
}

function skyline(track:Track,w:SectionWriter){
  const n=Math.round(track.length/32)
  for(let i=0;i<n;i++){
    const s=track.length*i/n
    const quiet=Math.abs(s/track.length-.24)<.044||Math.abs(s/track.length-.71)<.044
    const {box,face,glow}=kit(w,site(track,{s,out:104+36*Math.cos(i*1.765)**2,angle:0}))
    const h=quiet?12:23+34*Math.cos(i*.784)**2
    const c=quiet?'#694677':[gold,pink,lilac,'#ffa589'][i%4]
    box(0,-18,0,26,h+18,17,'#1f1639',ink)
    for(let j=0;j<6;j++){
      face(j*4-10,1,-8.64,3.57,h-2,'#241338','solid',j%3?'#433368':'#6c3964')
      for(let y=3;y<h-2;y+=4.24)if(Math.sin(j*4+i+y)>.19)face(j*4-10,y,-8.77,2.54,.96,c)
    }
    face(0,h-1,-8.8,26,.42,c)
    if(!quiet&&i%3===0){
      box(0,h,0,14,3.2,12,plum)
      box(0,h,0,.27,14,.27,brass)
      glow(0,h+14,0,7,7,pink)
    }
    if(i%3||quiet)continue
    // Sandstone mesas and saguaro silhouettes on the infield.
    const rock=kit(w,site(track,{s,out:-110-22*Math.sin(i),angle:0}))
    for(let j=0;j<3;j++){
      const u=j*19-17,H=1+13*Math.sin(i*4.1+j)**2
      const edge=(a:number,h:number,r:number)=>{
        const d=r*(1+.23*Math.cos(a*2.81+j))
        return rock.p(u+Math.sin(a*tau/9)*d,j*9+Math.cos(a*tau/9)*d,h)
      }
      const profile=[[-20,31],[-4,21],[H*.6,12],[H*.66,11.7],[H*.97,9],[H,0]]
      for(let a=0;a<9;a++)for(let b=0;b<profile.length-1;b++){
        const [h,r]=profile[b],[y,R]=profile[b+1]
        const v=(j:number,h:number,r:number)=>edge(j%9,h,r)
        const c=b===2?'#b85964':a%3===0?'#643149':a%3===1?'#412043':'#361935'
        rock.quad(c,v(a,h,r),v(a+1,h,r),v(a+1,y,R),v(a,y,R),'solid',b===4?brass:c)
      }
    }
    for(const x of [-24,18]){
      const top=4+5*Math.cos(i+x)**2
      rock.box(x,-15,39,.86,top+15,.84,'#22243b')
      for(const t of sides){
        rock.beam([x,top-4+t,39],[x+t*1.79,top-3.37+t,39],.65,'#21223d',ink)
        rock.box(x+t*1.78,top-3.6+t,39,.74,2.1,.69,'#21223d')
      }
      rock.glow(x,1,39,12,9,pink,.28)
    }
  }
}

export function addVegas(track:Track,w:SectionWriter,effect:Effect){
  if(track.def.id!=='vegas')return
  for(const {anchor,i,accent} of vegasSections(track)){
    const k=kit(w,site(track,anchor))
    pavilion(k,i,accent,true)
    for(let j=-6;j<=6;j++){
      jewel(k,w,effect,j*2.4,20.07,-2.26,j+6)
      if(j%2===0)k.beam([j*2.4,21.66,-1.88],[j*2.4+1.12,24.8,-1.88],.22,accent)
    }
  }
  const builders={Marquee:marquee,Dice:dice,Palace:hotel,Roulette:roulette,Fountains:fountains,Aces:aces}
  for(const name of Object.keys(strip) as VegasView[]){
    const k=kit(w,vegasSite(track,name))
    plaza(k,w,name)
    builders[name](k,w,effect)
  }
  skyline(track,w)
}

// A single clock drives the solid district. Regions are encoded per vertex,
// keeping the roulette rotor, opposite-running ball, signs and jets in one draw.
export function animateVegas(track:Track,geometry:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  const at=vegasSite(track,'Roulette')
  const hub=new T.Vector3(...at(0,0,30)),axis=new T.Vector3(...at(1,0,30)).sub(hub)
  const clock={value:0}
  geometry.setAttribute('stage',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{hub:{value:hub},axis:{value:axis},clock})
    shader.vertexShader=`attribute float stage;
      uniform vec3 hub,axis;
      uniform float clock;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(stage==1.||stage==2.){
        float a=clock*(stage==1.?-.49:1.56);
        vec3 v=position-hub;
        vec2 p=vec2(dot(v,axis),v.y);
        vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*p-p;
        transformed+=axis*d.x+vec3(0.,d.y,0.);
      }else if(stage==4.){
        vColor.rgb*=.55+.45*cos(clock*1.67);
      }else if(stage>=60.){
        transformed.y-=(transformed.y-${vegasSite(track,'Fountains')(0,0,5)[1].toFixed(6)})*(.29+.27*sin(clock*2.12+stage));
      }else if(stage>=20.){
        vColor.rgb*=.58+.42*sin(clock*.85+stage);
      }else if(stage>=10.){
        vColor.rgb*=.21+.79*smoothstep(-.65,.54,sin(2.*stage-clock*4.));
      }
    `)
  }
  return (time:number)=>{clock.value=time}
}
