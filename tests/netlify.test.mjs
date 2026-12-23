import test from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, checkTarget } from '../scripts/netlify.mjs'

const site = {NETLIFY:'true',BRANCH:'codex/generation-ii',CONTEXT:'branch-deploy',NCI_PLAYTEST:'enabled'}
test('only the approved branch context can build a Netlify playtest',()=>{
  checkTarget('playtest',site)
  checkTarget('playtest',{})
  for(const overrides of [{CONTEXT:'production'},{CONTEXT:'deploy-preview'},{BRANCH:'main'},{NCI_PLAYTEST:''}]){
    assert.throws(()=>checkTarget('playtest',{...site,...overrides}),/branch deploy/)
  }
  assert.throws(()=>checkTarget('live',site),/Choose/)
})
test('family packaging is local only and requires the full set',()=>{
  checkTarget('family',{})
  for(const env of [site,{CI:'true'},{NETLIFY:'true'}]){
    assert.throws(()=>checkTarget('family',env),/locally/)
  }
  const pad='<dialog id="pad"></dialog>nci.playtest.v1.'
  checkPage(pad,'playtest')
  assert.throws(()=>checkPage('', 'playtest'),/notebook/)
  assert.throws(()=>checkPage(pad+'<meta name="inn-caption" content="example">','playtest'),/personal/)
  assert.throws(()=>checkPage(pad,'family'),/Incomplete/)
})
