// Run after the corresponding study command. Sample the actual viewer at fixed times, so a
// slower capture machine never changes the choreography or drops a pose.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

import {out as dir,indy,darlington,vegas,bristol,charlotte,talladega,title} from './study-venue.mjs'
const arsenal=process.argv.includes('--arsenal')
const path=arsenal?'reports/generation-ii/arsenal/The Arsenal':dir+'/'+title
const lap=process.argv.includes('--lap')
const output=lap?dir+'/One lap.webm':path+'.webm'
const width=1280,height=720,fps=24
// Show each power for 1.5 seconds, then each base and variant for two
// seconds including the real opening interval. No in-game timing changes.
const shots=arsenal?Array.from({length:24},(_,i)=>[i,i<10?1.5:2,0,0,0]):lap?[['Chase',indy?52:darlington?39:talladega?49:charlotte?41:bristol?39:vegas?41:54,0,0,1]]:indy?[
  ['Finish',2,0,-.1,.1],['Pagoda',3,.1,-.13,.07],['Wings',3,1,-.13,.11],
  ['Chase',2,2,0,0,656,810,-4],['Banshee',5,1,-.1,.085],['Airship',3,3,-.09,.08],
  ['Hood',2,5,0,0,1890,2044,4],['Engine',3,1,-.1,.05],['Cup',3,2,-.13,.09],
  ['Chimes',3,1,-.11,.04],['Chase',3,7,0,0,3800,4031,-4],
  ['Grandstand',2,1,-.12,.09,0,0,0,5],['Banshee',3,1.4,-.07,.12,0,0,0,5]
]:darlington?[
  ['Mill',2,0,-.14,.07],['Loom',3,1,-.11,.06],['Hood',2,2,0,0,366,488,4],
  ['Jaws',4,2,-.12,.06],['House',3,1,-.1,.09],['Chase',2,4,0,0,1087,1209,-4],
  ['Queen',4,1,-.06,.065],['Crane',3,2,-.12,.06],['Chase',3,4,0,0,1740,1923,4],
  ['Harvest',6,1,-.12,.04,0,0,0,'shift'],['Grandstand',2,2,-.13,.06,0,0,0,5],
  ['Finish',2,2,-.1,.09,0,0,0,5]
]:talladega?[
  ['Finish',2,0,-.13,.09],['Tower',2,2,-.12,.16],['Pumps',3,3,-.12,.07],
  ['Chase',2,5,0,0,699,877,-4],['Raven',3,1,-.12,.05],['Mill',3,.8,-.11,.07],
  ['Hood',2,3,0,0,2018,2196,4],['Grip',2,2,-.11,0],
  ['Grip',2,4,0,.065,0,0,0,2],['Barn',3,.7,-.14,.08,0,0,0,2],
  ['Chase',2,6,0,0,3323,3501,-4,2],['Hound',4,1,-.09,.04,0,0,0,2],
  ['Grandstand',2,3,-.13,.08,0,0,0,2],['Crowd',2,3,-.11,.11,0,0,0,2],
  ['Chase',2,8,0,0,4156,4334,-4,2]
]:charlotte?[
  // Start in the amber light of lap one. Three locked shots sample
  // successive laps, with all motion timed to the same scene clock.
  ['Finish',2,0,-.13,.09,0,0,0,0],['Grandstand',2,2,-.13,.1,0,0,0,0],
  ['Clock',5,1,-.09,.04,0,0,0,'shift'],
  ['Chase',2,7,0,0,483,639,-4,1],['Cathedral',3,1,-.15,.09,0,0,0,1],
  ['Rail',4,2,.06,-.15,0,0,0,2],['Queen',5,2,-.14,.035,0,0,0,'shift'],
  ['Orrery',3,2.6,-.13,.08,0,0,0,3],['Hood',2,6,0,0,2430,2586,4,3],
  ['Vault',5,.4,-.1,.07,0,0,0,'shift'],['Crowd',2,2,-.11,.16],
  ['Chase',2,9,0,0,3075,3231,-4]
]:bristol?[
  ['Finish',2,0,-.15,.07],['Grandstand',2,2,-.18,.04],['Crowd',2,3,.04,-.14],
  ['Foundry',3,.21,-.18,.1],['Chase',3,4,0,0,268,409,-3],
  ['Bell',4,.6,-.1,.078],['Warden',4,2.6,-.19,.056],
  ['Colossus',3,6,-.13,.14],['Sands',3,2,.1,-.12],
  ['Hood',3,3,0,0,1317,1458,4],['Box',2,1.7,-.08,.11],
  ['Chase',3,9,0,0,1688,1829,-4]
]:vegas?[
  ['Finish',2,0,-.14,.07],['Crowd',2,2,-.06,.13],
  ['Marquee',3,.2,-.14,.037],['Dice',3,1.1,.08,-.11],
  ['Chase',2,5,0,0,625,745,-3],['Palace',4,1.4,-.16,.13],
  ['Roulette',4,2.9,-.1,.055],['Fountains',4,2,.06,-.12],
  ['Hood',2,10,0,0,2048,2168,4],['Aces',3,3,-.145,.077],
  ['Chase',2,14,0,0,2915,3051,-4]
]:[
  // camera, seconds, scene time, start and end dolly fractions
  ['Finish',2,0,-.08,.09],['Tower',2,4,-.13,.03],
  ['Crowd',2,2,-.04,.1],['Reveal',2,5,.05,-.11],
  ['Beacon',3,3.2,-.12,.015],['Wreck',3,1,-.14,.04],
  ['Midway',4,1.5,-.16,.02],['Chapel',3,0,-.1,.06],
  ['Hollow',2,3.5,-.17,.04],['Driver-2',2,2,-.61,.2],
  ['Driver-5',2,.3,.38,-.47],['Driver-6',2,1,-.38,.35],
  ['Driver-0',2,.3,.64,-.25]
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
    const plate=document.createElement('canvas')
    plate.width=width;plate.height=height
    const g=plate.getContext('2d')
    function inspect(index,t,phase){
      window.bench.frame(index,t,'model',false,(index<10?.94:.56)*(.5-phase))
      g.drawImage(canvas,0,0)
      g.fillStyle='#080e1cdf'
      g.fillRect(0,621,1280,99)
      g.fillStyle=document.body.style.getPropertyValue('--accent')
      g.font='bold 17px "Segoe UI"'
      g.fillText('NIGHT CRASH INN    /    GENERATION II    /    '+document.querySelector('#type').textContent.toUpperCase(),39,655)
      g.fillStyle='#fff'
      g.font='bold 37px "Segoe UI"'
      g.fillText(window.bench.names[index],37,700)
      g.font='21px "Segoe UI"'
      g.textAlign='right'
      g.fillText(document.querySelector('#detail').textContent,1241,696,790)
      g.textAlign='left'
    }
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
    for(const [name,duration,start,a,b,from=0,to=window.study?.length??0,lane=-4,stage] of shots){
      for(let i=0;i<fps*duration;i++){
        const phase=i/(duration*fps-1)
        if(window.bench)inspect(name,i/fps,phase)
        else window.study.frame(name,start+i/fps,a+(b-a)*phase,true,(from+phase*(to-from))%window.study.length,lane,stage==='shift'?Math.floor(i/fps):stage)
        const frame=new VideoFrame(window.bench?plate:canvas,{timestamp:Math.round(n++*1e6/fps)})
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
  // Start a cluster on the first keyframe of each ten-second interval.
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
  const clusters=[]
  for(let i=0;i<frames.length;i+=10*fps){
    assert.ok(frames[i].key)
    const base=frames[i].ms
    const blocks=frames.slice(i,i+10*fps).map(({ms,key,data})=>{
      const b=Buffer.alloc(4)
      b[0]=0x81
      b.writeInt16BE(ms-base,1)
      b[3]=key?128:0
      return tag('a3',b,data)
    })
    clusters.push(tag('1f43b675',tag('e7',base),...blocks))
  }
  const film=Buffer.concat([header,tag('18538067',info,track,...clusters)])
  await writeFile(output,film)
  await p.evaluate(async url=>{
    const v=document.createElement('video')
    v.muted=true
    v.src=url
    await v.play()
    v.pause()
    for(const t of [4,13,18,v.duration-1]){
      v.currentTime=t
      await new Promise((resolve,reject)=>{v.onseeked=resolve;v.onerror=reject})
      if(Math.abs(v.currentTime-t)>.05||v.videoWidth!==1280)throw Error('Decode failed')
    }
  },pathToFileURL(output).href)
  assert.deepEqual(errors,[])
  console.log(frames.length,'frames verified in offline Chrome,',film.length,'bytes')
}finally{await browser.close()}
