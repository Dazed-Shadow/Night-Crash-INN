import type { Segment, TrackDef } from '../track/track.ts'

export type TourStop = {
  id: string
  city: string
  state: string
  venue: string
  event: string
  theme: string
  accent: string
  track: TrackDef
}

const straight = (length: number, bank = 3): Segment => ({ kind: 'straight', length, bank })
const arc = (radius: number, bank: number, angle = Math.PI): Segment => ({ kind: 'arc', radius, bank, angle })

// The last 96 m of the home straight hold eight rows of cars and the chase camera.
// Equal tangents between two different end radii give Darlington its egg shape.
function oval(length: number, radius: number, bank: number, farRadius = radius): Segment[] {
  const offset = 2 * Math.atan((farRadius - radius) / length)
  return [
    straight(length - 96), arc(radius, bank, Math.PI - offset),
    straight(length), arc(farRadius, bank, Math.PI + offset), straight(96),
  ]
}

function brickyard(): Segment[] {
  const end = () => [arc(193, 10, Math.PI / 2), straight(298, 4), arc(193, 10, Math.PI / 2)]
  return [straight(999), ...end(), straight(1095), ...end(), straight(96)]
}

// Lengths are in metres, speeds in m/s. Brawl lap counts include the Showdown.
function stop(
  id: string, city: string, state: string, venue: string, accent: string,
  event: string, theme: string, topSpeed: number, laps: number, halfWidth: number, segments: Segment[],
): TourStop {
  return {
    id, city, state, venue, event, accent, theme,
    track: { id, name: venue, topSpeed, laps, halfWidth, apronWidth: 4, lanes: [-3, 3], segments },
  }
}

export const TRACKS: TourStop[] = [
  stop('daytona', 'Daytona Beach', 'FL', 'Daytona Deadlight', '#26ffe6',
    'Phantom Slipstream', 'Draft 35% faster and leave a ghost trail on slingshots.',
    84, 4, 10, oval(904, 355, 31)),
  stop('vegas', 'Las Vegas', 'NV', 'Vegas Phantom 400', '#ff63cf',
    'Roulette Gates', 'Take cyan for safety or risk crimson for double patches or a trap.',
    77, 5, 9, oval(683, 264, 20)),
  stop('talladega', 'Lincoln', 'AL', 'Talladega Tombstone', '#ff495b',
    'The Big One', 'Takedown shockwaves spread 50% wider.',
    89, 4, 11, oval(995, 368, 33)),
  stop('charlotte', 'Concord', 'NC', 'Charlotte Crypt 600', '#b591ff',
    'Midnight Shift', 'Speed, patches and Scrap increase as night falls each lap.',
    78, 5, 9, oval(741, 274, 24)),
  stop('indy', 'Speedway', 'IN', 'Brickyard Banshee', '#8dff2b',
    'Cursed Bricks', 'Boost or shunt over the bricks for Scrap and a 25% refill.',
    77, 4, 8, brickyard()),
  stop('darlington', 'Darlington', 'SC', 'Darlington Dread', '#ff8a2b',
    'Darlington Stripe', 'Stay within 0.7 m of the outer wall in turns for double Boost charge.',
    61, 5, 8, oval(571, 164, 24, 218)),
  stop('bristol', 'Bristol', 'TN', 'Bristol Blood Bowl', '#ff1f4b',
    'Bump-and-Run Coliseum', 'Wall slams and shunts pay double Scrap and Boost.',
    47, 5, 8, oval(346, 176, 28)),
]

// The two-star challenge is shown before the green flag and on the results screen.
export const SKILL_LABELS:Record<string,string> = {
  daytona:'Slingshot twice',
  vegas:'Drive through 3 gates',
  talladega:'Chain 2 takedowns',
  charlotte:'Collect 6 stat patches',
  indy:'Boost or shunt over the bricks',
  darlington:'Ride the outside stripe for 5 s',
  bristol:'Land 3 takedowns',
}
