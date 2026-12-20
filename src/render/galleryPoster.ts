import type { GaragePreset } from '../core/storage.ts'
import { DRIVERS } from '../data/drivers.ts'
import { CHASSIS } from '../data/chassis.ts'

export const films = [
  { name:'Chrome', filter:'none', color:'#34ffe4' },
  { name:'Rush', filter:'saturate(1.6) contrast(1.12) sepia(.22)', color:'#ff9546' },
  { name:'Noir', filter:'grayscale(1) contrast(1.25)', color:'#ff3154' },
  { name:'Arcade', filter:'hue-rotate(40deg) saturate(1.44)', color:'#f9ff61' },
]
export const editions = ['Pit pass','Sleeve','Clean'] as const
export const sizes = [[2160,1440],[1800,1800]] as const

// Keep the artwork on its own transparent layer. The live view and download
// share those exact pixels, including tight type fitting for player names.
export function posterArt(canvas:HTMLCanvasElement,car:GaragePreset,owner:string,film:number,edition:number,square:boolean){
  const [w,h]=sizes[Number(square)]
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')!
  const ink='#0a081c',paper='#fff8e4',accent=films[film].color
  if(edition===2)return
  const driver=DRIVERS.find(d=>d.id===car.driverId)?.name??''
  const chassis=CHASSIS.find(c=>c.id===car.chassisId)?.name??''
  const text=(s:string,x:number,y:number,size:number,color:string,max:number,slant=false,end=false)=>{
    g.fillStyle=color;g.textAlign=end?'right':'left'
    g.font=slant?'italic 800 '+size+'px Tomorrow, sans-serif':'800 '+size+'px "Barlow Condensed", sans-serif'
    g.fillText(s.toUpperCase(),x,y,max)
  }
  const block=(x:number,y:number,w:number,h:number,c:string)=>{
    g.fillStyle=c;g.fillRect(x,y,w,h)
  }
  const check=(x:number,y:number,cols:number,n:number,c:string)=>{
    for(let i=0;i<cols;i++)for(let j=0;j<3;j++)if((i+j)%2===0)block(x+i*n,y+j*n,n,n,c)
  }
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#08041cdf');shade.addColorStop(.24,'#08041c00')
  shade.addColorStop(.69,'#08041c00');shade.addColorStop(1,'#08041cf2')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  if(film===3)for(let y=0;y<h;y+=7)block(0,y,w,2,'#10082944')
  if(edition===0){
    block(0,0,w,16,accent)
    check(78,74,4,25,accent)
    text('Night Crash Inn',198,147,92,paper,w*.61,true)
    text('#'+car.studio.number,w-76,164,139,accent,360,true,true)
    text(car.name,67,h-147,138,paper,w*.72,true)
    block(80,h-109,w-160,4,accent)
    text(driver+'    /    '+chassis,78,h-46,49,accent,w*.49)
    text(owner||car.studio.sponsor||'Night shift',w-75,h-46,49,paper,w*.39,true,true)
    g.save();g.translate(w-309,h-263);g.transform(1,0,-.22,1,0,0)
    for(let i=0;i<6;i++)block(i*42,0,31,114,i===5?paper:accent)
    g.restore()
  }else{
    g.strokeStyle=paper;g.lineWidth=88;g.strokeRect(0,0,w,h)
    block(0,h-214,w,214,paper)
    block(42,43,w-84,132,ink)
    text('NCI   /   NIGHT CRASH INN',82,132,71,accent,w*.56,true)
    check(w-347,71,11,25,paper)
    text('#'+car.studio.number+'   '+car.name,72,h-105,103,ink,w*.71,true)
    text([owner,driver,chassis].filter(Boolean).join('    •    '),81,h-39,51,ink,w*.71)
    for(let x=w-329;x<w-79;x+=9)block(x,h-168,3+Math.floor(2+2*Math.sin(x)),91,ink)
    text('NCI    –    '+car.studio.number,w-79,h-33,37,ink,245,true,true)
  }
}

export function composePoster(render:HTMLCanvasElement,art:HTMLCanvasElement,film:number){
  const out=document.createElement('canvas')
  const w=out.width=art.width,h=out.height=art.height
  const g=out.getContext('2d')!
  g.filter=films[film].filter
  g.drawImage(render,0,0,w,h)
  g.filter='none'
  g.drawImage(art,0,0)
  return out
}
