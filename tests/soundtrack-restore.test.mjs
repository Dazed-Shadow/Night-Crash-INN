import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { restorePack } from '../scripts/restore-soundtrack.mjs'

const edition='Night Crash Inn - After Hours.html'
test('a fresh checkout recovers the soundtrack from the full edition and leaves local edits alone', async t=>{
  const folder=await mkdtemp(join(tmpdir(),'inn-pack-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  assert.equal(await restorePack(folder),false)
  const title='First song'
  const bytes=Buffer.from('Test audio')
  const id='treblo-first'
  const track={id,title,file:id+'.mp3',source:'bundled',slot:'menu',bpm:80,artist:'Treblo',
    slices:[{index:1,label:'Full track',startSec:0,durationSec:123,energy:1}]}
  const pack=join(folder,'assets','after-hours')
  const html=()=>'<script type="application/json" id="after-hours-manifest">'+JSON.stringify({tracks:[track]})+'</script>'+
    '<script type="application/octet-stream" id="aac-'+id+'">'+bytes.toString('base64')+'</script>'
  await mkdir(pack,{recursive:true})
  track.file='different.mp3'
  await writeFile(join(folder,edition),html())
  await assert.rejects(restorePack(folder),/Unexpected recording/)
  track.file=id+'.mp3'
  await writeFile(join(folder,edition),html())
  const song=join(pack,track.file)
  await writeFile(song,'test local change')
  await assert.rejects(restorePack(folder),/preserved/)
  assert.equal(await readFile(song,'utf8'),'test local change')
  await writeFile(song,bytes)
  assert.equal(await restorePack(folder),true)
  assert.deepEqual(await readFile(song),bytes)
  assert.deepEqual(JSON.parse(await readFile(join(pack,'tracks.manifest.json'),'utf8')),{tracks:[track]})
  assert.equal(await restorePack(folder),false)
})
