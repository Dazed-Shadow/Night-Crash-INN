import assert from 'node:assert/strict'
import {build} from 'vite'
import {chromium} from 'playwright-core'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {ITEMS,ITEM_MODES} from '../src/data/items.ts'
import {FORMS} from '../src/data/forms.ts'

const out='reports/generation-ii/arsenal/'
const file=out+'The Arsenal.html'
await mkdir(out,{recursive:true})
const bundle=await build({configFile:false,logLevel:'error',build:{write:false,lib:{
  entry:'src/study/arsenal.ts',formats:['iife'],name:'NciArsenal'
}}})
const template=await readFile('src/study/arsenal.html','utf8')
await writeFile(file,template.replace('/*bundle*/',()=>bundle[0].output[0].code.replaceAll('</script','<\\/script')))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const errors=[]
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'no-preference'})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(file).href)
  await p.waitForFunction(()=>window.bench)
  const names=await p.evaluate(()=>window.bench.names)
  const frame=(...args)=>p.evaluate(a=>window.bench.frame(...a),args)
  assert.equal(names.length,24)
  const shot=name=>p.screenshot({path:out+name+'.png'})
  await shot('viewer')
  await p.locator('#mode').click()
  await shot('equip')
  await p.locator('#forms').click()
  await p.locator('#mode').click()
  assert.equal(await p.locator('#title').textContent(),'Supernova')
  await p.locator('#replay').click()
  await p.waitForFunction(()=>Number(document.querySelector('#time').value)>.12)
  await p.locator('#play').click()
  await p.locator('#weapons').click()
  await p.locator('#design').selectOption('5')
  await p.locator('#alt').click()
  await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('launch'))
  await p.locator('#camera').click()
  await shot('rear-hood')
  await p.locator('#camera').click()
  await frame(7,.575,'road',true)
  await shot('wide')
  await p.locator('#camera').click()
  for(const [i,item] of ITEMS.entries()){
    for(const alt of ITEM_MODES[item.id].alt?[false,true]:[false]){
      const events=await frame(i,.895,'road',alt)
      assert.ok(events.includes('launch'),item.id)
      await shot(item.id+(alt?'-alt':'-primary'))
      const results=await frame(i,2,'road',alt)
      console.log(item.id,alt?'alternate':'primary',results.join(' '))
    }
  }
  await frame(2,1.3,'road')
  for(const [id,phase] of [['guard','block'],['steer','dodge'],['hold','hit']]){
    await p.locator('#target').selectOption(id)
    const events=await frame(2,1.45,'road')
    assert.ok(events.includes(phase),id+' '+events.join(' '))
    await shot('pulse-'+phase)
  }
  await frame(4,.82,'road')
  await shot('bomb-flight')
  await frame(10,.24)
  await shot('deploy')
  await frame(10,10)
  await shot('expired')
  await p.addStyleTag({content:'header,footer{display:none}'})
  for(let i=0;i<names.length;i++){
    await frame(i,1.5)
    await shot('design-'+i)
  }
  const rows=[...ITEMS,...FORMS.flatMap(f=>[f,f.alt])]
  for(const [start,end,cols,w,h,stem,label] of [
    [0,10,5,375,330,'powers','Pocket powers'],
    [10,24,2,714,370,'forms','Transformations']
  ]){
    const panel=await browser.newPage({viewport:{width:cols*(w+14)+66,height:144+(h+72)*(end-start)/cols}})
    await panel.context().setOffline(true)
    const stills=await Promise.all(rows.slice(start,end).map(async(_,j)=>
      'data:image/png;base64,'+(await readFile(out+'design-'+(start+j)+'.png')).toString('base64')))
    await panel.setContent(`<!doctype html><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;background:#070c17;color:white;padding:32px 40px;font:22px "Segoe UI",sans-serif}
      header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:30px}
      b{font-size:44px;letter-spacing:-.04em}small{letter-spacing:.2em;font-size:16px;color:#76dedc}
      main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:16px 14px}
      img{width:${w}px;height:${h}px;object-fit:cover;display:block}
      article{height:${h+56}px}span{margin:9px 14px 0 0;font-weight:650;display:inline-block}
      em{font-size:17px;font-style:normal;color:#cad3e5}
    </style><header><b>${label}</b><small>NIGHT CRASH INN &nbsp; / &nbsp; GENERATION II</small></header>
    <main>${rows.slice(start,end).map((row,j)=>'<article><img src="'+stills[j]+'"><span style="color:'+row.color+'">'+row.name+'</span><em>'+(row.perk?row.perk+' · '+row.penalty:'')+'</em></article>').join('')}</main>`,{waitUntil:'domcontentloaded'})
    await panel.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
    await panel.screenshot({path:out+stem+'.png',fullPage:true})
    await panel.close()
  }
  await p.setViewportSize({width:844,height:390})
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  await p.waitForFunction(()=>window.bench)
  await frame(22,.13)
  await shot('reduced')
  await frame(5,.84,'road')
  await shot('hook-reduced')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
