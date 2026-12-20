import type { CarState, SimEvent } from '../sim/types.ts'
import type { Track } from '../track/track.ts'
import { fwd } from '../sim/draft.ts'
import type { Sound } from './signatures.ts'

export type Strike = (sound: Sound, rank: number, level?: number, pan?: number, delay?: number, rate?: number) => void

// A low rank can yield its slot to a higher one. Nearby rivals get rank zero.
// Positions use the same wrap as drafting so the finish line has no audio seam.
export function raceSounds(events: SimEvent[], playerId: number, cars: CarState[], track: Track,
                           strike: Strike, duck: (time:number,wreck?:boolean,gentle?:boolean)=>void,
                           soul: ()=>void, legacy: (kind: SimEvent['kind'])=>void) {
  const me = cars[playerId]
  const proximity = (c?: CarState) => me && c ? Math.max(0, 1 - Math.abs(fwd(track, me, c)) / 30) : 0
  const side = (x = 0) => Math.min(.74, Math.max(-.74, (x - (me?.x ?? 0)) * .15))
  const warned = () => { duck(.45); strike('warn', 6) }

  for (const e of events) {
    const local = e.a === playerId, target = e.b === playerId
    const a = cars[e.a], b = e.b === undefined ? undefined : cars[e.b]
    const other = local ? b : a
    const direct = local || target
    const volume = direct ? 1 : .4 * Math.max(proximity(a), proximity(b))
    const pan = other ? side(other.x) : 0
    const p = e.power

    if (e.kind === 'form') {
      const choice = a?.mc?.form?.active
      if (choice) {
        if (local) duck(.32, false, true)
        strike(`${choice.variant ? 'alt' : 'form'}:${choice.def.id}`, local ? 5 : 0,
          local ? 1 : .56 * volume, local ? 0 : pan)
      }
      continue
    }
    if (p?.phase === 'pickup') {
      if (local) strike(`pocket:${p.id}`, 3)
      continue
    }
    if (p?.phase === 'launch') {
      // A reflected Pulse is a new incoming threat. A player's own bomb also
      // emits a warning event, handled below without a false danger alarm.
      if ((target && p.id === 'pulse') || (e.threatensPlayer && p.id === 'thunder')) warned()
      if (direct || p.id !== 'pulse') {
        const rate = p.mode === 'rear' ? .82 : p.mode === 'wide' ? 1.18 : 1
        strike(`launch:${p.id}`, local ? 4 : target ? 2 : 0,
          local ? 1 : target ? .61 : .66 * volume, local ? 0 : pan, 0, rate)
      }
      continue
    }
    if (p?.phase === 'detonate') {
      if (events.some(hit => hit.b === e.a && (local || hit.a === playerId) &&
          hit.power?.phase === 'hit' && hit.power.id === 'bomb')) continue
      const d = Math.abs(track.wrap(p.at.s - me.s + track.length / 2) - track.length / 2)
      if (local || d < 30) strike('hit:bomb', local ? 2 : 0, local ? .7 : .44 * (1 - d / 30), side(p.at.x))
      continue
    }
    if (e.kind === 'warning' || (e.kind === 'pulse' && target)) {
      if (direct && !(local && target)) warned()
      continue
    }
    if (e.kind === 'soul' && local) { soul(); continue }
    if (e.kind === 'block' || e.kind === 'dodge') {
      if (direct) strike(e.kind, 3, local ? 1 : .66, local ? 0 : pan, p?.id === 'hook' ? .15 : 0)
      continue
    }
    if (p?.phase === 'hit' && direct) {
      strike(`hit:${p.id}`, local ? 4 : 3, local ? 1 : .76, local ? 0 : pan, p.id === 'hook' ? .155 : 0)
      if (e.kind !== 'wreck') continue
    }
    if (e.kind === 'wreck') {
      if (local) {
        duck(me?.mc?.aftertouch || 1.8, true)
        strike('wreck', 5, p ? .78 : 1, 0, p ? .067 : 0)
      } else if (!target) strike('crash', 0, volume, pan)
      continue
    }
    if (e.kind === 'takedown') {
      // Victims already hear their wreck.
      if (local) { duck(.55); strike('takedown', 4, .9, 0, .08) }
      continue
    }
    if (e.kind === 'patch' && local) {
      if (e.formReady) strike('ready', 3)
      else if (p?.phase === 'pull') strike('pull', 1)
      else if (e.patchIndex !== undefined) strike(`chip:${e.patchIndex}`, 2)
      else legacy('patch')
      continue
    }
    if (p?.phase === 'pull' && local) { strike('pull', 1); continue }
    switch (e.kind) {
      case 'wall':
        strike('wall', local ? 2 : 0, volume, side(a?.x))
        break
      case 'shunt':
        strike(b ? 'shunt' : 'dash', direct ? 2 : 0, volume, local && !b ? 0 : pan)
        break
      case 'sideswipe':
        if (events.some(x => x.kind === 'shunt' && x.a === e.a && x.b === e.b)) break
        strike('sideswipe', direct ? 1 : 0, volume, pan)
        break
      case 'crash':
        strike('crash', direct ? 2 : 0, volume, pan)
        break
      case 'bumpDraft':
        if (direct) strike('bumpDraft', 1, 1, pan)
        break
      default:
        if (local) legacy(e.kind)
    }
  }
}
