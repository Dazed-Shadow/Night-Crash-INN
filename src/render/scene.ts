import * as THREE from 'three'

const INK = '#0B1726'
const OCEAN = '#4A7BAA'

// pixel-ratio cap, shadows on/off per quality level (particle density lives in quality.ts)
const PIXEL_CAP = [2, 1.5, 1, 0.75]
const SHADOWS = [true, true, false, false]

export type SceneKit = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  level: number
  setQuality(level: number): void
  resize(): void
  render(): void
  // keep the single shadow-casting light centred near the action
  focus(x: number, y: number, z: number): void
}

function skyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 8
  c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, INK) // zenith
  grad.addColorStop(0.5, OCEAN) // horizon
  grad.addColorStop(0.56, '#1d3550')
  grad.addColorStop(1, INK) // below the horizon, hidden by the ground
  g.fillStyle = grad
  g.fillRect(0, 0, 8, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createScene(canvas: HTMLCanvasElement): SceneKit {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#233c58', 220, 950)

  const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.3, 1800)

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
  )
  sky.renderOrder = -1
  sky.frustumCulled = false
  scene.add(sky)

  scene.add(new THREE.HemisphereLight('#8fb2d6', '#1a2a1f', 1.15))
  const sun = new THREE.DirectionalLight('#ffe6c4', 1.5) // the "track lights"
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
    setQuality(level) {
      const l = Math.max(0, Math.min(PIXEL_CAP.length - 1, level | 0))
      kit.level = l
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PIXEL_CAP[l]))
      sun.castShadow = SHADOWS[l]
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
