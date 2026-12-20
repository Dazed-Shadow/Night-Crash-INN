import type { CarLook } from '../sim/types.ts'
import { carNumber, defaultStudio, sponsorTag } from '../data/studio.ts'
import type { StudioLoadout } from '../data/studio.ts'

export type CarStudioConfig=CarLook & {studio?:StudioLoadout;chassisId?:string;driverId?:string}
export function carStudio(look:CarStudioConfig):StudioLoadout{
  const base=defaultStudio()
  const cfg:StudioLoadout={...base,primary:look.primary,secondary:look.secondary,number:String(look.number),sponsor:look.sponsor,...look.studio}
  for(const key of ['primary','secondary','accent','helmetColor','suitColor','suitTrim','visorGlow'] as const){
    if(!/^#[a-f0-9]{6}$/i.test(cfg[key]))cfg[key]=base[key]
  }
  cfg.number=carNumber(cfg.number)
  cfg.sponsor=sponsorTag(cfg.sponsor)
  return cfg
}

const dark='#090919',white='#fffdf0'
// Clipped corners and large counters stay readable even on the small bumper atlas.
const digits=[
  '12 0 54 0 66 12 66 88 54 100 12 100 0 88 0 12|23 20 43 20 43 80 23 80',
  '0 20 25 0 51 0 51 80 65 80 65 100 3 100 3 80 26 80 26 26 0 42',
  '0 12 12 0 54 0 66 12 66 47 23 74 23 80 66 80 66 100 0 100 0 63 43 36 43 20 23 20 23 32 0 32',
  '0 0 54 0 66 12 66 39 55 49 66 59 66 88 54 100 0 100 0 80 42 80 42 60 12 60 12 39 42 39 42 20 0 20',
  '0 0 23 0 23 55 43 55 43 0 66 0 66 100 43 100 43 75 0 75',
  '0 0 66 0 66 20 23 20 23 37 54 37 66 49 66 88 54 100 0 100 0 80 43 80 43 57 0 57',
  '12 0 60 0 60 20 23 20 23 37 54 37 66 49 66 88 54 100 12 100 0 88 0 12|23 57 43 57 43 80 23 80',
  '0 0 66 0 66 20 32 100 6 100 42 20 0 20',
  '12 0 54 0 66 12 66 39 55 49 66 59 66 88 54 100 12 100 0 88 0 59 11 49 0 39 0 12|23 19 43 19 43 40 23 40|23 59 43 59 43 81 23 81',
  '12 0 54 0 66 12 66 88 54 100 4 100 4 80 43 80 43 63 12 63 0 51 0 12|23 20 43 20 43 43 23 43',
].map(glyph=>glyph.split('|').map(path=>path.split(' ').map(Number)))

function numberMark(g:CanvasRenderingContext2D,s:StudioLoadout,x:number,y:number,h:number){
  g.save()
  g.translate(x,y)
  g.scale(h/100,h/100)
  const neon=s.font==='neon-italic',serif=s.font==='gothic-serif'
  g.transform(1,0,serif?0:neon?-.32:-.21,1,0,0)
  g.lineJoin='round'
  g.beginPath()
  for(let i=0;i<2;i++){
    for(const path of digits[Number(s.number[i])]){
      const left=-71+i*76
      g.moveTo(left+path[0],path[1]-50)
      for(let j=2;j<path.length;j+=2)g.lineTo(left+path[j],path[j+1]-50)
      g.closePath()
    }
  }
  const stroke=(c:string,width:number)=>{g.strokeStyle=c;g.lineWidth=width;g.stroke()}
  if(serif){
    g.font='bold 143px Georgia,serif'
    g.strokeStyle=dark;g.lineWidth=14
    g.strokeText(s.number,0,2,152)
    g.fillStyle=white;g.fillText(s.number,0,2,152)
  }else{
    g.translate(-3,3)
    stroke(dark,15)
    g.translate(3,-3)
    stroke(s.accent,11)
    stroke(dark,8)
    if(neon)stroke(s.secondary,4)
    g.fillStyle=neon?dark:white
    g.fill('evenodd')
    if(neon)stroke('#4dffff',2)
    if(s.font==='slasher-drip'){
      for(const j of [-58,-24,21,51]){
        g.fillStyle='#ff0035';g.fillRect(j,38,5,15+Math.abs(j%10))
        g.fillStyle=dark;g.fillRect(j-9,-19,2,27)
      }
    }
  }
  g.restore()
}

// Entire design is deterministic. The same painted layer can be clipped to any atlas tile.
function motif(g:CanvasRenderingContext2D,s:StudioLoadout){
  const c=s.secondary,t=s.accent
  let seed=313
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function polygon(fill:string,...v:number[]){
    g.fillStyle=fill;g.beginPath();g.moveTo(v[0],v[1])
    for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1])
    g.closePath();g.fill()
  }
  function dot(fill:string,x:number,y:number,r:number){
    g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  function line(color:string,w:number,...v:number[]){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(v[0],v[1])
    for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1])
    g.stroke()
  }
  switch(s.pattern){
    case 'hellfire-flames':
      for(let i=0;i<7;i++)for(const inset of [0,1]){
        const y=i*38
        g.fillStyle=inset?t:c;g.beginPath();g.moveTo(540,y)
        g.bezierCurveTo(405,y+65,340,y-41,inset?260:rand()*210,y+33)
        g.bezierCurveTo(343,y+2,430,y+111-inset*44,540,y+19);g.fill()
      }break
    case 'blood-splatter':
      for(let i=0;i<105;i++){
        const x=rand()*512,y=rand()*235
        dot(i%5?'#9c001d':t,x,y,2+rand()**4*28)
        if(i%6===0)line('#9c001d',4,x,y,x-30,y+rand()*104)
      }break
    case 'checkered-skulls':
      for(let y=0;y<5;y++)for(let x=0;x<10;x++)if((x+y)%2){
        g.fillStyle=dark;g.fillRect(x*52,y*52,52,52)
        dot(t,x*52+26,y*52+22,16);g.fillRect(x*52+16,y*52+29,20,12)
        for(const d of [20,32])dot(dark,x*52+d,y*52+23,5)
      }break
    case 'cobweb-lace':
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,point=(r:number,angle:number)=>[256+Math.cos(angle)*r,117+Math.sin(angle)*r]
        line(t,3,256,117,...point(330,a))
        for(let r=55;r<320;r+=38)line(c,3,...point(r,a),...point(r-9,a+.175),...point(r,a+.349))
      }break
    case 'hazard-stripes':
      for(let i=0;i<12;i++)polygon(i%2?dark:c,i*72,0,i*72+66,0,i*72-78,256,i*72-144,256)
      break
    case 'ecto-drip':
      g.fillStyle=c;g.fillRect(0,0,512,45)
      for(let i=0;i<16;i++){
        const y=35+rand()*158
        line(c,30,i*32,30,i*32,y);dot(c,i*32,y,15);dot(t,i*32-5,y,4)
      }break
    case 'gothic-pinstripe':
      for(const k of [-1,1])for(const h of [0,13,29]){
        line(h?t:c,h?3:9,256+k*252,h+180,256+k*207,h+36,256,h+110)
        polygon(c,256+k*206,h+48,256+k*186,h+75,256+k*205,h,256+k*221,h+72)
      }break
    case 'lightning-cracks':
      for(let i=0;i<8;i++){
        const x=i*70
        for(const w of [14,4])line(w===14?c:t,w,x,0,x-66,98,x-16,84,x-101,238)
      }break
    case 'claw-rip':
      for(let i=0;i<5;i++){
        const x=i*100
        polygon(dark,x-97,247,x,49,x+85,0,x+28,103)
        polygon(t,x-52,175,x+56,27,x+21,107)
      }break
    case 'bone-ribs':
      for(let i=0;i<6;i++)for(const k of [-1,1]){
        const y=i*46
        line(t,18,256,y+27,256+k*179,y,256+k*221,y+17)
        dot(c,256+k*221,y+17,13)
      }break
    case 'zombie-camo':
      for(let i=0;i<74;i++){
        const x=rand()*530,y=rand()*250
        polygon([dark,t,c][i%3],x-60,y,x+9,y-23,x+54,y,x,y+46)
      }break
    case 'drive-in-marquee':
      polygon(dark,0,5,512,5,477,226,36,226)
      for(let i=0;i<17;i++)for(const y of [14,211])dot(i%2?t:c,18+i*30,y,7)
      for(let i=0;i<6;i++)for(const x of [48,464])dot(i%2?c:t,x,i*28+37,8)
      break
    case 'two-tone-vintage':
      g.fillStyle=c;g.fillRect(0,81,512,175);line(t,10,0,67,512,67)
      break
    case 'ghost-fade':{
      const grad=g.createLinearGradient(0,0,420,200)
      grad.addColorStop(0,t);grad.addColorStop(.45,c);grad.addColorStop(1,'transparent')
      g.fillStyle=grad;g.fillRect(0,0,512,256)
      break
    }
    case 'starburst':
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12
        polygon(i%2?c:t,256,122,256+320*Math.cos(a),122+320*Math.sin(a),256+320*Math.cos(a+.12),122+320*Math.sin(a+.12))
      }break
    default:
      polygon(dark,136,0,389,0,280,214,26,214)
      polygon(c,96,0,148,0,39,214,-13,214)
      polygon(c,396,0,459,0,350,214,287,214)
      polygon(t,467,0,483,0,374,214,358,214)
      polygon(t,116,0,125,0,16,214,7,214)
  }
}

// Door, hood/deck and grille occupy disjoint rectangles in one texture.
export function drawLivery(look:CarStudioConfig,size=256,damage=0):HTMLCanvasElement{
  const s=carStudio(look)
  const c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d')!
  g.scale(size/512,size/512)
  g.textAlign='center';g.textBaseline='middle'
  const tag=(x:number,y:number,h:number,w:number)=>{
    g.fillStyle=white
    g.font='italic 1000 '+h+'px "Arial Black",Impact,system-ui,sans-serif'
    g.fillText(sponsorTag(s.sponsor.toUpperCase()),x,y,w)
  }
  g.save()
  g.beginPath();g.rect(1,2,510,252);g.clip()
  motif(g,s)
  g.fillStyle=dark;g.fillRect(0,194,512,65)
  g.fillStyle=s.secondary;g.fillRect(0,250,512,6)
  for(let i=0;i<4;i++){
    g.fillStyle=[s.accent,'#ff3049','#ffad00','#26ffe6'][i]
    g.fillRect(5,5+i*21,43,16)
    g.fillStyle=dark;g.fillRect(12,10+i*21,25,5)
  }
  for(const x of [5,459])for(let k=0;k<3;k++){
    g.fillStyle=k===0?s.secondary:s.primary;g.fillRect(x+k*17,213,12,21)
  }
  // Pit Road scuffs sit behind the number and fade with repairs.
  if(damage>0){
    for(let j=0;j<Math.ceil(6*damage);j++){
      const x=j%2?53+j*4:447-j*5,y=117+59*Math.sin(2.3*j)
      const ash=g.createRadialGradient(x,y,0,x,y,56+damage*22)
      ash.addColorStop(0,'#0f0611f5');ash.addColorStop(.55,'#250f1f8a');ash.addColorStop(1,'#22112200')
      g.fillStyle=ash;g.fillRect(x-80,y-80,160,160)
      g.fillStyle='#fff0ba95'
      for(let i=0;i<4;i++){
        g.beginPath();g.moveTo(x-40+i*6,y+9*i);g.lineTo(x+54-i*4,y+2*i)
        g.lineTo(x-35+i*6,y+9*i+2);g.fill()
      }
    }
  }
  numberMark(g,s,252,99,156)
  tag(255,222,52,377)
  g.restore()
  if(s.pattern!=='classic-diagonal'){
    g.save();g.beginPath();g.rect(2,258,251,251);g.clip()
    g.translate(0,256);g.scale(.5,1);g.globalAlpha=.84;motif(g,s);g.restore()
  }
  numberMark(g,s,128,359,131)
  if(s.sponsor){g.fillStyle=dark;g.fillRect(4,446,248,57);tag(128,475,45,228)}
  g.fillStyle=dark;g.fillRect(258,321,253,127)
  tag(385,383,61,234)
  return c
}
