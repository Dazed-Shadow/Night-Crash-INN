import {build} from 'vite'
import {readFile,writeFile,rename} from 'node:fs/promises'

// Conventional Vite dist plus a double-clickable single file with no runtime fetches.
const directory='dist'
const output='RACE TIME.html'
await build({base:'./', build:{
  outDir:directory,
  assetsInlineLimit:1_000_000,
  cssCodeSplit:false,
  modulePreload:false,
  chunkSizeWarningLimit:900,
}})
const html=await readFile(directory+'/index.html','utf8')
const script=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const style=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const asset=match=>readFile(directory+'/'+match[1],'utf8')
const js=await asset(script)
const css=await asset(style)
const notice='three\n'+await readFile('node_modules/three/LICENSE','utf8')
await writeFile(directory+'/THIRD-PARTY.txt',notice)
const logo='data:image/svg+xml;base64,'+(await readFile('race-time.svg')).toString('base64')
const bundled=html.replace(/(?:\.\/|\/)(?:assets\/)?race-time(?:-[^"]+)?\.svg/,logo)
  .replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace(style[0],()=>'<style>'+css+'</style>')
  .replace('</body>',()=>'<template id="licenses">'+notice.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
const bytes=Buffer.byteLength(bundled)
if(bytes>=5_000_000){
  console.error(`${output} is ${bytes} bytes, over the 5,000,000 byte budget`)
  process.exit(1)
}
if(bytes>3_000_000)console.warn(`Warning: ${output} is ${bytes} bytes, above 3,000,000`)
await writeFile(output+'.tmp',bundled)
await rename(output+'.tmp',output)
console.log(output+' · '+bytes+' bytes')
