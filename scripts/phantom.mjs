import { build } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Box3 } from 'three'

const out='reports/generation-ii/phantom'
await mkdir(out,{recursive:true})
const bundle=await build({configFile:false,logLevel:'error',build:{write:false,lib:{
  entry:'src/study/phantomStudy.ts',formats:['iife'],name:'PhantomStudy'
}}})
const html=out+'/Phantom Coupe.html'
await writeFile(html,`<!DOCTYPE html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Phantom Coupe · Night Crash Inn</title>
<style>
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#242424;color:#ececec;font:14px system-ui}
canvas{position:absolute;inset:0}header,footer{position:absolute;left:3vw;right:3vw;display:flex;justify-content:space-between;align-items:center;gap:8px}
header{top:4vh}footer{bottom:4vh}small{font-size:10px;font-weight:650;letter-spacing:.19em;color:#bbb}
h1{margin:2px 0;font-size:clamp(19px,2.4vw,38px);font-weight:550;letter-spacing:-.04em}
nav{display:flex;gap:4px;flex-wrap:wrap}button{font:inherit;font-size:13px;color:#eee;border:1px solid #ffffff38;border-radius:6px;padding:9px 13px;background:#141414ab;cursor:pointer}
button:hover,button[aria-pressed=true]{background:#eee;color:#171717}
.marker{position:absolute;pointer-events:none;border-left:2px solid white;padding:6px 8px;background:#111e;font-size:12px;transform:translate(-1px,-100%)}
@media(max-width:880px),(max-height:560px){footer small{display:none}header,footer{flex-wrap:wrap}button{padding:6px 7px;font-size:11px}small{font-size:8px}}
</style><body><header><div><small>NIGHT CRASH INN &nbsp; / &nbsp; GENERATION II</small><h1>Phantom Coupe</h1></div>
<nav id="tools"></nav></header><footer><nav id="views"></nav><small>DRAG TO ORBIT &nbsp; / &nbsp; SCROLL TO ZOOM</small></footer>
<script>${bundle[0].output[0].code.replaceAll('</script','<\\/script')}</script></body></html>`)
const quick=process.argv.includes('--quick')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const errors=[]
  const p=await browser.newPage({viewport:quick?{width:1080,height:720}:{width:1800,height:1200}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.text())})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(html).href)
  await p.waitForFunction(()=>window.study!==undefined,null,{timeout:15000})
  if(!quick){
    const bytes=Buffer.from(await p.evaluate(()=>window.study.glb()),'base64')
    assert.equal(bytes.readUInt32LE(8),bytes.length)
    assert.equal(bytes.readUInt32LE(4),2)
    const model=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())
    assert.equal(model.nodes.filter(n=>n.mesh!==undefined).length,5)
    assert.equal(model.nodes.filter(n=>n.mesh===undefined).length,7)
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    const box=new Box3().setFromObject(scene)
    assert.ok(box.max.x>2.4&&box.min.x< -2.4&&box.max.y>1.28&&box.max.y<1.5)
    for(const n of ['Cowl_medallion','Fairing_crest','Left_sill','Right_sill','Left_haunch','Right_haunch']){
      assert.ok(scene.getObjectByName(n),n)
    }
    await writeFile(out+'/Phantom Coupe.glb',bytes)
    console.log(bytes.length,'GLB bytes')
  }
  const capture=async(view,file)=>{
    await p.evaluate(v=>window.study.frame(v),view)
    const data=await p.evaluate(()=>document.querySelector('canvas').toDataURL())
    await writeFile(out+'/'+file+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
  for(const [view,file] of [['Three-quarter','phantom'],['Rear','rear'],['Profile','profile'],['Nose','nose'],['Plan','plan'],['Front','front']])await capture(view,file)
  await p.getByText('Show driver',{exact:true}).click()
  await capture('Three-quarter','pilot')
  await p.getByText('Classic Stock',{exact:true}).click()
  await capture('Three-quarter','control')
  await p.getByRole('button',{name:'Phantom Coupe'}).click()
  await p.getByText('Hide driver',{exact:true}).click()
  await p.getByText('Accent mounts',{exact:true}).click()
  await p.getByText('Plan',{exact:true}).click()
  assert.equal(await p.locator('.marker:visible').count(),6)
  await p.getByText('Sweep light',{exact:true}).click()
  await p.getByText('Sweep light',{exact:true}).click()
  await p.screenshot({path:out+'/mounts.png'})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
