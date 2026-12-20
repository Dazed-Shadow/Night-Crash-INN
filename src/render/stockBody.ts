import { Batch, ink, carbon, ice, steel } from './coachwork.ts'
import type { Pt } from './coachwork.ts'
import type { CarLook } from '../sim/types.ts'
import type { StudioLoadout } from '../data/studio.ts'
import { carStudio } from './livery.ts'
import { fitPhantom, makePhantom, phantomHood } from './phantom.ts'

export const axle=1.506
export const tireRadius=.428
const sides=[-1,1]

type WheelMount={position:Pt;radiusScale:number}
export type DecalQuad={corners:[Pt,Pt,Pt,Pt];uv:[number,number,number,number]}
export type ChassisRenderSpec={
  id:string
  frontMount:Pt
  hoodMount:Pt
  rearMount:Pt
  cockpitMount:Pt
  wheelMounts:WheelMount[]
  underglowBounds:{center:Pt;length:number;width:number}
  decalQuads:DecalQuad[]
  exhaustMounts:Pt[]
  width:number
  mapPoint:(x:number,y:number,z:number)=>Pt
}

// Project the standard section stations through the same dimensional map as the
// sockets. Wheel arches scale about their own axles, independently of overhang.
function chassis(id:string,width:number,front:number,rear:number,lift:number,scale:number,noseDrop:number,waist:number):ChassisRenderSpec{
  const mapPoint=(x:number,y:number,z:number):Pt=>{
    const d=Math.abs(x)
    const extension=x>0?front:rear
    const r=Math.max(0,Math.min(1,(d-1.994)/.368))
    const along=d<=1.018?d*waist:1.018*waist+(d-1.018)*scale+extension*r
    const wedge=Math.min(1,Math.max(0,(x-.68)/1.68))
    return [Math.sign(x)*along,y+lift-noseDrop*wedge*Math.max(0,(y-.2)/.771),z*width*(1-noseDrop*r*(x>0?.96:0))]
  }
  const wheelMounts:WheelMount[]=[]
  const decalQuads:DecalQuad[]=[]
  const exhaustMounts:Pt[]=[]
  const numberUV:[number,number,number,number]=[0,0,.5,.5]
  for(const s of sides){
    for(const x of [-axle,axle]){
      wheelMounts.push({position:[mapPoint(x,0,0)[0],tireRadius*scale,s*(.984*width-.117*scale)],radiusScale:scale})
    }
    decalQuads.push({corners:[
      mapPoint(-.902*s,.241,.998*s),mapPoint(.91*s,.241,.998*s),
      mapPoint(.91*s,.896,.998*s),mapPoint(-.902*s,.896,.998*s),
    ],uv:[0,.5,1,.5]})
    exhaustMounts.push(mapPoint(-2.445,.346,(id==='cursed-interceptor'?.579:.473)*s))
  }
  decalQuads.push(
    {corners:[mapPoint(-1.95,1.029,-.46),mapPoint(-1.95,1.029,.46),mapPoint(-.895,1.029,.46),mapPoint(-.895,1.029,-.46)],uv:numberUV},
    {corners:[mapPoint(1.935,.983,.437),mapPoint(1.935,.983,-.437),mapPoint(.743,.983,-.437),mapPoint(.743,.983,.437)],uv:numberUV},
    {corners:[mapPoint(2.401,.303,.353),mapPoint(2.401,.303,-.353),mapPoint(2.401,.503,-.353),mapPoint(2.401,.503,.353)],uv:[.5,.139,.5,.236]},
    {corners:[mapPoint(-2.411,.56,-.247),mapPoint(-2.411,.56,.247),mapPoint(-2.411,.91,.247),mapPoint(-2.411,.91,-.247)],uv:numberUV},
  )
  const frontMount=mapPoint(2.38,.19,0),rearMount=mapPoint(-2.176,1.017,0)
  const back=mapPoint(-2.362,0,0)[0]
  return {id,width,frontMount,hoodMount:mapPoint(1.34,.971,0),rearMount,cockpitMount:mapPoint(0,.91,0),
    wheelMounts,decalQuads,exhaustMounts,mapPoint,
    underglowBounds:{center:[(frontMount[0]+back)/2,.063,0],length:frontMount[0]-back,width:width*2}}
}
export const CHASSIS_SPECS=[
  chassis('classic-stock',1,0,0,0,1,0,1),
  chassis('hearse-bruiser',1.07,.025,.47,.046,1.04,0,1.04),
  fitPhantom(chassis('phantom-coupe',1.09,.105,-.045,-.05,.92,.155,1.02)),
  chassis('rat-rod',1.13,-.104,-.062,.012,.999,0,.896),
  chassis('cursed-interceptor',1.046,.19,.035,-.014,.98,.24,1),
  chassis('grave-rig',1.16,.015,.016,.275,1.31,.01,.98),
]
export function chassisSpec(id?:string):ChassisRenderSpec{
  return CHASSIS_SPECS.find(s=>s.id===id)??CHASSIS_SPECS[0]
}

// Revolved tire shoulder, bead, drum, rim, split spokes and a center-lock nut.
// The player wheels are made in local coordinates so their spin can be animated.
export function addWheel(b:Batch,x:number,y:number,z:number,side:number,trim:string,hero:boolean,rims="center-lock-stock",wall="classic",lugs=false,phantom=false):void {
  const n=hero?(phantom?48:32):16
  const pt=(r:number,a:number,d:number):Pt=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+side*d]
  const circle=(r:number,d:number):Pt[]=>Array.from({length:n},(_,i)=>pt(r,i/n*Math.PI*2,d))
  const sections:[number,number,string][]=[
    [.38,-.154,ink],[.428,-.111,'#121721'],[.428,.107,'#1d232c'],[.394,.146,'#202936'],
    [.358,.16,'#161b25'],[.289,.16,'#11131f'],[.279,.165,steel],[.267,.172,'#d3dee6'],
    [.258,.172,trim],[.253,.129,carbon],
  ]
  let last:Pt[]=[]
  if(phantom&&hero){
    const tire=[[.38,-.154],[.413,-.138],[.427,-.106],[.428,0],[.427,.103],[.414,.133],[.386,.152],[.358,.16],[.302,.162],[.289,.16]]
    let prev:number[]=[]
    for(const [radius,depth] of tire){
      last=circle(radius,depth)
      const row=last.map(p=>b.vertex(p,'#20232a'))
      if(prev.length)for(let j=0;j<n;j++){
        const k=(j+1)%n
        b.idx.push(prev[j],prev[k],row[k],prev[j],row[k],row[j])
      }
      prev=row
    }
    for(const r of [.304,.382])b.loft(ink,circle(r,.164),circle(r+.004,.164),true)
    sections.splice(0,6)
  }
  for(const [r,d,c] of sections) {
    const next=circle(r,d)
    if(last.length)b.loft(c,last,next,true)
    last=next
  }
  b.face(ink,...last)
  if(lugs||wall==='neon-tread')for(let j=0;j<n;j+=2){
    const a=j/n*Math.PI*2
    const r=lugs?.444:.431
    const block=(r:number):Pt[]=>[pt(r,a,-.12),pt(r,a+.113,-.12),pt(r,a+.198,.127),pt(r,a+.076,.127)]
    b.loft(ink,block(.412),block(r),true)
    b.face(wall==='neon-tread'?trim:carbon,...block(r))
  }
  if(wall!=='classic'){
    const c=wall==='whitewall'?ice:wall==='redline'?'#ff1135':trim
    b.loft(c,circle(.374,.164),circle(wall==='whitewall'?.295:.354,.164),true)
  }
  if(hero){
    b.face('#475266',...circle(.201,.132))
    b.face(carbon,...circle(.146,.133))
    if(phantom)for(let j=0;j<16;j++){
      const a=j*Math.PI/8
      b.face(steel,pt(.226,a,.138),pt(.242,a,.138),pt(.242,a+.048,.138),pt(.226,a+.048,.138))
    }
    if(!phantom&&wall!=='whitewall')for(const angle of [0,Math.PI])for(let k=0;k<12;k++){
      const a=angle+k*.075
      b.face(k<2?trim:ice,pt(.346,a,.166),pt(.346,a+.065,.166),pt(.319,a+.065,.166),pt(.319,a,.166))
    }
  }
  const count=({'sawblade-rims':12,'cobweb-spokes':14,'deep-dish-chrome':6,'skull-hubcaps':0,
    'neon-rim-rings':8,steelies:10,'star-mags':5,'turbine-discs':16,'cemetery-cross':4} as Record<string,number>)[rims]??7
  const wide=['steelies','turbine-discs','cemetery-cross'].includes(rims)
  const sweep=rims==='sawblade-rims'?.51:rims==='turbine-discs'?.31:0
  if(rims==='deep-dish-chrome'||rims==='neon-rim-rings')
    b.loft(rims==='deep-dish-chrome'?ice:trim,circle(.284,.177),circle(.224,.182),true)
  if(rims==='cobweb-spokes')for(const r of [.121,.194])b.loft(steel,circle(r,.18),circle(r+.009,.18),true)
  if(rims==='skull-hubcaps'){
    b.face(carbon,...circle(.26,.17))
    b.orb(ice,x,y+.049,z+side*.18,.153,.128,.041,9)
    b.plate(ice,x,y-.073,z+side*.18,.178,.131,.048)
    for(const k of sides)b.orb(ink,x+k*.063,y+.021,z+side*.212,.047,.05,.017,7)
    for(const k of [-1,0,1])b.plate(ink,x+k*.041,y-.109,z+side*.21,.012,.062,.012)
    return
  }
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count
    const spoke=(d:number):Pt[]=>[pt(.045,a-.29,d),pt(.259,a+sweep-(wide?.103:.014),d),pt(.259,a+sweep+(wide?.246:.194),d),pt(.045,a+.29,d)]
    const face=spoke(.174)
    b.face(rims==='center-lock-stock'?carbon:rims==='star-mags'?trim:steel,...face)
    if(hero){
      b.loft('#212b42',spoke(.143),face,true)
      b.face(ice,pt(.111,a+sweep*.35-.081,.175),pt(.257,a+sweep,.175),pt(.257,a+sweep+.052,.175),pt(.115,a+sweep*.35-.009,.175))
      if(rims==='steelies')b.rod(ink,pt(.193,a,.174),pt(.193,a,.182),.025)
      if(rims==='sawblade-rims')b.face(trim,pt(.21,a+.45,.18),pt(.279,a+.87,.18),pt(.236,a+.48,.18))
    }
  }
  b.rod(ink,[x,y,z+.14*side],[x,y,z+.183*side],.088,9)
  b.rod(trim,[x,y,z+.184*side],[x,y,z+.199*side],.059)
  if(phantom&&hero){
    b.rod(steel,pt(0,0,.198),pt(0,0,.21),.042,12)
    for(let i=0;i<5;i++)b.rod(steel,pt(.073,i*1.257,.18),pt(.073,i*1.257,.19),.011,6)
  }
}


// Each side section runs from the wheel arch over the rolled fender to the hood edge.
function arches(hero:boolean):number[]{
  const count=hero?16:8
  const curve=[axle-.488,axle-.487]
  for(let i=0;i<=count;i++) curve.push(axle-.486*Math.cos(i*Math.PI/count))
  curve.push(axle+.487,axle+.488,2.214,2.362)
  return curve
}
function frame(b:Batch,studio:StudioLoadout,hero:boolean,id:string):void{
  const {primary:paint,secondary:trim,accent}=studio
  const dark='#0b0a16'
  const xs=[...arches(hero).map(v=>-v).reverse(),-.82,-.626,.329,.671,...arches(hero)]
  b.plate(ink,0,.349,0,4.5,.392,1.43,.15)
  b.plate(ink,0,.715,0,2.41,.217,1.48,.08)
  b.plate(ink,-.076,.86,0,1.658,.066,1.353,.057)
  const deck=(x:number)=>x<=-.82 ? 1.017 : x<.67 ? .912 : x<=1.994 ? .971 : x<=2.214 ? .89 : .747
  for(const s of sides){
    const shoulder=(x:number):Pt[]=>{
      const abs=Math.abs(x)
      const d=Math.abs(abs-axle)
      const above=d<=.487
      const wheel=above?tireRadius+Math.sqrt(Math.max(0,.486**2-d*d)):.14
      const flare=abs<1.018?0:Math.sin(Math.min(1,(abs-1.018)/.976)*Math.PI)*.047
      const w=abs<2.214 ? .984+flare : abs<2.362 ? .945 : .813
      const h=deck(x)
      const peak=h+(x===2.362 ? .006 : .052)+flare*.677
      return [[x,wheel,s*w],[x,peak-.072,s*w],[x,peak,s*(w-.076)],[x,h,s*.65]]
    }
    let prev=shoulder(xs[0])
    // Solid inner wheel wells catch sight lines across the chassis from a low camera.
    for(const x of [-axle,axle]){
      b.face(ink,[x-.49,.148,.7*s],[x+.49,.148,.7*s],[x+.49,.921,.7*s],[x-.49,.921,.7*s])
    }
    for(let i=1;i<xs.length;i++){
      const x=xs[i],a=xs[i-1],cur=shoulder(x)
      b.loft(paint,prev,cur)
      const inner=(p:Pt):Pt=>[p[0],p[1],p[2]-.301*s]
      b.face(ink,prev[0],cur[0],inner(cur[0]),inner(prev[0]))
      const inset=(p:Pt):Pt=>[p[0],p[1]+.025,p[2]+s*.004]
      if(Math.abs(x+a)/2>=1.018&&Math.abs(x+a)/2<=1.994){
        b.face(dark,inset(prev[0]),inset(cur[0]),cur[0],prev[0])
      }
      if(x<=-.82||a>=.671){
        const hatch=(v:number,d:number,raise=0):Pt=>[v,deck(v)+raise,d*s]
        b.face(dark,prev[3],cur[3],hatch(x,0),hatch(a,0))
        const stripe=(v:number,t:number):Pt=>{
          const taper=v>1.994?Math.max(0,v-1.994)*.311:0
          return hatch(v,t-taper,.005)
        }
        const band=(c:string,lo:number,hi:number)=>b.face(c,stripe(a,lo),stripe(a,hi),stripe(x,hi),stripe(x,lo))
        band(trim,.454,.578)
        band(accent,.596,.633)
        band(accent,.41,.427)
        if(hero){
          const line=(p:Pt,dy:number):Pt=>[p[0],p[1]+dy,p[2]]
          b.face(accent,line(prev[2],.004),line(cur[2],.004),line(cur[2],-.006),line(prev[2],-.006))
        }
      }else{
        b.face(ink,prev[3],cur[3],[x,.793,.621*s],[a,.793,.621*s])
      }
      prev=cur
    }

    // Rocker intakes, side exhaust and double floor edge.
    b.plate(ink,0,.139,.909*s,2.003,.107,.245,.049)
    b.plate(trim,0,.129,1.015*s,1.99,.032,.06)
    b.face(trim,[-.982,.185,.987*s],[.973,.185,.987*s],[.972,.396,.987*s],[-.971,.25,.987*s])
    b.face(ink,[.749,.389,.993*s],[.969,.408,.993*s],[.96,.429,.993*s],[.749,.41,.993*s])
    b.face(ink,[-.984,.26,.99*s],[-.772,.241,.99*s],[-.625,.632,.99*s],[-.971,.546,.99*s])
    for(const k of [0,1]) {
      b.rod(steel,[-.901+.168*k,.23,.957*s],[-.937+.168*k,.23,1.001*s],.079,9)
      b.rod(ink,[-.937+.168*k,.23,1.002*s],[-.943+.168*k,.23,1.011*s],.058,9)
    }
    // Dual side hoops, mirrors and a low cowl frame the cockpit.
    b.rod(ink,[-.784,.918,.547*s],[-.635,1.281,.547*s],.05)
    b.rod(steel,[-.635,1.281,.547*s],[-.349,.922,.58*s],.043)
    b.rod(ink,[.455,.944,.792*s],[.432,1.093,.954*s],.03)
    b.orb(trim,.423,1.116,s*.977,.103,.062,.138,hero?12:6)
    b.orb('#4c7d9c',.353,1.11,s*.976,.045,.052,.114,hero?10:5)
    b.rod(steel,[.683,.986,.638*s],[.568,1.128,.592*s],.027)
    b.face('#263c57',[.682,.972,.65*s],[.567,1.13,.592*s],[.611,1.171,0],[.708,.972,0])
    b.rod(ice,[.567,1.13,.592*s],[.611,1.171,0],.015)
    // Quarter markings and diffuser fins.
    if(hero)for(let i=0;i<3;i++){
      const x=.798+i*.064
      b.face(i===2?trim:accent,[x,.899,.991*s],[x+.036,.899,.991*s],[x+.087,.944,.991*s],[x+.051,.944,.991*s])
    }
    for(const z of [.134,.391,.656])b.plate(ink,-2.213,.203,z*s,.452,.238,.036)
  }
  b.plate(ink,2.186,.154,0,.631,.095,1.984,.176)
  b.plate(trim,2.19,.196,0,.606,.029,1.951,.176)
  // Nose, broad grille with inset louvers, and rear fascia.
  b.plate(paint,2.295,.46,0,.133,.574,1.626,.031)
  b.plate(paint,-2.293,.61,0,.14,.805,1.626,.023)
  b.plate(ink,-2.353,.733,0,.058,.303,1.656,.02)
  b.plate(carbon,-2.336,.333,0,.116,.176,1.603,.026)
  for(const s of sides){
    const front=(x:number,y:number,z:number):Pt=>[x,y,z*s]
    b.face(ink,front(2.367,.203,0),front(2.367,.203,.713),front(2.367,.505,.514),front(2.367,.505,0))
    for(let i=0;i<4;i++) b.plate('#2b3648',2.372,.25+i*.064,s*(.318-.019*i),.009,.013,.619-.038*i)
    b.face(ink,front(2.374,.538,.294),front(2.374,.56,.815),front(2.374,.727,.805),front(2.374,.686,.159))
    // Continue the headlights around the bevel. The outboard air ducts and upright
    // canards keep the nose recognizable in a side-on pitlane shot.
    b.face(ink,front(2.367,.56,.814),front(2.221,.608,.946),front(2.221,.711,.946),front(2.367,.729,.815))
    b.face(ice,front(2.364,.681,.821),front(2.231,.684,.945),front(2.231,.707,.945),front(2.364,.718,.821))
    b.face(ink,front(2.379,.237,.705),front(2.379,.237,.795),front(2.379,.495,.801),front(2.379,.501,.576))
    b.face(carbon,front(2.187,.256,.96),front(2.073,.256,.982),front(2.038,.46,.991),front(2.187,.443,.96))
    b.face(ink,front(2.35,.256,.84),front(2.187,.256,.96),front(2.187,.443,.96),front(2.35,.356,.84))
    for(let i=0;i<3;i++){
      const h=.293+i*.059
      b.face(steel,front(2.179,h,.97),front(2.072,h,.99),front(2.072,h+.016,.99),front(2.179,h+.016,.97))
    }
    b.rod(steel,front(2.369,.436,.706),front(2.493,.194,.747),.011)
    b.face('#d5fbff',front(2.379,.649,.246),front(2.379,.681,.763),front(2.379,.716,.788),front(2.379,.677,.19))
    for(let i=0;i<3;i++)b.plate(ice,2.381,.601+.009*i,(.388+i*.141)*s,.019,.042,.113)
    for(let i=0;i<3;i++){
      const z=(.396+i*.151)*s
      b.plate('#ff1749',-2.387,.737,z,.021,.193,.109)
      b.plate('#ffbec8',-2.405,.752,z,.017,.116,.05)
    }
    b.plate('#ff1140',-2.399,.623,.542*s,.009,.018,.443)
    b.face(ink,front(-2.368,.585,.818),front(-2.214,.651,.957),front(-2.218,.951,.953),front(-2.368,.887,.818))
    b.face('#ff1749',front(-2.369,.647,.821),front(-2.216,.697,.96),front(-2.221,.798,.956),front(-2.369,.828,.821))
    const twin=id==='cursed-interceptor'
    for(const d of twin?[.579]:[.473,.676]){
      b.rod(steel,front(-2.358,.346,d),front(-2.438,.346,d),twin?.147:.087,10)
      b.rod(ink,front(-2.426,.346,d),front(-2.442,.346,d),twin?.117:.062,10)
    }
    if(id==='hearse-bruiser'){
      for(const x of [-.93,-1.527,-2.13]){
        b.rod(steel,front(x,.995,.697),front(x,1.369,.697),.039)
        b.spike(ice,front(x,1.346,.697),front(x,1.493,.697),.065)
      }
      b.plate(carbon,-1.57,1.32,.697*s,1.418,.071,.101)
      b.plate(trim,-1.57,1.358,.697*s,1.418,.021,.072)
    }
    if(id==='rat-rod')for(let k=0;k<3;k++){
      const y=.224+k*.093
      b.rod(steel,front(-.918,y,1.089),front(.835-k*.063,y,1.089),.046,9)
      b.rod(steel,front(.835-k*.063,y,1.089),front(.936,y+.132,.961),.046)
      b.rod(ink,front(-.919,y,1.089),front(-.932,y,1.089),.034)
    }
    if(id==='grave-rig'){
      b.plate(steel,0,.098,.78*s,3.13,.137,.156)
      for(const x of [-axle,axle])b.rod(steel,front(x,.321,.61),front(x,.06,.752),.044)
    }
  }
  // Blackout center fascia, pointed orange badge and tiny tow loop.
  b.plate(dark,2.369,.612,0,.014,.26,.481)
  b.face(trim,[2.396,.681,-.129],[2.396,.681,.129],[2.396,.547,0])
  b.face(ice,[2.397,.659,-.055],[2.397,.659,.055],[2.397,.602,0])
  if(hero)for(let i=0;i<10;i++){
    const eye=(a:number):Pt=>[2.419,.283+.046*Math.cos(a),.542+.046*Math.sin(a)]
    b.rod('#ff1647',eye(i*.628),eye((i+1)*.628),.013,5)
  }
}


function skull(b:Batch,x:number,y:number,c:string){
  b.orb(ice,x,y,0,.123,.14,.169,12)
  b.plate(ice,x,y-.097,0,.174,.11,.19,.03)
  for(const side of sides){
    b.orb(ink,x+.105,y,.069*side,.023,.061,.066,9)
    b.orb(c,x+.126,y,.069*side,.013,.036,.039,7)
  }
  for(const i of [-1,0,1])b.plate(ink,x+.092,y-.13,i*.046,.01,.043,.013)
}

function nose(b:Batch,{nose,secondary:c,accent:t}:StudioLoadout,hearse:boolean){
  if(hearse||nose==='spiked-bullbar'||nose==='welded-steel-bar'){
    for(const y of [.095,.357])b.rod(steel,[.1,y,-.812],[.1,y,.812],hearse?.065:.044,8)
    for(const s of sides)b.rod(carbon,[.124,.039,.425*s],[.124,.49,.425*s],.064)
    if(nose==='spiked-bullbar')for(let i=-3;i<=3;i++)b.spike(t,[.111,.355,i*.22],[.373,.341,i*.22],.073)
    if(nose==='welded-steel-bar')b.plate(carbon,.159,.225,0,.098,.139,1.69,.04)
  }
  if(nose==='skull-battering-ram'){
    b.plate(carbon,.131,.233,0,.241,.273,.726,.04)
    skull(b,.245,.256,c)
  }
  if(nose==='coffin-ram'){
    b.plate(ink,.143,.237,0,.24,.387,.746,.118)
    b.plate(c,.27,.237,0,.022,.052,.441)
    b.plate(c,.27,.237,0,.022,.298,.057)
  }
  if(nose==='retro-chrome-bumper')b.plate(ice,.079,.171,0,.202,.149,1.755,.083)
  if(nose==='chainsaw-plow'){
    b.plate(carbon,.126,.161,0,.229,.196,1.685,.051)
    for(let i=-7;i<=7;i++)b.spike(ice,[.221,.167,i*.113],[.395,.024,i*.113+.053],.076,4)
  }
  for(const s of sides){
    if(nose==='fang-grille')b.spike(t,[.085,.412,.417*s],[.143,-.041,.359*s],.092)
    if(nose==='twin-rally-fog-bar'){
      b.rod(ink,[0,.221,s*.368],[.147,.221,s*.368],.174,12)
      b.rod('#ffe866',[.145,.221,s*.368],[.171,.221,s*.368],.135,12)
    }
    if(nose==='split-canards')for(const y of [.148,.264]){
      b.face(c,[.141,y,.829*s],[-.327,y+.067,1.082*s],[-.192,y,.728*s])
    }
  }
}

function hood(b:Batch,{hood,secondary:c,accent:t}:StudioLoadout,hero:boolean){
  if(hood==='glowing-skull-ornament')skull(b,.43,.156,c)
  if(hood==='ghost-lantern'){
    b.plate(ink,.3,.035,0,.203,.078,.199,.033)
    b.orb('#26ffe6',.3,.17,0,.098,.144,.098,12)
    b.spike(steel,[.3,.291,0],[.3,.392,0],.143)
    for(const s of sides)b.rod(ink,[.337,.056,.091*s],[.337,.29,.091*s],.018)
  }
  if(hood==='towering-supercharger-blower'||hood==='caged-v8-intake'){
    const blower=hood==='towering-supercharger-blower',y=blower?.326:.166
    b.plate(carbon,0,y*.5,0,.452,y,.493,.041)
    b.plate(steel,.026,y,0,.623,.178,.647,.072)
    for(let i=-1;i<=1;i++)b.rod(ink,[.336,y,i*.184],[.379,y,i*.184],.079,10)
    for(const s of sides)for(let j=-1;j<=1;j++)b.rod(blower?steel:c,[j*.126,0,.311*s],[j*.126,y+.073,.255*s],.038)
  }
  if(hood==='cracked-ecto-core'){
    b.orb('#26ffe6',.037,.014,0,.36,.177,.28,14)
    for(let j=-2;j<=2;j++)b.rod(ink,[j*.113,.12,-.189],[j*.113+.079,.18,.182],.015)
  }
  if(hood==='coffin-lid-scoop'||hood==='shovel-scoop'){
    const coffin=hood==='coffin-lid-scoop'
    b.plate(carbon,.064,.068,0,.719,.146,coffin?.451:.724,.067)
    b.plate(ink,.429,.069,0,.014,.097,coffin?.294:.557)
    if(coffin){
      b.plate(t,.072,.147,0,.457,.017,.065)
      b.plate(t,.175,.147,0,.061,.017,.286)
    }else b.plate(steel,.115,.149,0,.704,.029,.723,.011)
  }
  for(const s of sides){
    if(hood==='twin-exhaust-stacks'){
      b.rod(steel,[-.323,0,.47*s],[-.401,.452,.47*s],.081,10)
      b.rod(ink,[-.401,.451,.47*s],[-.405,.459,.47*s],.06,10)
    }
    if(hood==='stock-louvers'||hood==='flame-vent')for(let i=0;i<5;i++){
      const x=-.226+i*.105
      b.plate(ink,x,.016,.542*s,.071,.023,.176,.008)
      if(hero)b.plate(steel,x-.029,.031,.542*s,.009,.009,.165)
      if(hood==='flame-vent')b.spike(i%2?c:'#ff3611',[x,.02,.542*s],[x-.163,.171+i*.019,.537*s],.064)
    }
  }
}

function spoiler(b:Batch,{spoiler,secondary:c,accent:t}:StudioLoadout){
  if(spoiler==='clean-deck')return
  if(spoiler==='drag-parachute-pack'){
    b.plate(carbon,-.095,.112,0,.362,.239,.584,.067)
    for(const s of sides)b.plate(t,-.102,.129,s*.132,.367,.249,.044)
    return
  }
  if(spoiler==='short-track-ducktail'){
    b.plate(c,-.068,.055,0,.206,.117,1.672,.057)
    return
  }
  for(const s of sides){
    if(spoiler==='twin-rear-fins'||spoiler==='bat-wing-foil'){
      b.face(ink,[.312,0,.76*s],[-.116,0,.81*s],[-.248,.524,1.091*s])
      b.face(c,[.203,.08,.811*s],[-.116,.08,.861*s],[-.219,.481,1.089*s])
      if(spoiler==='twin-rear-fins')continue
    }
    b.rod(ink,[.213,-.036,.554*s],[.022,.208,.554*s],.046)
    b.face(ink,[-.245,.141,.984*s],[-.251,.314,.984*s],[.173,.245,.984*s],[.119,.093,.984*s])
    b.face(c,[-.215,.168,.992*s],[-.221,.282,.992*s],[.085,.226,.992*s])
  }
  if(spoiler==='twin-rear-fins')return
  b.plate(ink,-.019,.217,0,.409,.063,1.987,.051)
  b.plate(spoiler==='glowing-neon-strip'?'#26ffe6':c,-.197,.257,0,.078,spoiler==='glowing-neon-strip'?.099:.045,1.984,.024)
  if(spoiler==='coffin-box-wing')b.plate(carbon,-.031,.341,0,.339,.235,1.787,.111)
  if(spoiler==='bone-rib-spoiler'||spoiler==='chainsaw-bar')for(let i=-6;i<=6;i++){
    if(spoiler==='chainsaw-bar')b.spike(steel,[-.111,.25,i*.139],[-.224,.375,i*.139+.071],.087,4)
    else b.rod(t,[.212,.133,i*.136],[-.19,.327,i*.136],.04)
  }
}

export function makeStockBody(b:Batch,look:CarLook,hero:boolean):void{
  const spec=chassisSpec(look.chassisId)
  const studio=carStudio(look)
  const phantom=spec.id==='phantom-coupe'
  if(phantom)makePhantom(b,studio.primary,hero,spec)
  else{
    const hull=new Batch()
    frame(hull,studio,hero,spec.id)
    for(let i=0;i<hull.pos.length;i+=3){
      const [x,y,z]=spec.mapPoint(hull.pos[i],hull.pos[i+1],hull.pos[i+2])
      hull.pos[i]=x;hull.pos[i+1]=y;hull.pos[i+2]=z
    }
    b.append(hull,[0,0,0])
  }
  const ram=new Batch(),scoop=new Batch(),wing=new Batch()
  nose(ram,studio,spec.id==='hearse-bruiser')
  hood(scoop,studio,hero)
  spoiler(wing,studio)
  // Follow the rake of the hood, including on the wedge-nosed interceptor.
  const slope=(spec.mapPoint(1.89,.971,0)[1]-spec.hoodMount[1])/.55
  for(let i=0;i<scoop.pos.length;i+=3)scoop.pos[i+1]+=phantom
    ?phantomHood(scoop.pos[i]+spec.hoodMount[0],scoop.pos[i+2]*spec.width)-spec.hoodMount[1]
    :slope*scoop.pos[i]
  const size:Pt=[1,1,spec.width]
  b.append(ram,spec.frontMount,size)
  b.append(scoop,spec.hoodMount,size)
  b.append(wing,spec.rearMount,size)
}
