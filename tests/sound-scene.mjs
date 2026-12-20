import { createAudio } from '../src/audio/audio.ts'
import { motorRevs } from '../src/sim/handling.ts'
import { FORMS } from '../src/data/forms.ts'
import { ITEMS } from '../src/data/items.ts'
import { CHASSIS } from '../src/data/chassis.ts'

// The fixture advances the offline clock in small steps to drive revs, the
// four-voice allocator, pan, recovery and priority through the real event API.
export async function render({mp3, volume}) {
  const rate = 44100, length = 32 * rate
  const c = new OfflineAudioContext(2, length, rate)
  const pause = c.suspend.bind(c), resume = c.resume.bind(c)
  const music = mp3 ? await c.decodeAudioData(Uint8Array.from(atob(mp3), x=>x.charCodeAt(0)).buffer) : null
  Object.defineProperties(c, {
    state: {get: () => 'running'},
    resume: {value: async () => {}},
  })
  const audio = createAudio({makeContext: () => c})
  // Substitute a fixed excerpt for the live radio transport. The real music
  // filter, ducking, volume stages and master still process the signal.
  audio.radio.connect = (_, output) => {
    if (!music) return
    const deck = c.createBufferSource()
    deck.buffer = music
    const fade = c.createGain()
    fade.gain.setValueAtTime(0, 0)
    fade.gain.setValueAtTime(0, .8)
    fade.gain.linearRampToValueAtTime(1, 2.8)
    fade.gain.setValueAtTime(1, 30.6)
    fade.gain.linearRampToValueAtTime(0, 31.95)
    deck.connect(fade).connect(output)
    deck.start(0, 32)
  }
  audio.setMix(1, volume)
  audio.unlock()
  const me = {s:0,x:0,id:0, mc:{form:{active:null}, loadout:{chassisId:'classic-stock'}, aftertouch:1.2}}
  const rival = {s:6,x:3,id:1, mc:{form:{active:null}}}
  const track = {length:1000,wrap:n=>(n+1000)%1000}
  const event = (kind, a=0, b=undefined, power=undefined) =>
    audio.onEvents([{kind,a,b,power}],0,[me,rival],track)
  const effects = new Map()
  for (let i=0; i<10; i++) {
    const id = ITEMS[i].id
    effects.set(65+i*11, () => event('pickup',0,undefined,{id,phase:'pickup'}))
    effects.set(69+i*11, () => event('item',0,undefined,{id,phase:'launch',mode:'front'}))
    if (['pulse','bomb','hook','spikes','thunder'].includes(id))
      effects.set(74+i*11, () => event('hit',1,0,{id,phase:'hit'}))
  }
  function advance(n) {
    const t = n / 10
    if (n === 30) event('bumpDraft',0,1)
    if (n === 35) event('sideswipe',1,0)
    if (n === 40) event('wall')
    if (n === 48) event('shunt',0,1)
    if (n === 53) event('wreck',0,1)
    effects.get(n)?.()
    if (n === 175) event('patch')
    if (n === 179) audio.onEvents([{kind:'patch',a:0,formReady:true}],0,[me,rival],track)
    if (n>=184 && n<=250 && (n-184)%11===0) {
      const i = (n-184)/11
      me.mc.form.active = {def:FORMS[i], variant:!!(i%2)}
      event('form')
    }
    if (n===262) me.mc.form.active=null
    if (n===268) event('pulse',1,0,{phase:'launch',id:'pulse'})
    if (n===272) event('block',0,1)
    if (n>=275 && n<305) me.mc.loadout.chassisId=CHASSIS[Math.floor((n-275)/5)].id
    if (n===305) for(const kind of ['crash','sideswipe','wall','shunt','takedown','warning'])event(kind,0,1)
    audio.setEngine(motorRevs(Math.min(.999, t*.37)),0,n<310,me)
    audio.setScrape(n>=40 && n<=43,n>=35 && n<39?8:0)
  }
  advance(0)
  let stop = pause(.1)
  const done = c.startRendering()
  for (let n=1;n<320;n++) {
    await stop
    advance(n)
    if (n<319) stop=pause((n+1)/10)
    await resume()
  }
  const out = await done
  const left = out.getChannelData(0), right=out.getChannelData(1)
  const samples = new Int16Array(length*2)
  let peak = 0
  for(let i=0;i<length;i++) {
    peak=Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
    samples[i*2] = Math.round(32767*left[i])
    samples[i*2+1] = Math.round(32767*right[i])
  }
  function rms(start,end) {
    const x = left.subarray(Math.floor(start*rate),Math.floor(end*rate))
    return Math.sqrt(x.reduce((sum,v)=>sum+v*v,0)/x.length)
  }
  const bytes = new Uint8Array(samples.buffer)
  let str=''
  for (let i=0; i<bytes.length; i+=16384) str+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return {pcm:btoa(str),peak, engine:rms(.27,.72),music:rms(31.28,31.53),mix:rms(2,30)}
}
