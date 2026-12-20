import type { PowerId } from '../sim/types.ts'
import { sample, type Sample } from './sample.ts'

export type Contact = 'bumpDraft' | 'wall' | 'sideswipe' | 'dash' | 'shunt' | 'crash' | 'wreck' | 'takedown'
export type Sound = Contact | 'warn' | 'block' | 'dodge' | 'pull' | 'ready' | 'return'
  | `chip:${number}` | `form:${string}` | `alt:${string}`
  | `pocket:${PowerId}` | `launch:${PowerId}` | `hit:${PowerId}`

// The pocket snaps shut on a two-note hint of the weapon's full sound.
const tokens: Record<PowerId, [number, number]> = {
  nitro:[392,784], shield:[660,990], pulse:[880,440], oil:[370,247], bomb:[294,196],
  hook:[740,554], magnet:[494,740], spikes:[1175,880], scythe:[988,1318], thunder:[523,262],
}

function launch(id: PowerId, {tone, noise, thump, bell}: Sample) {
  switch (id) {
    case 'nitro': // exhaust cough, then the sustained jet
      thump(0, 156, .17)
      noise(.035, .64, 320, 3300, 1.6, .15, 1, 1.4)
      tone(.04, .56, 115, 790, .41, .08, 1.6, .25)
      break
    case 'shield':
      bell(0, .55, 660, .5)
      bell(.066, .55, 990, .36)
      tone(.035, .62, 210, 330, .38, .14)
      tone(.035, .62, 205, 334, .31, .14)
      break
    case 'pulse':
      for (const t of [0, .105, .21]) {
        tone(t, .22, 890, 136, .42, .005, 1.2, .19)
        tone(t, .15, 445, 72, .33)
      }
      break
    case 'oil':
      noise(0, .44, 3200, 410, 1.1, .02)
      for (const [i, pitch] of [370,244,320,205,174].entries())
        tone(.019 + i * .064, .091, pitch * .58, pitch * 1.65, .59, .005, 1.6, .34)
      break
    case 'bomb':
      thump(0, 192, .26)
      tone(.025, .33, 294, 104, .48, .02, 1.5, .19)
      for (const t of [.125, .24, .33, .4]) {
        noise(t, .078, 5100, 1740, .63)
        bell(t, .058, 980, .35, 2.62)
      }
      break
    case 'hook':
      noise(0, .3, 550, 3900, 1.2, .06)
      for (const [i,t] of [0,.03,.07,.12,.18,.25].entries())
        bell(t, .11, i % 2 ? 554 : 740, .44, 2.72)
      break
    case 'magnet':
      for (const t of [0,.16,.32]) {
        tone(t, .28, 178, 740, .34, .06, 1.6, .2)
        tone(t, .28, 184, 753, .34, .06)
      }
      break
    case 'spikes':
      for (const [i, t] of [0,.088,.176].entries()) {
        noise(t, .1, 4900, 1800, 1.15)
        bell(t, .13, 1175 - 144 * i, .36, 1.56)
        thump(t, 290, .09, .57)
      }
      break
    case 'scythe':
      noise(0, .32, 700, 5800, 1.28, .09, 1.8)
      tone(.04, .22, 532, 2170, .28, .065)
      bell(.123, .49, 1318, .31, 1.42)
      bell(.136, .43, 1326, .23, 1.42)
      break
    case 'thunder':
      for (let i = 0; i < 7; i++) {
        const t = i * .081
        noise(t, .093, 3800, 1140, .62 + i * .08)
        tone(t, .09, 220 + i * 72, 635 + i * 95, .28, .003, 2, .39)
      }
      noise(.16, .69, 170, 1270, 1.9, .21)
      break
  }
}

function impact(id: PowerId, {tone, noise, bell, thump}: Sample) {
  switch (id) {
    case 'bomb':
      thump(0, 128, .68)
      noise(0, .74, 2900, 110, 1.84, .003, .7, 2.8)
      thump(.087, 90, .36, .65)
      break
    case 'oil':
      tone(0, .38, 740, 102, .45, .03, 1.4, .25)
      noise(0, .39, 2200, 505, 1.5)
      break
    case 'thunder':
      noise(0, .38, 6700, 510, 2.5)
      for (const t of [0,.053,.17,.27]) thump(t, 145 - 196 * t, .42, 1 - t * 2.2)
      break
    case 'hook':
      thump(0, 238, .22)
      bell(.016, .305, 554, .48, 2.72)
      break
    case 'scythe':
      noise(0, .21, 4900, 510, 1.72)
      tone(0, .34, 1318, 332, .5, .008)
      break
    case 'spikes':
      for (const t of [0,.052,.09]) thump(t, 330, .096)
      noise(.074, .49, 3400, 1100, .86)
      break
    default: // Pulse lands with a double electronic punch
      thump(0, 184, .23)
      tone(.069, .23, 440, 71, .82, .002, 2, .45)
  }
}

// A common latch, a body specific to the form, then a different resolution
// for a variant. The notes are short enough to leave the radio in front.
function transform(id: string, alt: boolean, {tone, noise, bell, thump}: Sample) {
  thump(0, 230, .14, .74)
  noise(.02, .21, 340, 4100, .94, .115)
  if (alt) {
    bell(.065, .175, 1175, .3)
    bell(.13, .175, 1568, .26)
  }
  const t = .16
  switch (id) {
    case 'comet':
      noise(t, .83, 180, 4100, 1.55, .22, 1, 1.45)
      tone(t, .72, 97, alt ? 1568 : 784, .42, .095, 1.42, .32)
      if (alt) thump(.52, 160, .53)
      break
    case 'bastion':
      for (const [i,d] of (alt ? [0,.1,.2,.3,.46] : [0,.155,.34]).entries()) {
        thump(t+d, 212 - i*24, .26)
        bell(t+d, .26, 436 - i*36, .32, 2.71)
        noise(t+d, .11, 4200, 570, .97)
      }
      break
    case 'specter':
      for (const [i,f] of [294,440,588].entries()) {
        tone(t+i*.08, .72, f*.73, f, .33, .16)
        tone(t+i*.08, .72, f*.75, f+7, .28, .14)
      }
      if (alt) tone(.52, .57, 1175, 292, .36, .085)
      break
    case 'oracle':
      for (const [i,f] of (alt ? [989,740,554,370] : [370,554,740,989]).entries()) {
        bell(t+i*.1, .5, f, .5, 2.02)
        bell(t+i*.1+.155, .39, f/2, .17)
      }
      break
    case 'tempest':
      for (let i=0; i<9; i++) {
        const at = t + i*.061
        noise(at, .096, 5100, 320, 1.36)
        tone(at, .084, i%2 ? 920 : 564, 180, .37, .002, 1.65, .34)
      }
      if (alt) { thump(.54, 138, .56); thump(.64, 110, .46, .85) }
      break
    case 'warden':
      bell(t, .64, 392, .49)
      bell(t+.18, .7, 587, .41)
      tone(t, .85, 195, 196, .38, .16)
      if (alt) {
        bell(.52, .57, 784, .33)
        tone(.46, .58, 105, 98, .41, .062, 1.6, .38)
      }
      break
    case 'eclipse':
      tone(t, .73, 529, 52, .54, .06, 1.3, .38)
      tone(t, .73, 499, 50, .45, .06, 1.3)
      noise(t, .74, 4400, 147, .88, .15)
      if (alt) { thump(.66, 91, .45); tone(.71, .41, 110, 660, .46, .035) }
      break
    default: throw new Error('Unknown form ' + id)
  }
}

export function renderSound(key: Sound): Float32Array {
  const s = sample()
  const { tone, noise, thump, bell, finish } = s
  const [family, id] = key.split(':')
  switch (family) {
    case 'pocket': {
      const [a,b] = tokens[id as PowerId]
      noise(0, .066, 3100, 670, .8)
      bell(.012, .15, a, .43)
      bell(.092, .23, b, .53)
      return finish(.29)
    }
    case 'launch':
      launch(id as PowerId, s)
      return finish(.42)
    case 'hit':
      impact(id as PowerId, s)
      return finish(.49)
    case 'alt': case 'form':
      transform(id, family === 'alt', s)
      return finish(.46)
    case 'return':
      tone(0, .32, 494, 138, .36, .018)
      thump(.17, 179, .14, .48)
      return finish(.235)
    case 'chip': {
      const f = [784,392,587,988,494,1175][Number(id)] ?? 660
      bell(0, .16, f, .42)
      return finish(.18)
    }
    case 'ready':
      for (const [i, f] of [587,784,1175].entries()) bell(i*.064, .24, f, .46)
      return finish(.288)
    case 'pull':
      tone(0, .19, 370, 740, .43, .036)
      return finish(.2)
    case 'warn':
      for (const t of [0,.125]) tone(t, .097, 1160, 770, .5, .004, 1.45, .25)
      return finish(.4)
    case 'block':
      bell(0, .42, 990, .56, 2.26)
      thump(0, 227, .13, .6)
      return finish(.39)
    case 'dodge':
      noise(0, .28, 3300, 820, .88, .045)
      tone(.02, .21, 739, 392, .27)
      return finish(.22)
    case 'dash':
      noise(0, .21, 240, 1800, 1.3, .038)
      tone(0, .22, 108, 310, .51, .01, 1.75, .21)
      return finish(.33)
    case 'bumpDraft':
      thump(0, 148, .147)
      thump(.04, 265, .083, .32)
      return finish(.305)
    case 'sideswipe':
      noise(0, .23, 1600, 3640, 1.24, .014, 1.55)
      tone(.006, .18, 784, 510, .17)
      return finish(.27)
    case 'wall':
      thump(0, 163, .23)
      for (const t of [.012,.046,.099]) bell(t, .16, 470+t*1200, .33, 2.36)
      noise(.027, .33, 3200, 870, 1.02)
      return finish(.46)
    case 'shunt':
      thump(0, 206, .23)
      bell(.018, .19, 317, .52, 2.62)
      noise(.05, .21, 1300, 390, 1.2)
      return finish(.49)
    case 'crash': case 'wreck': case 'takedown':
      thump(0, 174, .39)
      noise(0, .42, 3050, 510, 2.1)
      thump(.056, 122, .32, .74)
      for (const t of [.074,.12,.192,.26]) {
        noise(t, .12, 4100, 1530, 1.06-t*3)
        bell(t, .14, 580+t*2400, .29-t, 2.68)
      }
      if (key === 'wreck') tone(.036, .76, 278, 46, .44, .065, 1.7, .3)
      if (key === 'takedown') {
        bell(.14, .23, 440, .53)
        bell(.228, .3, 660, .49)
      }
      return finish(key === 'crash' ? .52 : .64)
    default: throw new Error('Unknown sound ' + key)
  }
}
