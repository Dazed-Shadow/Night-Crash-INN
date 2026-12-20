import { drawPortrait } from './portrait.ts'

// The HUD draws the frames directly for instant reactions. Studio can also
// save an animated GIF locally, with a palette sampled from the actual gear.
function palette(pixels: Uint8ClampedArray) {
  const colors = new Uint8Array(256 * 3)
  const bins = new Uint32Array(32768)
  const index = new Int16Array(32768).fill(-1)
  const key = (r:number,g:number,b:number) => (r>>3)<<10 | (g>>3)<<5 | b>>3
  for(let i=0;i<pixels.length;i+=4) bins[key(pixels[i],pixels[i+1],pixels[i+2])]++
  const ranked = Array.from(bins.keys()).filter(i=>bins[i]).sort((a,b)=>bins[b]-bins[a])
  let count=0
  // Reserve a coarse cube for colours that only appear in later frames.
  for(const r of [0,85,170,255])for(const g of [0,85,170,255])for(const b of [0,85,170,255]){
    colors.set([r,g,b],count++*3)
  }
  for(const k of ranked.slice(0,192)){
    index[k]=count
    colors.set([(k>>10)*8+4,((k>>5)&31)*8+4,(k&31)*8+4],count++*3)
  }
  return { colors, lookup(r:number,g:number,b:number) {
    const k=key(r,g,b)
    if(index[k]>=0)return index[k]
    let distance=Infinity
    for(let i=0;i<count*3;i+=3){
      const d=(r-colors[i])**2+(g-colors[i+1])**2+(b-colors[i+2])**2
      if(d<distance){distance=d;index[k]=i/3}
    }
    return index[k]
  }}
}

// GIF89a image data, with 8-bit indices and 9 to 12-bit LZW codes.
function raster(pixels:Uint8Array) {
  const bytes:number[]=[]
  const dict=new Map<number,number>()
  let bits=0, used=0, width=9, next=258
  function emit(code:number) {
    bits|=code<<used
    used+=width
    while(used>=8){bytes.push(bits&255);bits>>>=8;used-=8}
    if(next===1<<width && width<12)width++
  }
  emit(256)
  let prefix=pixels[0]
  for(let i=1;i<pixels.length;i++){
    const key=(prefix<<8)|pixels[i]
    const found=dict.get(key)
    if(found!==undefined){prefix=found;continue}
    emit(prefix)
    if(next<4096)dict.set(key,next++)
    else {emit(256);dict.clear();width=9;next=258}
    prefix=pixels[i]
  }
  emit(prefix);emit(257)
  if(used)bytes.push(bits&255)
  const blocks=[8]
  for(let i=0;i<bytes.length;i+=255){
    const chunk=bytes.slice(i,i+255)
    blocks.push(chunk.length,...chunk)
  }
  blocks.push(0)
  return new Uint8Array(blocks)
}

export function savePortraitGif(studio: Record<string,string>) {
  const size=224
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const frame=(time:number)=>{
    drawPortrait(canvas,studio,time,'idle')
    return ctx.getImageData(0,0,size,size).data
  }
  const {colors,lookup}=palette(frame(0))
  const data:BlobPart[]=['GIF89a',new Uint8Array([size,0,size,0,247,0,0]),colors,
    new Uint8Array([33,255,11]),'NETSCAPE2.0',new Uint8Array([3,1,0,0,0])]
  const pixels=new Uint8Array(size*size)
  for(let t=0;t<24;t++){
    const rgba=frame(t/10)
    for(let i=0;i<pixels.length;i++)pixels[i]=lookup(rgba[i*4],rgba[i*4+1],rgba[i*4+2])
    data.push(new Uint8Array([33,249,4,4,10,0,0,0,44,0,0,0,0,size,0,size,0,0]),raster(pixels))
  }
  data.push(new Uint8Array([59]))
  const url=URL.createObjectURL(new Blob(data,{type:'image/gif'}))
  const a=document.createElement('a')
  a.download='Night-Crash-Inn-'+studio.number+'-'+studio.pose+'.gif'
  a.href=url
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
