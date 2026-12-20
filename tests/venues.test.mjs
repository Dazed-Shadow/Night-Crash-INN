import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { TRACKS } from '../src/data/tracks.ts'
import { TOUR } from '../src/track/tour.ts'
import { buildTrack } from '../src/track/track.ts'
import { buildTrackMesh, disposeTrackMesh } from '../src/render/trackMesh.ts'

const venues = [
  ['daytona', 'Daytona Deadlight', 'Phantom Slipstream', 31, 47, 50],
  ['vegas', 'Vegas Phantom 400', 'Roulette Gates', 20, 38, 41],
  ['talladega', 'Talladega Tombstone', 'The Big One', 33, 47, 50],
  ['charlotte', 'Charlotte Crypt 600', 'Midnight Shift', 24, 40, 42],
  ['indy', 'Brickyard Banshee', 'Cursed Bricks', 10, 51, 53],
  ['darlington', 'Darlington Dread', 'Darlington Stripe', 24, 38, 40],
  ['bristol', 'Bristol Blood Bowl', 'Bump-and-Run Coliseum', 28, 38, 40],
]

test('save indices, haunted speedways and signature quirks share one registry', () => {
  assert.equal(TRACKS, TOUR)
  assert.deepEqual(TOUR.map(s => [s.id, s.venue, s.event]), venues.map(v => v.slice(0, 3)))
  for (const s of TOUR) {
    assert.equal(s.track.id, s.id)
    assert.equal(s.track.name, s.venue)
    assert(s.city && s.state && s.theme)
    assert.match(s.accent, /^#[a-f0-9]{6}$/i)
    assert(!('date25' in s || 'date26' in s))
  }
})

test('clean laps at the base speed cap fit each venue, with one final Showdown', () => {
  for (const [i, { id, track }] of TOUR.entries()) {
    const [, , , bank, min, max] = venues[i]
    const lap = buildTrack(track).length / track.topSpeed
    assert(lap >= min && lap <= max, id + ' lap ' + lap)
    assert(lap*track.laps>=180 && lap*track.laps<=270, id+' Brawl duration at base speed')
    assert([3, 4].includes(track.laps - 1), id)
    const arcs = track.segments.filter(seg => seg.kind === 'arc')
    assert(arcs.every(seg => seg.bank === bank), id)
    if (id === 'indy') {
      assert.equal(arcs.length, 4)
      assert(arcs.every(seg => seg.angle === Math.PI / 2))
    }
    if (id === 'darlington') assert.equal(new Set(arcs.map(a => a.radius)).size, 2)
  }
})

test('the full grid and showroom fit the home straight and both road edges close smoothly', () => {
  for (const { id, track } of TOUR) {
    const t = buildTrack(track)
    for (let s = -95; s <= 60; s++) {
      assert.equal(t.curvature(s), 0, id)
      assert(Math.abs(t.frame(s).pos[0] - s) < 1e-8, id)
    }
    let distance = 0
    for (const segment of track.segments) {
      distance += segment.kind === 'straight' ? segment.length : segment.angle * segment.radius
      for (const x of [-track.halfWidth - track.apronWidth, track.halfWidth]) {
        const a = t.frame(distance - 1e-6, x)
        const b = t.frame(distance + 1e-6, x)
        assert(Math.hypot(...a.pos.map((v, i) => v - b.pos[i])) < 1e-5, id)
        assert(Math.abs(a.bank - b.bank) < .0001, id)
        assert(a.tangent.every((v, i) => Math.abs(v - b.tangent[i]) < 1e-6), id)
      }
    }
  }
})

test('track batches have finite vertices and release nested geometry, textures and materials', t => {
  // No GPU needed. Stub only the canvas drawing calls, keeping real Three meshes.
  const original = globalThis.document
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  for (const method of [
    'putImageData', 'fillRect', 'beginPath', 'moveTo', 'lineTo', 'bezierCurveTo', 'stroke',
    'ellipse', 'fill', 'fillText', 'save', 'restore', 'translate', 'scale',
  ]) ctx[method] = () => {}
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  const scene = new THREE.Scene()
  for (const { id, track } of TOUR) {
    const group = buildTrackMesh(buildTrack(track))
    scene.add(group)
    let draws = 0
    const resources = new Map()
    group.traverse(mesh => {
      if (!mesh.isMesh) return
      draws++
      for (const attr of Object.values(mesh.geometry.attributes)) {
        assert(attr.array.every(Number.isFinite), id)
      }
      for (const resource of [mesh.geometry, mesh.material, mesh.material.map].filter(Boolean)) {
        resources.set(resource, 0)
        resource.addEventListener('dispose', () => resources.set(resource, resources.get(resource) + 1))
      }
    })
    assert(draws > 0 && draws <= 6, id)
    disposeTrackMesh(group)
    assert.equal(scene.children.length, 0)
    assert.equal(group.children.length, 0)
    assert([...resources.values()].every(count => count === 1), id)
  }
})
