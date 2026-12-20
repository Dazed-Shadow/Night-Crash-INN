import * as THREE from 'three'

// Screen-printed drive-in backdrop. Painted once and shared by the hub and setup.
function landscape(){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1152
 const g=canvas.getContext('2d')!
 g.scale(2,2)
 let seed=6034
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const fill=(c:string|CanvasGradient)=>g.fillStyle=c
 function poly(c:string,...xy:number[]){
   fill(c);g.beginPath();g.moveTo(xy[0],xy[1])
   for(let i=2;i<xy.length;i+=2) g.lineTo(xy[i],xy[i+1])
   g.fill()
 }
 function grad(y:number,h:number,colors:string[]){
   const f=g.createLinearGradient(0,y,0,y+h)
   colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
   fill(f);g.fillRect(0,y,1024,h)
 }
 function circle(x:number,y:number,r:number){
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
 }
 const night='#0c0920'
 grad(0,336,['#08091d','#261444','#512075','#b4427b','#ff6851'])
 for(let i=0;i<950;i++){
   fill(rnd()>.6?'#fdf2c9':'#cbbafd')
   circle(rnd()*1024,rnd()*292,.1+rnd()**4*1.15)
 }
 g.save()
 g.translate(486,178)
 const glow=g.createRadialGradient(0,0,60,0,0,192)
 glow.addColorStop(0,'#ff8056cb');glow.addColorStop(1,'#f9317600')
 fill(glow);circle(0,0,193)
 const moon=g.createLinearGradient(0,-82,0,92)
 moon.addColorStop(0,'#fffacd');moon.addColorStop(.52,'#ffb460');moon.addColorStop(1,'#ff415e')
 fill(moon);circle(0,0,81)
 g.clip()
 for(let i=0;i<180;i++){
   fill('#f77b4319');circle(rnd()*160-80,rnd()*160-80,rnd()**3*16)
 }
 g.restore()
 for(let i=0;i<65;i++){
   const x=rnd()*1024,y=rnd()*190+104,w=30+rnd()*170
   poly(i%4?'#240d4040':'#ff99a233',x,y,x+w*.38,y-4,x+w*.68,y-4,x+w,y,x+w*.25,y+1)
 }
 // Sharp silhouettes against the moon.
 function bat(x:number,y:number,s:number,a:number){
   g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);fill(night)
   g.fill(new Path2D('M-19 -7 Q-10 -6 -3 -1 L-2 -4 L0 -2 L2 -4 L3 -1 Q9 -6 19 -7 Q12 -4 14 1 Q7 -2 7 4 Q2 0 0 7 Q-2 0 -7 4 Q-7 -2 -14 1 Q-12 -4 -19 -7'))
   g.restore()
 }
 bat(451,146,.67,.18);bat(477,127,.38,-.4);bat(512,153,.54,-.24);bat(472,188,1,-.4)
 bat(391,95,.53,-.4);bat(376,116,.35,-.3);bat(599,112,1,.4)
 for(let j=0;j<3;j++){
   for(let i=0;i<135;i++){
     const x=rnd()*1024,y=238+j*35+rnd()*10-30*Math.sin(x/100),s=12+rnd()*60
     const c=['#8d3562','#492056','#27123b'][j]
     for(let l=0;l<4;l++)poly(c,x,y-s+l*s*.23,x-s*(l+1)*.06,y+l*s*.23,x+s*(l+1)*.06,y+l*s*.23)
   }
 }
 function tower(x:number,y:number,w:number){
   const b=night
   poly(b,x,y,x+w,y-2,x+w+7,305,x-5,305)
   poly(b,x-5,y+3,x+4,y-7,x+w*.42,y-w*1.4,x+w*.47,y-w*2.15,x+w*.54,y-w*1.4,x+w-3,y-9,x+w+6,y+4)
   for(let i=0;i<3;i++)for(let j=0;j<4;j++){
     fill(rnd()>.34?'#ff8752':'#662549')
     g.fillRect(x+3+i*(w-6)/3,y+6+j*17,w/8,rnd()*5+4)
   }
 }
 poly(night,377,296,420,271,473,245,493,231,568,224,632,271,740,313,367,315)
 tower(484,222,22);tower(511,199,28);tower(536,225,22);tower(562,208,16)
 for(const x of [442,462,590,603]){
   g.save();g.translate(x,257-Math.cos(x*.024)*8);g.rotate(.65-rnd())
   fill(night);g.fillRect(-2,-20,4,34);g.fillRect(-10,-13,20,4);g.restore()
 }
 // Fence and red hot light rails.
 fill(night);g.fillRect(0,287,1024,50)
 for(let x=-10;x<1040;x+=30){
   g.fillRect(x,266,3,32)
   poly(night,x,267,x+30,288,x+30,291,x,270)
 }
 for(const y of [267,273,280]) g.fillRect(0,y,1024,1.4)
 for(const y of [292,308,311]){
   fill(y===292?'#ff3f63':'#e855a1');g.shadowColor='#ff2857';g.shadowBlur=20;g.fillRect(0,y,1024,2)
 }
 g.shadowBlur=0
 for(let x=-4;x<1030;x+=19)poly('#fc2057',x,297,x+7,297,x+14,305,x+7,305)
 grad(316,260,['#261839','#4b244b','#160f28','#080817'])
 for(let i=0;i<2000;i++){
   fill(i%2?'#fcc9eb11':'#0003')
   g.fillRect(rnd()*1024,316+rnd()*230,1+rnd()*14,rnd()*1.5)
 }
 for(let i=0;i<26;i++){
   const x=rnd()*900, y=312+rnd()*224
   poly(i%3?'#ff345139':'#99b1ff29',x,y,x+133,y-4,x+91,y,x-50,y+3)
 }
 for(let i=0;i<10;i++){
   fill('#00000017');g.fillRect(0,300+i*21,1024,1)
 }
 const vignette=g.createLinearGradient(0,0,920,0)
 vignette.addColorStop(0,'#08051e77');vignette.addColorStop(.48,'#08051e00');vignette.addColorStop(.78,'#0b071de3');vignette.addColorStop(1,'#0b081df7')
 fill(vignette);g.fillRect(0,0,1024,576)
 const tex=new THREE.CanvasTexture(canvas)
 tex.colorSpace=THREE.SRGBColorSpace
 return tex
}
export function driveIn(){
 const stage=new THREE.Scene()
 stage.background=landscape()
 const key=new THREE.DirectionalLight('#ffdac2',2.3)
 key.position.set(3,6,4)
 const rim=new THREE.DirectionalLight('#ff3659',3.2)
 rim.position.set(-2,1,-4)
 const bounce=new THREE.DirectionalLight('#67d9ff',1.5)
 bounce.position.set(-3,1,1)
 stage.add(new THREE.HemisphereLight('#ffe7ff','#cdb3dd',1.35),key,rim,bounce)
 return stage
}
