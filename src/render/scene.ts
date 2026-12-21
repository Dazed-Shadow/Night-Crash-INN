import * as THREE from 'three'

import { createSky, venueSky } from './sky.ts'

import { QUALITY_PROFILES } from './quality.ts'

export type SceneKit = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  level: number
  setVenue(id: string): void
  // Elapsed seconds, and a 0..1 lap progression for Charlotte.
  setAtmosphere(fog: boolean, shift: number, time: number, bigOne?: number): void
  setQuality(level: number): void
  resize(): void
  render(): void
  // keep the single shadow-casting light centred near the action
  focus(x: number, y: number, z: number): void
}

export function createScene(canvas: HTMLCanvasElement): SceneKit {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  let current = 'daytona'
  const first = venueSky(current)
  const fog = new THREE.Fog(first.fog, 95, 770)
  const clearHaze = new THREE.Color(first.fog)
  const midnight = new THREE.Color('#431a48')
  const mist = new THREE.Color('#975ba6')
  const atmosphere = scene.userData.atmosphere = { time: 0, fog: false, shift: 0, bigOne: 0 }
  scene.fog = fog

  const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.3, 1800)

  const sky = createSky(first.map)
  const uniforms = sky.material.uniforms
  scene.add(sky)

  const hemi = new THREE.HemisphereLight('#e2e7ff', '#9782d4', 1.8)
  scene.add(hemi)
  const rim = new THREE.DirectionalLight(first.rim, 1.35)
  rim.position.set(-48, 22, -68)
  scene.add(rim)
  const sun = new THREE.DirectionalLight('#fff2ea', 2.35)
  sun.position.set(40, 90, 30)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  const sc = sun.shadow.camera
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 20; sc.far = 220
  sun.shadow.bias = -0.0008
  scene.add(sun)
  scene.add(sun.target)

  const kit: SceneKit = {
    renderer, scene, camera, level: 0,
    setVenue(id) {
      if (id === current) return
      current = id
      const next = venueSky(id)
      uniforms.panorama.value.dispose()
      uniforms.panorama.value = next.map
      clearHaze.set(next.fog)
      rim.color.set(next.rim)
      kit.setAtmosphere(false, 0, 0)
    },
    setAtmosphere(hazy, shift, time, bigOne=0) {
      atmosphere.bigOne = current === 'talladega' ? bigOne : 0
      atmosphere.time = time
      atmosphere.fog = hazy
      const night = current === 'charlotte' ? THREE.MathUtils.clamp(shift, 0, 1) : 0
      atmosphere.shift = night
      uniforms.shift.value = night
      uniforms.mist.value = hazy ? 1 : 0
      fog.near = hazy ? 30 : 95
      fog.far = hazy ? 245 : 770
      fog.color.copy(clearHaze).lerp(midnight, night)
      if (hazy) fog.color.lerp(mist, .65)
      hemi.intensity = 1.8 - .28 * night
    },
    setQuality(level) {
      kit.level = Math.max(0, Math.min(QUALITY_PROFILES.length - 1, level | 0))
      scene.userData.quality=kit.level
      const profile = QUALITY_PROFILES[kit.level]
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelCap))
      sun.castShadow = profile.shadows
      kit.resize()
    },
    resize() {
      const w = Math.max(1, canvas.clientWidth)
      const h = Math.max(1, canvas.clientHeight)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    render() {
      sky.position.copy(camera.position)
      renderer.render(scene, camera)
    },
    focus(x, y, z) {
      // snap to a 1 m grid so the shadow map doesn't shimmer as it follows
      const fx = Math.round(x), fy = Math.round(y), fz = Math.round(z)
      sun.target.position.set(fx, fy, fz)
      sun.position.set(fx + 40, fy + 90, fz + 30)
    },
  }
  kit.setQuality(0)
  return kit
}
