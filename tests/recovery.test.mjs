import assert from 'node:assert/strict'
import test from 'node:test'
import { recoveryHint } from '../src/ui/hud.ts'

const mine={id:0,s:7,x:0,v:35,spin:1,mc:{aftertouch:1.2,wreckBy:-1}}
const rival={id:1,s:987,x:-3,vx:0,v:65,look:{number:41},mc:{}}
const hint=(...cars)=>recoveryHint(mine,[mine,...cars],1000)

test('Aftertouch reads a closing rival across the start line and chooses a steering cue',()=>{
  assert.equal(hint(rival),'← Left · #41')
  assert.equal(hint({...rival,x:3}),'Right → · #41')
  assert.equal(hint({...rival,x:0}),'Hold line · #41')
})

test('Aftertouch never directs the player to an invulnerable or unreachable target',()=>{
  for(const target of [{mc:{phase:1}},{mc:{ghost:1}},{mc:{stats:{hellcat:true}}},{guard:1},{spin:1},{v:35},{s:900},{x:10}]){
    assert.equal(hint({...rival,...target}),'Steer into a rival')
  }
  const near={...rival,s:1,x:0,look:{number:12},id:2}
  assert.equal(hint(rival,near),'Hold line · #12')
})
