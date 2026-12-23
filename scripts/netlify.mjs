// Build only. This script never contacts Netlify or changes the production branch.
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildGame } from '../build.mjs'
import { restorePack } from './restore-soundtrack.mjs'

export function checkTarget(edition, env) {
  if (edition === 'family') {
    if (env.NETLIFY || env.CI) throw Error('Build the Family Edition locally, outside CI.')
    return
  }
  if (edition !== 'playtest') throw Error('Choose playtest or family')
  if (env.NETLIFY && (env.CONTEXT !== 'branch-deploy' || env.BRANCH !== 'codex/generation-ii' ||
      env.NCI_PLAYTEST !== 'enabled')) {
    throw Error('Only the opted-in Generation II branch deploy can publish the playtest.')
  }
}

const tags = ['dedication','caption','cocoon','first-reel','christine','psycho','key','bell']
export function checkPage(html, edition) {
  if (!html.includes('id="pad"') || !html.includes('nci.playtest.v1.')) throw Error('Missing notebook')
  if (edition === 'playtest') {
    if (html.includes('name="inn-')) throw Error('Unexpected personal metadata')
  } else if (tags.some(tag => !html.includes('<meta name="inn-'+tag+'" content="'))) {
    throw Error('Incomplete Family Edition. Check the local creator files.')
  }
}

export async function prepareSite(edition, root = process.cwd()) {
  checkTarget(edition, process.env)
  const family = edition === 'family'
  let target
  if (family) {
    for (const file of ['dedication.txt','cocoon.txt','cocoon.webp','first-reel.webp']) {
      const data = await readFile(join(root,'assets','creator',file))
      if (!data.length || (file.endsWith('.txt') && !data.toString().trim())) {
        throw Error('Incomplete local creator files')
      }
    }
    await buildGame(root,{study:true})
    const html = await readFile(join(root,'reports','generation-ii','Night Crash Inn - Generation II.html'),'utf8')
    checkPage(html,edition)
    // Only a new, isolated directory is eligible. Never publish the reports tree.
    const parent = join(root,'reports','family-edition')
    await mkdir(parent,{recursive:true})
    target = await mkdtemp(join(parent,'site-'))
    await writeFile(join(target,'index.html'),html)
  } else {
    await buildGame(root,{playtest:true})
    target = join(root,'dist')
    checkPage(await readFile(join(target,'index.html'),'utf8'),edition)
  }
  // Restore the approved portable soundtrack into the output directly.
  // Ignore local imports and never rewrite the tracked offline downloads.
  if (!await restorePack(root,target)) throw Error('Expected a clean target and the portable soundtrack')
  const headers = ['/*','  X-Robots-Tag: noindex, nofollow','  Referrer-Policy: no-referrer']
  if (family) headers.push('  Cache-Control: private, no-store','  Netlify-CDN-Cache-Control: no-store')
  await writeFile(join(target,'_headers'),headers.join('\n')+'\n')
  console.log(edition+' output · '+target)
  if (family) console.log('Private files. Verify site-wide access protection before a separate manual deploy.')
  return target
}

if (import.meta.main) await prepareSite(process.argv[2])
