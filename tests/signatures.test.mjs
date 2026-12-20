import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderSound } from '../src/audio/signatures.ts'
import { FX_RATE } from '../src/audio/sample.ts'
import { FORMS } from '../src/data/forms.ts'
import { ITEMS } from '../src/data/items.ts'

const sounds = [
  ...ITEMS.flatMap(({id}) => ['pocket:'+id, 'launch:'+id]),
  ...FORMS.flatMap(({id}) => ['form:'+id, 'alt:'+id]),
  ...['oil','spikes','pulse','bomb','hook','thunder','scythe'].map(id=>'hit:'+id),
  ...Array.from({ length:6 }, (_,i)=>'chip:'+i),
  'warn','block','dodge','pull','ready','return','bumpDraft','wall','sideswipe',
  'dash','shunt','crash','wreck','takedown'
]

test('all power, form and impact samples have distinct waveforms, bounded peaks and clean endpoints', () => {
  const played = new Map()
  let bytes = 0
  for (const sound of sounds) {
    const data = renderSound(sound)
    assert.ok(data.length > .08*FX_RATE && data.length < 1.2*FX_RATE, sound)
    let peak = 0, total = 0
    for (const x of data) { peak = Math.max(peak,Math.abs(x)); total += x*x }
    assert.ok(peak > .15 && peak <= .65, sound)
    assert.ok(Math.sqrt(total/data.length) > .01, sound)
    assert.ok(Math.abs(data[0]) < .0001 && Math.abs(data.at(-1)) < .0001, sound)
    for (const [id, other] of played) {
      if (data.length === other.length) assert.notDeepEqual(data, other, id+' vs '+sound)
    }
    played.set(sound, data)
    bytes += data.byteLength
  }
  assert.ok(bytes < 3 * 1024 * 1024, 'Keep the entire mono sample bank under 3 MiB')
})
