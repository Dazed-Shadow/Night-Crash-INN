// Both origins are intercepted in an isolated browser. No web server or upload.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { join, resolve, sep } from 'node:path'
import { readFile, readdir } from 'node:fs/promises'
import { checkPage } from '../scripts/netlify.mjs'

const playtest=resolve('dist')
const family=process.argv[2] ? resolve(process.argv[2]) : null
const sites=new Map([['https://playtest.invalid',playtest]])
if(family)sites.set('https://family.invalid',family)
for(const folder of sites.values()){
  const html=await readFile(join(folder,'index.html'),'utf8')
  checkPage(html,folder===family?'family':'playtest')
  const catalog=JSON.parse(await readFile(join(folder,'assets/after-hours/tracks.manifest.json'),'utf8'))
  assert.equal(catalog.tracks.length,26)
  const files=await readdir(folder,{recursive:true})
  const allowed=new Set(['assets','assets/after-hours','assets/after-hours/tracks.manifest.json',
    'index.html','_headers',...catalog.tracks.map(t=>'assets/after-hours/'+t.file)])
  const client=[]
  for(const path of files){
    const name=path.split(sep).join('/')
    if(!allowed.delete(name)){
      assert.ok(folder===playtest && /^(THIRD-PARTY\.txt|assets\/[\w-]+\.(css|js|svg))$/.test(name),'unexpected file: '+name)
      client.push(await readFile(join(folder,path),'utf8'))
    }
  }
  assert.equal(allowed.size,0)
  if(folder===family){
    assert.match(await readFile(join(folder,'_headers'),'utf8'),/private, no-store/)
    continue
  }
  client.push(html)
  for(const file of ['assets/creator/first-reel.webp','assets/creator/cocoon.webp',
    'assets/creator/dedication.txt','assets/creator/cocoon.txt',
    ...['christine','psycho','key','bell'].map(n=>'src/ui/posters/'+n+'.webp')]){
    const sample=await readFile(file,file.endsWith('.txt')?'utf8':'base64').catch(e=>{
      if(e.code!=='ENOENT'||!file.startsWith('assets/creator/'))throw e
    })
    if(sample?.trim())assert.ok(!client.some(s=>s.includes(sample.trim())),'private material in public build')
  }
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  for(const [width,height] of [[1366,768],[667,375]]){
    const touch=height<500
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(30000)
    await page.route('**/*',async route=>{
      const req=route.request()
      const url=new URL(req.url())
      const root=sites.get(url.origin)
      const filename=resolve(root||'.',url.pathname.slice(1)||'index.html')
      if(!root||!filename.startsWith(root+sep)||req.method()!=='GET'){
        errors.push('Unexpected request')
        return route.abort()
      }
      // Audio playback is outside the scope of this browser check.
      if(filename.endsWith('.mp3'))return route.fulfill({status:204})
      await route.fulfill({path:filename})
    })
    const tap=s=>touch?page.tap(s):page.click(s)
    for(const [origin,folder] of sites){
      const personal=folder===family
      await page.goto(origin)
      await page.waitForSelector('[data-welcome-go]')
      assert.equal(await page.locator('.cocoon').count(),Number(personal))
      await tap('[data-welcome-go]')
      await tap('.top [data-notes]')
      await tap('[data-page=saved]')
      assert.equal(await page.locator('#saved article').count(),0)
      await tap('[data-page=entry]')
      await page.fill('#pad textarea','Test note')
      await tap('#keep')
      await page.waitForSelector('#saved article')
      const [download]=await Promise.all([page.waitForEvent('download'),tap('#export-pad')])
      const note=await readFile(await download.path(),'utf8')
      assert.match(note,/NCI-37[\s\S]*Test note/)
      assert.doesNotMatch(note,/race_time_save|loadout|driverName/)
      await page.reload()
      await tap('[data-welcome-go]')
      await tap('.top [data-notes]')
      await tap('[data-page=saved]')
      assert.equal(await page.locator('#saved article').count(),1)
      await tap('#close-pad')
      await tap('[data-grounds]')
      await tap('[data-continue]')
      await page.waitForSelector('.g-controls')
      assert.equal(await page.locator('[data-cinema]').count(),Number(personal))
      if(personal){
        await tap('[data-cinema]')
        await page.waitForSelector('[data-reel-next]')
        for(const id of ['brawl','circuit','grounds']){
          await tap('[data-pick='+id+']')
          await tap('[data-reel-next]')
          await tap('[data-reel-next]')
          await page.locator('[data-frame] img').evaluate(img=>img.decode())
          await tap('[data-project]')
          await page.waitForSelector('.short')
          await tap('[data-project]')
        }
      }else{
        await tap('[data-lobby]')
        await tap('[data-brawl]')
        await tap('[data-continue]')
        await page.waitForFunction(()=>window.__RACE_DEBUG__.state().phase==='green')
      }
      assert.deepEqual(errors,[])
      console.log(width,origin,'passed')
    }
    await page.close()
  }
}finally{await browser.close()}
