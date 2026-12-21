import type { Track, Vec3 } from '../track/track.ts'

// All distances are metres. The surveyed section stops before the first turn.
// u runs right across the facade, v goes into it and h is vertical.
export const DEADLIGHT = {
  stand: { s:545, out:9, angle:0 },
  sign: { s:602, out:25, angle:56 },
  inn: { s:672, out:44, angle:52 },
}
type Anchor=typeof DEADLIGHT.stand
export type DetailTile='marquee'|'vacancy'|'number17'|'venue'|'lobby'|'solid'|'casino'|'vegas'|'ace'|'suit'|'phantom'|'hotel'|'movie'|'crowd'|'lamp'|'gargoyle'|'lastStop'|'water'|'death'|'thirteen'|'rip'|'tree'|'windows'|'bricks'|'timing'|'mill'|'river'|'seal'
export type Layer='grounds'|'stand'|'inn'|'sign'|'detail'
export type SectionWriter={
  begin:(name:Layer)=>void
  quad:(color:string,a:Vec3,b:Vec3,c:Vec3,d:Vec3,tile?:DetailTile,top?:string)=>void
  sprite:(p:Vec3,w:number,h:number,color:string,kind:number,power:number)=>void
}

const steel='#506183',rail='#9daaca',shadow='#10132c',ink='#090b20'
const teal='#44faec',ice='#d4fff8',gold='#ffbf66',cream='#fff3c4',red='#ff325b'
const tau=Math.PI*2
const sides=[-1,1]

// A local frame on the outside wall. The ground stays level as the road banks.
export function site(track:Track,{s,out,angle}:Anchor){
  const f=track.frame(s,track.def.halfWidth)
  const a=angle*Math.PI/180,co=Math.cos(a),si=Math.sin(a)
  return (u:number,v:number,h:number):Vec3=>{
    const along=-u*co+v*si,across=out+u*si+v*co
    return [f.pos[0]+along*f.tangent[0]-across*f.tangent[2],f.pos[1]+h,
      f.pos[2]+along*f.tangent[2]+across*f.tangent[0]]
  }
}
export type Point=ReturnType<typeof site>

// Shared seat centres keep the moving spectators out of the two stair aisles.
export const banks=[[-16,-5.6],[-3.4,5.7],[6.7,16]]
export const seatCount=(l:number,r:number)=>Math.floor((r-l)/.71)
export const tread=(j:number)=>({y:2.36+j*.765,z:.14+j*.945})
export const seatX=(l:number,r:number,i:number)=>l+(i+.5)*(r-l)/seatCount(l,r)
export const roomX=(i:number)=>Math.sign(i)*(8.56+(Math.abs(i)-2)*5.1)
export const floors=[2.34,8.06]

// Faces feed the existing district atlas. Use darker soffits, returns and
// reveals so that the light direction survives on the minimum quality profile.
export function kit(writer:SectionWriter,p:Point){
  const {quad,sprite}=writer
  function face(x:number,y:number,z:number,w:number,h:number,c:string,tile:DetailTile='solid',upper?:string){
    quad(c,p(x-w/2,z,y),p(x+w/2,z,y),p(x+w/2,z,y+h),p(x-w/2,z,y+h),tile,upper)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,end=shadow,cap=steel){
    const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2
    face(x,y,f,w,h,c)
    face(x,y,b,w,h,end)
    for(const u of [l,r])quad(end,p(u,f,y),p(u,b,y),p(u,b,y+h),p(u,f,y+h))
    for(const v of [y,y+h])quad(v===y?shadow:cap,p(l,f,v),p(r,f,v),p(r,b,v),p(l,b,v))
  }
  function beam(a:Vec3,b:Vec3,w:number,c:string,edge=steel){
    const [x,y,z]=a,[u,v,t]=b
    const dx=u-x,dy=v-y,dz=t-z
    const len=Math.hypot(dx,dy,dz),q=Math.hypot(dx,dz)
    const nx=q?dz/q:1,nz=q?-dx/q:0
    const mx=nz*dy/len,my=(nx*dz-nz*dx)/len,mz=-nx*dy/len
    const point=([i,j,k]:Vec3,h:number,l:number)=>p(i+w*(h*nx+l*mx)/2,k+w*(h*nz+l*mz)/2,j+w*l*my/2)
    for(const s of sides){
      quad(s===1?c:edge,point(a,s,-1),point(b,s,-1),point(b,s,1),point(a,s,1))
      quad(s===1?edge:c,point(a,-1,s),point(b,-1,s),point(b,1,s),point(a,1,s))
    }
  }
  function glow(x:number,y:number,z:number,w:number,h:number,c:string,power=.36){
    sprite(p(x,z,y),w,h,c,0,power)
  }
  return {p,quad,face,box,beam,glow}
}
type Kit=ReturnType<typeof kit>

// Three seating blocks, each tread projecting beyond its riser. The middle
// aisle descends into a dark opening below the suite instead of crossing a wall.
function grandstand({p,quad,face,box,beam,glow}:Kit){
  box(0,-2,7,32,4.35,15,'#17172d','#13132b','#23263c')
  face(0,.65,-.52,32,1.48,'#17162c','solid','#47365b')
  for(const [l,r] of banks){
    const w=r-l,m=(l+r)/2
    for(let j=0;j<14;j++){
      const {y,z}=tread(j)
      box(m,y-.795,z,w,.795,1.02,'#161731','#10112a','#282843')
      // A folded seat back and its seat pan catch different banks of light.
      const paint=['#19546d','#205773','#6e254b','#77294a','#293562','#243258','#412c52'][j>>1]
      const count=seatCount(l,r)
      for(let i=0;i<count;i++){
        const x=seatX(l,r,i)
        const c=(i+3*j)%11===0?'#465477':paint
        const shaded=j>10||Math.abs((x+16)%10.7)<1.5
        quad('#0e0f25',p(x-.295,z,y+.23),p(x+.295,z,y+.23),p(x+.295,z+.16,y+.77),p(x-.295,z+.16,y+.77),'solid',shaded?'#25263d':c)
        quad('#0a0c22',p(x-.295,z,y+.23),p(x+.295,z,y+.23),p(x+.268,z-.33,y+.21),p(x-.268,z-.33,y+.21),'solid',c)
      }
    }
    // Raked end plates and lattice stanchions close the exposed seat ends.
    for(const x of [l,r]){
      quad('#1c203d',p(x,0,2.32),p(x,13,2.32),p(x,13,12.37),p(x,0,2.36))
      beam([x,2.4,-.24],[x,12.8,12.7],.21,rail)
    }
    for(const y of [2.65,3.21])beam([l,y,-.5],[r,y,-.5],.069,rail)
    for(let j=0;j<=5;j++)beam([l+w*j/5,2.35,-.5],[l+w*j/5,3.21,-.5],.073,rail)
  }
  for(const [x,w] of [[-4.5,2.19],[6.2,.99]]){
    const rows=x<0?18:28
    for(let j=0;j<rows;j++){
      const z=j*.4725-.12,y=2.36+j*.3825
      box(x,y-.39,z,w,.39,.48,'#393450',shadow,'#9694a6')
      face(x,y-.085,z-.245,w,.076,gold)
    }
    for(const s of sides){
      const u=x+s*(w*.5-.1)
      beam([u,3.38,-.34],[u,3.38+rows*.3825,rows*.4725-.34],.092,gold)
      for(let j=0;j<rows;j+=4)beam([u,2.35+j*.3825,j*.4725],[u,3.62+j*.3825,j*.4725],.073,rail)
    }
  }
  box(-4.5,8.84,10.67,2.2,.14,5.05,steel)
  face(-4.5,8.9,12.9,2.24,3.62,ink)
  box(-4.5,11.96,10.45,2.36,.53,4.83,'#393c56')
  face(-4.5,11.98,8,1.65,.22,cream)
  glow(-4.5,11.78,7.9,4.5,2.3,gold)
  box(0,2.4,15.56,32,14.22,4.8,'#1e1c36','#262845')
  for(let j=0;j<12;j++){
    const x=-14.67+j*2.666
    face(x,13.25,13.1,2.51,2.55,'#162544','solid',j%4===1?'#ef9362':'#438395')
    face(x,15.54,13.04,2.51,.08,ice)
  }
  box(0,12.27,12.94,32.3,.92,.7,'#394973')
  face(0,12.64,12.57,32.3,.12,teal)
  for(const x of [-15.68,-4.48,6.35,15.68]){
    beam([x,2,15.6],[x,19.24,14.4],.58,steel,shadow)
    beam([x,12.6,15.4],[x,18.9,8.6],.44,rail,steel)
    const roof=(z:number)=>21.2-.14*z
    for(const drop of [0,1.49])beam([x,roof(-3)-drop,-3],[x,roof(17)-drop,17],.29,rail,steel)
    for(let j=0;j<10;j++){
      const z=j*2-3
      beam([x,roof(z)-(j%2)*1.49,z],[x,roof(z+2)-((j+1)%2)*1.49,z+2],.18,rail,steel)
    }
  }
  // Folded canopy with a deep shadow line, luminous tubes and a return fascia.
  for(let j=0;j<8;j++){
    const l=-16.5+j*4.125,r=l+4.125
    quad(j%2?'#293653':'#26324c',p(l,-3.36,21.8),p(r,-3.36,21.8),p(r,18.4,18.76),p(l,18.4,18.76),'solid','#080a1e')
    beam([l,21.76,-3.34],[l,18.72,18.4],.16,steel,rail)
    for(const z of [.5,6.8]) {
      const y=19.48-z*.14
      box(l+2.07,y,z,3.42,.115,.29,ice,teal)
      glow(l+2.07,y-.12,z,7,2.8,teal,.22)
    }
  }
  box(0,20.32,-3.4,33.2,1.59,.58,'#19203f','#384264')
  face(0,20.39,-3.72,33.23,.134,teal)
  face(0,21.8,-3.72,33.23,.08,rail)
  face(0,20.46,-3.74,10.6,1.3,'#ffffff','venue')
  for(const x of [-14.85,14.85]){
    box(x,18.33,-3.46,2.54,3.77,.52,ink)
    face(x,18.46,-3.75,2.38,3.2,'#ffffff','number17')
  }
  // Open gallery behind the seats, with lit stair returns at the bay ends.
  for(const x of [-16.14,16.14]){
    const z=13.25
    beam([x,2.28,-.03],[x,12.93,z],.24,steel,rail)
    for(let i=0;i<7;i++){
      const d=i*1.87,h=2.48+d*.79
      beam([x,h,d],[x,h+1.11,d],.067,rail)
      beam([x,1.03,d],[x,h,d],.32,steel,shadow)
      beam([x,h-.26,d],[x,1.04,d+1.87],.17,steel,shadow)
    }
    beam([x,3.62,0],[x,14.04,z],.11,gold)
  }
  for(let j=0;j<7;j++){
    const x=-13.5+j*4.5
    beam([x,21.85,-3.2],[x,24.55,-3.2],.075,rail)
    quad(j%2?teal:red,p(x,-3.2,24.5),p(x+1.64,-2.86,24.28),p(x+1.54,-2.91,23.42),p(x,-3.2,23.55))
  }
}

function lodge({p,quad,face,box,beam,glow}:Kit){
  const [base,upper]=floors,eave=upper+5.4
  // Two separate wings. The balcony and upper floor bridge a 12 m clear span.
  for(const s of sides){
    box(16.2*s,-1,4.8,20.4,upper+1,10.8,'#271c37','#191730')
    box(16.2*s,base-.36,-1.9,20.6,.36,3.1,'#392942',shadow,'#181029')
    for(let j=0;j<10;j++){
      box(16.2*s,-.01,-3.69-j*.48,20.4,base-j*.236,.49,'#1a152c',shadow,'#48344d')
    }
    box(s*5.9,base-.3,4.25,.5,5.95,12.7,'#674664')
    beam([s*5.08,base,-7.36],[s*7.38,upper,-6.78],.82,'#e17566','#723c5b')
    beam([s*4.95,base,-7.88],[s*7.24,upper,-7.34],.115,gold)
    // Curbed beds either side of the ramp, with alternating spiky leaves.
    for(const x of [9.6,22.8]){
      const u=s*x
      box(u,0,-9.4,5.9,.68,2.32,'#453458','#31263e','#1c233a')
      face(u,.53,-10.57,5.86,.086,'#c86e63')
      for(let k=-2;k<=2;k++)for(let i=0;i<8;i++){
        const a=i*tau/8+.92*k,r=.78+.16*Math.cos(k+i),h=1.88+.42*Math.sin(3*i+k)
        const leaf=(t:number,w:number)=>p(u+k+t*r*Math.cos(a)+w*Math.sin(a),-9.4+t*r*Math.sin(a)-w*Math.cos(a),.65+(h-.65)*t)
        quad('#17213a',leaf(0,0),leaf(.55,.22),leaf(1,0),leaf(.55,-.22),'solid',i%2?'#286071':'#36747c')
      }
    }
  }
  box(0,upper-.47,3.66,53.1,.51,13.74,'#bc5e69','#68364e','#181029')
  box(0,upper,4.84,52.8,5.35,10.76,'#362341','#1c1833')
  for(const y of [base,upper]){
    for(let i=-5;i<=5;i++){
      if(!i||Math.abs(i)===1)continue
      const x=roomX(i)
      // Falloff beneath the eaves and the balcony, with a raking column shadow.
      const front=y===base?-.62:-.56
      face(x,y,front,5.1,2.8,'#0c0c22','solid','#44223f')
      face(x,y+2.8,front,5.1,2.53,'#44223f','solid','#09091d')
      quad('#181329',p(x+1.99,front-.01,y),p(x+2.33,front-.01,y),
        p(x+1.04,front-.01,y+5.3),p(x+.39,front-.01,y+5.3),'solid','#0b0b22')
      box(x-1.46,y,-.65,1.64,3.36,.24,'#20172c')
      const door=i===-4?'#ae495a':'#314260'
      face(x-1.46,y+.08,-.792,1.27,3.1,'#101129','solid',door)
      for(const h of [.31,1.64]){
        face(x-1.46,y+h,-.798,.91,1.08,'#42314b','solid','#0f1026')
        face(x-1.46,y+h+.04,-.803,.82,.98,'#15152e','solid',door)
      }
      face(x-1.46,y+2.16,-.813,.49,.28,ink)
      const number=(y===base?10:20)+(i<0?i+6:i+3)
      for(const [k,n] of [Math.floor(number/10),number%10].entries()){
        const a=x-1.57+.216*k
        const mask=[63,6,91,79,102,109,125,7,127,111][n]
        for(const [j,[u,h,w,d]] of [[0,2,.1,.021],[1,1,.021,.092],[1,0,.021,.092],[0,0,.1,.021],[-1,0,.021,.092],[-1,1,.021,.092],[0,1,.1,.021]].entries()){
          if(mask&(1<<j))face(a+.05*u,y+2.2+.092*h,-.82,w,d,gold)
        }
      }
      face(x-1.06,y+1.36,-.81,.12,.19,cream)
      const lit=(i+(y===base?1:0))%3!==0
      const light=lit?gold:'#419eaa'
      box(x+.87,y+.94,-.69,2.59,2.51,.29,shadow)
      face(x+.87,y+1.09,-.853,2.29,2.18,lit?'#af4953':'#17213e','solid',lit?'#ffda89':'#38658e')
      for(const d of [-1.18,1.18])box(x+.87+d,y+1.05,-1.01,.112,2.36,.43,'#46263e','#221429')
      box(x+.87,y+1,-1.02,2.64,.1,.61,'#864856',shadow,'#b26b64')
      for(const d of [-.92,0,.92])face(x+.87+d,y+1.05,-1.21,.06,2.36,'#351833')
      face(x+.87,y+2.72,-1.216,2.36,.082,'#32182d')
      box(x-.448,y+2.75,-.94,.18,.96,.31,cream,gold)
      glow(x-.42,y+3.2,-1.27,3.82,4.3,light,.32)
      box(x+2.48,y,-2.84,.21,y===base?5.62:4.8+.145*Math.abs(x+2.48),.25,'#865069','#341d41')
      // A deep lintel, drapes, a vent and a low transom break up the glass.
      box(x+.86,y+3.35,-.96,2.7,.17,.56,'#734358','#412438')
      face(x+.87,y+.39,-.7,1.46,.48,shadow)
      for(const v of [.46,.6,.74])face(x+.87,y+v,-.72,1.35,.044,steel)
      const gap=(i+7+(y===base?2:1))%3
      for(const d of sides){
        for(let f=0;f<6;f++){
          const shade=(j:number,h:number)=>{
            const edge=h<2?.94-gap*.055:.74-gap*.088
            return p(x+.87+d*(edge+(1.15-edge)*j/6),-1.23-(j%2)*.055,y+h)
          }
          quad(f%2?'#2d162f':'#43203e',shade(f,1.1),shade(f+1,1.1),shade(f+1,3.35),shade(f,3.35),'solid',f%2?'#81324d':'#b0515c')
        }
      }
    }
  }
  // A through driveway with a striped soffit, lit portals and open rear exit.
  box(0,-.03,1,11.74,base+.03,26,'#58374d',shadow,'#161225')
  quad('#161225',p(-5.87,-12,base),p(5.87,-12,base),p(5.87,-29,.1),p(-5.87,-29,.1),'solid','#22213a')
  for(const s of sides)quad('#39243f',p(s*5.87,-12,0),p(s*5.87,-29,0),p(s*5.87,-29,.1),p(s*5.87,-12,base))
  for(const x of [-5.36,5.36]){
    quad(gold,p(x,-12,base+.035),p(x+.15,-12,base+.035),p(x+.15,-29,.18),p(x,-29,.18))
    box(x,base+.02,1,.16,.03,26,gold,gold,gold)
  }
  box(0,upper-.83,-4.53,17.36,.91,7.38,'#602b49','#532945')
  for(const z of [-7.6,-5,-2.4,.2,2.8,5.4,8]){
    box(0,upper-.97,z,9.26,.19,.3,cream,gold)
    for(const x of [-3.93,3.93])glow(x,upper-1.12,z,4,1.9,gold,.19)
  }
  for(const z of [-7.5,-2.2,3.1,8.4]){
    for(const s of sides)beam([s*5.56,base,z],[s*5.56,upper-.92,z],.17,gold)
    for(const d of sides){
      quad('#92475c',p(-5.2,z,base+.028),p(5.2,z,base+.028),p(5.2,z+d*2.64,base+.028),p(-5.2,z+d*2.64,base+.028),'solid','#161225')
    }
  }
  for(let i=-17;i<=17;i++)for(const h of [upper-.68,upper-.315]){
    if(Math.abs(i)>6)box(i*.484,h,-8.265,.095,.095,.1,cream,gold,gold)
  }
  for(const y of [upper-.8,upper-.18])face(0,y,-8.24,17.4,.112,gold)
  face(0,upper-.73,-8.26,6.44,.58,'#ffffff','lobby')
  // Continuous recessed gallery with a deep roof and a slim horizontal handrail.
  for(const h of [.11,.62,1.17])box(0,upper+h,-3.089,53,.088,.1,h>1?gold:rail)
  for(let j=-26;j<=26;j++)box(j,upper,-3.058,.066,1.2,.086,rail)
  for(let j=-3;j<=3;j++){
    face(j*1.68,upper+.12,-.605,1.55,4.42,'#312344','solid',j===0?'#9d3a47':'#cd724e')
    box(j*1.68+.82,upper,-.72,.155,4.88,.33,'#c5806d')
  }
  // Winged keyhole over the covered drive, with three stepped fins behind it.
  for(let i=-1;i<=1;i++){
    const h=i?8.3:10.2
    box(i*1.09,upper,-4.87,1.04,h,1.48,'#42223d','#26243d','#a65e6c')
    face(i*1.09,upper,-5.64,.128,h-.06,gold)
  }
  const emblem=(angle:number,r:number,z:number)=>p(Math.cos(angle)*r,z,upper+5.3+Math.sin(angle)*r)
  for(let i=0;i<28;i++){
    const a=i*tau/28,b=(i+1)*tau/28
    for(const [r,d,hue] of [[2.39,2.17,gold],[2.17,0,shadow],[.87,0,cream]] as const){
      const z=r<1?-6.04:-5.95
      quad(hue,emblem(a,r,z),emblem(b,r,z),emblem(b,d,z),emblem(a,d,z))
    }
    quad(steel,emblem(a,2.39,-5.95),emblem(b,2.39,-5.95),emblem(b,2.39,-5.5),emblem(a,2.39,-5.5))
  }
  quad(cream,p(-.34,-6.055,upper+5),p(.34,-6.055,upper+5),p(.68,-6.055,upper+3.78),p(-.68,-6.055,upper+3.78))
  glow(0,upper+5.25,-6.29,8,8,gold,.31)
  for(const s of sides)for(let j=0;j<3;j++){
    const h=upper+5.56-j*.61
    beam([s*2.17,h,-5.78],[s*(6-j),h+.48,-5.78],.25,gold,red)
  }
  for(const s of sides){
    const y=(x:number)=>eave+.147*x
    const roof=(x:number,z:number,h:number)=>p(s*x,z,y(x)-.037*(z+5)+h)
    for(const d of [-.71,0])quad(d?'#291c39':'#424965',roof(0,-5,d),roof(28.5,-5,d),roof(28.5,11,d),roof(0,11,d),'solid',d?'#07091e':'#424965')
    quad('#843149',roof(0,-5,-.71),roof(28.5,-5,-.71),roof(28.5,-5,0),roof(0,-5,0))
    quad('#532e4c',roof(28.5,-5,0),roof(28.5,11,0),roof(28.5,11,-.71),roof(28.5,-5,-.71))
    quad('#151128',p(0,-.534,eave-1.48),p(s*26.4,-.534,eave-1.48),roof(26.4,-.534,-.57),roof(0,-.534,-.57),'solid','#09081c')
    for(let j=1;j<=8;j++)beam([s*j*3.2,eave-1.62,-.7],[s*j*3.2,y(j*3.2)-.66,-.7],.16,'#b7736b')
    for(const x of [7,12,17,22,26]){
      beam([s*x,y(x)-.86,-4.88],[s*x,y(x)-1.3,6.98],.23,'#e28978','#633449')
      beam([s*x,upper+4.21,-2.88],[s*x,y(x)-.78,-4.4],.2,'#b8716f')
    }
    beam([0,eave-.17,-5.06],[s*28.54,y(28.54)-.17,-5.06],.175,red,gold)
    beam([0,eave-.59,-5.06],[s*28.54,y(28.54)-.59,-5.06],.09,gold,cream)
    for(let j=0;j<4;j++)glow(s*(4+j*6.45),y(4+j*6.45)-.34,-5.26,11,3.6,red,.36)
    beam([26.56*s,0,-3.36],[26.56*s,y(26.56)-.74,-3.36],.55,'#884a5b')
  }
}

// Swept diamond with a crooked crossbar, winged star and a bent arrow.
// The silhouette, rim and bulbs are geometry, only the lettering uses the atlas.
function sign({p,quad,box,beam,face,glow}:Kit){
  box(0,-.4,0,6.7,2,3.2,'#363351')
  for(const s of sides){
    beam([2*s,1,0],[1.06*s,19,0],.63,'#763b59','#27203c')
    beam([1.96*s,1,-.38],[1.1*s,17,-.38],.111,red)
  }
  const rim=[[0,4.95],[7.24,2.48],[6.58,-2.26],[0,-4.48],[-6.58,-2.26],[-7.24,2.48]]
  const point=(i:number,r:number,d:number):Vec3=>{
    const [x,y]=rim[i%6]
    return [x*r,15.34+(y+.14*x)*r,d]
  }
  const at=([x,y,z]:Vec3)=>p(x,z,y)
  for(let j=0;j<6;j++){
    const a=point(j,1,-.57),b=point(j+1,1,-.57)
    quad('#674156',at(a),at(b),at(point(j+1,1,.57)),at(point(j,1,.57)))
    for(const d of [-.57,.57])quad('#211331',p(0,d,15.34),at(point(j,1,d)),at(point(j+1,1,d)),p(0,d,15.34))
    beam(a,b,.282,red,gold)
    beam(point(j,.898,-.64),point(j+1,.898,-.64),.084,teal,ice)
    const n=j%3===1?8:12
    for(let i=0;i<n;i++){
      const t=i/n
      box(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-.074,-.76,.17,.17,.12,cream,gold,gold)
    }
  }
  const letter=(x:number,y:number)=>p(x,-.738,15.54+y+.14*x)
  quad('#ffffff',letter(-5.74,-2.37),letter(5.74,-2.37),letter(5.74,2.35),letter(-5.74,2.35),'marquee')
  box(-.08,7.55,-.36,10.9,2.7,.86,'#801232','#471b3c')
  face(-.08,7.67,-.82,10.64,2.46,'#ffffff','vacancy')
  for(const h of [7.52,10.18])beam([-5.49,h,-.86],[5.33,h,-.86],.106,gold)
  const arrow:Vec3[]=[[-4.3,5.4,-.8],[-8.36,9,-.8],[-4.3,12.37,-.8]]
  for(let i=0;i<2;i++)beam(arrow[i],arrow[i+1],.45,gold,red)
  for(let j=0;j<8;j++){
    const a=j*tau/8,r=j%2?1.68:3
    const point=(a:number,r:number)=>p(4.8+Math.sin(a)*r,-.82,19.38+Math.cos(a)*r)
    quad(j%2?gold:cream,point(0,0),point(a-.43,.633),point(a,r),point(a+.43,.633))
  }
  glow(4.8,19.38,-1,10,10,gold,.7)
  glow(0,8.84,-1,19,7,red,.5)
  glow(0,16,-1,18,10,red,.21)
  glow(-7.41,9,-1,6,6,gold,.58)
}

function grounds({quad,p,box,glow}:Kit){
  box(0,-14,0,210,14.03,100,'#1b1c35',shadow,'#22213a')
  for(let i=-6;i<=6;i++){
    const x=i*13
    quad('#252541',p(x,-46,.044),p(x+13,-46,.044),p(x+13,38,.044),p(x,38,.044),'solid','#15142c')
    if(x< -40||x>40)for(let j=0;j<3;j++)box(x+4*j,.058,-28,.094,.016,7,steel,steel,steel)
  }
  // Soft pools of light baked into the forecourt, under the marquee and
  // porch. Avoid a second transparent surface or a full-screen bloom pass.
  for(const [x,z,w,d,c] of [[33,-26,17,10,'#7f334c'],[-29,-15,16,10,'#704047'],[75,-34,24,8,'#20465b']] as const){
    const at=(a:number,f:number)=>p(x+f*w*Math.cos(a),z+f*d*Math.sin(a),.052)
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=tau*(i+1)/24
      quad(c,at(a,0),at(b,0),at(b,1),at(a,1),'solid','#22213a')
    }
  }
  for(let i=0;i<9;i++){
    const x=69-i*17
    box(x,.08,-47.3,.23,.65,.23,steel)
    box(x,.73,-47.3,.25,.22,.25,teal)
    glow(x,.88,-47.5,2.8,2.8,teal,.25)
  }
}

// A small grove frames the drive. Segmented trunks and folded fronds keep
// silhouette and depth when seen from either end of the straight.
export function palm({p,quad,beam}:Kit,h:number,lean:number){
  const x=(t:number)=>lean*(2*t-t*t)
  for(let j=0;j<7;j++)beam([x(j/7),h*j/7,0],[x((j+1)/7),h*(j+1)/7,0],.58-j*.042,'#32233d','#563047')
  for(let i=0;i<15;i++){
    const a=i*2.4,r=4.8+1.79*Math.sin(i*1.75),rise=2.5+2*Math.cos(i*2)
    const leaf=(t:number,v:number)=>{
      const w=v*.81*Math.sin(Math.PI*t)
      return p(lean+Math.cos(a)*r*t-Math.sin(a)*w,Math.sin(a)*r*t+Math.cos(a)*w,h+t*rise-4.2*t*t+.86*Math.sin(t*Math.PI)-Math.abs(w)*.5)
    }
    for(const s of sides)for(let j=0;j<5;j++){
      const t=j/5,u=t+.2
      quad(s<0?'#143149':'#1b4658',leaf(t,0),leaf(t,s),leaf(u,s),leaf(u,0),'solid',s<0?'#103448':'#195161')
    }
  }
}

export function addDeadlight(track:Track,writer:SectionWriter){
  if(track.def.id!=='daytona')return
  const anchor=(a:Anchor)=>kit(writer,site(track,a))
  writer.begin('grounds')
  grounds(anchor({s:635,out:51,angle:0}))
  writer.begin('stand')
  grandstand(anchor(DEADLIGHT.stand))
  writer.begin('inn')
  lodge(anchor(DEADLIGHT.inn))
  writer.begin('sign')
  sign(anchor(DEADLIGHT.sign))
  writer.begin('detail')
  for(const [s,out,h,lean] of [[570,27,15,2],[578,28,18,-3],[618,39,12,1],[650,67,23,2],[657,71,18,-2],[684,16,17,-3],[690,14,22,1],[709,27,19,3],[716,24,13,-1]]){
    palm(anchor({s,out,angle:34}),h,lean)
  }
}
