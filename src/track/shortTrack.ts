import type { TrackDef } from './track.ts'

export const SHORT_TRACK: TrackDef = {
  id: 'short',
  name: 'Short Track',
  topSpeed: 66,
  halfWidth: 8,
  apronWidth: 4,
  lanes: [-3, 3],
  laps: 10,
  segments: [
    { kind: 'straight', length: 120, bank: 6 },
    { kind: 'arc', radius: 90, angle: Math.PI, bank: 26 },
    { kind: 'straight', length: 120, bank: 6 },
    { kind: 'arc', radius: 90, angle: Math.PI, bank: 26 },
  ],
}
