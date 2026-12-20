import { build } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const out='reports/generation-ii/daytona'
await mkdir(out,{recursive:true})
const bundle=await build({configFile:false,logLevel:'error',build:{write:false,lib:{
  entry:'src/study/daytonaStudy.ts',formats:['iife'],name:'DaytonaStudy'
}}})
const html=out+'/Daytona After Dark.html'
await writeFile(html,`<!DOCTYPE html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daytona After Dark · Night Crash Inn</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#151522;overflow:hidden;color:white;font:14px system-ui}
canvas{width:100vw;height:100dvh;display:block;touch-action:none}header,footer{position:absolute;left:0;width:100%;display:flex;align-items:center;gap:12px;padding:16px 2.5vw 30px;pointer-events:none}
header{top:0;background:linear-gradient(#070910e6,transparent)}footer{bottom:0;justify-content:center;background:linear-gradient(transparent,#070910d9);padding:26px 3vw 20px}
[hidden]{display:none}small{font-size:9px;letter-spacing:.19em;font-weight:650;color:#a1ece3}
h1{margin:2px 0;font-size:clamp(18px,1.9vw,30px);font-weight:580;letter-spacing:-.04em}
nav{display:flex;gap:4px;flex-wrap:wrap;pointer-events:auto}
#views{margin-left:auto}button{font:inherit;font-size:13px;color:#fff;border:1px solid #ffffff38;border-radius:5px;padding:9px 12px;background:#090b16bd;cursor:pointer}
button:hover,button[aria-pressed=true]{background:#eee;color:#171717}
#light button{border-color:#61e4d5;min-width:68px;color:#8ffff2}#light button:hover{color:#102226}
button:disabled{opacity:.5;pointer-events:none}input{width:42vw;pointer-events:auto;accent-color:#71ffe1}output{font-variant-numeric:tabular-nums;width:62px}
@media(max-width:1150px),(max-height:520px){header{gap:5px;padding:6px 1vw 18px;flex-wrap:wrap}small{display:none}button{font-size:11px;padding:6px 7px}h1{font-size:15px}footer{padding-bottom:9px}}
@media(max-width:675px){#views{order:3;margin:0}#light{margin-left:auto}}
</style><body><canvas></canvas><header><div><small>NIGHT CRASH INN &nbsp; / &nbsp; GENERATION II</small><h1>Daytona After Dark</h1></div>
<nav id="views"></nav><nav id="light" title="Switch between clay and night lighting"></nav></header><footer hidden><nav id="transport"></nav>
<input aria-label="Distance from start" type="range" id="distance" min="450" max="675" value="550"><output>550 m</output></footer>
<script>${bundle[0].output[0].code.replaceAll('</script','<\\/script')}</script></body></html>`)
const quick=process.argv.includes('--quick')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const errors=[]
  const p=await browser.newPage({reducedMotion:'no-preference',viewport:quick?{width:960,height:540}:{width:1920,height:1080}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.text())})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(html).href)
  await p.waitForFunction(()=>window.study!==undefined,null,{timeout:15000})
  console.log(await p.evaluate(()=>window.study.triangles),'section triangles')
  await p.getByRole('button',{name:'Crowd'}).click()
  await p.getByRole('button',{name:'Freeze'}).click()
  await p.getByRole('button',{name:'Rooms'}).click()
  await p.getByRole('button',{name:'Animate'}).click()
  await p.getByRole('button',{name:'Night'}).click()
  await p.getByRole('button',{name:'Clay'}).click()
  await p.getByRole('button',{name:'Chase'}).click()
  await p.getByRole('button',{name:'Drive'}).click()
  await p.waitForFunction(()=>Number(document.querySelector('#distance').value)>552)
  await p.getByRole('button',{name:'Pause'}).click()
  await p.getByRole('button',{name:'Inside'}).click()
  await p.getByRole('button',{name:'Hood'}).click()
  await p.getByRole('button',{name:'Outside'}).click()
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  await p.getByRole('button',{name:'Animate'}).waitFor()
  await p.getByRole('button',{name:'Rooms'}).click()
  await p.getByRole('button',{name:'Animate'}).click()
  await p.getByRole('button',{name:'Freeze'}).click()
  for(const view of ['Crowd','Rooms']){
    const [stable,moving]=await p.evaluate(view=>{
      const at=t=>window.study.render(view,true,550,-4,t)
      const still=at(1.1)
      return [still===at(1.1),still!==at(4.65)]
    },view)
    assert.ok(stable&&moving,view+' must be stable at rest and change with race time')
  }
  async function capture(file,...args){
    const data=await p.evaluate(a=>window.study.render(...a),args)
    await writeFile(out+'/'+file+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
  for(const lit of [true,false])for(const view of ['Crowd','Rooms','Grandstand','Inn','Sign','Reveal','Overview']){
    if(!lit&&['Crowd','Rooms'].includes(view))continue
    await capture(view.toLowerCase()+(lit?'-night':'-clay'),view,lit)
  }
  for(const [width,height] of (quick?[[844,390]]:[[844,390],[667,375]])){
    await p.setViewportSize({width,height})
    await p.waitForFunction(([w,h])=>{
      const canvas=document.querySelector('canvas')
      return canvas.width===w&&canvas.height===h
    },[width,height])
    for(const camera of ['Chase','Hood'])for(const x of [-4,4])for(const s of [500,550,600]){
      await capture([camera,width,x,s].join('_'),camera,true,s,x)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
