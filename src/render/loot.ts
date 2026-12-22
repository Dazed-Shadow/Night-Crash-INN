import * as THREE from 'three'
import type { World } from '../sim/world.ts'
import { PATCHES } from '../data/patches.ts'
import { PATCH_LANES, PATCH_ROWS, rowPatch } from '../sim/forms.ts'
import {relicGeometry} from './relics.ts'
import { colors, infinityPath, paintGlyph, pocketSendTime } from './powerArt.ts'

// Atlas slots 0–5 are patches. The rest are gates, dropped parts, hazards and rival markers.
const labels=[...PATCHES.map(p=>p.tag),'?','?','III','+','$','','','','KO','★','!']
const tones=[...PATCHES.map(p=>p.color),'#26ffe6','#ff3641','#ff1a44','#ffe19b','#ffc028',colors.oil,colors.bomb,colors.spikes,'#ff1442','#ffd542',colors.pulse]
const hazards=['oil','bomb','spikes'] as const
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
   if(i===6||i===7){
     g.translate(0,16)
     g.scale(.78,.78)
     g.translate(-48,-16)
     g.lineWidth=6;g.strokeStyle=col;g.stroke(new Path2D(infinityPath))
     g.lineWidth=1.5;g.strokeStyle='white';g.stroke(new Path2D(infinityPath))
     g.font='900 53px sans-serif';g.fillText('?',48,2)
   }else if(i>=11&&i<=13){
     paintGlyph(g,hazards[i-11],64)
   }else if(i===14){
     g.fillStyle='#fff';g.beginPath();g.arc(0,-9,24,0,Math.PI*2);g.fill();g.fillRect(-12,3,24,17)
     g.fillStyle='#160920'
     for(const x of [-10,10]){g.beginPath();g.arc(x,-8,7,0,Math.PI*2);g.fill()}
   }else g.fillText(labels[i],0,i<6?26:i===15?12:20)
   g.restore()
 }
 // Banked road decals occupy cells 17–19. Keep them in the same depth-tested draw.
 for(let j=0;j<3;j++){
   g.save()
   g.translate((1+j)*128+64,320)
   g.strokeStyle=colors[hazards[j]];g.lineWidth=5
   g.shadowColor=g.strokeStyle;g.shadowBlur=8
   g.fillStyle=j===0?'#16091cfa':'#190f2aba'
   g.beginPath()
   for(let n=0;n<64;n++){
     const a=n*Math.PI/32,r=j===0?51+5*Math.sin(a*6)+3*Math.cos(a*9):55
     g.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   g.closePath();g.fill()
   if(j!==0)g.setLineDash([16,8])
   g.stroke()
   if(j===2){
     for(let n=-2;n<=2;n++){
       g.save();g.translate(n*18,0);paintGlyph(g,'spikes',22);g.restore()
     }
   }else{
     g.lineWidth=2;g.strokeStyle='#ffceb8'
     g.beginPath();g.ellipse(0,0,39,34,-.4,.4,2.6);g.stroke()
   }
   g.restore()
 }
 const flare=g.createRadialGradient(576,320,0,576,320,60)
 flare.addColorStop(0,'#fffeda');flare.addColorStop(.24,colors.bomb);flare.addColorStop(1,'#ff470000')
 g.fillStyle=flare;g.fillRect(512,256,128,128)
 const map=new THREE.CanvasTexture(c)
 map.colorSpace=THREE.SRGBColorSpace
 return map
}

// A camera-facing quad spans size * focal / (2 * depth) of the viewport.
// Cap only collectables. Trap size and ground footprints communicate danger.
type Marker='gate'|'row'|'loose'
export function pickupSize(size:number,depth:number,focal:number,kind:Marker){
 const cap=kind==='gate' ? .18 : kind==='row' ? .123 : .098
 return Math.min(size,Math.max(0,depth)*2*cap/focal)
}

export function createLoot(scene:THREE.Scene){
 const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)')
 // Let close traps occupy the banked road. Keep the footprint and distant
 // glyphs in the atlas so lower quality never changes the warning distance.
 const hardware=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.18,side:THREE.DoubleSide})
 function batch(id:'bomb'|'spikes',count:number){
   const model=new THREE.InstancedMesh(relicGeometry(id),hardware,count)
   model.name='Road / '+id
   model.frustumCulled=false
   model.visible=false
   model.count=0
   model.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
   scene.add(model)
   return model
 }
 const pumpkin=batch('bomb',4),teeth=batch('spikes',9)
 const basis=new THREE.Matrix4(),normal=new THREE.Vector3(),scale=new THREE.Vector3()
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
 const across=new THREE.Vector3(),along=new THREE.Vector3(),forward=new THREE.Vector3()
 const eye=new THREE.Vector3()
 let focal=1
 function collectable(i:number,height:number,size:number,kind:Marker){
   const {pos:[x,y,z]}=fr
   const depth=v.set(x,y+height,z).sub(eye).dot(forward)
   if(depth>.1)draw(i,x,y+height,z,pickupSize(size,depth,focal,kind))
 }
 let n=0
 function draw(i:number,x:number,y:number,z:number,size:number,u=right,vAxis=up){
   if(n>=max*4)return
   for(let j=0;j<4;j++){
     const a=j===0||j===3?0:1,b=j>=2?1:0
     v.set(x,y,z).addScaledVector(u,(a-.5)*size).addScaledVector(vAxis,(b-.5)*size)
     pos.setXYZ(n,v.x,v.y,v.z)
     uv.setXY(n++, (i%8+.005+a*.99)/8,1-(Math.floor(i/8)+.995-b*.99)/4)
   }
 }
 const fr={pos:[0,0,0],up:[0,0,0],right:[0,0,0],tangent:[0,0,0],curvature:0,bank:0} as import('../track/track.ts').TrackFrame
 return {
   clear(){mesh.visible=pumpkin.visible=teeth.visible=false},
   update(w:World,groups:THREE.Group[],camera:THREE.Camera,level:number,rearReach=11){
     const m=w.mc,p=w.cars[m.player],t=w.track
     const reduced=prefersReduced.matches||document.body.classList.contains('reduce')
     const clock=reduced?0:w.time
     n=0
     pumpkin.count=teeth.count=0
     right.set(1,0,0).applyQuaternion(camera.quaternion)
     up.set(0,1,0).applyQuaternion(camera.quaternion)
     forward.set(0,0,-1).applyQuaternion(camera.quaternion)
     eye.copy(camera.position)
     focal=camera.projectionMatrix.elements[5]
     for(let row=0;row<PATCH_ROWS.length;row++){
       const s=t.length*PATCH_ROWS[row], d=t.wrap(s-p.s)
       const lap=p.lap+Number(s<p.s)
       if(d>235||lap<0||lap>=t.def.laps||p.mc.form.visits[row]===lap)continue
       for(let lane=0;lane<3;lane++){
         t.frameInto(fr,s,PATCH_LANES[lane])
         const i=rowPatch(row,lane,lap)
         collectable(i,1.67+.11*Math.sin(clock*4+lane),3.05,'row')
       }
     }
     for(const item of m.pickups){
       const d=t.wrap(item.s-p.s+rearReach)-rearReach
       if(d>(level>=2?160:240)||item.lap!==undefined&&item.lap>p.lap)continue
       const k=item.kind
       // Keep the spinning car and the approach to it visible. Dropped loot
       // still moves and can be collected by the rest of the field.
       if(p.mc.aftertouch&&d<14&&(k==='patch'||k==='scrap'||k==='part'))continue
       if(k==='gate'&&(d<=0||p.mc.gateVisits[item.index]===p.lap))continue
       const i=k==='gate'?item.risk?7:6:k==='patch'?item.index:k==='crypt'?8:k==='part'?9:k==='scrap'?10:k==='oil'?11:k==='bomb'?12:13
       const size=i===6||i===7?3.9:i===11||i===13?2.6:i===8?2.7:1.8
       const shell=k==='bomb'&&!!item.vs
       // The local launch starts at the pocket. Compress only the visual
       // overtake arc into the remaining fuse, arriving at the real detonation.
       const transit=shell&&!reduced&&item.owner===p.id?pocketSendTime:0
       if(item.age<transit)continue
       const flight=shell?(item.age-transit)/(item.fuse!-transit):0
       const travel=transit?22*(item.age/item.fuse!-flight):0
       if(i>=11&&!shell){
         t.frameInto(fr,item.s,item.x)
         across.set(...fr.right);along.set(...fr.tangent)
         const diameter=(k==='oil'?4.6:k==='bomb'?7:3.6)*(item.power??1)
         draw(i+6,fr.pos[0],fr.pos[1]+.07,fr.pos[2],diameter,across,along)
       }
       if(shell&&!reduced){
         const count=level>=2?3:7
         for(let j=count;j>=1;j--){
           const age=item.age-j*.075/count
           if(age<transit)continue
           const u=(age-transit)/(item.fuse!-transit)
           const lag=transit?22*(age/item.fuse!-u):0
           t.frameInto(fr,t.wrap(item.s-(item.age-age)*item.vs!-lag),item.x)
           draw(20,fr.pos[0],fr.pos[1]+.13+3.6*Math.sin(Math.PI*u),fr.pos[2],.81-j/count*.54)
         }
       }
       const bounce=reduced?0:shell?3.6*Math.sin(Math.PI*flight):
         k!=='bomb'&&item.vs!==undefined&&item.age<.4?Math.sin(Math.PI*item.age/.4)*1.8:0
       const h=(i===11||i===13?.64:size*.57)+(reduced||shell?0:Math.sin(clock*5+i)*.115)+bounce
       t.frameInto(fr,t.wrap(item.s-travel),item.x)
       if((k==='bomb'||k==='spikes')&&d<(level<=1?42:24)){
         const model=k==='bomb'?pumpkin:teeth
         if(model.count<model.instanceMatrix.count){
           // Local +Z faces the approaching car. Follow the track normal and
           // use the very same arc and fuse delay as the incoming marker.
           across.set(...fr.right)
           normal.set(...fr.up)
           along.set(...fr.tangent).negate()
           const r=k==='bomb'?.87:.8
           basis.makeBasis(across,normal,along).scale(scale.setScalar(r))
           v.set(...fr.pos).addScaledVector(normal,(k==='bomb'?.82:.65)+bounce)
           basis.setPosition(v)
           model.setMatrixAt(model.count++,basis)
           continue
         }
       }
       // Raise distant gates above the line of chips. Come back to the
       // original collection height over the last 40 metres.
       if(k==='gate')collectable(i,h+Math.min(2,d*.05),size,'gate')
       else if(i<=10)collectable(i,h,size*(i===8?1+.15*Math.sin(clock*7):1),'loose')
       else draw(i,fr.pos[0],fr.pos[1]+h,fr.pos[2],size)
     }
     for(const c of w.cars){
       if(c===p||!groups[c.id].visible)continue
       const j=p.mc.nemesis===c.id?14:c.mc.boss||m.bounty===c.id?15:c.incoming?16:-1
       if(j<0)continue
       const {x,y,z}=groups[c.id].position
       draw(j,x,y+2.97,z,1.28+.17*Math.sin(clock*8))
     }
     for(const model of [pumpkin,teeth]){
       model.visible=model.count>0
       if(model.visible)model.instanceMatrix.needsUpdate=true
     }
     mesh.visible=n>0
     if(n){pos.needsUpdate=uv.needsUpdate=true;geometry.setDrawRange(0,n*1.5)}
   },
 }
}
