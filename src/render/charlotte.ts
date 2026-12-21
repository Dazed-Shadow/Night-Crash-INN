import * as T from 'three'
import type {Track,Vec3} from '../track/track.ts'
import {kit,site,type Point,type SectionWriter} from './daytona.ts'
import {pavilion} from './daytonaLap.ts'

type Kit=ReturnType<typeof kit>
type Effect=(channel:number)=>void
const sides=[-1,1],tau=2*Math.PI
const black='#09091b',ink='#19162e',violet='#37244f',slate='#51476d',stone='#9583ac'
const purple='#9454ec',lilac='#d3b2ff',magenta='#ea487f',wine='#771957'
const teal='#35e1dd',ice='#d6fff6',copper='#b46539',gold='#ffc56c',ivory='#fff4c6'

// Every opening faces the approaching car. Keep gaps around the three
// item gates and let the sky show through between the larger monuments.
export const crypt={
  Clock:{s:318,out:48,angle:28},
  Cathedral:{s:862,out:59,angle:26},
  Rail:{s:1258,out:59,angle:15},
  Queen:{s:1874,out:60,angle:22},
  Orrery:{s:2312,out:52,angle:26},
  Vault:{s:2835,out:52,angle:23},
}
export type CryptView=keyof typeof crypt
const rows=[[0,6],[14,16],[21,22],[31,33],[44,47],[51,53],[63,67],[76,77],[82,83],[93,99]]
export const charlotteStand=(i:number)=>rows.some(([a,b])=>a<=i&&i<=b)
export function charlotteSections(track:Track){
  const n=Math.round(track.length/32)
  return Array.from({length:n},(_,i)=>i).filter(charlotteStand).map(i=>({
    i,anchor:{s:i*track.length/n,out:9,angle:0},accent:i%4===1?gold:lilac
  }))
}

// The local frame reads across, back, up. Rings use a front elevation,
// turned stonework and robe folds use a horizontal section.
function ring({p,quad}:Kit,x:number,y:number,z:number,r:number,t:number,c:string,n=48){
  const at=(i:number,d:number)=>p(x+d*Math.sin(tau*i/n),z,y+d*Math.cos(tau*i/n))
  for(let i=0;i<n;i++)quad(c,at(i,r),at(i+1,r),at(i+1,r-t),at(i,r-t))
}
function lathe({p,quad}:Kit,x:number,z:number,profile:number[][],colors:string[],n=12,fold=0){
  const at=(i:number,j:number)=>{
    const [h,r,d=r,shift=0]=profile[j],a=i*tau/n,f=i%2?1:1-fold
    return p(x+f*r*Math.sin(a),z+shift-f*d*Math.cos(a),h)
  }
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<n;i++){
    const cos=Math.cos((i+.5)*tau/n+.66)
    const c=colors[cos<-.25?0:cos<.27?1:cos<.89?2:3]
    const flat=profile[j][0]===profile[j+1][0]
    quad(flat?colors[1]:fold&&i%2?colors[1]:c,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),'solid',flat?colors[0]:profile[j][1]>profile[j+1][1]?colors[3]:c)
  }
}
const brass=[wine,'#894127',copper,gold],masonry=[black,ink,slate,stone]
function peak(k:Kit,x:number,z:number,h:number,r:number,base=0){
  lathe(k,x,z,[[base,r],[h-r*3,r],[h-r*2.82,r*1.24],[h-r*2.63,r],[h,0]],masonry,8)
  k.face(x,h-r*4.44,z-r-.08,r*.53,r*1.31,wine,'solid',gold)
  k.beam([x,h-1,z],[x,h+2,z],.24,gold)
  k.glow(x,h+1,z,4.6,6,lilac,.35)
}
function lancet({p,quad,face}:Kit,x:number,y:number,z:number,w:number,h:number,c:string){
  for(const s of sides){
    const a=p(x+s*w*.5,z,y+h-w*.7),b=p(x+s*w*.33,z,y+h-w*.26)
    quad(c,p(x,z,y),p(x+s*w*.5,z,y),a,p(x,z,y+h-w*.7),'solid',c===black?ink:purple)
    quad(c,a,b,p(x,z,y+h),p(x,z,y+h-w*.7),'solid',violet)
  }
  face(x,y,z-.07,.17,h,ink)
}
function jewel(k:Kit,x:number,y:number,z:number,r:number,c:string){
  const {p,quad}=k
  const corners=[[0,1.45],[.8,0],[0,-1.45],[-.8,0]]
  const point=(i:number)=>p(x+r*corners[i%4][0],z,y+r*corners[i%4][1])
  for(let i=0;i<4;i++)quad(i<2?c:ice,point(i),point(i+1),p(x,z-r*.55,y),p(x,z-r*.55,y),'solid',i<2?purple:c)
}

function clock(k:Kit,fx:Effect){
  const {box,face,p,quad,beam,glow}=k
  box(0,-9,4,28,62,20,slate,ink,stone)
  for(const s of sides){
    box(s*19,-5,6,14,37,15,violet,ink)
    peak(k,s*20,6,48,6.5,25)
    peak(k,s*12,-6,65,2.3,0)
    for(let i=-1;i<=1;i++)lancet(k,s*19+i*3.7,7,-1.65,2.8,20-Math.abs(i)*4,gold)
    for(let i=0;i<3;i++)face(s*(6+i*1.88),4,-6.1,.89,19,black,'solid',purple)
  }
  peak(k,0,4,79,10,48)
  for(const h of [3,25,51,53])box(0,h,4,30,1.1,21,copper,ink,gold)
  ring(k,0,39,-9,15,15,ink)
  for(const [r,w,c] of [[15,.7,copper],[14,.26,gold],[12.8,12.8,ivory],[9.6,.22,brass[2]],[9,.13,copper]] as const)ring(k,0,39,-9.2+(r-15)*.03,r,w,c)
  for(let i=0;i<60;i++){
    const pt=(t:number,r:number)=>p(Math.sin(t*tau/60)*r,-9.84,39+Math.cos(t*tau/60)*r)
    const d=i%5?.07:.31,h=i%5?11.7:9.99
    quad(ink,pt(i-d,h),pt(i+d,h),pt(i+d,12.35),pt(i-d,12.35))
  }
  // Keep the quarter-hour numerals inside the minute divisions.
  for(const [x,y,label] of [[0,46.9,'XII'],[7.84,39,'III'],[0,31.1,'VI'],[-7.84,39,'IX']] as const){
    for(let i=0;i<label.length;i++){
      const u=x+(i-(label.length-1)/2)*1.27
      for(const s of sides){
        beam([u+(label[i]==='X'?-.52*s:0),y-.91,-9.94],[u+(label[i]==='I'?0:.52*s),y+.91,-9.94],.19,ink,black)
        if(label[i]==='I')break
      }
    }
  }
  // The gold-edged hand indicates the lap, from eight to midnight.
  fx(1)
  beam([0,37,-10.3],[0,48,-10.3],1.08,ink,copper)
  quad(ink,p(-1.45,-10.4,45.5),p(0,-10.4,48.6),p(1.45,-10.4,45.5),p(0,-10.4,44))
  fx(0)
  beam([0,37,-10.8],[0,50.3,-10.8],.43,wine,ink)
  ring(k,0,39,-11.3,1.34,1.34,copper)
  ring(k,0,39,-11.5,.71,.71,ink)
  face(0,5,-6.2,9.4,17,ink)
  fx(2)
  beam([0,24,-7],[0,12,-7],.41,gold)
  ring(k,0,11,-7.4,2.97,2.97,gold,20)
  ring(k,0,11,-7.5,2.4,2.4,copper,20)
  fx(0)
  glow(0,39,-12,41,44,gold,.22)
}

function cathedral(k:Kit,fx:Effect){
  const {p,quad,face,box,beam,glow}=k
  box(0,-12,4,84,45,22,ink,black)
  box(0,0,-1,40,51,22,violet,ink)
  for(const s of sides){
    quad(slate,p(0,-12,50),p(20*s,-12,50),p(0,-12,69),p(0,-12,69))
    beam([s*21,50,-12.4],[0,70,-12.4],1.33,stone,lilac)
    for(let j=0;j<3;j++){
      const x=s*(22+j*9),h=78-j*14
      box(x,0,-3,8,h-21,16,slate,ink)
      peak(k,x,-3,h,4.6,h-22)
      for(const m of [-1,1]){
        peak(k,x+m*3.4,-11,h-12,1.14,0)
        for(const y of [5,25])lancet(k,x+m*1.56,y,-11.2,2.23,h*.22,teal)
      }
      for(const y of [4,23,h-22])box(x,y,-3,9,.62,17,stone,black,lilac)
    }
  }
  for(let j=-3;j<=3;j++)lancet(k,j*5.16,1,-12.12,4,19-Math.abs(j)*2,gold)
  ring(k,0,37,-12.8,17.5,17.5,black)
  ring(k,0,37,-12.9,17.2,.49,stone)
  ring(k,0,37,-13,16,.21,gold)
  for(let i=0;i<16;i++){
    const at=(a:number,r:number)=>p(r*Math.sin(a*tau/16),-13.22,37+r*Math.cos(a*tau/16))
    fx(10+i%5)
    quad(i%2?purple:magenta,at(i,3),at(i+.43,9),at(i,15.64),at(i-.43,9),'solid',i%2?teal:gold)
    quad(i%2?lilac:ice,at(i,5),at(i+.2,8),at(i,13),at(i-.2,8),'solid',i%2?magenta:purple)
    fx(0)
    ring(k,14*Math.sin((i+.5)*tau/16),37+14*Math.cos((i+.5)*tau/16),-13.4,1.24,1.24,i%2?teal:magenta,12)
  }
  ring(k,0,37,-13.5,4,4,ink)
  ring(k,0,37,-13.6,4,.43,gold)
  jewel(k,0,37,-13.7,2.37,teal)
  glow(0,37,-14,44,45,purple,.33)
  beam([0,66,-12],[0,75,-12],.76,gold)
  beam([-2.37,72,-12],[2.37,72,-12],.57,gold)
}

function rail(k:Kit,fx:Effect){
  const {p,face,quad,box,beam,glow}=k
  // The wheels turn together on a display trestle. The connecting rod
  // translates on their crank pins while the axles remain fixed.
  for(const z of [-8,8]){
    beam([-54,14,z],[54,14,z],1.44,slate,black)
    beam([-54,16,z],[54,16,z],.64,gold)
    for(let i=-4;i<=4;i++){
      const x=i*12
      beam([x,14,z],[x,-12,z],1.35,slate,black)
      if(i<4)for(const s of sides)beam([x,6+s*7,z],[x+12,6-s*7,z],.63,stone,ink)
    }
  }
  box(-3,16,-.2,92,.53,16,violet,black,slate)
  box(1,23,0,63,2.4,13,ink,black,gold)
  box(-36,22,0,18,12,11,ink,black,stone)
  face(-36,24,-5.63,17,1.22,copper)
  face(-36,26,-5.71,15,6,'#ffffff','gargoyle')
  for(let j=0;j<3;j++)box(-36,34+j*.63,0,17-j*3,1,10-j,violet)
  box(-17,25,0,19,17,14,wine,ink,slate)
  box(-17,42,0,22,1.6,17,ink,black,gold)
  for(let j=-1;j<=1;j++){
    face(-17+j*5.2,32,-7.1,4.1,8.3,black)
    face(-17+j*5.2,32.4,-7.2,3.5,7.5,copper,'solid',ivory)
  }
  // Horizontal boiler and riveted brass hoops.
  const tube=(x:number,X:number,r:number,c:string)=>{
    for(let i=0;i<20;i++){
      const point=(a:number,j:number,d:number)=>p(a,-d*Math.cos(j*tau/20),32+d*Math.sin(j*tau/20))
      quad(i<2?c:i<8?slate:ink,point(x,i,r),point(X,i,r),point(X,i+1,r),point(x,i+1,r),'solid',i===1?stone:c)
      quad(black,point(X,i,r),point(X,i+1,r),p(X,0,32),p(X,0,32))
    }
  }
  tube(-8,29,6.8,violet)
  for(const x of [-7,2,11,20,28])tube(x,x+1.15,7.13,gold)
  beam([-9,32,-7.33],[29,32,-7.33],.56,copper,gold)
  lathe(k,1,0,[[38,3],[42,3],[43,2],[44,0]],brass)
  lathe(k,21,0,[[38,2.88],[43,2.36],[48,5],[49,5],[49.1,0]],masonry)
  lathe(k,21,0,[[47.4,5.15],[48.22,5.15]],brass)
  box(30,33,0,3,4.8,5,copper,ink)
  box(31.58,33.37,0,.37,3.9,4.28,ivory,ivory,ivory)
  glow(32,35,-1,21,20,gold,.67)
  for(let i=-4;i<=4;i++)beam([29,25,i*1.35],[38,17,i*1.97],.55,copper,ink)
  for(const side of sides){
    const z=side*6.62
    for(const x of [-41,-31,-21,-10,1,12,23]){
      ring(k,x,22,z,5.55,5.55,ink,24)
      ring(k,x,22,z+side*.24,5.5,.57,gold,24)
      fx(30+Math.floor((x+41)/10))
      for(let i=0;i<10;i++){
        const a=i*tau/10
        beam([x,22,z+side*.32],[x+4.91*Math.sin(a),22+4.91*Math.cos(a),z+side*.32],.4,stone,lilac)
      }
      fx(0)
      ring(k,x,22,z+side*.6,1.16,1.16,brass[2],16)
    }
    fx(38)
    beam([-21,22,z+side*1.06],[23,22,z+side*1.06],.77,gold,brass[1])
    for(const x of [-21,-10,1,12,23])ring(k,x,22,z+side*1.5,.8,.8,copper,10)
    fx(0)
  }
  for(let i=0;i<18;i++){
    const t=i/18,x=21-67*t*t,y=49+18*Math.sin(t*1.87)+t*5*Math.sin(i*.97)
    const r=5+19*t
    glow(x,y,-2,r*1.48,r,teal,.12*(1-t))
  }
}

// The Queen of the Crypt. A carved hood surrounds a recessed face. Ribbed
// feathers open in mirrored fans, leaving the diadem clear of both wings.
function queen(k:Kit,fx:Effect){
  const {p,quad,box,beam,glow}=k
  lathe(k,0,0,[[-15,31],[4,31],[6,29],[7,27],[8,27],[9,23],[9,0]],masonry,32)
  lathe(k,0,0,[[5,30],[5.63,30]],brass,32)
  for(let j=-9;j<=9;j++){
    const t=j*.146
    const at=(d:number,h:number)=>p(31.13*Math.sin(t+d),-31.13*Math.cos(t+d),h)
    quad(copper,at(0,1),at(.038,2.6),at(0,4.2),at(-.038,2.6),'solid',gold)
  }
  lathe(k,0,0,[[8,24,16],[15,18,12],[28,12,9],[39,21,10],[43,8,8]],[ink,violet,'#604087',purple],36,.15)
  lathe(k,0,1,[[38,12,9],[47,13,11],[55,11.5,10],[61,8,8],[64,0,0]],masonry,24)
  for(const s of sides){
    const v=([u,y,z]:number[])=>p(u*s,z,y)
    const shell=[[0,61,-8],[6,60,-7],[11,55,-5],[13,44,-7],[18,36,-6],[11,32,-10],[0,36,-12]]
    const hood=[[0,56,-12],[4.3,55,-12],[8,52,-11],[8.3,47,-12],[6,42,-13],[4,40,-14],[0,38,-14]]
    for(let i=0;i<6;i++){
      quad([lilac,purple,slate,violet,'#5d3975',ink][i],v(shell[i]),v(shell[i+1]),v(hood[i+1]),v(hood[i]),'solid',ink)
      quad(black,v(hood[i]),v(hood[i+1]),v([0,47,-11.4]),v([0,47,-11.4]))
      const [x,y,z]=hood[i],[u,h,d]=hood[i+1]
      beam([s*x,y,z],[s*u,h,d],.54,gold,copper)
    }
    fx(8)
    quad(teal,v([1.1,47,-13]),v([6.5,49.4,-12.75]),v([4.6,46.64,-13]),v([2.2,46.13,-13]),'solid',ice)
    fx(0)
    glow(3.67*s,47,-13.5,9,5,teal,.58)
    // Cloak, raised gauntlets and articulated fingers under the orb.
    quad(violet,v([20,39,-5]),v([27,8,-5]),v([11,12,-12]),v([15,37,-10]),'solid',purple)
    beam([s*18,39,-3],[s*23,16,-7],.85,gold)
    beam([s*19.8,39.3,-5.28],[s*26.8,8.22,-5.46],.54,gold,copper)
    beam([s*26.8,8.22,-5.46],[s*11,12.32,-12.4],.59,gold,copper)
    for(let j=0;j<3;j++)beam([s*(13+j*1.87),36+j*.72,-11.55],[s*(10+j*1.56),32,-13],.63,j===1?gold:lilac,slate)
    jewel(k,17.6*s,37.2,-12,1.89,teal)
    for(let j=0;j<3;j++){
      quad(ink,v([18-j,37,-9]),v([22-j*3,16,-10]),v([18-j*3,15,-11]),v([13-j,35,-11]),'solid',slate)
    }
    beam([s*20,20,-9],[s*9,23,-16],6,slate,violet)
    for(let i=0;i<2;i++)beam([s*(14+i*1.4),18.2,-17],[s*(15+i*1.4),24.18,-17],.57,gold,copper)
    beam([s*11,22,-16],[s*5,22.4,-19],3.75,copper,gold)
    for(let j=0;j<4;j++){
      const u=5.6+j*1.59,h=23+j*1.18
      beam([s*(u+1.4),21.4,-19],[s*u,h,-21-j*.41],1.26,gold,brass[1])
      beam([s*u,h,-21-j*.41],[s*(u-.65),h+1.45,-20-j*.4],.86,ivory,copper)
    }
    fx(s===1?5:6)
    for(let j=0;j<10;j++){
      const u=53-j*2.9,h=68-j*5.48
      const a=v([12,38-j*1.67,5+j*.26]),b=v([u*.65,h-10+j*.98,5]),tip=v([u,h,7])
      quad('#49317e',a,b,tip,v([u*.73,h-10+j*.61,2]),'solid',j%2?lilac:purple)
      quad(black,a,v([u*.73,h-10+j*.61,2]),tip,v([u*.72,h-14+j*.57,4]),'solid',j%2?slate:violet)
      beam([s*12,38-j*1.67,3],[s*u*.73,h-10+j*.61,2],.32,j%2?gold:lilac)
    }
    fx(0)
  }
  // Five stones illuminate in the same order as the racing laps.
  lathe(k,0,0,[[56,12.8],[59,13.7],[61,13.7]],brass,24)
  for(let j=-2;j<=2;j++){
    const u=j*5.4,z=-14+Math.abs(j)*1.15,h=74-4*Math.abs(j)
    quad(copper,p(u-4,z,58),p(u+j*1.39,z,h),p(u+4,z,58),p(u,z-2,54),'solid',ivory)
    fx(20+j+2)
    jewel(k,u,61.2-Math.abs(j)*.46,z-2.05,2.25,teal)
    fx(0)
  }
  fx(7)
  lathe(k,0,-19,Array.from({length:15},(_,i)=>[31+7*Math.cos(i*Math.PI/14),7*Math.sin(i*Math.PI/14)]),[purple,teal,ice,ivory],24)
  fx(0)
  glow(0,31,-22,38,38,teal,.48)
  glow(0,31,-24,53,4,ice,.46)
}

// An astronomical instrument stands on the second bank. The three rings
// share a centre, but the inner pair rotate about different axes.
function orrery(k:Kit,fx:Effect){
  const {p,quad,glow}=k
  lathe(k,0,0,[[-20,26],[4,26],[6,24],[7,14],[9,12],[10,6],[16,5],[17,9]],brass,24)
  for(const s of sides)peak(k,s*32,7,28,4.1)
  ring(k,0,38,0,25,1.13,gold,64)
  ring(k,0,38,0,23.37,.23,ivory,64)
  for(let i=0;i<24;i++){
    const at=(a:number,r:number)=>p(r*Math.cos(a*tau/24),-.3,38+r*Math.sin(a*tau/24))
    quad(i%3?copper:gold,at(i-.33,24.67),at(i,i%3?27:30),at(i+.33,24.67),at(i,23.55))
  }
  for(const j of [0,1]){
    fx(3+j)
    const r=21-j*4.5
    ring(k,0,38,0,r,1.15,j?teal:lilac,64)
    lathe(k,r-.47,0,[[35,0],[36,2],[39,2],[40,0]],j?brass:[ink,purple,lilac,ivory],12)
  }
  fx(8)
  lathe(k,0,0,Array.from({length:21},(_,i)=>[38+10*Math.cos(i*Math.PI/20),10*Math.sin(i*Math.PI/20)]),[wine,magenta,gold,ivory],24)
  fx(0)
  glow(0,38,-8,41,41,magenta,.54)
  glow(0,38,-9,68,4,ivory,.4)
}

function vault(k:Kit,fx:Effect){
  const {face,p,box,beam,quad,glow}=k
  box(0,-11,6,65,47,24,slate,ink)
  box(0,35,6,69,2,25,stone,ink,lilac)
  for(const s of sides){
    quad(violet,p(0,-6.71,37),p(s*32,-6.71,37),p(0,-6.71,56),p(0,-6.71,56),'solid',stone)
    beam([s*35,36,-7],[0,57,-7],1.48,gold,brass[1])
    peak(k,s*30,-7,49,3)
    for(const x of [18,25]){
      lathe(k,s*x,-8,[[1,3.36],[5,2.34],[6,1.8],[29,1.8],[32,2.75],[34,2.75]],masonry)
      for(const y of [6,30])lathe(k,s*x,-8,[[y,2.7],[y+.91,2.7]],brass)
    }
  }
  for(let j=0;j<5;j++)box(0,j+1,-19+j*2,52-j*3,1,6,ink,black,slate)
  face(0,5,-6.1,29,29,black)
  for(let i=0;i<9;i++){
    const t=1-i*.09
    fx(10+i%5)
    face(0,5,-6.27-i*.1,25*t,27*t,teal,'solid',i%2?purple:ink)
  }
  fx(0)
  for(const s of sides){
    fx(s===1?26:25)
    const x=6.55*s
    box(x,5,-8,13.05,28,1,ink,black)
    for(let j=-1;j<=1;j++){
      lancet(k,x+j*3.88,8,-8.65,3.36,21,slate)
      face(x+j*3.88,7,-8.74,.21,21,copper)
    }
    for(const y of [5,12,25,32])face(x,y,-8.88,13,.68,gold)
    ring(k,s*2.6,18,-9.07,1.53,.4,gold,16)
    fx(0)
  }
  ring(k,0,44,-7.5,7,7,ink)
  ring(k,0,44,-7.66,6.76,.34,gold)
  face(0,39,-7.73,10,10,'#ffffff','gargoyle')
  glow(0,44,-8,22,22,purple,.28)
  for(let j=0;j<18;j++){
    fx(60+j)
    jewel(k,11*Math.cos(j*2.74),6,-11-j%4,.37+.32*Math.sin(j)**2,teal)
  }
  fx(0)
}

// Cypress silhouettes, low tombs and iron railings keep the horizon
// quiet behind the pickup lanes.
function cypress(k:Kit,x:number,z:number,h:number){
  lathe(k,x,z,[[-12,.7],[0,1],[h*.28,h*.137],[h*.7,h*.09],[h,0]],[black,ink,'#213457','#425478'],7)
}
function close(k:Kit,w:SectionWriter,name:CryptView){
  const {p,box,face,glow}=k
  const r=name==='Rail'?55:name==='Cathedral'?51:43
  box(0,-23,0,r*2,23,49,ink,black,'#2c243b')
  for(const s of sides){
    for(const y of [0,.54])face(s*r*.65,y,-24.61,r*.7,.15,lilac)
    for(let j=0;j<4;j++){
      const x=s*(r-2-j*3),z=13-j*5
      cypress(k,x,z,16+8*Math.cos(j*2))
    }
    for(let j=0;j<5;j++){
      const x=s*(r*.53+j*4.22)
      box(x,0,-18,1.53,2+j%2,.72,slate,ink,stone)
      face(x,.8,-18.42,.19,1.2,ink)
      face(x,1.57,-18.44,.85,.19,ink)
    }
    glow(s*(r-9),2,-18,23,10,purple,.28)
    w.sprite(p(s*18,-17,1),65,8,lilac,1,.22)
  }
}

export function addCharlotte(track:Track,w:SectionWriter,fx:Effect){
  if(track.def.id!=='charlotte')return
  for(const {i,anchor,accent} of charlotteSections(track)){
    const k=kit(w,site(track,anchor))
    pavilion(k,i,accent,true)
    // A scalloped copper roofline with a five-point crown on the home stands.
    for(let j=-2;j<=2;j++){
      const x=j*6.27,h=24.2+(i<7||i>92?3.7-Math.abs(j)*1.49:0)
      k.beam([x-3.1,21.7,-1],[x,h,-1],.21,gold)
      k.beam([x,h,-1],[x+3.1,21.7,-1],.21,gold)
      fx(22+j)
      jewel(k,x,h,-1,.64,teal)
      fx(0)
    }
  }
  const builders={Clock:clock,Cathedral:cathedral,Rail:rail,Queen:queen,Orrery:orrery,Vault:vault}
  for(const name of Object.keys(crypt) as CryptView[]){
    const k=kit(w,site(track,crypt[name]))
    close(k,w,name)
    builders[name](k,fx)
    if(name==='Rail')for(let i=0;i<27;i++){
      const t=i/27,r=6+21*t
      w.sprite(k.p(21-67*t*t,0,49+18*Math.sin(t*1.87)+t*4*Math.sin(i*.71)),r*1.38,r,ice,1,.17*(1-t))
    }
  }
  const n=Math.round(track.length/32)
  for(let i=0;i<n;i++){
    const s=i*track.length/n,near=Object.values(crypt).some(v=>Math.abs(v.s-s)<100)
    const k=kit(w,site(track,{s,out:near?174:107+46*Math.sin(i*12)**2,angle:0}))
    // Art deco towers with stepped crowns. Keep the moon visible from the grid.
    const quiet=near||s>620&&s<1150
    const h=quiet?12+19*Math.sin(i*1.26)**2:33+60*Math.sin(i*1.46)**4
    const {face,box}=k
    const color=i%4===0?gold:i%4===1?magenta:i%4===2?teal:lilac
    const width=17+10*Math.cos(i*.74)**2
    box(0,-21,0,width,h+21,18,'#211933',ink,slate)
    for(const m of sides)face(m*(width/2-.84),0,-9.17,.34,h,color)
    fx(10+i%5)
    for(let j=-2;j<=2;j++)for(let y=2;y<h-2;y+=4.55){
      if(Math.cos(i+j*5+y*.47)<-.23)continue
      face(j*width*.172,y,-9.13,width*.119,1.14,i%2?gold:lilac)
    }
    fx(0)
    for(let j=0;j<3;j++){
      const d=width*(1-j*.25)
      box(0,h+3*j,0,d,3.2,14,ink,violet,slate)
      face(0,h+3*j,-7.2,d,.28,color)
    }
    if(!quiet){
      peak(k,0,0,h+25,width*.19,h+9)
      k.glow(0,h+9,-6,22,16,color,.28)
    }
    if(!near&&!charlotteStand(i)){
      const wall=kit(w,site(track,{s,out:16,angle:0}))
      wall.box(0,-18,0,37,21,2,ink,black,stone)
      for(let j=-2;j<=2;j++){
        cypress(wall,j*7,7,15+9*Math.sin(i+j))
        wall.box(j*7,3,0,.32,3,.35,ink)
        wall.face(j*7,6,-.19,.58,.69,gold)
        wall.glow(j*7,6,0,7,7,gold,.44)
      }
    }
    // Infield memorial garden and promenade on the low side of the banking.
    const inside=kit(w,site(track,{s,out:-56,angle:180}))
    inside.box(0,-24,4,33,20,22,ink,black,violet)
    inside.face(0,-4.28,-7.12,33,.22,lilac)
    for(let j=-1;j<=1;j++){
      const x=j*9
      if((i+j)%3===0)cypress(inside,x,7,14+4*Math.sin(i+j))
      inside.box(x,-4,-2,3.4,3.7,2,slate,ink,stone)
      inside.face(x,-2.83,-3.12,2.42,1.85,ink)
      if((i+j)%3===0)inside.glow(x,-1,-4,10,6,i%2?purple:teal,.21)
    }
    if(i%5===0){
      inside.box(0,-9,31,27,19,17,slate,ink)
      inside.box(0,10,31,31,1,19,stone,ink,lilac)
      for(let j=-2;j<=2;j++)lancet(inside,j*5,0,22.36,3.1,9,i%2?gold:purple)
      for(const u of sides)peak(inside,u*12,30,25,3.74,10)
    }
  }
}

// All moving parts remain in the existing opaque batch. Race time and
// Midnight Shift are independent, so freezing motion preserves lap cues.
export function animateCharlotte(track:Track,geo:T.BufferGeometry,material:T.MeshBasicMaterial,weights:number[]){
  const time={value:0},shift={value:0}
  const origins:T.Vector3[]=[],axes:T.Vector3[]=[]
  for(const name of ['Clock','Orrery','Queen','Vault','Rail'] as const){
    const p=site(track,crypt[name]),o=new T.Vector3(...p(0,0,0))
    origins.push(o)
    axes.push(new T.Vector3(...p(1,0,0)).sub(o))
  }
  geo.setAttribute('stage',new T.Float32BufferAttribute(weights,1))
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{clock:time,phase:shift,origins:{value:origins},axes:{value:axes}})
    shader.vertexShader=`attribute float stage;
      uniform float clock,phase;
      uniform vec3 origins[5],axes[5];
      mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      vec3 pivot(vec3 pos,int slot,vec2 pin,float angle){
        vec3 axis=axes[slot],v=pos-origins[slot];
        vec2 p=vec2(dot(v,axis),v.y)-pin,d=spin(angle)*p-p;
        return pos+axis*d.x+vec3(0.,d.y,0.);
      }
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(stage==0.){
        vColor.rgb*=mix(vec3(1.,.93,.81),vec3(.64,.64,1.04),phase);
      }else if(stage==1.){
        transformed=pivot(position,0,vec2(0.,39.),2.0943951*(1.-phase));
      }else if(stage==2.){
        transformed=pivot(position,0,vec2(0.,24.),.26*sin(clock*2.7));
      }else if(stage==3.||stage==4.){
        vec3 v=position-origins[1]-vec3(0.,38.,0.);
        vec3 axis=stage==3.?vec3(0.,1.,0.):axes[1];
        float a=stage==3.?clock*.81:-clock*.58;
        transformed+=v*(cos(a)-1.)+cross(axis,v)*sin(a)+axis*dot(axis,v)*(1.-cos(a));
      }else if(stage==5.||stage==6.){
        float side=stage==5.?1.:-1.;
        transformed=pivot(position,2,vec2(12.*side,32.),side*(.5*(1.-phase)+.04*sin(clock*1.76)));
      }else if(stage==7.){
        transformed.y+=.91*sin(clock*1.87);
        vColor.rgb=mix(vColor.rgb,vec3(1.,.075,.14),phase*phase*.81);
      }else if(stage==8.){
        vColor.rgb*=(.72+.28*sin(clock*2.51))*(.47+phase);
      }else if(stage>=60.){
        float f=fract(stage*.382+clock*.19);
        transformed.y+=f*(6.+21.*phase)-(phase==0.?36.:0.);
        transformed+=axes[3]*sin(clock*1.5+stage);
        vColor.rgb*=sin(f*3.14159)*phase;
      }else if(stage==38.){
        transformed+=2.83*(axes[4]*cos(clock*2.6)-vec3(0.,sin(clock*2.6),0.));
      }else if(stage>=30.){
        float x=stage==30.?-41.:stage==31.?-31.:-21.+11.*(stage-32.);
        transformed=pivot(position,4,vec2(x,22.),-clock*2.6);
      }else if(stage>=25.){
        transformed+=axes[3]*(stage==25.?-1.:1.)*phase*11.7;
      }else if(stage>=20.){
        vColor.rgb*=mix(.036,1.34,step(stage-20.,phase*4.));
      }else if(stage>=10.){
        vColor.rgb*=(.32+phase*1.02)*(.82+.18*sin(clock*1.48+stage));
      }
    `)
  }
  return (t:number,night=0)=>{time.value=t;shift.value=night}
}
