// Run after study:daytona. Sample the actual viewer at fixed times, so a
// slower capture machine never changes the choreography or drops a pose.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const path='reports/generation-ii/daytona/Daytona After Dark'
const width=1280,height=720,fps=24
const shots=[
  // camera, seconds, scene time, start and end dolly fractions
  ['Grandstand',3,0,-.05,.13],
  ['Crowd',4,3,-.1,.085],
  ['Inn',3,.2,-.06,.14],
  ['Rooms',6,4.45,-.13,.075],
  ['Reveal',3,3.1,.08,-.04]
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width,height}})
  await p.context().setOffline(true)
  const errors=[],frames=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await p.exposeFunction('sendFrame',(us,key,bytes)=>frames.push({ms:Math.round(us/1000),key,data:Buffer.from(bytes,'base64')}))
  await p.goto(pathToFileURL(path+'.html').href)
  await p.evaluate(async({width,height,fps,shots})=>{
    const canvas=document.querySelector('canvas')
    const sent=[]
    let failure
    const encoder=new VideoEncoder({
      error:e=>{failure=e},
      output:chunk=>{
        const b=new Uint8Array(chunk.byteLength)
        chunk.copyTo(b)
        let raw=''
        for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192))
        sent.push(window.sendFrame(chunk.timestamp,chunk.type==='key',btoa(raw)))
      }
    })
    encoder.configure({codec:'vp8',width,height,framerate:fps,bitrate:5600000})
    let n=0
    for(const [name,duration,start,a,b] of shots){
      for(let i=0;i<fps*duration;i++){
        window.study.frame(name,start+i/fps,a+(b-a)*i/(duration*fps-1))
        const frame=new VideoFrame(canvas,{timestamp:Math.round(n++*1e6/fps)})
        encoder.encode(frame,{keyFrame:i%fps===0})
        frame.close()
        if(encoder.encodeQueueSize>6)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
        if(failure)throw failure
      }
      await encoder.flush()
    }
    encoder.close()
    await Promise.all(sent)
  },{width,height,fps,shots})
  const duration=shots.reduce((s,[,length])=>s+length,0)
  assert.equal(frames.length,duration*fps)
  frames.sort((a,b)=>a.ms-b.ms)
  assert.ok(frames[0].key)
  // Minimal single-track WebM. One millisecond ticks, one short cluster.
  const uint=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  function tag(id,...items){
    const payload=Buffer.concat(items.map(v=>typeof v==='number'?uint(v):Buffer.from(v)))
    return Buffer.concat([Buffer.from(id,'hex'),uint(0x10000000+payload.length),payload])
  }
  const seconds=Buffer.alloc(8)
  seconds.writeDoubleBE(duration*1000)
  const header=tag('1a45dfa3',tag('4286',1),tag('42f7',1),tag('42f2',4),tag('42f3',8),
    tag('4282','webm'),tag('4287',2),tag('4285',2))
  const info=tag('1549a966',tag('2ad7b1',1000000),tag('4d80','NCI'),tag('5741','NCI'),tag('4489',seconds))
  const track=tag('1654ae6b',tag('ae',tag('d7',1),tag('73c5',1),tag('83',1),
    tag('86','V_VP8'),tag('e0',tag('b0',width),tag('ba',height))))
  const blocks=frames.map(({ms,key,data})=>{
    const b=Buffer.alloc(4)
    b[0]=0x81
    b.writeInt16BE(ms,1)
    b[3]=key?128:0
    return tag('a3',b,data)
  })
  const film=Buffer.concat([header,tag('18538067',info,track,tag('1f43b675',tag('e7',0),...blocks))])
  await writeFile(path+'.webm',film)
  await p.evaluate(async url=>{
    const v=document.createElement('video')
    v.muted=true
    v.src=url
    await v.play()
    v.pause()
    for(const t of [4,13,18]){
      v.currentTime=t
      await new Promise((resolve,reject)=>{v.onseeked=resolve;v.onerror=reject})
      if(Math.abs(v.currentTime-t)>.05||v.videoWidth!==1280)throw Error('Decode failed')
    }
  },pathToFileURL(path+'.webm').href)
  assert.deepEqual(errors,[])
  console.log(frames.length,'frames verified in offline Chrome,',film.length,'bytes')
}finally{await browser.close()}
