// Track model: a closed loop of straight/arc segments, queried by distance s.
//
// Orientation: the first segment starts at the world origin heading +X.
// World Y is up. Cars run counter-clockwise seen from above, so arcs turn left
// (positive angle). For a heading angle h the tangent is (cos h, 0, -sin h), so
// left turns (h increasing) sweep from +X toward -Z.
// `right` = tangent x Y: the horizontal unit vector to the right of travel
// (the outside of the turns), then rotated up about the tangent by the bank
// angle so positive x is higher in banked sections. `up` = right x tangent.

export type Vec3 = [number, number, number]

export type Segment =
  | { kind: 'straight'; length: number; bank: number }
  | { kind: 'arc'; radius: number; angle: number; bank: number }

export type TrackDef = {
  id: string
  name: string
  topSpeed: number
  halfWidth: number
  apronWidth: number
  lanes: number[]
  laps: number
  segments: Segment[]
}

export type TrackFrame = {
  pos: Vec3
  tangent: Vec3
  right: Vec3
  up: Vec3
  bank: number
  curvature: number
}

export type Track = {
  def: TrackDef
  length: number
  wrap(s: number): number
  curvature(s: number): number
  bank(s: number): number
  frame(s: number, x?: number): TrackFrame
}

const BANK_BLEND = 20 // metres at each end of an arc
const DEG = Math.PI / 180

type Prepared = {
  seg: Segment
  start: number
  len: number
  x: number
  z: number
  heading: number
  bankIn: number
  bankOut: number
}

export function buildTrack(def: TrackDef): Track {
  const n = def.segments.length
  const prep: Prepared[] = []
  let s = 0, x = 0, z = 0, heading = 0
  for (let i = 0; i < n; i++) {
    const seg = def.segments[i]
    const len = seg.kind === 'straight' ? seg.length : seg.radius * seg.angle
    prep.push({
      seg, start: s, len, x, z, heading,
      bankIn: def.segments[(i + n - 1) % n].bank,
      bankOut: def.segments[(i + 1) % n].bank,
    })
    if (seg.kind === 'straight') {
      x += Math.cos(heading) * len
      z -= Math.sin(heading) * len
    } else {
      // centre is to the left of travel; end point = centre + R * right(h1)
      const h1 = heading + seg.angle
      const c = arcCentre(x, z, heading, seg.radius)
      x = c[0] + rightOf(h1)[0] * seg.radius
      z = c[1] + rightOf(h1)[2] * seg.radius
      heading = h1
    }
    s += len
  }
  const length = s

  function wrap(v: number): number {
    const m = v % length
    return m < 0 ? m + length : m
  }

  function find(sw: number): Prepared {
    let lo = 0, hi = n - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (prep[mid].start <= sw) lo = mid
      else hi = mid - 1
    }
    return prep[lo]
  }

  function bankAt(p: Prepared, d: number): number {
    if (p.seg.kind === 'straight') return p.seg.bank
    const blend = Math.min(BANK_BLEND, p.len / 2)
    if (d < blend) return p.bankIn + (p.seg.bank - p.bankIn) * (d / blend)
    if (d > p.len - blend) return p.bankOut + (p.seg.bank - p.bankOut) * ((p.len - d) / blend)
    return p.seg.bank
  }

  function curvature(sv: number): number {
    const p = find(wrap(sv))
    return p.seg.kind === 'arc' ? 1 / p.seg.radius : 0
  }

  function bank(sv: number): number {
    const sw = wrap(sv)
    const p = find(sw)
    return bankAt(p, sw - p.start)
  }

  function frame(sv: number, lateral = 0): TrackFrame {
    const sw = wrap(sv)
    const p = find(sw)
    const d = sw - p.start
    let px: number, pz: number, h: number, k: number
    if (p.seg.kind === 'straight') {
      h = p.heading
      px = p.x + Math.cos(h) * d
      pz = p.z - Math.sin(h) * d
      k = 0
    } else {
      const r = p.seg.radius
      h = p.heading + d / r
      const c = arcCentre(p.x, p.z, p.heading, r)
      const rt = rightOf(h)
      px = c[0] + rt[0] * r
      pz = c[1] + rt[2] * r
      k = 1 / r
    }
    const b = bankAt(p, d)
    const tangent: Vec3 = [Math.cos(h), 0, -Math.sin(h)]
    const rh = rightOf(h)
    const cb = Math.cos(b * DEG), sb = Math.sin(b * DEG)
    const right: Vec3 = [rh[0] * cb, sb, rh[2] * cb]
    // up = right x tangent
    const up: Vec3 = [
      right[1] * tangent[2] - right[2] * tangent[1],
      right[2] * tangent[0] - right[0] * tangent[2],
      right[0] * tangent[1] - right[1] * tangent[0],
    ]
    return {
      pos: [px + right[0] * lateral, right[1] * lateral, pz + right[2] * lateral],
      tangent, right, up, bank: b, curvature: k,
    }
  }

  return { def, length, wrap, curvature, bank, frame }
}

// Horizontal right-of-travel unit vector for heading h: tangent x Y.
function rightOf(h: number): Vec3 {
  return [Math.sin(h), 0, Math.cos(h)]
}

// Arc centre lies to the left of travel, i.e. -right.
function arcCentre(x: number, z: number, h: number, r: number): [number, number] {
  const rt = rightOf(h)
  return [x - rt[0] * r, z - rt[2] * r]
}
