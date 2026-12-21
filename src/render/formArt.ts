import * as THREE from 'three'
import type { FormChoice } from '../data/forms.ts'
import { Batch, carbon, ice, ink, steel } from './coachwork.ts'
import type { Pt } from './coachwork.ts'

// Stock car coordinates: +X nose, +Y up, +Z right. Build a single flank
// from the rocker up, reflect it, then fit the central ornaments once.
type Kit = {
  body:Batch; light:Batch
  paint:string; shade:string; hot:string
  alt:boolean
  // Small pools of light at the outer lenses, in chassis coordinates.
  lens?:[x:number,y:number,z:number,radius:number]
}

// Sections along the length of a fender, measured at its outboard top edge.
type Station = [x:number,y:number,z:number,width:number,height:number]
function fairing({body,light,paint,shade}:Kit, ...stations:Station[]){
  const colors=[shade,paint,paint,carbon,shade,ink,ink]
  let prev:Pt[]=[]
  for(const [x,y,z,w,h] of stations){
    const p=(u:number,v:number):Pt=>[x,y-h*v,z-w*u]
    const next=[p(1,.28),p(.42,0),p(.14,.08),p(0,.27),p(.07,.85),p(.23,1),p(1,.9)]
    if(prev.length){
      for(let i=0;i<next.length;i++){
        const j=(i+1)%next.length
        const b=i===2?light:body
        b.face(colors[i],prev[i],next[i],next[j],prev[j])
      }
    }else body.face(carbon,...next)
    prev=next
  }
  body.face(shade,...prev)
}

function coachwork(k:Kit){
  // Wrap the wheel shoulders and splitter around the existing livery. Keep
  // the door, pilot, brake lights, number and boost ports open.
  fairing(k,[2.5,.52,.84,.33,.3],[2.16,.88,1.08,.37,.44],[1.57,1.14,1.16,.41,.24],
    [1.08,1.08,1.12,.31,.31],[.76,.83,1.04,.13,.32])
  fairing(k,[1.04,.25,1.06,.23,.13],[.59,.21,1.15,.31,.12],
    [-.78,.34,1.19,.34,.22],[-1.15,.59,1.13,.26,.35])
  fairing(k,[-.8,.86,1.05,.18,.42],[-1.31,1.16,1.19,.45,.34],
    [-1.97,1.19,1.24,.49,.47],[-2.4,1.08,1.1,.34,.56])
  k.body.plate(ink,-2.39,1.027,.47,.226,.147,.94)
  k.body.plate(k.shade,-2.38,1.1,.47,.244,.031,.94)
  // Inset cooling slots on the ends of the quarter panels.
  for(const y of [.654,.757]){
    k.body.face(ink,[-2.409,y,.872],[-2.409,y+.054,.894],[-2.409,y+.054,1.051],[-2.409,y,1.03])
  }
}

// A swept, hollow-backed airfoil. The last two coordinates set the direction
// and width of each cross section, so a foil can twist into a hook at its tip.
type Foil = [x:number,y:number,z:number,dy:number,dz:number]
function vane(k:Kit,sections:Foil[],edge=k.hot){
  const {body,light,shade,paint}=k
  let prev:Pt[]=[]
  for(const [x,y,z,dy,dz] of sections){
    const depth=Math.hypot(dy,dz)
    const point=(t:number,d:number):Pt=>[x+d*depth,y+t*dy,z+t*dz]
    const ring=[point(0,0),point(.18,-.16),point(.68,-.23),point(.86,-.1),point(1,0),point(.62,.63),point(.05,.51)]
    if(prev.length){
      const colors=[ink,shade,paint,edge,paint,carbon,ink]
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length,b=i===3?light:body
        b.face(colors[i],prev[i],ring[i],ring[j],prev[j])
      }
    }else body.face(ink,...ring)
    prev=ring
  }
  body.face(edge,...prev)
}

// Turn a profile around the longitudinal axis. The negative-X end faces chase.
function lathe(b:Batch,y:number,z:number,n:number,...profile:[number,number,string][]){
  let prev:Pt[]=[]
  for(const [x,r,c] of profile){
    const next=Array.from({length:n},(_,i):Pt=>{
      const a=i*2*Math.PI/n
      return [x,y+r*Math.cos(a),z+r*Math.sin(a)]
    })
    if(prev.length)b.loft(c,prev,next,true)
    prev=next
  }
}

function comet(k:Kit){
  const {body,light,paint,shade,hot,alt}=k
  const y=1.04,z=1.12
  k.lens=[-2.68,y,z,.51]
  // Recessed rocket bells with a bright throat and ceramic lip.
  lathe(body,y,z,12,[-1.24,.07,ink],[-1.84,.31,shade],[-2.15,.32,paint],[-2.29,.28,carbon],
    [-2.58,.35,shade],[-2.64,.32,steel],[-2.64,.26,ink],[-2.55,.21,carbon])
  lathe(light,y,z,12,[-2.65,.294,paint],[-2.65,.255,paint],[-2.56,.176,ink],
    [-2.56,.111,paint],[-2.6,.072,hot])
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const blade=(r:number,t:number):Pt=>[-2.65,y+r*Math.cos(a+t),z+r*Math.sin(a+t)]
    light.face(paint,blade(.249,0),blade(.247,.3),blade(.155,.71),blade(.162,.44))
  }
  light.rod(ice,[-2.55,y,z],[-2.605,y,z],.079,8)
  if(alt){
    // A radial burst replaces the long racing stabilizer.
    for(let i=0;i<7;i++){
      const a=i*.53-.37,s=Math.sin(a),c=Math.cos(a)
      const d=i%2?.6:.86
      const ray=(r:number):Pt=>[-2.31+r*.55,y+c*r,z+s*r]
      body.spike(i%2?'#ff621a':paint,ray(.23),ray(d),.147,5)
      light.spike(hot,ray(.37),ray(d+.055),.055,4)
    }
    body.spike(paint,[1.42,1.04,1],[.54,1.31,1.33],.145)
  }else{
    vane(k,[[-1.42,1.09,.84,.08,.35],[-2.04,1.3,.97,.06,.49],
      [-2.52,1.97,1.44,.03,.181],[-2.6,2.06,1.657,.01,.025]],'#ffe284')
    vane(k,[[-2.18,.76,1.21,.38,.11],[-2.48,.65,1.55,.21,.03],[-2.68,.51,1.79,.03,.01]])
  }
}

function bastion(k:Kit){
  const {body,light,paint,shade,alt}=k
  // Slab-sided armored wheel guards.
  body.plate(shade,1.55,.92,1.05,1.13,.44,.46,.12)
  body.plate(paint,1.55,1.12,1.05,1.16,.088,.484,.1)
  body.plate(carbon,1.55,.907,1.28,.838,.21,.031)
  light.plate(paint,1.55,.93,1.30,.687,.057,.014)
  body.plate(ink,-1.75,.89,1.13,1.57,1.02,.65,.12)
  body.plate(shade,-1.92,1.13,1.13,1.38,.73,.72,.096)
  body.plate(paint,-1.94,1.4,1.13,1.39,.15,.75,.11)
  body.plate(steel,-2.47,.57,1.13,.24,.15,.62,.05)
  // Heat shield with three raked vents and a metal lower lip.
  body.plate(carbon,-1.925,1.047,1.486,1.13,.437,.048,.021)
  body.plate(steel,-1.923,.748,1.43,1.219,.061,.142,.052)
  for(let i=0;i<3;i++){
    const z=.91+i*.165
    body.face(paint,[-2.62,.82,z],[-2.62,.82,z+.098],[-2.62,1.03,z+.18],[-2.62,1.03,z+.082])
    const x=-2.43+i*.306
    body.face(paint,[x,.893,1.514],[x+.148,.893,1.514],[x+.339,1.195,1.514],[x+.191,1.195,1.514])
  }
  k.lens=[-2.663,1.19,1.13,.342]
  if(alt){
    // Ram horns and a slashed visor on the red shunt rig.
    body.rod(steel,[-2.22,1.4,1.12],[-2.31,1.64,1.49],.203,7)
    body.spike(ice,[-2.31,1.6,1.46],[-2.04,2.17,1.72],.197,7)
    body.rod(paint,[-2.3,1.62,1.47],[-2.27,1.71,1.51],.199,7)
    body.spike(steel,[2.54,.52,.89],[2.97,.77,1.01],.18)
    light.face(paint,[-2.63,1.08,.84],[-2.63,1.14,1.33],[-2.63,1.33,1.42],[-2.63,1.21,.88])
    light.plate(ice,-2.64,1.19,1.17,.02,.055,.17)
  }else{
    body.plate(carbon,-2.55,1.18,1.13,.17,.197,.57,.025)
    light.plate(paint,-2.642,1.19,1.13,.027,.082,.45)
    for(const z of [.89,1.37]){
      body.plate(carbon,-2.18,1.56,z,.8,.285,.22,.048)
      body.plate(paint,-2.19,1.7,z,.81,.059,.23,.045)
      body.rod(steel,[-2.61,1.39,z],[-2.65,1.39,z],.042)
    }
  }
}

function specter(k:Kit){
  k.lens=k.alt?[-2.554,1.278,1.42,.352]:[-2.646,1.454,1.509,.355]
  if(k.alt){
    // Three distinct afterimages, raked like the feathers of a mechanical wing.
    for(let j=0;j<3;j++){
      const y=1.06-.13*j,z=.93+.07*j,x=-1.7-.315*j
      vane(k,[[x,y,z,.28,.04],[x-.32,y+.17,z+.37,.335,-.03],
        [x-.68,y+.62-.2*j,z+.7-.08*j,.18,-.096],[x-.8,y+1-.32*j,z+.74-.067*j,.044,-.025]],
        j===1?'#61faff':ice)
    }
  }else{
    // Paired, recurved wraith tails. Leave air between the two sweeps.
    vane(k,[[-1.14,.98,.88,.17,.23],[-1.72,1.07,1.05,.25,.23],[-2.14,1.19,1.39,.31,.12],
      [-2.49,1.39,1.59,.28,.05],[-2.61,1.69,1.67,.19,-.077],[-2.56,1.89,1.6,.11,-.075],
      [-2.46,2,1.44,.032,-.022]])
    vane(k,[[-1.57,.78,1.04,.27,.12],[-2.23,.81,1.26,.29,.08],[-2.74,.85,1.53,.18,.09],
      [-2.91,1.04,1.78,.021,.012]],k.paint)
  }
  vane(k,[[1.96,.81,.91,.18,.14],[1.2,1.02,1.07,.17,.17],[.37,1.17,1.42,.019,.03]])
}

function gem(k:Kit,at:Pt,h:number,r:number){
  const [x,y,z]=at
  k.body.spike(k.paint,at,[x+.04,y+h,z],r,4)
  k.body.spike(k.shade,at,[x-.06,y-h*.83,z],r,4)
  k.light.spike(k.hot,[x-r*.88,y,z],[x+.04,y+h,z],r*.182,4)
}

function oracle(k:Kit){
  const {body,light,paint,alt}=k
  const gold=alt?'#ffaacc':'#ffc357'
  k.lens=alt?[-2.584,1.46,1.14,.338]:[-2.552,1.47,1.19,.437]
  body.rod(ink,[-1.55,1.03,.89],[-2.51,1.34,.23],.127)
  body.rod(gold,[-2.26,1.15,.94],[-2.47,1.28,.42],.049)
  if(alt){
    // Split hexagonal seals and twin suspended curse stones.
    lathe(body,1.41,1.14,6,[-2.08,.49,carbon],[-2.31,.47,ink],[-2.34,.36,paint],[-2.09,.36,carbon])
    lathe(light,1.41,1.14,6,[-2.35,.43,paint],[-2.35,.39,gold])
    gem(k,[-2.39,1.46,1.14],.29,.155)
    gem(k,[-2.09,1.99,1.14],.19,.085)
    body.spike(paint,[-2.18,1.3,1.48],[-1.77,1.85,1.78],.1,4)
  }else{
    // A fan of amethyst and gilt prongs framing one rear-facing eye.
    gem(k,[-2.25,1.47,1.19],.63,.264)
    gem(k,[-2.12,1.27,1.57],.32,.146)
    body.spike(gold,[-2.18,1.07,.82],[-2.33,1.78,.81],.117,4)
    body.spike(gold,[-2.34,.97,1.12],[-2.42,1.38,1.49],.107,4)
  }
  gem(k,[1.64,1.09,.86],.29,.141)
}

function eye({body,light,alt,paint,shade}:Kit){
  const y=1.48
  const gold=alt?'#ff98dd':'#ffd260'
  body.orb(ink,-2.51,y,0,.18,.33,.648,10)
  for(const s of [-1,1]){
    const lid=(z:number,h:number):Pt=>[-2.71+.27*z*z,y+s*h,z]
    const outer:Pt[]=[],inner:Pt[]=[]
    for(let i=-4;i<=4;i++){
      const u=i/4
      outer.push(lid(u*.679,.319*(1-u*u)))
      inner.push(lid(u*.537,.227*(1-u*u)))
    }
    body.loft(gold,outer,inner)
    light.loft(shade,inner,inner.map(([x,,z])=>[x,y,z]))
  }
  light.rod(paint,[-2.69,y,0],[-2.74,y,0],.21,14)
  body.orb(ink,-2.748,y,0,.042,.183,alt?.05:.104,8)
  light.orb(ice,-2.79,y+.082,.06,.018,.052,.052,6)
}

function tempest(k:Kit){
  const {body,light,paint,shade,alt}=k
  // Thick stamped lightning conductors, with a recessed live path.
  function bolt(x:number,y:number,z:number,size:number,lean:number){
    const path=[[-.154,0],[.024,.538],[-.235,.51],[.014,1.31],[.469,1.31],
      [.133,.795],[.467,.824]]
    const outline=path.map(([u,v])=>new THREE.Vector2(u,v))
    const faces=THREE.ShapeUtils.triangulateShape(outline,[])
    function layer(d:number,w:number,c:string,b:Batch){
      const points=path.map(([u,v]):Pt=>{
        const h=.65+(v-.65)*w
        return [x+d+h*.122,y+h*size,z+.08+(u-.08)*w*size+lean*h]
      })
      for(const [i,j,l] of faces)b.face(c,points[i],points[j],points[l])
      return points
    }
    const front=layer(.22,1,shade,body),back=layer(0,1,ink,body)
    body.loft(shade,front,back,true)
    layer(-.014,.835,paint,light)
    layer(-.025,.54,k.hot,light)
  }
  body.rod(carbon,[-1.86,.98,1.03],[-2.42,1.04,1.16],.315,8)
  lathe(light,1.04,1.16,8,[-2.44,.261,paint],[-2.44,.181,paint])
  k.lens=[-2.56,1.47,1.28,.54]
  if(alt){
    body.rod(shade,[-1.81,1.07,1.11],[-1.74,1.85,1.11],.156,8)
    for(let j=0;j<3;j++){
      const y=1.35+j*.17
      body.rod(steel,[-1.78,y,1.11],[-1.78,y+.09,1.11],.268,9)
      light.rod(paint,[-1.78,y+.09,1.11],[-1.78,y+.123,1.11],.209,9)
    }
    bolt(-2.56,.91,1.18,.89,-.38)
    bolt(-2.38,.92,1.21,.76,.218)
  }else bolt(-2.57,.76,1.12,1.056,.099)
  body.spike(paint,[1.72,1.04,.96],[.65,1.29,1.29],.156,4)
}

function warden(k:Kit){
  const {body,light,alt,paint,shade,hot}=k
  const x=-2.12,z=1.19
  k.lens=alt?[-2.612,1.31,z,.301]:[-2.455,1.42,z,.492]
  if(alt){
    // A bone mask and two rising antler tines replace each caged lantern.
    body.orb(ink,x,1.28,z,.335,.46,.412,9)
    body.orb('#ccdfe0',x-.11,1.35,z,.31,.365,.366,10)
    body.plate(steel,x-.247,1.02,z,.298,.243,.39,.035)
    for(const s of [-1,1]){
      const d=z+s*.154
      body.orb(ink,x-.379,1.308,d,.071,.132,.117,7,0,-s*.52)
      light.orb(paint,x-.441,1.308,d,.029,.063,.064,7)
      body.rod(shade,[x,1.43,d],[x+.17,1.81,z+s*.434],.109)
      light.spike(paint,[x+.17,1.79,z+s*.42],[x+.43,2.183,z+s*.401],.108,5)
      body.spike(hot,[x+.12,1.68,z+s*.326],[x+.13,1.95,z+s*.614],.069,5)
    }
    for(const i of [-1,0,1])body.spike(ice,[x-.402,1.098,z+i*.119],[x-.45,.89,z+i*.118],.066,4)
  }else{
    const brass='#e8c677'
    body.rod(ink,[x,.68,z],[x,1.12,z],.307,6)
    body.rod(brass,[x,1.03,z],[x,1.124,z],.345,6)
    light.rod(paint,[x,1.124,z],[x,1.707,z],.265,6)
    light.orb(hot,x-.24,1.42,z,.051,.243,.131,7)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      const post=(h:number,d:number):Pt=>[x+d*Math.sin(a),h,z+d*Math.cos(a)]
      body.rod(ink,post(1.11,.293),post(1.717,.337),.047,4)
    }
    body.rod(brass,[x,1.677,z],[x,1.758,z],.391,6)
    body.spike(shade,[x,1.75,z],[x,2.047,z],.384,6)
    body.spike(brass,[x,1.929,z],[x,2.18,z],.11,6)
  }
  body.rod(steel,[-1.66,1.08,.97],[x,.76,z],.079)
  light.plate(paint,1.871,1.03,.91,.305,.079,.19,.043)
}

function eclipse(k:Kit){
  const {body,light,paint,alt,hot}=k
  const y=1.441,z=alt?1.286:1.168
  body.rod(carbon,[-1.31,1,.93],[-2.38,1.18,z],.173)
  vane(k,[[1.79,.955,.89,.13,.21],[1.17,1.068,1,.15,.185],[.66,1.352,1.239,.03,.021]])
  if(alt){
    // Black sun, full corona and an oblique orbital plane.
    body.rod(ink,[-2.23,y,z],[-2.58,y,z],.476,24)
    lathe(light,y,z,24,[-2.55,.519,paint],[-2.59,.468,paint],[-2.59,.421,hot])
    lathe(light,y,z,24,[-2.21,.476,paint],[-2.21,.411,paint])
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      const point=(r:number):Pt=>[-2.514,y+r*Math.cos(a),z+r*Math.sin(a)]
      light.spike(i%2?'#ff922f':paint,point(.448),point(i%2?.608:.716),.075,4)
    }
    const orbit=(i:number,r:number):Pt=>{
      const a=2*Math.PI*i/24,u=r*Math.cos(a),v=r*Math.sin(a)
      return [-2.432+.579*v,y+.298*u+.125*v,z+.79*u]
    }
    for(let j=0;j<24;j++)light.face(paint,orbit(j,1),orbit(j,.819),orbit(j+1,.819),orbit(j+1,1))
    k.lens=[-2.628,y+.469,z,.337]
  }else{
    // The two edges of a crescent arc converge at its tips.
    const moon:Foil[]=[]
    for(let i=0;i<=12;i++){
      const a=i/12,angle=1.583+a*4.599
      const t=.02+.33*Math.sin(Math.PI*a)
      moon.push([-2.53+.228*Math.sin(angle),y+.644*Math.cos(angle),z-.644*Math.sin(angle),
        -t*Math.cos(angle),t*Math.sin(angle)])
    }
    vane(k,moon,hot)
    gem(k,[-2.532,y+.067,z-.036],.311,.147)
    light.spike(hot,[-2.644,y+.067,z-.036],[-2.644,y+.067,z+.245],.059,4)
    light.spike(hot,[-2.644,y+.067,z-.036],[-2.644,y+.067,z-.32],.059,4)
    k.lens=[-2.742,y+.067,z-.036,.4]
  }
}

// Give the two banks a physical hinge, with a different moving part for
// each recipe. These pieces stay on the shell side of the cockpit cutout.
function hinge(k:Kit,id:string){
  const {body,light,paint,shade,hot,alt}=k
  const hub:Pt=[-1.58,1.04,1.14]
  body.rod(carbon,[-1.58,1.04,.84],hub,.173,10)
  body.rod(steel,hub,[-1.58,1.04,1.24],.14,10)
  light.rod(paint,[-1.58,1.04,1.24],[-1.58,1.04,1.26],.096,10)
  for(let i=0;i<4;i++){
    const x=-.63+i*.304
    body.plate(shade,x,.31,1.12,.265,.188,.12,.034)
    light.plate(i===3?hot:paint,x,.34,1.19,.18,.077,.036)
  }
  const tip:Record<string,Pt>={
    comet:[-2.2,1.23,1.15],bastion:[-2.09,1.48,1.2],specter:[-2.06,1.2,1.34],
    oracle:[-2.32,1.28,1.05],tempest:[-1.78,1.21,1.11],warden:[-2.09,1.23,1.22],
    eclipse:[-2.42,1.21,1.19]
  }
  const end=tip[id]
  body.rod(steel,hub,end,.074,8)
  body.rod(shade,hub,[(hub[0]+end[0])*.5,(hub[1]+end[1])*.5,(hub[2]+end[2])*.5],.098,8)
  if(alt)light.rod(hot,[-1.62,1.06,1.27],[end[0],end[1],end[2]+.095],.024)
}

const designs:Record<string,(k:Kit)=>void>={comet,bastion,specter,oracle,tempest,warden,eclipse}

export function formGeometry({def,variant}:FormChoice){
  const paint=(variant?def.alt:def).color
  const tint=(c:string,t:number)=>'#'+new THREE.Color(paint).lerp(new THREE.Color(c),t).getHexString()
  const flank:Kit={body:new Batch(),light:new Batch(),paint,shade:tint(ink,.77),hot:tint(ice,.58),alt:variant}
  coachwork(flank)
  // The two bumper halves meet at the centreline. Mount them to the
  // fixed chassis so the guard hinges cannot split them during deployment.
  if(def.id==='bastion'){
    flank.body.plate(carbon,2.41,.51,.54,.32,.52,1.08)
    flank.body.plate(paint,2.54,.59,.54,.14,.12,1.08)
  }
  hinge(flank,def.id)
  const panel=flank.body.pos.length/3,inlay=flank.light.pos.length/3
  designs[def.id](flank)
  const all={...flank,body:new Batch(),light:new Batch()}
  for(const s of [-1,1]){
    all.body.append(flank.body,[0,0,0],[1,1,s])
    all.light.append(flank.light,[0,0,0],[1,1,s])
  }
  if(def.id==='oracle')eye(all)
  const {body,light}=all
  const lamps=body.pos.length/3
  body.append(light,[0,0,0])
  const strip=body.pos.length/3
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const a=s*(.023+i*.168),b=a+s*.132
    body.face(paint,[-2.51,.99,a],[-2.51,1.068,a+s*.026],[-2.51,1.068,b+s*.026],[-2.51,.99,b])
  }
  const geo=body.geometry()
  const surface=new Uint8Array(body.pos.length/3)
  surface.fill(1,lamps,strip)
  surface.fill(2,strip)
  geo.setAttribute('surface',new THREE.BufferAttribute(surface,1))
  // Preserve the moving groups when the flanks and emissive layers merge.
  const joint=new Float32Array(surface.length)
  const hingeAngles:Record<string,number>={comet:.76,bastion:.49,specter:1.26,oracle:.86,tempest:1.08,warden:.65,eclipse:1.18}
  for(const [base,part,start] of [[0,flank.body,panel],[lamps,flank.light,inlay]] as const){
    const count=part.pos.length/3
    for(const side of [0,1]){
      joint.fill((side?1:-1)*hingeAngles[def.id],base+side*count+start,base+(side+1)*count)
    }
  }
  geo.setAttribute('joint',new THREE.BufferAttribute(joint,1))
  return {geometry:geo,lens:flank.lens,color:new THREE.Color(paint)}
}
