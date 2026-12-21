import { build } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const vegas=process.argv.includes('--vegas'),bristol=process.argv.includes('--bristol')
const daytona=!vegas&&!bristol
const title=bristol?'Bristol Blood Bowl':vegas?'Vegas Phantom 400':'Daytona Full Moon'
const out='reports/generation-ii/'+(bristol?'bristol':vegas?'vegas':'lap')
await mkdir(out,{recursive:true})
const bundle=await build({configFile:false,logLevel:'error',build:{write:false,lib:{
  entry:'src/study/daytonaStudy.ts',formats:['iife'],name:'DaytonaStudy'
}}})
const html=out+'/'+title+'.html'
await writeFile(html,`<!DOCTYPE html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Night Crash Inn</title>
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
#lineup{position:absolute;bottom:4vh;left:50%;transform:translateX(-50%);background:#101528;color:#a3fff2;border:1px solid #5ca197;border-radius:8px;font:600 15px system-ui;padding:10px 22px}
#vistas{background:#081728;color:#a3fff2;font:inherit;border:1px solid #57b6af;border-radius:5px;padding:0 9px}
#lineup{left:3vw;transform:none;pointer-events:auto}
@media(max-width:990px){header div{display:none}header,#views{justify-content:center}#views,#light{margin:0}#lineup{padding:5px 12px;font-size:12px}#vistas{font-size:12px}}
@media(max-width:590px){header{gap:8px}#views{order:0}#lineup{left:50%;transform:translateX(-50%)}#vistas{height:29px}}
</style><body><canvas data-stop="${bristol?'bristol':vegas?'vegas':'daytona'}"></canvas><select id="lineup" aria-label="Driver" hidden></select><header><div><small>NIGHT CRASH INN &nbsp; / &nbsp; GENERATION II</small><h1>${title}</h1></div>
<nav id="views"><select id="vistas" aria-label="Landmark"><option value="" disabled>Landmarks</option></select></nav><nav id="light" title="Switch between clay and night lighting"></nav></header><footer hidden><nav id="transport"></nav>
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
  assert.equal(await p.title(),title+' · Night Crash Inn')
  await p.waitForFunction(()=>window.study!==undefined,null,{timeout:15000})
  console.log(await p.evaluate(()=>window.study.triangles),'section triangles')
  await p.getByLabel('Landmark').selectOption(bristol?'Bell':vegas?'Palace':'Wreck')
  await p.getByLabel('Landmark').selectOption(bristol?'Warden':vegas?'Marquee':'Midway')
  await p.screenshot({path:out+'/viewer.png'})
  await p.getByRole('button',{name:'Crowd'}).click()
  await p.getByRole('button',{name:'Drivers'}).click()
  await p.getByLabel('Driver',{exact:true}).selectOption('3')
  await p.getByRole('button',{name:'Crowd'}).click()
  await p.getByRole('button',{name:'Freeze'}).click()
  if(!daytona)await p.getByLabel('Landmark').selectOption(bristol?'Bell':'Roulette')
  else await p.getByRole('button',{name:'Rooms'}).click()
  await p.getByRole('button',{name:'Animate'}).click()
  await p.getByRole('button',{name:'Night'}).click()
  await p.getByRole('button',{name:'Clay'}).click()
  await p.getByRole('button',{name:'Chase'}).click()
  await p.getByRole('button',{name:'Drive',exact:true}).click()
  await p.waitForFunction(()=>Number(document.querySelector('#distance').value)>552)
  await p.getByRole('button',{name:'Pause'}).click()
  await p.getByRole('button',{name:'Inside'}).click()
  await p.getByRole('button',{name:'Hood'}).click()
  await p.getByRole('button',{name:'Outside'}).click()
  if(!daytona){
    for(const [i,target] of bristol?[[0,302],[1,859],[2,1398]]:[[0,686],[1,2108]]){
      await p.getByLabel('Landmark').selectOption('gate'+i)
      const s=Number(await p.locator('#distance').inputValue())
      assert.ok(Math.abs(s-target)<2,'Gate approach '+s)
    }
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  await p.getByRole('button',{name:'Animate'}).waitFor()
  if(!daytona)await p.getByLabel('Landmark').selectOption(bristol?'Bell':'Roulette')
  else await p.getByRole('button',{name:'Rooms'}).click()
  await p.getByRole('button',{name:'Animate'}).click()
  await p.getByRole('button',{name:'Freeze'}).click()
  for(const view of bristol?['Crowd','Warden','Bell','Foundry','Sands','Colossus']:vegas?['Crowd','Marquee','Roulette','Fountains']:['Crowd','Rooms','Midway','Driver-2']){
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
  const landmarks=bristol?['Finish','Grandstand','Warden','Foundry','Bell','Sands','Box','Colossus','Overview','Crowd']:vegas?['Finish','Marquee','Dice','Palace','Roulette','Fountains','Aces','Grandstand','Crowd']:['Finish','Tower','Beacon','Wreck','Midway','Chapel','Hollow']
  if(daytona)for(let i=0;i<8;i++)await capture('driver-'+i,'Driver-'+i,true)
  for(const lit of [true,false])for(const view of !daytona?landmarks:[...landmarks,'Crowd','Rooms','Grandstand','Inn','Sign','Reveal','Overview']){
    if(!lit&&quick)continue
    if(!lit&&['Crowd','Rooms'].includes(view))continue
    await capture(view.toLowerCase()+(lit?'-night':'-clay'),view,lit)
  }
  for(const [width,height] of (quick?[[844,390]]:[[844,390],[667,375]])){
    await p.setViewportSize({width,height})
    await p.waitForFunction(([w,h])=>{
      const canvas=document.querySelector('canvas')
      return canvas.width===w&&canvas.height===h
    },[width,height])
    for(const camera of ['Chase','Hood'])for(const x of [-4,4])for(const s of bristol?[85,220,303,436,680,822,859,1050,1160,1398,1460,1730]:vegas?[120,378,640,692,945,1424,1740,2070,2114,2416,2970]:[240,500,550,600,1010,1500,2160,3040,3530,3990]){
      await capture([camera,width,x,s].join('_'),camera,true,s,x)
    }
  }
  assert.deepEqual(errors,[])
  if(!quick){
    const roster=await p.evaluate(()=>window.study.drivers)
    const panels=await browser.newPage()
    await panels.context().setOffline(true)
    await panels.goto(pathToFileURL(html).href)
    const board=async(drivers)=>{
      const rows=drivers?roster.map(([n,name],i)=>['driver-'+i,'#'+n,name]):bristol?[
        ['warden-night','01','The Warden'],['grandstand-night','02','The upper gallery'],
        ['foundry-night','03','The foundry'],['bell-night','04','The tolling bell'],
        ['colossus-night','05','The suspended screen'],['sands-night','06','The last grains'],
        ['box-night','07','The royal box'],['finish-night','08','Bristol Blood Bowl']
      ]:vegas?[
        ['marquee-night','01','Phantom marquee'],['dice-night','02','High rollers'],
        ['palace-night','03','Royal Phantom Casino'],['roulette-night','04','The wheel'],
        ['fountains-night','05','Fountain court'],['aces-night','06','The last hand'],
        ['grandstand-night','07','Home stands'],['finish-night','08','Finish']
      ]:[
        ['finish-night','01','The home straight'],['tower-night','02','Timing tower'],
        ['beacon-night','03','Lighthouse'],['wreck-night','04','The wreck'],
        ['midway-night','05','Midway'],['chapel-night','06','Chapel'],
        ['hollow-night','07','Lantern grove'],['reveal-night','08','Night Crash Inn']
      ]
      const width=drivers?2020:1900
      await panels.setViewportSize({width,height:drivers?1250:2464})
      await panels.setContent(`<!doctype html><meta charset="utf-8"><style>
        *{box-sizing:border-box}body{margin:0;padding:44px 52px;background:#090b16;color:#f3f3ff;font-family:'Segoe UI',sans-serif}
        h1{font-size:58px;margin:0 0 38px;font-weight:650;letter-spacing:-2px}
        header{display:flex;justify-content:space-between;align-items:baseline}
        strong{font-size:19px;text-transform:uppercase;color:#64e5d9;letter-spacing:5px}
        main{display:grid;gap:28px 16px;grid-template-columns:repeat(${drivers?4:2},1fr)}
        img{width:100%;height:${drivers?433:480}px;display:block;object-fit:cover}
        section{min-width:0}h2{font-size:26px;font-weight:500;margin:8px 0 0}span{color:#68dfd9;margin-right:13px;font-weight:700;font-size:21px}
      </style><header><h1>${drivers?'Driver lineup':daytona?'Daytona Deadlight':title}</h1><strong>Night Crash Inn &nbsp; / &nbsp; Generation II</strong></header>
      <main>${rows.map(([f,n,t])=>'<section><img src="'+f+'.png"><h2><span>'+n+'</span>'+t+'</h2></section>').join('')}</main>`)
      await panels.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
      await panels.screenshot({path:out+(drivers?'/lineup.png':bristol?'/bristol.png':vegas?'/vegas.png':'/daytona.png'),fullPage:true})
    }
    if(daytona)await board(true)
    await board(false)
    await panels.close()
  }
}finally{await browser.close()}
