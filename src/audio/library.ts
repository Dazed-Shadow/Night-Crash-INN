import { MANIFEST, parseManifest, type Recording } from './manifest.ts'

const assetRoot = './assets/after-hours/'
const storeName = 'recordings'
const catalogKey = '#catalog'

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('race-time-after-hours', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function read(key: string) {
  const db = await database()
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction(storeName).objectStore(storeName).get(key)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally { db.close() }
}

// Validate the whole batch before opening a write transaction. A partial folder
// or quota error must leave the previous library playable.
export async function readFolder(files: File[]) {
  const path = (f: File) => f.webkitRelativePath || f.name
  const manifests = files.filter(f => f.name === MANIFEST)
  if (manifests.length !== 1) throw Error('Choose a folder with one ' + MANIFEST)
  const manifest = manifests[0]
  const root = path(manifest).slice(0, -MANIFEST.length)
  const tracks = parseManifest(JSON.parse(await manifest.text()))
  if (!tracks.length) throw Error('The manifest has no tracks')
  const entries = new Map(files.map(f => [path(f), f]))
  const recordings = tracks.map(track => {
    const file = entries.get(root + track.file)
    if (!file?.size) throw Error('Missing or empty ' + track.file)
    return { track, file }
  })
  return recordings
}

export async function importFolder(files: File[]) {
  const entries = await readFolder(files)
  const db = await database()
  try {
    const catalog = await new Promise<Recording[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite')
      const store = tx.objectStore(storeName)
      const request = store.get(catalogKey)
      let next: Recording[]
      request.onsuccess = () => {
        const additions = entries.map(e => e.track)
        const ids = new Set(additions.map(t => t.id))
        const old: Recording[] = request.result ?? []
        next = [...additions, ...old.filter(t => !ids.has(t.id))]
        for (const { track, file } of entries) store.put(file.slice(), track.id)
        store.put(next, catalogKey)
      }
      tx.oncomplete = () => resolve(next)
      tx.onabort = () => reject(tx.error ?? Error('Could not save recordings on this device'))
    })
    return { catalog, count: entries.length }
  } finally { db.close() }
}

const hosted = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol)
export async function loadLibrary() {
  const saved = async () => {
    const tracks = await read(catalogKey)
    return tracks ? parseManifest({ tracks }) : []
  }
  const builtIn = async () => {
    const embedded = document.getElementById('after-hours-manifest')
    if (embedded) return parseManifest(JSON.parse(embedded.textContent || ''))
    if (hosted()) {
      const response = await fetch(assetRoot + MANIFEST)
      if (response.ok) return parseManifest(await response.json())
    }
    return []
  }
  const [imports, bundled] = await Promise.all([saved().catch(() => []), builtIn().catch(() => [])])
  return { imports, bundled }
}

export type Decoded = { track: Recording; buffer: AudioBuffer; source: 'Imported' | 'Embedded' | 'Hosted' }

// Decode just the active title. Failed codecs and damaged overrides fall through
// to the next source, including its own cue sheet if the file differs.
export async function decodeRecording(c: AudioContext, imported?: Recording, bundled?: Recording): Promise<Decoded | null> {
  async function decode(track: Recording, source: Decoded['source'], data: ArrayBuffer): Promise<Decoded> {
    const buffer = await c.decodeAudioData(data)
    const slices = track.slices.filter(s => s.startSec < buffer.duration)
    if (!slices.length) throw Error('No playable slices')
    return { track: { ...track, slices }, buffer, source }
  }
  if (imported) {
    try {
      const blob = await read(imported.id)
      if (blob instanceof Blob) return await decode(imported, 'Imported', await blob.arrayBuffer())
    } catch { /* unavailable storage or codec */ }
  }
  if (bundled) {
    try {
      const payload = document.getElementById('aac-' + bundled.id)?.textContent
      if (payload) {
        const raw = atob(payload)
        const bytes = new Uint8Array(raw.length)
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
        return await decode(bundled, 'Embedded', bytes.buffer)
      }
    } catch { /* try a hosted copy */ }
    if (hosted()) {
      try {
        const path = bundled.file.split('/').map(encodeURIComponent).join('/')
        const response = await fetch(assetRoot + path)
        if (response.ok) return await decode(bundled, 'Hosted', await response.arrayBuffer())
      } catch { /* use the live score */ }
    }
  }
  return null
}
