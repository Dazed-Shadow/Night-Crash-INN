import { copyFile, mkdir, open, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { MANIFEST, parseManifest } from './src/audio/manifest.ts'

const folder = 'assets/after-hours'
const leanName = 'Night Crash Inn.html'
const fullName = 'Night Crash Inn - After Hours.html'

export function leanBytes(html) {
  const bytes = Buffer.byteLength(html)
  if (bytes >= 4_500_000) throw Error(leanName + ' is ' + bytes + ' bytes, over the < 4,500,000 byte budget')
  return bytes
}

export async function writeEditions(root, html) {
  const bytes = leanBytes(html)
  if (bytes > 3_000_000) console.warn('Warning: ' + leanName + ' is above 3,000,000 bytes')
  const lean = join(root, leanName)
  await writeFile(lean + '.tmp', html)
  await rename(lean + '.tmp', lean)
  console.log(leanName + ' · ' + bytes + ' bytes')

  const assets = join(root, folder)
  const hosted = join(root, 'dist', folder)
  let raw
  try {
    raw = await readFile(join(assets, MANIFEST), 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    // Avoid a missing-asset request in a hosted build without a soundtrack.
    await mkdir(hosted, { recursive: true })
    await writeFile(join(hosted, MANIFEST), '{"tracks":[]}')
    return
  }
  const tracks = parseManifest(JSON.parse(raw))
  const manifest = JSON.stringify({ tracks })
  await mkdir(hosted, { recursive: true })
  await writeFile(join(hosted, MANIFEST), manifest)
  const full = join(root, fullName)
  const end = html.lastIndexOf('</body>')
  if (end < 0) throw Error('Missing closing body tag')
  // Never construct one enormous JS string containing the whole soundtrack.
  const out = await open(full + '.tmp', 'w')
  try {
    await out.writeFile(html.slice(0, end))
    await out.writeFile('<script type="application/json" id="after-hours-manifest">' +
      manifest.replaceAll('<', '\\u003c') + '</script>\n')
    for (const { id, file } of tracks) {
      const target = join(hosted, file)
      await mkdir(dirname(target), { recursive: true })
      await copyFile(join(assets, file), target)
      const data = await readFile(target)
      await out.writeFile('<script type="application/octet-stream" id="aac-' + id + '">')
      await out.writeFile(data.toString('base64'))
      await out.writeFile('</script>\n')
    }
    await out.writeFile(html.slice(end))
  } finally {
    await out.close()
  }
  await rename(full + '.tmp', full)
  console.log(fullName + ' · ' + tracks.length + ' recordings')
}

// Build a conventional Vite distribution and a portable file with no runtime fetches.
// A separate root lets the offline test run the same pipeline on a small fixture.
export async function buildGame(root = process.cwd(), { study = false, playtest = false } = {}) {
  if (playtest && study) throw Error('Choose one edition')
  const { build } = await import('vite')
  const directory = study ? join(root, 'reports', 'generation-ii', 'dist') : join(root, 'dist')
  await build({ root, base: './', define: { 'import.meta.env.NCI_REVIEW': JSON.stringify(study) }, build: {
    outDir: directory,
    assetsInlineLimit: 1_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: 900,
  } })
  const html = await readFile(join(directory, 'index.html'), 'utf8')
  const script = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
  const style = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
  if (!script || !style) throw Error('Expected one bundled JS and CSS entry')
  const asset = match => readFile(join(directory, match[1]), 'utf8')
  const js = await asset(script)
  const css = await asset(style)
  const notice = (await Promise.all(['three', '@fontsource/barlow-condensed', '@fontsource/tomorrow'].map(async pkg =>
    pkg + '\n' + await readFile(new URL('./node_modules/' + pkg + '/LICENSE', import.meta.url), 'utf8')))).join('\n\n')
  await writeFile(join(directory, 'THIRD-PARTY.txt'), notice)
  // Use the normal web bundle. Add only the empty, browser-local notebook.
  // Stop before reading any creator files or rewriting the portable releases.
  if (playtest) {
    const notes = await readFile(join(root, 'src/study/playtest.html'), 'utf8')
    await writeFile(join(directory, 'index.html'), html.replace('</body>', () => notes + '</body>'))
    return
  }
  const logo = 'data:image/svg+xml;base64,' + (await readFile(new URL('./night-crash-inn.svg', import.meta.url))).toString('base64')
  const bundled = html.replace(/(?:\.\/|\/)(?:assets\/)?night-crash-inn(?:-[^"]+)?\.svg/, logo)
    .replace(script[0], () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
    .replace(style[0], () => '<style>' + css + '</style>')
    .replace('</body>', () => '<template id="licenses">' + notice.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</template></body>')
  // Review the current source offline without rewriting any release edition.
  if (study) {
    const file = join(dirname(directory), 'Night Crash Inn - Generation II.html')
    const notes = await readFile(join(root, 'src/study/playtest.html'), 'utf8')
    // A private addressee belongs only to this local study. Keep it out of
    // the production distribution, practice file, save data and photos.
    let addressee = ''
    try {
      addressee = (await readFile(join(root, 'assets', 'creator', 'dedication.txt'), 'utf8')).trim()
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    const preview = bundled.replace('</body>', () => notes + '</body>')
    const name = addressee.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
    // Only the full private study gets the family print. A fresh checkout
    // has no artwork in assets/creator and keeps the original single bill.
    let tags = name ? '<meta name="inn-dedication" content="'+name+'">' : ''
    for (const key of ['first-reel','cocoon']) {
      try {
        const print = await readFile(join(root, 'assets', 'creator', key+'.webp'))
        if (print.toString('ascii',0,4)!=='RIFF' || print.toString('ascii',8,12)!=='WEBP') throw Error('Invalid family print')
        tags += '<meta name="inn-'+key+'" content="data:image/webp;base64,'+print.toString('base64')+'">'
        if (key==='cocoon') {
          const label = (await readFile(join(root, 'assets', 'creator', 'cocoon.txt'), 'utf8')).trim()
          tags += '<meta name="inn-caption" content="'+label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')+'">'
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
    }
    // The new tribute art follows the same private screening as the first
    // reel. Keep it out of practice, Vite previews and public editions.
    if (tags.includes('name="inn-first-reel"')) {
      for (const key of ['christine','psycho','key','bell']) {
        const art = await readFile(join(root, 'src', 'ui', 'posters', key+'.webp'))
        tags += '<meta name="inn-'+key+'" content="data:image/webp;base64,'+art.toString('base64')+'">'
      }
    }
    const personal = preview.replace('</head>', () => tags + '</head>')
    const drill = join(dirname(directory), 'Driving Practice.html')
    const practiceStyle = await readFile(join(root, 'src/study/recovery.css'), 'utf8')
    await writeFile(drill + '.tmp', preview.replace('</head>', () =>
      '<meta name="aftertouch-practice"><style>' + practiceStyle + '</style></head>'))
    await rename(drill + '.tmp', drill)
    const bytes = leanBytes(personal)
    await writeFile(file + '.tmp', personal)
    await rename(file + '.tmp', file)
    console.log('Generation II study · ' + bytes + ' bytes')
    return
  }
  await writeEditions(root, bundled)
  // Keep the old file URL usable for browser profiles that isolate local
  // saves per path. The canonical download and web build use the new name.
  if (resolve(root) === import.meta.dirname) {
    const previous = join(root, 'RACE TIME.html')
    await copyFile(join(root, leanName), previous + '.tmp')
    await rename(previous + '.tmp', previous)
  }
}

if (import.meta.main) await buildGame(process.cwd(), { study: process.argv.includes('--study') })
