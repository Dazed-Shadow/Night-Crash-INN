import { Batch, carbon, ice, ink, steel, type Pt } from './coachwork.ts'
import type { ChassisRenderSpec } from './stockBody.ts'

const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(v:number)=>{
  const t=Math.max(0,Math.min(1,v))
  return t*t*(3-2*t)
}
const bell=(t:number)=>Math.exp(-t*t)
const samples=(n:number,at:(t:number)=>Pt)=>Array.from({length:n+1},(_,j)=>at(j/n))
const sides=[-1,1]
const end=2.13
const opening=.76
const sweep=.46
const floor=.125

// Interpolate the design lines independently. The shoulder can rise above the
// low deck without making the hood or the space around the seat any taller.
//       X    half beam   center   crown   roll depth
const stations=[
  [-end,       1.050,    .882,    .921,   .169],
  [-1.95,      1.129,    .884,    .999,   .168],
  [-1.54,      1.208,    .895,   1.124,   .183],
  [-1.24,      1.181,    .896,   1.112,   .175],
  [ -.94,      1.074,    .904,   1.018,   .164],
  [ -.56,       .916,    .888,    .884,   .128],
  [ -.13,       .869,    .849,    .834,   .119],
  [  .35,       .915,    .817,    .812,   .120],
  [  .73,      1.013,    .806,    .855,   .122],
  [ 1.09,      1.119,    .796,    .987,   .134],
  [ 1.49,      1.172,    .779,   1.068,   .156],
  [ 1.79,      1.143,    .755,   1.012,   .151],
  [ 1.99,      1.064,    .696,    .882,   .156],
  [ end,        .960,    .627,    .710,   .157],
]
function section(x:number) {
  let i=1
  while(i<stations.length-1&&x>stations[i][0])i++
  const a=stations[i-1],b=stations[i],prev=stations[Math.max(i-2,0)],next=stations[Math.min(i+1,stations.length-1)]
  const dx=b[0]-a[0],t=(x-a[0])/dx
  const value=(j:number)=>mix(a[j],b[j],ease(t))+dx*t*(1-t)*(
    (1-t)*(b[j]-prev[j])/(b[0]-prev[0])-t*(next[j]-a[j])/(next[0]-a[0]))
  return {beam:value(1),deck:value(2),crown:value(3),roll:value(4)}
}

function hole(x:number){
  return .596*Math.sqrt(Math.max(0,1-(x/opening)**4))
}
function top(x:number,z:number):Pt{
  const {beam,deck,crown}=section(x)
  const t=Math.abs(z)/(.76*beam)
  const ridge=ease((x+2.07)/1.27)
  const spine=.444*ridge*ridge*ease((-x-.54)/.26)*bell(z/(.07+.243*ridge))
  const y=mix(deck,crown,ease((t-.26)/.74))+.009*Math.sin(Math.PI*t)**2+spine
  return [x,y,z]
}

// The sill rolls out under an intake swept forwards into the front fender.
// Parameter v runs down the wall from the tangent of the shoulder.
function side(x:number,v:number,s:number,bottom=floor):Pt{
  const {beam,crown,roll}=section(x)
  const channel=ease((x+.96)/.97)*ease((.864-x-.126*v)/.367)
  const throat=ease((v-.08)/.22)*ease((.83-v)/.28)
  const flare=ease((1.1-Math.abs(x))/.57)
  const z=beam-.114*v*v-.226*channel*throat+flare*(.071*ease((v-.75)/.23)-.063*bell((v-.884)/.067))
  return [x,mix(crown-roll,bottom,v),s*z]
}

// One vertex per sample shared across both neighboring strips. Reuse the
// opposite centerline vertex for continuous normals outside the cockpit.
function strips(b:Batch,c:string,rows:Pt[][],reverse=false,seam?:Map<number,number>,join?:number[]){
  let prev:number[]=[]
  let first:number[]=[]
  for(const [k,row] of rows.entries()){
    const next=row.map(([x,y,z],i)=>{
      if(!k&&join&&i<join.length)return join[i]
      if(k&&seam&&x===rows[k-1][i][0]&&y===rows[k-1][i][1]&&z===rows[k-1][i][2])return prev[i]
      if(!seam||z!==0)return b.vertex([x,y,z],c)
      if(!seam.has(x))seam.set(x,b.vertex([x,y,z],c))
      return seam.get(x)!
    })
    if(prev.length)for(let i=1;i<next.length;i++){
      const a=prev[i-1],d=prev[i],e=next[i],f=next[i-1]
      if(e!==d)b.idx.push(a,reverse?e:d,reverse?d:e)
      if(a!==f)b.idx.push(a,reverse?f:e,reverse?e:f)
    }
    if(!k)first=next
    prev=next
  }
  return {first,last:prev}
}

function shell(b:Batch,paint:string,hero:boolean,axle:number,height:number){
  const cuts:{x:number;y:number}[]=[]
  // Duplicate X at the two feet of each arch, only below the beltline.
  const span=(lo:number,hi:number,n:number)=> {
    for(let j=0;j<n;j++)cuts.push({x:mix(lo,hi,mix(j/n,ease(j/n),.67)),y:floor})
  }
  function arch(x:number){
    const n=hero?22:10
    cuts.push({x:x-sweep,y:floor})
    for(let i=0;i<=n;i++){
      const u=mix(-Math.cos(Math.PI*i/n),2*i/n-1,.36)
      cuts.push({x:x+sweep*u,y:height+sweep*Math.sqrt(1-u*u)})
    }
  }
  span(-end,-axle-sweep,hero?6:2)
  arch(-axle)
  span(-axle+sweep,-opening,hero?6:2)
  const n=hero?38:16
  for(let j=0;j<n;j++)cuts.push({x:-opening*Math.cos(j*Math.PI/n),y:floor})
  span(opening,axle-sweep,hero?6:2)
  arch(axle)
  span(axle+sweep,end,hero?6:2)
  cuts.push({x:end,y:floor})
  const seam=new Map<number,number>()
  for(const s of sides){
    const rows:Pt[][]=[],lining:Pt[][]=[],well:Pt[][]=[]
    const walls=hero?[.08,.16,.23,.31,.49,.57,.66,.74,.81,.88,.96,1]:[.16,.36,.56,.78,.91,1]
    for(const {x,y} of cuts){
      const {beam,crown,roll}=section(x)
      const row=samples(hero?15:7,t=>top(x,s*mix(hole(x),.76*beam,t)))
      if(Math.abs(x)<=opening){
        const [,h,z]=row[0]
        lining.push([row[0],[x*.975,h-.018,z*.964],[x*.926,.42,z*.882],[x*.926,.42,0]])
      }
      row.push(...samples(hero?8:4,t=>[x,crown-roll*(1-Math.cos(t*Math.PI/2)),s*beam*(.76+.24*Math.sin(t*Math.PI/2))]).slice(1))
      for(const v of walls)row.push(side(x,v,s,y))
      const lip=row.at(-1)!
      well.push([lip,[x,y,s*.637],[x,floor,s*.637],[x,floor,0]])
      rows.push(row)
    }
    const ends=strips(b,paint,rows,s<0,seam)
    strips(b,carbon,lining,s>0)
    strips(b,ink,well,s<0)
    fascia(b,paint,hero,s,rows[0],rows[1],ends.first,false)
    fascia(b,paint,hero,s,rows.at(-1)!,rows.at(-2)!,ends.last,true)
  }
}

// Turn the last section inward to form a single continuous rolled edge round
// the light pocket at the rear and the lower cooling inlet at the nose.
function fascia(b:Batch,paint:string,hero:boolean,s:number,edge:Pt[],prior:Pt[],join:number[],front:boolean){
  const dir=front?1:-1
  const outer=edge.concat(samples(hero?15:5,t=>[dir*end,floor,edge.at(-1)![2]*(1-t)]).slice(1))
  const arc=[0]
  for(let j=1;j<outer.length;j++)arc.push(arc[j-1]+Math.hypot(outer[j][1]-outer[j-1][1],outer[j][2]-outer[j-1][2]))
  function rim(j:number,r:number,d:number):Pt{
    const t=arc[j]/arc.at(-1)!
    const a=Math.PI*(t+.106*Math.sin(2*Math.PI*t))
    const z=r*(front?.69:.907)*Math.sin(a)
    const y=front?.32+.121*r*Math.cos(a):.682+.114*r*Math.cos(a)-.032*z*z
    return [dir*((front?2.39:2.356)-.108*z*z+d),y,s*z]
  }
  const rows=samplesOfRows(hero?12:6,t=>outer.map(([x,y,z],j)=>{
    const [u,v,w]=rim(j,1,0)
    const dy=prior[j]?(y-prior[j][1])/Math.abs(x-prior[j][0]):0
    const dz=prior[j]?(z-prior[j][2])/Math.abs(x-prior[j][0]):0
    const q=ease(t),slope=.32*t*(1-t)**2
    const under=ease((.45-y)/.31)*(1-ease((Math.abs(z)-.56)/.38))
    const diffuser=front?0:under*bell((t-.45)/.246)*ease(t/.26)*ease((1-t)/.23)
    const depth=front?.212:.093
    return [mix(x,u,q)+dir*(slope+depth*(1-t)*t*t-.123*diffuser),
      mix(y,v,q)+dy*slope+.053*diffuser,mix(z,w,q)+dz*slope]
  }))
  strips(b,paint,rows,dir*s<0,undefined,join)
  if(front){
    // Trace the lights onto the actual nose, including its turn around the corner.
    for(const [r,c] of [[1,ink],[.82,steel],[.57,ice]] as const){
      strips(b,c,[r,.57*r,0].map(k=>samples(hero?28:10,t=>{
        const a=t*2*Math.PI,z=.66+k*.167*Math.cos(a)
        const y=.483+.174*(z-.66)+k*.056*Math.sin(a)
        return [faceDepth(rows,y,z*s)+.007+.017*(1-k*k)-.003*r,y,s*z]
      })))
    }
  }
  const rings=(r:number,d:number)=>outer.map((_,j)=>rim(j,r,d))
  strips(b,carbon,[rings(1,0),rings(.976,-.014),rings(.93,-.074)],dir*s<0)
  const back=front?ink:'#30333a'
  strips(b,back,[rings(.93,-.074),rings(.68,-.083),rings(.32,-.088),rings(0,-.091)],dir*s<0)
  if(!front){
    // Thin hooked light guides in the recessed tail. The inside tips taper
    // to the empty center above the number panel.
    const blade=(t:number,v:number):Pt=>{
      const a=2.41*t
      const z=.302+.542*Math.sin(a)-.022*v*Math.sin(a)
      const y=.609+.079*(1-Math.cos(a))-.034*z*z+.033*v*Math.cos(a)*Math.sin(Math.PI*t)**.62
      return [-2.321+.108*z*z-.009*(1-v*v),y,z*s]
    }
    for(const [c,w] of [[ink,1.37],['#ff1749',1],[ice,.28]] as const){
      strips(b,c,samplesOfRows(hero?25:10,t=>samples(3,v=>{
        const p=blade(t,(2*v-1)*w)
        p[0]+=(w-1)*.015
        return p
      })))
    }
  }
}

function faceDepth(rows:Pt[][],y:number,z:number){
  let max=0
  for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
    const [ax,ay,az]=rows[i-1][j-1],[cx,cy,cz]=rows[i][j]
    if(y<Math.min(ay,cy,rows[i-1][j][1],rows[i][j-1][1])||y>Math.max(ay,cy,rows[i-1][j][1],rows[i][j-1][1]))continue
    for(const [x,h,w] of [rows[i-1][j],rows[i][j-1]]){
      const det=(h-ay)*(cz-az)-(w-az)*(cy-ay)
      if(Math.abs(det)<1e-10)continue
      const u=((y-ay)*(cz-az)-(z-az)*(cy-ay))/det
      const v=((h-ay)*(z-az)-(w-az)*(y-ay))/det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)max=Math.max(max,Math.abs(ax+u*(x-ax)+v*(cx-ax)))
    }
  }
  return max
}

function samplesOfRows(n:number,at:(t:number)=>Pt[]){
  return Array.from({length:n+1},(_,j)=>at(j/n))
}

function hardware(b:Batch,hero:boolean,s:number,paint:string){
  const n=hero?24:10
  // Recessed oval mesh follows the return wall at the mouth of the duct.
  const inlet=(r:number,t:number):Pt=>{
    const a=t*Math.PI*2
    const v=.444+r*.247*Math.cos(a)
    const p=side(.633-.125*v+r*.117*Math.sin(a),v,s)
    p[2]+=s*.016
    return p
  }
  strips(b,'#333640',[1.09,1].map(r=>samples(n,t=>inlet(r,t))))
  strips(b,ink,[1,.8,.55,.25,0].map(r=>samples(n,t=>inlet(r,t))))
  if(hero)for(let i=-3;i<=3;i++){
    const x=i/4
    strips(b,carbon,samplesOfRows(10,t=>samples(1,v=>{
      const h=.442+.236*Math.sqrt(1-x*x)*(t*2-1)
      const p=side(.629-.125*h+.101*x+v*.006,h,s)
      p[2]+=s*.026
      return p
    })))
  }
  // Splitter and diffuser with a pair of double-walled exhaust bells.
  const blade=(t:number,d:number):Pt=>{
    const z=.927*t
    return [2.462-.366*t**3-d*(1-.57*t**3),.108+.022*t**3,s*z]
  }
  strips(b,carbon,samplesOfRows(n,t=>[blade(t,.25),blade(t,0),[blade(t,0)[0],.144,blade(t,0)[2]],[blade(t,.25)[0],.144,blade(t,0)[2]]]))
  const bottom=(t:number,d:number):Pt=>{
    const z=.862*t
    return [-2.408+.23*t**4+d*(1-.58*t**4),.093+.072*ease((t-.52)/.19)-.014*t,s*z]
  }
  strips(b,carbon,samplesOfRows(n,t=>{
    const [x,,z]=bottom(t,0)
    return [bottom(t,.37),bottom(t,0),[x+.01,bottom(t,0)[1]+.023,z],[x+.071,.26+.059*(1-t*t),z],[bottom(t,.27)[0],.318,z]]
  }))
  for(const z of [.174,.402]){
    const vane=(z:number):Pt[]=>[[-2.442,.061,s*z],[-2.384,.265,s*z],[-1.969,.171,s*z],[-1.91,.064,s*z]]
    b.loft(ink,vane(z),vane(z+.023),true)
    b.face(carbon,...vane(z+.023))
    b.face(carbon,...vane(z))
  }
  const ring=(x:number,r:number)=>samples(n,t=>[x,.23+r*Math.cos(t*Math.PI*2),s*(.549+r*Math.sin(t*Math.PI*2))])
  strips(b,'#575c67',[ring(-2.174,.103),ring(-2.409,.097)])
  strips(b,steel,[ring(-2.409,.097),ring(-2.422,.097),ring(-2.427,.092),ring(-2.425,.083)])
  strips(b,ink,[ring(-2.425,.083),ring(-2.388,.081),ring(-2.381,0)])
  if(!hero)return
  // Break lines stop at the edge of the sill. A narrow polished lip catches
  // the studio light just below the intake.
  strips(b,paint,samplesOfRows(40,t=>samples(2,v=>{
    const p=side(-.998+1.996*t,.956+.043*v,s)
    p[2]+=s*(.008+.014*Math.sin(Math.PI*v))*Math.sin(Math.PI*t)
    return p
  })))
  for(const k of sides)strips(b,'#42454b',samplesOfRows(28,t=>samples(1,v=>{
    const q=t**4
    const p=side(-.196+k*(.431+.006*v)*(1-q),(.478+.009*v)*(1-(1-t)**3),s)
    p[2]+=s*.019
    return p
  })))
}

function cockpit(b:Batch,hero:boolean){
  const n=hero?36:12
  b.orb(ink,-.395,.646,0,.33,.162,.407,n/2)
  b.orb(carbon,-.613,.867,0,.136,.343,.398,n/2)
  b.orb(ink,.605,.769,0,.106,.155,.457,n/2)
  b.rod(carbon,[.376,1.031,0],[.61,.777,0],.044,10)
  if(hero)for(const k of [-2,-1,0,1,2]){
    const r=k===0?.072:.052
    b.rod(steel,[.482,.832,k*.17],[.534,.814,k*.17],r,16)
    b.rod(ink,[.479,.832,k*.17],[.485,.832,k*.17],r*.88,16)
    b.rod(ice,[.476,.832,k*.17],[.476,.832+r*.51,k*.17-.016],.004)
  }
  const shield=(t:number,h:number):Pt=>{
    const a=(t-.5)*Math.PI
    const x=.244+.553*Math.cos(a),z=.619*Math.sin(a)
    const y=top(x,z)[1]
    return [x-h*.227*Math.cos(a),y-.017+h*(.047+.424*Math.cos(a)),z*(1-.071*h)]
  }
  b.translucent(.37,()=>strips(b,'#838994',samplesOfRows(n,t=>samples(4,h=>shield(t,h)))))
  for(const h of [0,.985])strips(b,steel,samplesOfRows(n,t=>samples(1,v=>shield(t,h+v*(h?.021:.096)))))
}

// Room for earned details. These are model-space attachment points, not
// equipment grants. Keep the racing number, lamps and moving wheels clear.
export function phantomSockets(){
  return [
    {name:'Cowl medallion',point:top(.916,0)},
    {name:'Fairing crest',point:top(-1.035,0)},
    ...sides.map(s=>({name:s<0?'Left sill':'Right sill',point:side(.02,.964,s)})),
    ...sides.map(s=>({name:s<0?'Left haunch':'Right haunch',point:top(-1.483,.861*s)})),
  ]
}

export function makePhantom(b:Batch,paint:string,hero:boolean,spec:ChassisRenderSpec){
  const [axle,height]=spec.wheelMounts[1].position
  shell(b,paint,hero,axle,height)
  for(const s of sides)hardware(b,hero,s,paint)
  const panel=(r:number,d:number)=>samples(hero?32:12,t=>{
    const f=(v:number)=>Math.sign(v)*Math.abs(v)**.42
    const y=.433+.109*r*f(Math.sin(t*2*Math.PI))
    return [-2.303-.46*(y-.433)+d,y,.342*r*f(Math.cos(t*2*Math.PI))]
  })
  strips(b,paint,[panel(1.08,.146),panel(1.05,0),panel(1,0)])
  strips(b,carbon,[panel(1,0),panel(.964,.006)])
  strips(b,paint,[panel(.964,.006),panel(0,.006)])
  cockpit(b,hero)
}

export const phantomHood=(x:number,z:number)=>top(x,z)[1]
export function fitPhantom(spec:ChassisRenderSpec){
  spec.frontMount=[2.34,.135,0]
  spec.rearMount=[-2.084,.875,0]
  spec.hoodMount=top(1.34,0)
  spec.exhaustMounts=sides.map(s=>[-2.429,.23,.549*s])
  spec.underglowBounds={center:[.017,.063,0],length:4.89,width:2.416}
  spec.decalQuads.forEach((q,i)=>{
    q.corners=[phantomDecal(i,0,0),phantomDecal(i,1,0),phantomDecal(i,1,1),phantomDecal(i,0,1)]
  })
  return spec
}

// Same six atlas rectangles as the Garage. Sample them in surface coordinates
// so the numbers stay on the scalloped sides and off the cooling ducts.
export function phantomDecal(tile:number,u:number,v:number):Pt{
  if(tile<2){
    const s=tile?1:-1
    const p=side(-.193+.615*(2*u-1)*s,.704-.7*v,s)
    p[2]+=s*.018
    return p
  }
  if(tile<4){
    const p=tile===2?top(-2.075+.582*v,.653*(u-.5)):top(1.906-.883*v,.807*(.5-u))
    p[1]+=.016
    return p
  }
  if(tile===4)return [2.333,.252+.135*v,.67*(.5-u)]
  const y=.342+.184*v
  return [-2.308-.46*(y-.433),y,.533*(u-.5)]
}

export function distantPhantom(){
  const b=new Batch()
  for(const s of sides){
    strips(b,'#ffffff',stations.map(([x,beam,deck,crown])=>[
      [x,deck,0],[x,crown,.76*beam*s],[x,crown-.17,beam*s],[x,.13,(beam-.094)*s],[x,.13,0]
    ]),s<0)
  }
  b.orb('#ffffff',-.23,1.586,0,.49,.532,.483,6)
  b.orb(carbon,0,.916,0,.59,.39,.546,6)
  for(const [x,beam,deck] of [stations[0],stations.at(-1)!]){
    b.face(ink,[x,.132,-beam*.9],[x,deck,-beam*.9],[x,deck,beam*.9],[x,.132,beam*.9])
  }
  return b.geometry()
}
