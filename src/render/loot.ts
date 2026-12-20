import * as THREE from 'three'
import type { World } from '../sim/world.ts'
import { PATCHES } from '../data/patches.ts'

// Atlas slots 0–5 are patches. The rest are gates, dropped parts, hazards and rival markers.
const labels=[...PATCHES.map(p=>p.tag),'?','?','III','+','$','OIL','!','▲','KO','★','!']
const tones=[...PATCHES.map(p=>p.color),'#26ffe6','#ff3641','#ff1a44','#ffe19b','#ffc028','#ff1946','#ff7218','#b3ff52','#ff1442','#ffd542','#f46aff']
const symbols=['➤','✹','≋','ϟ','+','★']
function atlas(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=512
 const g=c.getContext('2d')!
 for(let i=0;i<labels.length;i++){
   const col=tones[i]
   g.save()
   g.translate(i%8*128+64,Math.floor(i/8)*128+64)
   g.shadowColor=col;g.shadowBlur=14;g.lineJoin='round'
   g.beginPath()
   if(i===14||i===15){
     g.moveTo(-44,-41);g.lineTo(44,-41);g.lineTo(33,14);g.lineTo(0,48);g.lineTo(-33,14)
   }else if(i===12)g.arc(0,0,40,0,Math.PI*2)
   else {
     g.moveTo(-42,-38);g.lineTo(0,-48);g.lineTo(42,-38);g.lineTo(42,22);g.lineTo(0,46);g.lineTo(-42,22)
   }
   g.closePath()
   g.lineWidth=9;g.strokeStyle=col;g.fillStyle='#0b0825';g.fill();g.stroke()
   g.shadowBlur=0
   g.lineWidth=2;g.strokeStyle='#fff4dd';g.stroke()
   g.fillStyle=col;g.textAlign='center';g.font='900 46px sans-serif'
   if(i<6)g.fillText(symbols[i],0,-1)
   g.font='900 '+(i<6?28:labels[i].length>1?36:68)+'px sans-serif'
   if(i===14){
     g.fillStyle='#fff';g.beginPath();g.arc(0,-9,24,0,Math.PI*2);g.fill();g.fillRect(-12,3,24,17)
     g.fillStyle='#160920'
     for(const x of [-10,10]){g.beginPath();g.arc(x,-8,7,0,Math.PI*2);g.fill()}
   }else g.fillText(labels[i],0,i<6?26:i===15?12:20)
   g.restore()
 }
 const map=new THREE.CanvasTexture(c)
 map.colorSpace=THREE.SRGBColorSpace
 return map
}

export function createLoot(scene:THREE.Scene){
 const max=240
 const geometry=new THREE.BufferGeometry()
 const pos=new THREE.BufferAttribute(new Float32Array(max*12),3).setUsage(THREE.DynamicDrawUsage)
 const uv=new THREE.BufferAttribute(new Float32Array(max*8),2).setUsage(THREE.DynamicDrawUsage)
 const idx=[]
 for(let i=0;i<max*4;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
 geometry.setIndex(idx)
 geometry.setAttribute('position',pos);geometry.setAttribute('uv',uv)
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:atlas(),side:THREE.DoubleSide,depthWrite:false,transparent:true}))
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3
 scene.add(mesh)
 const v=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3()
 let n=0
 function draw(i:number,x:number,y:number,z:number,size:number){
   if(n>=max*4)return
   for(let j=0;j<4;j++){
     const a=j===0||j===3?0:1,b=j>=2?1:0
     v.set(x,y,z).addScaledVector(right,(a-.5)*size).addScaledVector(up,(b-.5)*size)
     pos.setXYZ(n,v.x,v.y,v.z)
     uv.setXY(n++, (i%8+.005+a*.99)/8,1-(Math.floor(i/8)+.995-b*.99)/4)
   }
 }
 const fr={pos:[0,0,0],up:[0,0,0],right:[0,0,0],tangent:[0,0,0],curvature:0,bank:0} as import('../track/track.ts').TrackFrame
 return {
   clear(){mesh.visible=false},
   update(w:World,groups:THREE.Group[],camera:THREE.Camera,level:number){
     const m=w.mc,p=w.cars[m.player],t=w.track
     n=0
     right.set(1,0,0).applyQuaternion(camera.quaternion)
     up.set(0,1,0).applyQuaternion(camera.quaternion)
     for(const item of m.pickups){
       const d=t.wrap(item.s-p.s+11)-11
       if(d>(level>=2?160:240)||item.lap!==undefined&&item.lap>p.lap)continue
       const k=item.kind
       const i=k==='gate'?item.risk?7:6:k==='patch'?item.index:k==='crypt'?8:k==='part'?9:k==='scrap'?10:k==='oil'?11:k==='bomb'?12:13
       const size=i===6||i===7?3.9:i===11||i===13?2.6:i===8?2.7:1.8
       const bounce=item.vs!==undefined&&item.age<.4?Math.sin(Math.PI*item.age/.4)*1.8:0
       const h=(i===11||i===13?.54:size*.57)+Math.sin(w.time*5+i)*.115+bounce
       t.frameInto(fr,item.s,item.x)
       draw(i,fr.pos[0],fr.pos[1]+h,fr.pos[2],size*(i===8?1+.15*Math.sin(w.time*7):1))
     }
     for(const c of w.cars){
       if(c===p||!groups[c.id].visible)continue
       const j=p.mc.nemesis===c.id?14:c.mc.boss||m.bounty===c.id?15:c.incoming?16:-1
       if(j<0)continue
       const {x,y,z}=groups[c.id].position
       draw(j,x,y+2.97,z,1.28+.17*Math.sin(w.time*8))
     }
     mesh.visible=n>0
     if(n){pos.needsUpdate=uv.needsUpdate=true;geometry.setDrawRange(0,n*1.5)}
   },
 }
}
