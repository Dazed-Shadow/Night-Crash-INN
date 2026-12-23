// The portable edition is also the single checked-in copy of the approved
// recordings. Restore a missing local pack in a fresh checkout without ever
// executing the HTML, overwriting local music, or requiring the master WAVs.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { MANIFEST, parseManifest } from '../src/audio/manifest.ts'

const root = resolve(import.meta.dirname, '..')
export async function restorePack(folder=root,output=folder) {
  const destination=join(output,'assets','after-hours')
  try {
    await stat(join(destination,MANIFEST))
    return false
  } catch(e) {
    if(e.code!=='ENOENT')throw e
  }
  let html
  try {
    html=await readFile(join(folder,'Night Crash Inn - After Hours.html'),'utf8')
  } catch(e) {
    if(e.code==='ENOENT')return false
    throw e
  }
  function value(type,id) {
    const mark='<script type="'+type+'" id="'+id+'">'
    const start=html.indexOf(mark)
    if(start<0)throw Error('Missing embedded track data for '+id)
    const at=start+mark.length, end=html.indexOf('</script>',at)
    if(end===-1)throw Error('Incomplete embedded track '+id)
    return html.slice(at,end)
  }
  const tracks=parseManifest(JSON.parse(value('application/json','after-hours-manifest')))
  if(!tracks.length)throw Error('Empty embedded music pack')
  const files=tracks.map(t=>{
    if(!/^treblo-[a-z0-9-]+$/.test(t.id)||t.file!==t.id+'.mp3')throw Error('Unexpected recording '+t.id)
    const bytes=Buffer.from(value('application/octet-stream','aac-'+t.id),'base64')
    if(!bytes.length)throw Error('Empty track '+t.id)
    return {file:t.file,bytes}
  })
  await mkdir(destination,{recursive:true})
  for(const {file,bytes} of files){
    const out=join(destination,file)
    try {await writeFile(out,bytes,{flag:'wx'})}
    catch(e){
      if(e.code!=='EEXIST')throw e
      if(!bytes.equals(await readFile(out)))throw Error('Local edit in '+file+' preserved. Restore the corresponding manifest.')
    }
  }
  await writeFile(join(destination,MANIFEST),JSON.stringify({tracks},null,2)+'\n',{flag:'wx'})
  console.log('Restored '+tracks.length+' embedded recordings from After Hours.')
  return true
}
if(import.meta.main)await restorePack()
