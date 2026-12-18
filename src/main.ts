import './style.css'
import { registerDebug } from './debug.ts'
import { loadSave, writeSave } from './core/storage.ts'
import type { SaveData, Settings } from './core/storage.ts'
import { createLoop } from './core/loop.ts'
import { SHORT_TRACK } from './track/shortTrack.ts'
import { buildTrack } from './track/track.ts'
import type { TrackFrame } from './track/track.ts'
import { createRace } from './race/race.ts'
import type { Race } from './race/race.ts'
import { PLAYER_LOOK } from './race/roster.ts'
import type { SimEvent } from './sim/types.ts'
import { createInput } from './input/input.ts'
import { createScene } from './render/scene.ts'
import { buildTrackMesh } from './render/trackMesh.ts'
import { applyCarLod, buildCar, placeCar } from './render/carMesh.ts'
import { resetCamera, updateCamera } from './render/camera.ts'
import { lerp, lerpWrap } from './render/interp.ts'
import { createFx } from './render/fx.ts'
import { createAudio } from './audio/audio.ts'
import { createQualityGovernor, QUALITY_DENSITY } from './render/quality.ts'
import { createHud } from './ui/hud.ts'
import { createControlCard } from './ui/controlCard.ts'
import { createOverlays } from './ui/overlays.ts'
import { showFirstLaunch } from './ui/firstLaunch.ts'
import { showResults } from './ui/results.ts'
import type { ResultRow } from './ui/results.ts'
import { settingsOpen, showSettings } from './ui/settings.ts'
import { startTrackView } from './render/trackView.ts'
import type * as THREE from 'three'

type Phase = 'firstLaunch' | 'countdown' | 'green' | 'results'

const MPH = 2.23694
const PLAYER_GRID = 12 // 1-based grid slot: P12 of 16
const GREEN_LINGER = 0.8 // seconds the GREEN call stays on screen
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

registerDebug('ready', () => true)

const canvas = el<HTMLCanvasElement>('track')
// The old static grid view stays available as a debug route.
if (new URLSearchParams(location.search).get('view') === 'track') {
  startTrackView(canvas)
} else {
  boot()
}

function boot(): void {
  const save: SaveData = loadSave()
  const audio = createAudio()
  audio.setEnabled(save.settings.sound)
  // browsers only allow audio after a gesture (iOS counts touchend/click, not pointerdown);
  // listen on all of them until the context is actually running
  const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const
  const unlockOnGesture = (): void => {
    if (audio.running) { for (const g of GESTURES) removeEventListener(g, unlockOnGesture); return }
    audio.unlock() // synchronous, inside the gesture
    // resume() settles shortly after; re-check then
    setTimeout(() => { if (audio.running) for (const g of GESTURES) removeEventListener(g, unlockOnGesture) }, 300)
  }
  for (const g of GESTURES) addEventListener(g, unlockOnGesture)
  const getSettings = (): Settings => save.settings
  const setSettings = (patch: Partial<Settings>): void => {
    const camChanged = patch.camera !== undefined && patch.camera !== save.settings.camera
    Object.assign(save.settings, patch)
    writeSave(save)
    if (patch.sound !== undefined) audio.setEnabled(patch.sound)
    if (camChanged) resetCamera(kit.camera)
  }

  const track = buildTrack(SHORT_TRACK)
  const kit = createScene(canvas)
  const fx = createFx(kit.scene, track)
  const gov = createQualityGovernor()
  let level = -1
  const applyLevel = (l: number): void => {
    level = l
    kit.setQuality(l)
    fx.setDensity(QUALITY_DENSITY[l] ?? 1)
    fx.setViewportHeight(canvas.height)
  }
  applyLevel(gov.level)
  kit.scene.add(buildTrackMesh(track))

  const ov = createOverlays(el('card'), el('notice'))
  const input = createInput(el('touch'), getSettings, setSettings, (m) => ov.toast(m))
  input.verifyTilt() // a saved Tilt setting must still work after a reload, or fall back to touch
  const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
  const hud = createHud(el('hud'), () => pauseGame())
  const count = createControlCard(el('countdown'), isTouch)
  const portrait = matchMedia('(orientation: portrait)')
  const inPortrait = (): boolean => isTouch && portrait.matches

  let phase: Phase = save.driverName ? 'countdown' : 'firstLaunch'
  let race!: Race
  let seed = 0
  let groups: THREE.Group[] = []
  const frame: TrackFrame = { pos: [0, 0, 0], tangent: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], bank: 0, curvature: 0 }
  const events: SimEvent[] = [] // sim events gathered across this frame's ticks, reused
  let closeScreen: () => void = () => {}
  let lastDraw = 0
  let hudFrame = 0
  // previous-tick (s, x) per car for render interpolation; reused, never reallocated
  const prevS = new Float64Array(16)
  const prevX = new Float64Array(16)
  const view = { s: 0, x: 0 } // interpolated player pose handed to the camera
  const snapPrev = (): void => {
    const cs = race.world.cars
    for (let i = 0; i < cs.length; i++) { prevS[i] = cs[i].s; prevX[i] = cs[i].x }
  }

  // the first mesh in a car's high group is its own vertex-coloured body; the decal quad geometry is shared
  const bodyGeo = (g: THREE.Group): THREE.BufferGeometry | undefined =>
    ((g.userData.high as THREE.Group).children[0] as THREE.Mesh | undefined)?.geometry

  const disposeCars = (): void => {
    for (const g of groups) {
      kit.scene.remove(g)
      g.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        // bodies and decal sprites are per car; the low box geometry and its material are shared
        if (m.geometry && m.geometry === bodyGeo(g)) m.geometry.dispose()
        const mat = m.material as THREE.MeshBasicMaterial
        if (mat && mat.map) { mat.map.dispose(); mat.dispose() }
      })
    }
    groups = []
  }

  const newRace = (): void => {
    seed = (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0
    race = createRace({ track: SHORT_TRACK, seed, playerGrid: PLAYER_GRID, playerLook: { ...PLAYER_LOOK, label: save.driverName || 'YOU' } })
    disposeCars()
    groups = race.world.cars.map((c) => {
      const g = buildCar(c.look)
      kit.scene.add(g)
      placeCar(g, track.frameInto(frame, c.s, c.x), c)
      return g
    })
    events.length = 0
    snapPrev()
    resetCamera(kit.camera)
    count.show()
    count.setCard(true)
    count.setStep(0)
    hud.show()
    hudFrame = 0
    updateHud()
  }

  const player = () => race.world.cars[race.playerId]
  const lapOf = (): number => Math.max(1, Math.min(SHORT_TRACK.laps, player().lap + 1))
  const posOf = (): number => race.standings().indexOf(race.playerId) + 1

  // ---- pause (single source of truth: loop.paused; the card is idempotent) ----
  const racing = (): boolean => phase === 'countdown' || phase === 'green'
  const openSettings = (): void => { showSettings(getSettings, setSettings, input.requestTilt, () => {}) }
  const restart = (): void => {
    ov.hidePause()
    closeScreen()
    startRace()
  }
  const showPauseCard = (): void => {
    ov.showPause({ onResume: resumeGame, onSettings: openSettings, onRestart: restart })
    paintOnce()
  }
  function pauseGame(): void {
    if (!racing()) return
    loop.pause()
    if (!inPortrait()) showPauseCard()
  }
  function resumeGame(): void {
    ov.hidePause()
    if (inPortrait()) return
    lastDraw = 0
    loop.resume()
  }

  function startRace(): void {
    newRace()
    phase = 'countdown'
    lastDraw = 0
    if (inPortrait()) { loop.pause(); ov.showRotate() } else loop.resume()
  }

  // ---- sim step and render ----
  const loop = createLoop({
    step(dt) {
      snapPrev() // also when idle, so prev == cur and nothing wobbles
      if (phase === 'firstLaunch' || phase === 'results') return
      const i = input.read()
      if (i.camToggle) setSettings({ camera: save.settings.camera === 'chase' ? 'hood' : 'chase' })
      const wasGreen = race.phase === 'green'
      race.step(dt, i)
      if (wasGreen) for (const e of race.world.events) events.push(e) // events are cleared at the top of each stepWorld
      if (phase === 'countdown' && race.phase === 'green') { phase = 'green'; count.setCard(false) }
      if (race.phase === 'finished') finish()
    },
    render: (alpha) => paint(alpha),
  })
  loop.onHidden = () => pauseGame()
  // every pause path (hidden, button, Escape, rotate) goes through loop.pause/resume, so audio follows them here
  const loopPause = loop.pause.bind(loop)
  const loopResume = loop.resume.bind(loop)
  loop.pause = () => { loopPause(); audio.suspend() }
  loop.resume = () => { loopResume(); audio.resume() }

  function paint(alpha: number): void {
    const now = performance.now()
    const ms = lastDraw ? now - lastDraw : 0
    lastDraw = now
    const dt = ms > 0 && ms < 250 ? ms / 1000 : 1 / 60
    if (phase === 'green' && ms > 0 && ms < 250) gov.sample(ms) // only real racing frames, not menus, countdown, pause or results
    if (gov.level !== level) applyLevel(gov.level)

    const cars = race.world.cars
    for (let i = 0; i < cars.length; i++) {
      placeCar(groups[i], track.frameInto(frame, lerpWrap(prevS[i], cars[i].s, alpha, track.length), lerp(prevX[i], cars[i].x, alpha)), cars[i])
    }
    const pid = race.playerId
    view.s = lerpWrap(prevS[pid], cars[pid].s, alpha, track.length)
    view.x = lerp(prevX[pid], cars[pid].x, alpha)
    updateCamera(kit.camera, track, view, save.settings.camera, dt)
    fx.onEvents(events, cars, race.playerId)
    audio.onEvents(events, race.playerId, cars, track)
    const live = phase === 'countdown' || phase === 'green'
    audio.setEngine(live ? player().v / track.def.topSpeed : 0, live ? player().draft : 0, live)
    audio.setScrape(live && player().onWall)
    events.length = 0
    fx.update(dt)
    const [sx, sy] = fx.shakeOffset()
    kit.camera.translateX(sx)
    kit.camera.translateY(sy)
    track.frameInto(frame, view.s, view.x)
    kit.focus(frame.pos[0], frame.pos[1], frame.pos[2])
    applyCarLod(groups, kit.camera.position, kit.level)
    kit.render()

    // countdown row: 3 · 2 · 1 · GREEN
    if (phase === 'countdown') count.setStep(Math.min(2, Math.max(0, 3 - Math.ceil(race.countdown))))
    else if (phase === 'green' && race.world.time < GREEN_LINGER) count.setStep(3)
    else if (phase !== 'firstLaunch') { count.setStep(-1) }

    if (++hudFrame % 6 === 0 && phase !== 'firstLaunch' && phase !== 'results') updateHud()
  }
  function updateHud(): void {
    const p = player()
    hud.update({
      pos: `P${posOf()}/${race.world.cars.length}`,
      lap: `LAP ${lapOf()}/${SHORT_TRACK.laps}`,
      mph: Math.round(p.v * MPH),
      draft: p.draft,
      slingshot: p.slingshot > 0,
      pips: Math.ceil(p.damage * 5 - 1e-9),
      rumble: p.edgeWarn || p.onWall || p.onApron,
    })
  }
  // redraw the frozen scene (after resize or when a card opens) without advancing anything
  function paintOnce(): void {
    if (race) { kit.render() }
  }

  // ---- results ----
  function finish(): void {
    if (phase === 'results') return
    phase = 'results'
    const order = race.results()
    const rows: ResultRow[] = order.map((r) => {
      const c = race.world.cars[r.id]
      const you = r.id === race.playerId
      return { pos: r.position, number: c.look.number, name: c.look.label, isPlayer: you }
    })
    const mine = order.find((r) => r.id === race.playerId)!.position
    const best = save.bests.short
    if (best === undefined || mine < best) { save.bests.short = mine; writeSave(save) }
    hud.update({ pos: `P${mine}/${rows.length}`, lap: `LAP ${SHORT_TRACK.laps}/${SHORT_TRACK.laps}`, mph: 0, draft: 0, slingshot: false, pips: 0, rumble: false })
    ov.hidePause()
    count.hide()
    closeScreen = showResults(el('screen'), rows, `You finished P${mine}  ·  Best P${save.bests.short}`, {
      onAgain: () => { closeScreen(); startRace() },
      onSettings: openSettings,
    })
  }

  // ---- first launch ----
  if (phase === 'firstLaunch') {
    newRace()
    count.hide()
    hud.hide()
    closeScreen = showFirstLaunch(el('screen'), (name) => {
      save.driverName = name
      writeSave(save)
      player().look.label = name // the first race was built before the name was known
      audio.unlock()
      closeScreen()
      phase = 'countdown'
      count.show()
      hud.show()
      lastDraw = 0
    })
  } else {
    newRace()
  }

  // ---- orientation, visibility, keys ----
  const onOrientation = (): void => {
    kit.resize()
    fx.setViewportHeight(canvas.height)
    if (inPortrait()) {
      loop.pause()
      ov.showRotate()
    } else if (isTouch) {
      ov.hideRotate()
      if (racing()) { loop.pause(); showPauseCard() } else loop.resume()
    }
    paintOnce()
  }
  portrait.addEventListener('change', onOrientation)
  addEventListener('resize', () => { kit.resize(); fx.setViewportHeight(canvas.height); paintOnce() })
  document.addEventListener('visibilitychange', () => {
    // the loop pauses itself when hidden; outside a race there is no card, so it can pick up again
    if (document.visibilityState === 'visible' && !racing() && !inPortrait()) loop.resume()
  })
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || settingsOpen()) return
    if (ov.pauseVisible) resumeGame()
    else if (racing() && !loop.paused) pauseGame()
  })

  if (inPortrait()) { loop.pause(); ov.showRotate() }
  loop.start()

  registerDebug('state', () => {
    const p = player()
    return {
      phase,
      playerPos: posOf(),
      lap: lapOf(),
      mph: Math.round(p.v * MPH),
      quality: kit.level,
      paused: loop.paused,
      seed,
      countdown: race.countdown,
      playerX: p.x,
    }
  })
  registerDebug('finishRace', () => {
    const leader = race.world.cars[race.standings()[0]]
    leader.lap = SHORT_TRACK.laps - 1
    leader.s = track.length - 50
  })
  registerDebug('setName', (name: string) => { save.driverName = String(name).trim().slice(0, 16); writeSave(save) })
  registerDebug('renderInfo', () => ({
    calls: kit.renderer.info.render.calls,
    triangles: kit.renderer.info.render.triangles,
    level: kit.level,
    geometries: kit.renderer.info.memory.geometries,
    textures: kit.renderer.info.memory.textures,
  }))
  registerDebug('setQuality', (l: number) => applyLevel(l))
}
