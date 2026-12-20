import { Batch, ink, steel, ice, carbon } from './coachwork.ts'
import type { Pt } from './coachwork.ts'
import { defaultStudio } from '../data/studio.ts'
import type { StudioLoadout } from '../data/studio.ts'

export type DriverStudioConfig=StudioLoadout
export const headPosition:Pt=[-.23,1.655,0]
const sides=[-1,1]
const red='#ff1234'
const violet='#3c1959'

// Roster silhouettes are used when no explicit transmog is supplied.
const roster=[
  ['hockey-mask','axe-fin','glowing-slits','classic-fire-suit',ice,red,red],
  ['retro-open-face','bat-wings','glowing-slits','leather-slasher-jacket',red,'#ffcf70','#ffe584'],
  ['jack-o-lantern','none','pumpkin-triangles','striped-jumpsuit','#ff620b','#8dff2b','#ffdd17'],
  ['vampire-cowl','bat-wings','vampire-red','tattered-vampire-cape',violet,red,red],
  ['stitched-monster','chrome-neck-bolts','stitched-visor','rusted-armor','#8dff2b',violet,'#acff13'],
  ['welded-cage','chainsaw-crest','classic-tint','welded-pit-boss-vest','#755248','#ff8823','#ffb115'],
  ['reaper-hood','cleaver-wedge','hollow-skull-sockets','ribcage-skeleton-suit','#211534',ice,'#b067ff'],
  ['cyber-slasher','spiked-halo','ecto-void','tuxedo-blazer','#26ffe6','#338bde','#26ffe6'],
]
export function driverStudio(pilot:number):DriverStudioConfig{
  const [mask,crest,visor,suit,helmetColor,suitTrim,visorGlow]=roster[pilot]??roster[0]
  return {...defaultStudio(),mask,crest,visor,suit,helmetColor,suitTrim,visorGlow}
}

function headgear(b:Batch,s:DriverStudioConfig,hero:boolean){
  const {crest,helmetColor:paint,suitTrim:trim,visorGlow:light}=s
  // Flat stamped fins with a contrasting sharpened edge.
  function blade(points:[number,number][],c:string,edge:string){
    const outline=(z:number):Pt[]=>points.map(([x,y])=>[x,y,z])
    b.loft(edge,outline(-.048),outline(.048),true)
    for(const k of sides){
      const face=outline(.048*k)
      b.face(c,...face)
      b.face(edge,face[1],[face[1][0],face[1][1]-.053,.05*k],[face[2][0],face[2][1]-.113,.05*k],face[2])
    }
  }
  switch(crest){
    case 'axe-fin':
      // Swept axe blade with a ground edge and a through-bolted tang.
      blade([[.29,.332],[.16,.624],[-.34,.794],[-.562,.644],[-.293,.355]],trim,ice)
      b.rod(ink,[.227,.321,0],[.054,.67,0],.052)
      for(const k of sides){
        const z=.05*k
        b.face(steel,[-.34,.794,z],[-.562,.644,z],[-.293,.355,z],[-.452,.634,z])
        b.face(ink,[.023,.53,z],[-.327,.635,z],[-.25,.53,z])
        if(hero){
          b.rod(carbon,[-.155,.554,z],[-.155,.554,.066*k],.066,12)
          b.rod(steel,[-.155,.554,.066*k],[-.155,.554,.078*k],.043)
          b.rod(trim,[-.155,.554,.078*k],[-.155,.554,.082*k],.021)
          b.face(ice,[-.353,.747,z],[-.527,.643,z],[-.481,.639,z])
        }
      }
      break
    case 'shark-fin':blade([[.339,.337],[.02,.729],[-.423,.843],[-.298,.316]],paint,trim);break
    case 'cleaver-wedge':
      blade([[.192,.391],[.111,.702],[-.335,.749],[-.699,.474],[-.197,.538]],steel,ice)
      b.rod(trim,[.166,.299,0],[.073,.741,0],.034)
      break
    case 'chainsaw-crest':
      for(let i=-4;i<=4;i++){
        const at=(r:number,t:number):Pt=>[Math.sin(t)*r,Math.cos(t)*r,0]
        b.spike(i%2?steel:trim,at(.483,i*.256),at(.687,i*.256-.14),.11,4)
      }break
    case 'witch-hat-brim':
      b.rod(ink,[0,.291,0],[0,.343,0],.69,18)
      b.spike(violet,[0,.336,0],[-.219,.946,0],.47,12)
      b.rod(trim,[0,.366,0],[0,.433,0],.444,14)
      break
    case 'spiked-halo':
      b.rod(steel,[0,.336,0],[0,.421,0],.452,hero?16:10)
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5
        b.spike(i%2?light:ice,[Math.cos(a)*.413,.387,Math.sin(a)*.413],[Math.cos(a)*.51,i%2?.62:.787,Math.sin(a)*.51],.105,5)
      }break
    case 'ghost-flame-plume':
      for(let i=-2;i<=2;i++)b.spike(i%2?ice:light,[.081,.387,.107*i],[-.496,.929-.124*Math.abs(i),.113*i],.153)
      break
  }
  for(const k of sides){
    if(crest==='bat-wings'){
      for(let i=0;i<3;i++){
        const y=.026+i*.128,z=.452+i*.015
        b.spike(i===2?trim:paint,[0,y,z*k],[-.526,y+.202+i*.095,(.674+i*.046)*k],.141,4)
      }
    }
    if(crest==='twin-demon-horns'||crest==='stag-antlers'){
      const tip:Pt=[.03,.581,.551*k]
      b.rod(steel,[0,.251,.312*k],tip,.09)
      b.spike(ice,tip,[.181,.89,.444*k],.095)
      if(crest==='stag-antlers'){
        b.rod(ice,tip,[-.154,.713,.748*k],.051)
        b.spike(ice,[-.154,.713,.748*k],[-.275,.981,.77*k],.071)
        b.spike(ice,[-.134,.705,.717*k],[.002,.863,.835*k],.048)
      }
    }
    if(crest==='chrome-neck-bolts'){
      b.rod(steel,[0,-.117,.44*k],[0,-.117,.705*k],.081)
      b.rod(light,[0,-.117,.642*k],[0,-.117,.718*k],.132)
    }
  }
}

// Join indexed rings so the lacquer, sleeves and wheel get smooth normals.
// Separate runs at a lip keep a hard edge without extra materials.
function rings(b:Batch,c:string,rows:Pt[][],shade?:number[]){
  let prev:number[]=[]
  for(let i=0;i<rows.length;i++){
    const next=rows[i].map(p=>b.vertex(p,c,shade?.[i]))
    if(i)for(let j=0;j<next.length;j++){
      const k=(j+1)%next.length
      b.idx.push(prev[j],next[j],next[k],prev[j],next[k],prev[k])
    }
    prev=next
  }
}
const circle=(n:number,at:(a:number)=>Pt)=>Array.from({length:n},(_,i)=>at(i*Math.PI*2/n))
type Surface=(a:number,y:number,lift?:number)=>Pt

// Horizontal sections run from the tucked chin to the crown. All hardware
// uses the same interpolated surface, including on the fluted pumpkin.
function helmetShell(b:Batch,s:DriverStudioConfig,hero:boolean):Surface{
  const {mask,helmetColor:paint}=s
  const pumpkin=mask==='jack-o-lantern',square=mask==='stitched-monster'||mask==='welded-cage'
  const jaw=mask==='hockey-mask'||mask==='cracked-skull'
  const hood=mask==='reaper-hood'
  // height, forward radius, half width, forward shift
  const profile=[
    [-.428,.271,hood?.46:.29,jaw?.161:.078],
    [-.393,.347,hood?.5:.367,jaw?.139:.077],
    [-.289,.421,hood?.536:jaw?.407:.45,jaw?.114:.059],
    [-.156,.499,hood?.55:jaw?.477:.506,jaw?.07:.035],
    [.008,.536,.533,.014],
    [.156,.524,.523,0],
    [.265,square?.489:.472,square?.508:.481,-.009],
    [.357,square?.474:.391,square?.486:.414,-.019],
    [.424,square?.441:.293,square?.463:.318,-.034],
    [.476,square?.328:.179,square?.351:.197,-.044],
    [.503,.062,.069,-.048],
  ]
  const at:Surface=(a,y,lift=0)=>{
    let i=1
    while(i<profile.length-1&&profile[i][0]<y)i++
    const [h,x,z,dx]=profile[i-1], [top,X,Z,offset]=profile[i]
    const t=(y-h)/(top-h),u=Math.cos(a),v=Math.sin(a)
    const flute=pumpkin?.08*Math.cos(a*10)*Math.max(0,1-3.9*y*y):0
    const block=square?.48*u*u*v*v:0
    const r=1+block+flute
    return [dx+(offset-dx)*t+u*((x+(X-x)*t)*r+lift),y,v*((z+(Z-z)*t)*r+lift)]
  }
  const n=pumpkin?(hero?60:20):(hero?40:16)
  const rows=profile.filter((_,i)=>hero||i!==1&&i!==7&&i!==9).map(([y])=>circle(n,a=>at(a,y)))
  rings(b,paint,rows,rows.map(row=>.92+row[0][1]*.57))
  b.face(ink,...rows[0])
  b.face(paint,...rows[rows.length-1])
  return at
}

// A raised bezel surrounds a recessed face. Use a triangle fan from the
// center so wide lenses wrap around the skull instead of cutting through it.
function inset(b:Batch,edge:string,fill:string,center:Pt,outer:Pt[],inner?:Pt[]){
  if(inner)b.loft(edge,outer,inner,true)
  const rim=inner??outer
  const mid=b.vertex(center,fill)
  const ids=rim.map(p=>b.vertex(p,fill))
  for(let i=0;i<ids.length;i++)b.idx.push(mid,ids[i],ids[(i+1)%ids.length])
}

function eyes(b:Batch,s:DriverStudioConfig,hero:boolean,at:Surface){
  const {visor,mask,visorGlow:glow,helmetColor:paint,suitTrim:trim}=s
  const skull=mask==='cracked-skull'||visor==='hollow-skull-sockets'
  const goggle=visor==='goggles'
  const tint=visor==='classic-tint'
  const slit=visor==='glowing-slits'||visor==='vampire-red'
  const light=visor==='vampire-red'?red:visor==='ecto-void'?'#25edfe':glow
  const dark='#05071b'
  for(const k of sides){
    // Drop the inside corners of the upper lids. The crescent below each
    // brow stays visible from the oblique Studio camera.
    const lens=(w:number,h:number,r:number,y=0,a=.458,n=hero?20:8)=>
      circle(n,t=>{
        const u=Math.cos(t),v=Math.sin(t)
        const slant=goggle?0:u*w*(skull?.103:.169)
        const lid=v>0&&!skull&&!goggle?.74:1
        return at(k*(a+u*w),.014+y+slant+v*h*lid,r)
      })
    const center=(r:number,y=0,a=.458)=>at(a*k,.014+y,r)
    const width=goggle?.313:skull?.363:.374,h=goggle?.161:skull?.161:.129
    const rim=lens(width,h,.076)
    if(hero){
      const bevel=lens(width+.056,h+.027,.036)
      b.loft(goggle?steel:mask==='hockey-mask'?paint:carbon,bevel,rim,true)
      b.loft(goggle?ink:carbon,rim,lens(width-.022,h-.012,.055),true)
    }
    // A raised dark base also masks the transition to the cheek pieces.
    inset(b,ink,dark,center(.064),hero?lens(width-.022,h-.012,.055):rim)
    if(visor==='cyclops-laser')continue
    if(visor==='pumpkin-triangles'){
      const corners=[at(.155*k,-.06,.092),at(.76*k,-.025,.092),at(.575*k,.157,.102)]
      inset(b,ink,light,center(.106),corners)
      if(hero)b.face(ice,center(.111,.074,.565),center(.111,-.029,.365),center(.111,-.024,.465))
    }else if(visor==='x-scarred-eyes'){
      for(const j of sides){
        b.face(light,center(.091,-.085,.458-.16*j),center(.097,.004,.384),center(.091,.108,.458+.19*j),center(.097,.004,.532))
      }
      if(hero)b.face(ice,center(.103,-.03),center(.103,0,.398),center(.103,.03),center(.103,0,.518))
    }else{
      const hollow=visor==='hollow-skull-sockets'
      const w=goggle?.235:hollow?.105:slit?.286:.265
      const height=goggle?.12:hollow?.058:slit?.064:.092
      const pupil=tint||goggle||visor==='slit-cat-pupils'
      const a=goggle?.458:.427
      const iris=lens(w,height,.084,0,a)
      inset(b,carbon,tint?'#386797':light,center(.104,0,a),iris)
      if(hero&&goggle)b.loft(trim,lens(.26,.131,.075),iris,true)
      if(hero&&tint)b.loft(glow,lens(.28,.099,.081,0,a),iris,true)
      if(pupil){
        const cat=visor==='slit-cat-pupils'
        inset(b,dark,dark,center(.116,0,a),lens(cat?.039:.106,cat?.084:.069,.108,0,a,8))
      }else if(!hollow){
        inset(b,ice,ice,center(.115,0,a),lens(slit?.155:.174,.024,.109,0,a,8))
      }
      if(hero){
        // Offset the catchlights to the same side on both eyes.
        const x=a-k*(pupil?.083:.134),y=pupil?.043:.023
        b.face(ice,...lens(.033,.017,.121,y,x,7))
        if(!hollow)b.face(ice,...lens(.016,.009,.114,-.019,a+k*.098,5))
      }
    }
    if(visor==='stitched-visor')for(let i=0;i<4;i++){
      const a=.746+i*.126
      b.rod(steel,at(k*a,-.078,.08),at(k*(a+.074),.062,.08),.016,4)
    }
  }
}

export function makeHelmet(b:Batch,config:DriverStudioConfig|number,hero:boolean):void{
  const s=typeof config==='number'?driverStudio(config):config
  const {mask,visor,suitTrim:trim,helmetColor:shell,visorGlow:light}=s
  const hockey=mask==='hockey-mask',skull=mask==='cracked-skull'
  const pumpkin=mask==='jack-o-lantern',vamp=mask==='vampire-cowl',demon=mask==='demon-shell'
  const reaper=mask==='reaper-hood',cyber=mask==='cyber-slasher',clown=mask==='drive-in-clown'
  const cage=mask==='welded-cage',straw=mask==='scarecrow-burlap',wrap=mask==='mummy-wrap'
  const at=helmetShell(b,s,hero)
  function band(c:string,a:number,end:number,low:number,high:number,r:number,n:number,skew=0){
    const line=(y:number)=>Array.from({length:n+1},(_,i)=>at(a+(end-a)*i/n,y+skew*(i/n-.5),r))
    b.loft(c,line(low),line(high))
  }
  function stud(c:string,a:number,y:number,r:number,w:number,h=w*.54){
    const ring=(scale:number,d:number)=>circle(hero?10:5,t=>at(a+w*scale*Math.cos(t),y+h*scale*Math.sin(t),d))
    inset(b,c===ink?carbon:ink,c,at(a,y,r+.012),ring(1,r),hero?ring(.74,r+.009):undefined)
  }
  // Rear tension strap with a locking buckle and rolled lower seal.
  const n=hero?26:9
  band(ink,1.36,4.923,-.118,.108,.024,n)
  band(trim,1.36,4.923,-.066,.066,.034,n)
  band(ink,-Math.PI,Math.PI,-.413,-.369,.022,hero?40:16)
  if(hero){
    band(steel,2.9,3.383,-.088,.088,.045,6)
    band(carbon,2.947,3.336,-.061,.061,.051,6)
    for(let i=-1;i<=1;i++)band(trim,3.11+i*.106,3.17+i*.106,-.037,.037,.057,2,.034)
  }
  if(wrap||straw){
    for(let i=0;i<6;i++){
      const y=-.348+.126*i
      band(i%2?shell:wrap?'#cfb783':'#986339',-1.61,1.61,y,y+.127,.022,n,i%2?.079:-.079)
      if(hero)band(wrap?'#997859':'#533420',-1.61,1.61,y,y+.012,.031,n,i%2?.079:-.079)
    }
  }
  if(reaper){
    b.spike(shell,[-.181,.165,0],[-.57,.552,0],.424,10)
    band(ink,-1.011,1.011,-.316,.248,.034,n)
  }
  if(pumpkin){
    b.rod('#52722e',[0,.41,0],[-.066,.642,.076],.085)
    b.spike('#93f230',[-.066,.632,.076],[-.351,.592,-.019],.096)
  }
  if(mask==='stitched-monster'){
    band(ink,-Math.PI,Math.PI,.325,.438,.026,hero?32:12)
    for(let i=-3;i<=3;i++){
      const a=.26*i
      b.face(ink,at(a-.16,.337,.038),at(a+.068,.255+i%2*.046,.035),at(a+.134,.337,.038))
    }
  }
  if(clown)b.orb(red,.637,-.112,0,.122,.109,.12,hero?16:6)
  if(mask==='plague-mask'){
    const beak=(x:number,y:number,h:number,w:number)=>circle(8,a=>[x,y+h*Math.cos(a),w*Math.sin(a)])
    rings(b,shell,[beak(.47,-.175,.179,.222),beak(.698,-.167,.116,.135),beak(.844,-.249,.074,.066),beak(.89,-.38,.009,.009)],[.6,1,.82,.27])
    for(const k of sides)for(let i=0;i<3;i++)
      b.orb(ink,.629+.054*i,-.156-i*.019,(.16-.023*i)*k,.016,.018,.016,6)
  }
  if(!(hockey||skull||pumpkin||reaper||clown||wrap||straw)){
    band(ink,-1.53,1.53,-.152,.203,.026,n)
    const pane=()=>band(cyber?'#11aec1':vamp?'#684784':'#233254',-1.41,1.41,-.119,.168,.038,n)
    if(cyber&&hero)b.translucent(.62,pane)
    else pane()
    band(light,-1.37,1.37,.157,.174,.045,n)
    if(cyber&&hero)for(let i=-1;i<=1;i++)band('#75fffa',-1.28,1.28,-.087+i*.055,-.08+i*.055,.047,n)
  }
  for(const k of sides){
    const p=(a:number,y:number,r=.032)=>at(a*k,y,r)
    // Layered communications pods share a pivot with the side strap.
    const hub=(c:string,start:number,end:number,r:number)=>
      b.rod(c,[0,-.024,start*k],[0,-.024,end*k],r,hero?16:6)
    hub(ink,.478,.567,.155)
    hub(trim,.565,.595,.119)
    if(hero){
      hub(carbon,.593,.614,.089)
      b.rod(steel,[0,-.024,.614*k],[0,-.024,.629*k],.052)
      hub(ink,.628,.632,.023)
    }
    if(hockey){
      // Swept guard around each cheek, with a shadow line on its lower edge.
      const high=[p(.306,-.148,.012),p(.67,-.093,.027),p(1.187,.015,.044),p(1.35,.043,.018)]
      const ridge=[p(.338,-.203,.021),p(.697,-.159,.073),p(1.148,-.094,.063),p(1.36,-.046,.026)]
      const low=[p(.38,-.234,.013),p(.737,-.26,.015),p(1.136,-.18,.018),p(1.337,-.121,.012)]
      b.loft(shell,high,ridge)
      b.loft(shell,ridge,low)
      b.loft(trim,
        [p(.39,-.192,.05),p(.697,-.129,.085),p(.977,-.08,.085),p(1.263,-.029,.065)],
        [p(.39,-.197,.051),p(.697,-.183,.081),p(.977,-.129,.084),p(1.202,-.104,.065)])
      b.face(carbon,p(.533,-.223,.059),p(.932,-.17,.078),p(.769,-.23,.059))
      // A central keel separates the sockets and flares over the respirator.
      const bridge=[p(0,.195,.034),p(0,.012,.091),p(0,-.105,.131),p(0,-.165,.039)]
      const seam=[p(.148,.165,.012),p(.081,-.013,.034),p(.191,-.125,.031),p(.157,-.156,.017)]
      b.loft(shell,bridge,seam)
      b.face(ink,p(.034,-.148,.067),p(.072,-.112,.102),p(.176,-.141,.044))
      for(const [a,y] of [[.102,-.216],[.305,-.246],[.112,-.311],[.68,.257],[.921,.178]])
        stud(ink,k*a,y,.021,.081,.041)
      if(hero){
        stud(ink,k*.339,-.333,.022,.061,.029)
        stud(ink,k*.855,.302,.021,.061,.031)
        stud(steel,k*1.167,.115,.029,.073)
        stud(steel,k*.994,-.232,.025,.073)
        band(ink,k*1.06,k*1.58,.017,.083,.025,6)
        band(trim,k*1.06,k*1.58,.039,.065,.032,6)
      }
      // Split lightning flashes meet at a diamond crest above the bridge.
      b.face(trim,p(.057,.197,.054),p(.274,.328,.051),p(.268,.265,.054),p(.486,.296,.048),p(.184,.187,.051))
      b.face(ink,p(0,.228,.061),p(.101,.282,.056),p(0,.369,.061))
      const path=(off:number)=>[.102,.156,.265,.357,.424,.476,.503].map(y=>at(Math.PI+k*(.402+off),y,.022))
      b.loft(trim,path(-.112),path(.112))
      if(hero)b.loft(carbon,path(.155),path(.201))
      band(steel,Math.PI+k*.495,Math.PI+k*.58,-.096,.091,.043,2)
    }
    if(skull||reaper){
      b.face(ink,p(.022,-.083,.048),p(.167,-.192,.051),p(.033,-.178,.064))
      band(ink,0,k*.742,-.332,-.212,.041,7,.036)
      for(let i=0;i<4;i++){
        const a=.016+i*.18,y=-.346+.014*i
        band(reaper?steel:shell,k*a,k*(a+.138),y,y+.119,.067,2,.014)
      }
      if(reaper){
        b.spike(shell,[.081,.121,.348*k],[-.246,-.475,.496*k],.23)
        const fold=[p(0,.26,.045),p(.648,.239,.075),p(.963,.153,.094),p(.994,-.132,.081),p(.706,-.348,.056)]
        b.loft(shell,fold,[p(0,.402),p(.86,.339),p(1.25,.208),p(1.337,-.145),p(1.15,-.403)])
        if(hero)for(let i=1;i<fold.length;i++)b.rod(trim,fold[i-1],fold[i],.021)
      }
    }
    if(vamp||demon){
      if(demon){
        const bend:Pt=[.136,.423,.524*k]
        b.rod(shell,[.108,.247,.375*k],bend,.122)
        b.spike(trim,bend,[.301,.655,.472*k],.128)
        b.spike(ice,p(.623,-.288,.055),p(.47,-.094,.155),.077)
        band(ink,0,.57*k,-.305,-.208,.043,5,.035)
        for(let j=0;j<3;j++)b.spike(trim,p(.184*j+.077,-.192,.069),p(.184*j+.08,-.299,.083),.043,4)
      }else{
        b.spike(ice,p(.421,-.163,.07),p(.302,-.411,.123),.073)
        b.spike(shell,[0,.262,.33*k],[-.189,.542,.539*k],.143)
      }
      b.face(shell,p(0,.043,.075),p(.624,.284,.047),p(0,.346,.024))
      b.loft(trim,[p(.436,-.138,.069),p(.875,-.046,.077),p(1.192,.039,.064)],
        [p(.456,-.151,.069),p(.811,-.248,.062),p(1.183,.023,.064)])
    }
    if(mask==='retro-open-face'){
      for(let i=0;i<3;i++)b.orb(ice,-.268,.047+i*.094,k*.47,.264-i*.018,.047,.065,hero?10:5)
      b.spike(red,[-.356,-.162,k*.217],[-1.016,-.176+.076*k,k*.338],.087,4)
      band(trim,0,k*1.247,-.349,-.288,.029,8,.039)
    }
    if(clown){
      for(let i=0;i<3;i++)b.orb(trim,-.182,.023+i*.145,.487*k,.205,.167,.148,hero?12:6)
      b.face(trim,p(.211,.101,.078),p(.517,.387,.07),p(.724,.138,.079))
    }
    if(pumpkin||clown||straw||cage||cyber){
      band(clown?red:ink,0,k*.93,-.323,-.177,.048,hero?12:6,.107)
      for(let i=0;i<5;i++){
        const a=.037+i*.176,y=-.342+i*.021
        if(straw||cage){
          b.rod(cage?steel:'#eab66e',p(a,y-.02,.063),p(a+.063,y+.174,.067),cage?.026:.013,5)
          if(cage)b.spike(ice,p(a,y+.131,.086),p(a+.067,y+.014,.095),.046,4)
        }else if(pumpkin){
          b.face(light,p(a,y+.109,.071),p(a+.175,y+.13,.071),p(a+.066,y,.079))
        }else band(clown?ice:light,k*a,k*(a+(clown?.153:.081)),y,y+.084,.067,1,.023)
      }
    }
  }
  eyes(b,s,hero,at)
  if(visor==='cyclops-laser'){
    band(carbon,-1.23,1.23,-.087,.094,.109,n)
    band(light,-1.19,1.19,-.042,.049,.123,n)
    if(hero)band(ice,-1.14,1.14,-.007,.014,.13,n)
  }
  if(skull||visor==='cracked-neon'){
    const path=[[.473,.431],[.286,.327],[.529,.286],[.369,.183],[.445,.099]]
    for(let i=1;i<path.length;i++){
      const point=(j:number)=>at(path[j][0],path[j][1],.054)
      b.rod(visor==='cracked-neon'?light:ink,point(i-1),point(i),.014,4)
    }
  }
  headgear(b,s,hero)
}

export function makeDriver(b:Batch,config:DriverStudioConfig|number,hero:boolean,wheel=true):void{
  const s=typeof config==='number'?driverStudio(config):config
  const {suit,gloves,suitColor:paint,suitTrim:trim,visorGlow:light}=s
  const armor=suit==='rusted-armor'||suit==='welded-pit-boss-vest'
  const jacket=suit==='leather-slasher-jacket'||suit==='ghoul-hoodie'
  const bone=gloves==='skeleton-bone-gloves',spikes=gloves==='spiked-leather'
  const sleeve=suit==='mummy-bandages'?ice:suit==='haunted-letterman'?trim:paint
  const metal=armor?(suit==='rusted-armor'?'#cb5934':steel):jacket?ink:trim
  const strap=suit==='neon-racing-harness'?light:trim
  const n=hero?12:6
  b.orb(carbon,-.62,1.018,0,.154,.389,.486,n,.14)
  b.orb(paint,-.213,1.043,0,.324,.378,.444,n)
  b.orb(suit==='ghoul-hoodie'?trim:ink,-.237,1.257,0,.303,.103,.369,n)
  if(suit==='tuxedo-blazer')b.plate(ice,.096,1.132,0,.042,.174,.143)
  if(hero){
    b.rod(trim,[-.237,1.209,0],[-.237,1.244,0],.347,20)
    b.plate(steel,.114,1.057,0,.031,.091,.133,.014)
    b.plate(ink,.131,1.057,0,.009,.052,.084)
  }
  for(const k of sides){
    // Webbing runs up over the shoulders and back down to the center latch.
    const belt=(w:number):Pt[]=>[[-.495,1.169,k*(.25+w)],[-.28,1.329,k*(.216+w)],
      [-.094,1.318,k*(.201+w)],[.064,1.225,k*(.143+w)],[.123,1.049,k*(.061+w)]]
    b.loft(strap,belt(-.05),belt(.05))
    if(hero)b.loft(ink,belt(.016),belt(.028).map(([x,y,z])=>[x+.006,y+.006,z]))
    b.orb(metal,-.181,1.147,k*.418,.187,.174,.171,n)
    if(suit==='tattered-vampire-cape'){
      const hem=(w:number):Pt[]=>[[-.163,1.211,(.399+w)*k],[-.693,1.34,(.574+w)*k],[-1.223,1.063,(.489+w)*k]]
      b.loft(red,hem(0),hem(-.233))
      b.loft(trim,hem(.035),hem(0))
    }
    if(armor)b.plate(metal,-.17,1.22,.427*k,.318,.122,.31,.049)
    if(hero){
      b.rod(ink,[-.17,1.159,.554*k],[-.17,1.159,.598*k],.094,12)
      b.rod(strap,[-.17,1.159,.599*k],[-.17,1.159,.609*k],.071,10)
      b.face(ice,[-.21,1.148,.611*k],[-.137,1.203,.611*k],[-.161,1.151,.611*k],[-.207,1.12,.611*k])
    }
    // Cross sections turn with the elbow and taper into a ribbed gauntlet.
    const arm=(x:number,y:number,z:number,r:number,bend=0)=>circle(n,t=>
      [x+Math.sin(t)*r*bend,y+r*Math.cos(t),k*(z+Math.sin(t)*r)])
    const upper=arm(-.186,1.136,.418,.137),elbow=arm(.105,1.027,.438,.123,.35)
    const wrist=arm(.31,1.116,.288,.084,.72)
    rings(b,sleeve,[upper,arm(-.05,1.083,.432,.145),elbow],[.67,1.18,.7])
    rings(b,jacket?ink:paint,[elbow,arm(.171,1.049,.405,.126,.61),wrist],[.7,1.19,.8])
    if(['striped-jumpsuit','ribcage-skeleton-suit','mummy-bandages'].includes(suit)){
      for(let j=0;j<(hero?4:2);j++){
        const x=-.141+j*(hero?.063:.132),y=1.116-.024*j*(hero?1:2)
        rings(b,suit==='ribcage-skeleton-suit'?ice:trim,[arm(x,y,.432,.148),arm(x+.034,y-.012,.432,.148)])
      }
    }
    if(hero){
      rings(b,metal,[arm(.202,1.064,.377,.126,.71),arm(.27,1.095,.329,.115,.72)])
      rings(b,ice,[arm(.22,1.073,.365,.128,.71),arm(.235,1.08,.354,.126,.71)])
      b.orb(carbon,.105,1.017,.526*k,.102,.099,.064,9)
    }
    const suede=spikes||bone?carbon:trim
    b.orb(suede,.356,1.159,k*.247,.116,.12,.103,n)
    if(hero){
      b.orb(bone?ice:suede,.31,1.198,.171*k,.056,.076,.049,9,.49)
      for(let j=0;j<4;j++){
        const y=1.087+j*.046,z=k*(.252-.006*j-.003*j*j)
        b.orb(bone?ice:spikes?ink:metal,.436,y,z,.055,.028,.081,8,0,-.11*j*k)
        b.orb(carbon,.386,y,z+k*.079,.046,.024,.025,7)
        if(spikes)b.spike(steel,[.383,y,z+k*.078],[.385,y+.025,z+k*.166],.027)
      }
    }
  }
  if(wheel)makeSteeringWheel(b,s,hero)
}

export function makeSteeringWheel(b:Batch,s:DriverStudioConfig,hero:boolean){
  for(const k of sides)b.rod(steel,[.379,1.078,0],[.379,1.117,.214*k],.022,5)
  const n=hero?12:6
  const {gloves,suitTrim:trim,visorGlow:light}=s
  // Continuous curved rim with a center marker and optional wrap segments.
  const links=gloves==='chain-link-wheel',tape=gloves==='tape-wrapped-short-track'
  const rim=gloves==='neon-grip-tape'?light:gloves==='wooden-classic-wheel'?'#da7e39':links?steel:ink
  const segments=hero?24:10
  const section=(i:number,r:number)=>circle(hero?7:4,t=>{
    const a=(i-.5)*2*Math.PI/segments,d=.252+r*Math.cos(t)
    return [.379+r*Math.sin(t),1.078+d*Math.cos(a),d*Math.sin(a)]
  })
  for(let i=0;i<segments;i++){
    const r=links&&i%2?.047:.031
    const end=links&&i%2?[section(i+1,.031)]:[]
    const start=links&&i%2?[section(i,.031)]:[]
    rings(b,tape&&i%2?ice:i===0?trim:rim,[...start,section(i,r),section(i+1,r),...end])
  }
  const chrome=gloves==='chrome-skull-wheel'
  b.rod(chrome?steel:carbon,[.336,1.078,0],[.412,1.078,0],chrome?.093:.069,n)
  if(hero&&chrome){
    for(const k of sides)b.orb(ink,.411,1.097,k*.036,.012,.025,.021,7)
    b.plate(steel,.402,1.003,0,.054,.07,.083)
  }
}
