import { makeRng } from '../core/rng.ts'
import { STOPS } from '../meta/grounds.ts'

export const W=4096,H=700
type C=CanvasRenderingContext2D
function paper(width:number){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=H
  return canvas.getContext('2d')!
}
function brush(c:C){
  function rect(color:string,x:number,y:number,w:number,h:number){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function line(color:string,w:number,...p:number[]){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function poly(color:string,...p:number[]){
    c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.closePath();c.fill()
  }
  function oval(color:string,x:number,y:number,w:number,h=w){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  function glow(tint:string,x:number,y:number,r:number){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,tint+'bf');g.addColorStop(.35,tint+'45');g.addColorStop(1,tint+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function pine(x:number,y:number,h:number,color:string){
    rect(color,x-.017*h,y-h*.45,.034*h,h*.45)
    for(let i=0;i<5;i++){
      const w=h*(.067+.031*i),b=y+h*(i*.119-.36)
      poly(color,x,b-h*(.35+i*.034),x-w,b,x-w*.27,b-6,x-w*.72,b+8,x,b-3,x+w,b+4)
    }
  }
  return {rect,poly,oval,line,glow,pine}
}
export function dusk(){
  const c=paper(1920),{line,oval,glow,pine,poly}=brush(c),rng=makeRng(75696)
  const g=c.createLinearGradient(0,0,0,565)
  for(const [y,color] of [[0,'#100e33'],[.32,'#453785'],[.56,'#9e509e'],[.76,'#fc857e'],[1,'#263461']] as const)g.addColorStop(y,color)
  c.fillStyle=g;c.fillRect(0,0,c.canvas.width,H)
  for(let i=0;i<465;i++){
    const x=rng()*1920,y=rng()*360
    oval('#fff2e2aa',x,y,rng()*1.5)
    if(i%17===0){glow('#fc9dff',x,y,13);line('#fff',1,x,y-5,x,y+5);line('#fff',1,x-3,y,x+3,y)}
  }
  const mx=1370
  glow('#fc8dbe',mx,189,291);glow('#ffc38d',mx,189,146)
  oval('#ffbf91',mx,190,94);oval('#ffefc0',mx,186,91)
  for(let i=0;i<18;i++)oval('#ffbe802e',mx-62+rng()*118,137+rng()*98,5+rng()*15)
  for(let i=0;i<114;i++)oval(i%2?'#ffa69d29':'#352d7029',rng()*1920,135+rng()*236,25+rng()*170,rng()*6)
  for(let i=0;i<10;i++){
    const x=1240+rng()*270,y=120+rng()*140,r=5+rng()*10
    poly('#221536',x-r,y-r*.55,x-.3*r,y-r*.46,x,y,x+r*.4,y-r*.49,x+r,y-r*.6,x+r*.52,y,x+r*.18,y,x,y+r*.31,x-r*.4,y-r*.14)
  }
  for(let j=0;j<3;j++){
    const color=['#76457b','#4f3971','#302658'][j]
    for(let x=-70;x<2140;x+=60){
      const y=240+55*j+68*rng()+32*Math.sin(x*.015+j)
      poly(color,x-256,486,x-125,y+72,x-95,y+68,x,y,x+250,510)
    }
    for(let x=0;x<1970;x+=11+rng()*21)pine(x,443+j*32,45+rng()*105,color)
  }
  return c.canvas
}

// A panoramic set painted once, behind the driver's articulated model.
export function village(level:number){
  const c=paper(W),{rect,line,poly,oval,pine,glow}=brush(c),rng=makeRng(92251)
  const ink='#100e23',plum='#352347',stone='#695575',aqua='#5afbea',gold='#ffd277'
  c.lineJoin='round'
  const glowLamp=(x:number,y:number,color:string)=>{
    line(ink,6,x,y,x,y-95,x+11,y-106,x+22,y-95)
    rect(ink,x+11,y-93,22,32);rect(color,x+15,y-88,14,22)
    glow(color,x+22,y-78,65);oval('#ffca7326',x+16,y,39,9)
  }
  for(let x=0;x<W+25;x+=16+rng()*44){
    const high=Math.abs(Math.sin(x*.008))**3
    pine(x,456,88+high*184+rng()*72,'#1c183b')
  }
  rect('#18152e',0,416,W,150)
  for(let x=0;x<W;x+=19){
    const y=382+Math.sin(x*.02)*8
    line(ink,4,x,y,x,444);poly(ink,x,y-11,x+5,y+4,x-5,y+4)
    line(ink,5,x,y+10,x+21,y+10)
  }
  const road=c.createLinearGradient(0,395,0,700)
  road.addColorStop(0,'#211c3e');road.addColorStop(.26,'#403056');road.addColorStop(.53,'#554269');road.addColorStop(1,'#120f28')
  c.fillStyle=road;c.fillRect(0,424,W,300)
  for(let i=0;i<13000;i++){
    const x=rng()*W,y=432+rng()*254
    oval(i%5?'#170f272c':'#ebace438',x,y,1+rng()*10,rng()*1.5)
  }
  for(let i=0;i<155;i++){
    const x=i*27,y=508+Math.sin(x*.013)*29
    for(let j=0;j<3;j++){
      const xx=x+rng()*20,yy=y+rng()*64-32,w=12+rng()*22
      oval('#1b112f88',xx,yy+4,w,7);oval('#766087',xx,yy,w,6)
      line('#c494b688',1.5,xx-w*.55,yy-2,xx+w*.45,yy-3)
    }
  }
  function windowLight(x:number,y:number,w:number,h:number,tint:string){
    rect(ink,x-4,y-4,w+8,h+8);rect(tint,x,y,w,h)
    rect('#ffffff77',x,y+h*.55,w,h*.45)
    line(plum,3,x+w/2,y,x+w/2,y+h);line(plum,3,x,y+h*.42,x+w,y+h*.42)
    rect(stone,x-5,y+h+3,w+10,4);glow(tint,x+w/2,y+h/2,1.3*w)
  }
  function tower(x:number,y:number,w:number,h:number,roof:number,tint:string,face=plum){
    const x0=x-w/2,x1=x+w/2,base=y-h
    rect(ink,x0-5,base,w+10,h+5);rect(face,x0,base,w,h)
    for(let i=0;i<h;i+=10)line('#120a225e',2,x0,base+i,x1,base+i)
    rect('#0e0b21aa',x0,base,w*.19,h);rect(stone,x1-6,base,5,h)
    poly(ink,x0-16,base+13,x-8,base-roof-22,x1+16,base+13)
    poly('#62416b',x-8,base-roof-15,x1+8,base+4,x+8,base+4)
    poly('#271a43',x-8,base-roof-15,x+7,base+4,x0-7,base+4)
    line('#d77db2',4,x-8,base-roof-17,x1+13,base+8)
    for(let j=1;j<7;j++)rect('#25143d99',x-w*.5*j/7-4,base-roof+roof*j/7,w*j/7,4)
    rect(ink,x0-13,base+6,w+26,8);rect('#97627c',x0-11,base+5,w+22,2)
    for(let k=0;k<Math.floor((h-20)/66);k++)windowLight(x-12,base+28+k*66,24,32,tint)
  }
  function sign(x:number,y:number,text:string,tint:string,w:number){
    rect(ink,x-w/2-4,y-23,w+8,50);rect(tint,x-w/2,y-19,w,42);rect(plum,x-w/2+3,y-16,w-6,36)
    c.textAlign='center';c.font='900 italic 23px Arial';c.fillStyle=tint
    c.shadowBlur=8;c.shadowColor=tint;c.fillText(text,x,y+10,w-18);c.shadowBlur=0
  }
  const inn=708
  // The lodge and its neighboring hot-rod workshop.
  tower(inn-89,438,78,152,77,gold);tower(inn+89,438,86,177,86,gold)
  tower(inn,437,118,198,74,gold,'#67334e')
  tower(inn-49,444,70,97,50,'#ff7d67');tower(inn+49,444,70,97,50,'#ff7d67')
  rect('#100d22',inn-120,368,240,70)
  for(let i=-3;i<=3;i++)windowLight(inn+i*33-11,384,22,33,gold)
  rect(ink,inn-24,366,48,71);rect('#d55c48',inn-18,371,36,64)
  for(let j=0;j<3;j++)rect(j%2?plum:stone,inn-26-j*6,435+j*5,52+j*12,5)
  sign(inn,331,'NIGHT INN','#ff9868',168)
  for(let i=0;i<24;i++){const x=inn-158+i*13;oval('#ffedaa',x,355+13*Math.sin(i*.40),2.6);glow('#ff8135',x,355+13*Math.sin(i*.4),11)}
  rect(ink,118,296,305,145);rect('#313157',125,308,291,125)
  for(let j=0;j<3;j++){
    const x=138+j*93
    rect(ink,x,335,81,98)
    for(let i=0;i<9;i++)rect('#4c4269',x+4,339+10*i,73,8)
    rect(j<level?aqua:stone,x,329,80,5)
    if(j<level)glow(aqua,x+40,337,52)
  }
  sign(275,288,'GARAGE  0'+level,aqua,208)
  for(let i=0;i<level;i++){oval(gold,236+i*20,311,4);glow(gold,236+i*20,311,14)}
  // A working well, junk piles, chapel, and wrought iron cemetery.
  for(const x of [1030,1158])line(ink,13,x,425,x,291)
  line('#8a5588',13,1010,309,1094,252,1178,309)
  poly(ink,999,318,1094,251,1189,318)
  line(gold,2,1094,313,1094,391)
  oval(stone,1094,409,83,28);rect('#342945',1011,397,166,37);oval(ink,1094,397,83,20);oval(aqua,1094,397,71,14);glow(aqua,1094,387,111)
  for(let j=0;j<50;j++){
    const x=1330+245*rng(),y=430-rng()*(126-Math.abs(x-1460)*.7)
    oval(ink,x,y,29);oval(stone,x,y,17);oval(plum,x,y,10)
  }
  sign(1454,338,'SALVAGE','#ff9560',172)
  tower(1840,440,142,170,102,'#9effed')
  tower(1765,437,53,111,71,'#ff9e73');tower(1915,437,53,111,71,'#ff9e73')
  oval(ink,1840,311,37);oval('#b2fbff',1840,311,31);line(ink,4,1840,287,1840,311,1858,314)
  for(let i=0;i<16;i++){
    const x=2020+i*23,y=370+rng()*60
    rect(ink,x-19,y,38,445-y);oval(ink,x,y,19,20);line(stone,4,x,y-7,x,y+23);line(stone,4,x-10,y+4,x+10,y+4)
  }
  tower(2190,438,98,91,37,'#92ffb5');sign(2190,365,'R I P','#91ffcf',93)
  const wheel=2570
  line(ink,14,wheel-91,440,wheel,286,wheel+91,440)
  for(let i=0;i<32;i++){
    const theta=i*Math.PI/16,xx=Math.cos(theta),yy=Math.sin(theta)
    line(i%2?'#41215c':'#ff7496',4,wheel,282,wheel+xx*126,282+yy*126)
    oval('#ffe390',wheel+xx*117,282+yy*117,4)
    if(!(i%2))windowLight(wheel+xx*130-12,282+yy*130,24,17,i%4?aqua:gold)
  }
  oval('#fff',wheel,282,20);glow('#ff4b9e',wheel,282,76)
  tower(2960,436,155,134,65,gold,'#693547')
  for(const t of [.4,1.97,3.54,5.11]){
    c.save();c.translate(2960,295);c.rotate(t);rect(ink,-3,0,8,124);rect('#b35762',4,38,26,86);c.restore()
  }
  oval(gold,2960,295,16);glow('#ff9a65',2960,295,92)
  for(let i=-2;i<=2;i++){
    const h=140-34*Math.abs(i),x=3320+54*i
    poly(ink,x-25,436,x-16,432-h,x+15,413-h,x+22,436)
    line('#a1fbff',4,x-9,461-h,x,481-h,x+9,461-h,x-9,461-h);glow('#58eaff',x,466-h,35)
  }
  tower(3750,441,166,142,61,'#f694ff')
  for(let j=-1;j<=1;j++){
    const x=3750+j*97,y=177+Math.abs(j)*46
    line(ink,11,x,y,x,404);line('#81e7ff',2,x,y,x,315)
    for(let i=0;i<4;i++)oval(ink,x,y+i*13,21,7)
    oval('#eeefff',x,y,11);glow('#8daaff',x,y,75)
  }
  for(let j=0;j<STOPS.length;j++){
    const stop=STOPS[j]
    const x=stop.x+161
    pine(x,436,170+60*rng(),ink);pine(x+60,441,158,'#17162f')
    glowLamp(x-34,450,j%2?gold:aqua)
    for(let n=0;n<3;n++){
      const xx=x+27*n,yy=437+12*rng()
      oval('#5e243b',xx,yy,21,17);oval('#d34a37',xx,yy,14,17)
      poly(gold,xx-11,yy-4,xx-3,yy+2,xx-12,yy+2,xx+12,yy+2,xx+4,yy+2,xx+11,yy-4)
      glow('#ff8421',xx,yy,25)
    }
  }
  for(let i=0;i<2400;i++){
    const x=rng()*W,y=609+rng()*64+25*Math.sin(x*.02),h=6+rng()*44
    poly(i%4?'#110e26':'#281532',x-4,y+15,x+5,y-h,x+9,y+20)
  }
  return c.canvas
}
