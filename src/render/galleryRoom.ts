import * as T from 'three'
import { Batch, ink, carbon } from './coachwork.ts'

export const locations = ['Night shift', 'Sunset strip', 'Ghost lake'] as const
export const rigs = [
  { name:'Neon', key:'#ffe6d6', left:'#23eaff', right:'#ff2468', floor:'#231635' },
  { name:'Ember', key:'#fff0cc', left:'#ffad34', right:'#ff2240', floor:'#321322' },
  { name:'Polar', key:'#d3f3ff', left:'#82ffff', right:'#5849ff', floor:'#101e37' },
  { name:'Lime', key:'#fff6dc', left:'#99ff33', right:'#ae51ff', floor:'#132033' },
]

function artwork(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d')!)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

function glow(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
  g.save();g.translate(x,y);g.scale(w,h)
  const ramp=g.createRadialGradient(0,0,0,0,0,1)
  ramp.addColorStop(0,color);ramp.addColorStop(1,color.slice(0,7)+'00')
  g.fillStyle=ramp;g.fillRect(-1,-1,2,2);g.restore()
}

type Rig = typeof rigs[number]
function scenery(scene:number,rig:Rig){
  return artwork(2048,1024,g=>{
    const {left,right}=rig
    let seed=581
    const rnd=()=> (seed=seed*16807%2147483647)/2147483647
    const sky=g.createLinearGradient(0,0,0,960)
    const colors=[['#060518','#271546','#472254','#0a0718'],['#1a0c38','#6e2370','#ff7047','#ffcb69'],['#04041a','#171c51','#2d6799','#58e3de']][scene]
    colors.forEach((c,i)=>sky.addColorStop(i/3,c))
    g.fillStyle=sky;g.fillRect(0,0,2048,1024)
    if(scene===0){
      for(let i=0;i<1024;i+=21){
        g.fillStyle='#07051799';g.fillRect(0,i,2048,5)
        g.fillStyle='#ffffff13';g.fillRect(0,i+5,2048,2)
      }
      for(const x of [87,480,1568,1961]){
        g.fillStyle='#110d22';g.fillRect(x-38,0,76,1024)
        g.fillStyle='#3f3458';g.fillRect(x-32,0,5,1024)
        const neon=x<1024?left:right
        glow(g,x,686,233,564,neon+'94')
        g.shadowColor=neon;g.shadowBlur=32;g.fillStyle=neon
        g.fillRect(x-6,398,12,483);g.fillStyle='#fff';g.fillRect(x-2,400,4,475)
        g.shadowBlur=0
      }
      // Painted service shutter with an illuminated motel sign and racing flags.
      glow(g,1024,598,567,292,right+'56')
      g.textAlign='center';g.font='italic 900 68px Impact, sans-serif'
      g.lineWidth=4;g.strokeStyle=right;g.shadowColor=right;g.shadowBlur=27
      g.strokeText('NIGHT CRASH INN',1024,646,712)
      g.fillStyle='#fff1ea';g.fillText('NIGHT CRASH INN',1024,646,712)
      g.shadowColor=left;g.fillStyle=left
      for(const x of [570,1396])for(const y of [616,628])g.fillRect(x,y,82,4)
      g.shadowBlur=0
      for(let i=0;i<64;i++)for(let j=0;j<3;j++){
        g.fillStyle=(i+j)%2?'#080818':'#b0b4ea69'
        g.fillRect(i*32,798+j*32,32,32)
      }
    }else{
      for(let i=0;i<950;i++){
        g.fillStyle=rnd()>.3?'#ffffffbc':'#ffe1ae'
        const d=1+rnd()**5*3;g.fillRect(rnd()*2048,rnd()*823,d,d)
      }
      const x=scene===1?1450:594
      glow(g,x,612,442,442,scene===1?'#ff814e':'#80ffffbb')
      g.save();g.beginPath();g.arc(x,612,163,0,Math.PI*2);g.clip()
      g.fillStyle=scene===1?'#fff7aa':'#d4ffff'
      if(scene===1)for(let i=0;i<16;i++)g.fillRect(x-170,447+i*21,340,21-Math.max(0,i-6))
      else{
        g.fillRect(x-170,442,340,340)
        for(let i=0;i<90;i++){
          g.fillStyle='#328bac22';g.beginPath();g.arc(x+rnd()*340-170,440+rnd()*345,rnd()**3*35,0,7);g.fill()
        }
      }
      g.restore()
      for(let j=0;j<3;j++)for(let i=0;i<135;i++){
        const x=rnd()*2048,h=rnd()**2*222+60,y=809+j*87+55*Math.sin(x*.007+j)
        g.fillStyle=(scene===1?['#702155','#351036','#110b26']:['#215588','#11264b','#060d29'])[j]
        if(scene===1){
          g.fillRect(x,y-h*.6,70,400)
          g.fillStyle='#ffb140a8'
          for(let k=0;k<12;k++)if(rnd()<.32)g.fillRect(x+k%4*14,y-h*.6+11+Math.floor(k/4)*17,6,8)
        }else{
          g.fillRect(x-37,y,74,300)
          for(let k=0;k<4;k++){
            const r=(k+1)*h*.066,b=y-h*.6+k*h*.22
            g.beginPath();g.moveTo(x,b-h*.39);g.lineTo(x-r,b);g.lineTo(x+r,b);g.fill()
          }
        }
      }
    }
    for(let i=0;i<20000;i++){
      g.fillStyle=i%2?'#00000025':'#ffffff0e';g.fillRect(rnd()*2048,rnd()*1024,rnd()*7,2)
    }
  })
}

function turntable({floor,left,right}:Rig){
  return artwork(1536,1536,g=>{
    g.fillStyle=floor;g.fillRect(0,0,1536,1536)
    for(let i=0;i<1536;i+=96){
      g.fillStyle='#08091b';g.fillRect(0,i,1536,2);g.fillRect(i,0,2,1536)
      g.fillStyle='#ffffff12';g.fillRect(0,i+2,1536,1)
    }
    glow(g,768,754,575,544,'#877ba751')
    for(const s of [-1,1]){
      const color=s<0?left:right
      glow(g,768+300*s,642,213,660,color+'77')
      glow(g,768+312*s,707,33,450,color+'77')
    }
    g.translate(768,768)
    function arc(r:number,c:string,w:number,a=0,b=Math.PI*2){
      g.beginPath();g.arc(0,0,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()
    }
    arc(319,'#0a0b1e',34);arc(300,'#f5ffff50',2);arc(340,'#f5ffff50',2)
    for(let i=0;i<120;i++){
      const a=Math.PI*i/60
      arc(318,i%5?'#adb3ce57':'#ffffff',i%5?6:12,a,a+.01)
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,c=[right,right,left,left,left,left,right,right][i]
      g.shadowBlur=14;g.shadowColor=c;arc(332,c,4,a,a+.7);g.shadowBlur=0
    }
    for(let i=0;i<4;i++){
      g.rotate(Math.PI/2)
      g.fillStyle='#080b1d99';g.fillRect(-102,356,204,20)
      for(let j=-8;j<=8;j++){
        g.fillStyle='#f2b98488';g.beginPath();g.moveTo(12*j-6,357)
        g.lineTo(12*j,357);g.lineTo(12*j+8,375);g.lineTo(12*j+2,375);g.fill()
      }
    }
  })
}

// All garage furniture shares one lit batch plus one unlit batch of light tubes.
export function galleryRoom(scene:number,rig:Rig){
  const group=new T.Group()
  const backdrop=new T.Mesh(new T.PlaneGeometry(19,8),
    new T.MeshBasicMaterial({map:scenery(scene,rig)}))
  backdrop.position.set(0,3.6,-8)
  // The translucent floor sits above a mirrored copy of the actual car.
  const floor=new T.Mesh(new T.PlaneGeometry(16,16),
    new T.MeshBasicMaterial({map:turntable(rig),transparent:true,opacity:.86,depthWrite:false}))
  floor.rotation.x=-Math.PI/2;floor.renderOrder=-1
  group.add(floor,backdrop)
  const steel=new Batch(),lamps=new Batch()
  for(const s of [-1,1]){
    const color=s<0?rig.left:rig.right,x=s*4.95
    steel.plate(ink,x,3,-4.3,.47,6.1,.53)
    steel.plate('#3c3451',x,3,-4,.33,6.1,.13)
    steel.plate(ink,x,3,-3.91,.23,5.9,.08)
    lamps.plate(color,x,2.85,-3.86,.083,5.1,.04)
    for(let j=0;j<7;j++)steel.plate(carbon,x,j*.83,-4.2,.6,.12,.74)
    steel.rod(carbon,[x,3,-4.29],[x-s*2,5.64,-4.29],.15)
    lamps.rod(color,[x-s*.13,3,-4.07],[x-s*2,5.5,-4.07],.05)
    steel.plate(ink,s*3.82,.66,-4.68,1.76,1.36,.81,.08)
    for(let i=0;i<6;i++){
      steel.plate(s<0?'#105477':'#8c1438',s*3.82,.16+i*.196,-4.25,1.63,.169,.07)
      steel.plate('#7d8ba1',s*3.82,.21+i*.196,-4.2,1.16,.025,.045)
    }
    lamps.plate(color,s*3.82,1.33,-4.24,1.72,.039,.053)
    for(let j=0;j<3;j++){
      const y=j*.34
      steel.rod('#15142c',[s*5.85,y,-3.28],[s*5.85,y+.319,-3.28],.64,24)
      for(let k=0;k<3;k++)steel.rod(ink,[s*5.85,y+k*.091+.04,-3.28],[s*5.85,y+k*.091+.079,-3.28],.653,24)
    }
    for(const z of [-4,-6]){
      steel.plate(ink,0,5.62,z,16,.35,.45)
      lamps.plate(color,s*2.6,5.4,z,4.92,.07,.22)
    }
    for(let j=0;j<6;j++){
      const z=-6+j*2
      lamps.plate(color,s*3.96,.012,z,.069,.018,1.74)
      lamps.plate(color,s*(.61+j*1.16),.28,-6.5,1.08,.066,.052)
    }
  }
  group.add(new T.Mesh(steel.geometry(),new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})),
    new T.Mesh(lamps.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  const key=new T.DirectionalLight(rig.key,2.12)
  key.position.set(4,7,4)
  const fill=new T.DirectionalLight(rig.left,1.7)
  fill.position.set(-5,1,1)
  const edge=new T.DirectionalLight(rig.right,3.5)
  edge.position.set(2,1.9,-4)
  group.add(key,fill,edge,new T.HemisphereLight('#fff8ff','#d9baff',1.15))
  return { group, dispose(){
    group.removeFromParent()
    for(const mesh of group.children)if(mesh instanceof T.Mesh){
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
      mesh.material.dispose()
    }
  }}
}
