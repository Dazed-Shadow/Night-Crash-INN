// TEMPORARY debug route (?view=track): static 16-car grid on the banked Short Track.
//   &cam=orbit (default) | chase | hood      &s=<metres>  (chase/hood: look from this distance along the track)
// Task 10 replaces this with the real playable flow.
import * as THREE from 'three'
import { SHORT_TRACK } from '../track/shortTrack.ts'
import { buildTrack } from '../track/track.ts'
import type { TrackFrame } from '../track/track.ts'
import { createRace } from '../race/race.ts'
import { PLAYER_LOOK } from '../race/roster.ts'
import { registerDebug } from '../debug.ts'
import { createScene } from './scene.ts'
import { buildTrackMesh } from './trackMesh.ts'
import { applyCarLod, buildCar, placeCar } from './carMesh.ts'
import { updateCamera } from './camera.ts'
import { createFx } from './fx.ts'
import { createQualityGovernor, QUALITY_PROFILES } from './quality.ts'

export function startTrackView(canvas: HTMLCanvasElement): void {
  const params = new URLSearchParams(location.search)
  const camMode = params.get('cam') ?? 'orbit'
  const track = buildTrack(SHORT_TRACK)
  const race = createRace({ track: SHORT_TRACK, seed: 1, playerGrid: 16, playerLook: PLAYER_LOOK })
  const kit = createScene(canvas)
  const fx = createFx(kit.scene, track)
  const gov = createQualityGovernor()
  let level = -1
  const applyLevel = (l: number) => {
    kit.setQuality(l)
    level = kit.level
    fx.setDensity(QUALITY_PROFILES[level].particleDensity)
    fx.setViewportHeight(canvas.height)
  }
  applyLevel(gov.level)

  kit.scene.add(buildTrackMesh(track))
  const frame: TrackFrame = { pos: [0, 0, 0], tangent: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], bank: 0, curvature: 0 }
  const cars = race.world.cars
  const groups = cars.map(c => {
    const g = buildCar(c.look)
    kit.scene.add(g)
    placeCar(g, track.frameInto(frame, c.s, c.x), c)
    return g
  })

  const player = cars[race.playerId]
  const camCar = { ...player, s: params.has('s') ? Number(params.get('s')) : player.s }
  const [gx, gy, gz] = track.frame(0, 0).pos
  kit.focus(gx, gy, gz)

  registerDebug('renderInfo', () => ({
    calls: kit.renderer.info.render.calls,
    triangles: kit.renderer.info.render.triangles,
    level: kit.level,
  }))
  registerDebug('setQuality', (l: number) => applyLevel(l))

  addEventListener('resize', () => { kit.resize(); fx.setViewportHeight(canvas.height) })
  let last = performance.now()
  const tick = (now: number) => {
    const ms = now - last
    last = now
    const dt = Math.min(0.05, ms / 1000)
    if (ms > 0 && ms < 1000) gov.sample(ms)
    if (gov.level !== level) applyLevel(gov.level)

    if (camMode === 'orbit') {
      const a = now * 0.00012
      kit.camera.up.set(0, 1, 0)
      kit.camera.position.set(60 + Math.cos(a) * 190, 70, -90 + Math.sin(a) * 190)
      kit.camera.lookAt(60, 0, -90)
    } else {
      updateCamera(kit.camera, track, camCar as typeof player, camMode === 'hood' ? 'hood' : 'chase', dt)
      const [sx, sy] = fx.shakeOffset()
      kit.camera.translateX(sx); kit.camera.translateY(sy)
    }
    applyCarLod(groups, kit.camera.position, kit.level)
    fx.update(dt)
    kit.render()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
