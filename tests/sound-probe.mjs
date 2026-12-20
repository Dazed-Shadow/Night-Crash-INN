import { renderSound } from '../src/audio/signatures.ts'
import { FX_RATE } from '../src/audio/sample.ts'

// Match samples from the *portable file*, including the end of the phrase,
// rather than counting unrelated motors, nearby traffic or the radio.
export async function probe(page, keys) {
  const refs = keys.map(key => {
    const data = renderSound(key)
    const indices = Array.from({length:24}, (_, i) => Math.floor(data.length * (i+.5)/24))
    return { key, length:data.length, values:indices.map(i=>[i,data[i]]) }
  })
  await page.evaluate(({refs, rate}) => {
    const start = AudioBufferSourceNode.prototype.start
    window.effectStarts = []
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.buffer?.sampleRate === rate && !this.loop) {
        const data = this.buffer.getChannelData(0)
        for (const {key,length,values} of refs) {
          if (length === data.length && values.every(([i,v])=>Math.abs(data[i]-v)<.0001))
            window.effectStarts.push(key)
        }
      }
      return start.apply(this,args)
    }
  }, {refs, rate:FX_RATE})
}

export function hear(page, key) {
  return page.waitForFunction(k=>window.effectStarts.includes(k), key, {timeout:2500})
}
