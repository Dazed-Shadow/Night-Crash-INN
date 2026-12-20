import * as THREE from 'three'

// Low cloud, horizon, atmospheric haze, moon, lunar halo, reflected light.
const palettes: Record<string, string[]> = {
  daytona:    ['#442666', '#47c7cd', '#4a5a89', '#fffbea', '#65ffe9', '#9fffea'],
  vegas:      ['#61267d', '#fb579d', '#77417c', '#fff1ce', '#ff7bcd', '#ff95d6'],
  talladega:  ['#4c1a45', '#ff5044', '#763344', '#ff6431', '#ff273f', '#ff796b'],
  charlotte:  ['#512467', '#ff8753', '#8a4b69', '#fff4cb', '#ff9254', '#ffc48a'],
  indy:       ['#2e2665', '#55e0be', '#43527a', '#edfff9', '#75ffdc', '#96ffd5'],
  darlington: ['#532349', '#ff944a', '#76405e', '#ffdd9d', '#ff9940', '#ffab79'],
  bristol:    ['#49164f', '#ff245f', '#702851', '#ffb3a6', '#ff225d', '#ff7091'],
}

const TAU = Math.PI * 2

export function venueSky(id: string) {
  const [low, horizon, fog, moon, halo, rim] = palettes[id] ?? palettes.daytona
  let seed = 2087
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const c = document.createElement('canvas')
  // Spend the texels on the visible band (+60° to -30°). Poles clamp to ink.
  const w = c.width = 4096, h = c.height = 1024
  const g = c.getContext('2d')!
  const y = h * 2 / 3
  const fill = g.createLinearGradient(0, 0, 0, y)
  fill.addColorStop(0, '#0b0a1f')
  fill.addColorStop(.6, '#221238')
  fill.addColorStop(.85, low)
  fill.addColorStop(.995, horizon)
  g.fillStyle = fill
  g.fillRect(0, 0, w, h)

  for (let i = 0; i < 2200; i++) {
    const x = rand() * w, cy = y - 48 - rand() * (y - 95)
    const size = rand() ** 3 * 1.8 + .5
    g.fillStyle = i % 5 ? '#f7f3e891' : '#c4efff'
    g.fillRect(x, cy, size, size)
    if (i % 78 === 0) {
      g.fillRect(x - 3, cy, 8, 1)
      g.fillRect(x, cy - 4, 1, 10)
    }
  }

  // At s=60 the showroom looks down over the bonnet toward -X, -Z.
  // Keep the disc slightly to the right of centre and clear of the skyline.
  const bowl = id === 'bristol'
  const sx = w * (1 - (bowl ? Math.PI/4 : 1.014) / TAU)
  const sy = y - (bowl ? 59 : 47), r = bowl ? 25 : 34
  function disc(x: number, cy: number, radius: number, color: string | CanvasGradient) {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, cy, radius, 0, TAU)
    g.fill()
  }
  const glow = g.createRadialGradient(sx, sy, r * .9, sx, sy, 225)
  glow.addColorStop(0, halo)
  glow.addColorStop(.06, halo + 'bf')
  glow.addColorStop(.36, halo + '4a')
  glow.addColorStop(1, halo + '00')
  disc(sx, sy, 225, glow)
  const lunar = g.createRadialGradient(sx + 9, sy - 13, 1, sx, sy, r)
  lunar.addColorStop(0, id === 'talladega' ? '#ffaa51' : '#fffdf1')
  lunar.addColorStop(.7, moon)
  lunar.addColorStop(.95, halo)
  lunar.addColorStop(1, moon)
  disc(sx, sy, r, lunar)
  g.save()
  g.clip()
  for (let i = 0; i < 54; i++) {
    const x = sx + (rand() - .56) * r * 2, cy = sy + (rand() - .45) * r * 2
    const size = 1 + rand() ** 2 * 6
    disc(x - 1, cy + 1, size, '#fff8e52e')
    disc(x, cy, size, '#3c265b1b')
  }
  g.restore()

  // Layered wisps catch a sliver of light underneath. Wrap at the panorama seam.
  for (let i = 0; i < 156; i++) {
    const x = rand() * w, cy = y - 6 - rand() ** 1.55 * 245
    if (Math.abs(x - sx) < 138 && Math.abs(cy - sy) < 39) continue
    const span = 18 + rand() * 94
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#160d3890' : halo + '36'
      for (const ox of [x, x < 155 ? x + w : x - w]) {
        const base = cy - layer * 1.4
        g.beginPath()
        g.moveTo(ox - span, base)
        g.bezierCurveTo(ox - span * .3, base - 4, ox, base - span * .15, ox + span, base - 5)
        g.quadraticCurveTo(ox, base + 2, ox - span, base)
        g.fill()
      }
    }
  }
  // Tiny bat silhouettes in front of the lit disc give it a sense of scale.
  g.fillStyle = '#130f2a'
  for (const [dx, dy, scale] of [[-48,-7,1.3],[-30,-3,.8],[-18,9,1.05],[9,14,.55],[41,3,.85],[57,-5,1.1]]) {
    g.save()
    g.translate(sx + dx, sy + dy)
    g.rotate(rand() * .8 - .4)
    g.scale(scale, scale)
    g.beginPath()
    g.moveTo(-8,-3)
    g.quadraticCurveTo(-3,-4,0,0)
    g.quadraticCurveTo(3,-4,8,-3)
    g.quadraticCurveTo(5,-2,4,1)
    g.quadraticCurveTo(1,0,0,3)
    g.quadraticCurveTo(-1,0,-4,1)
    g.quadraticCurveTo(-5,-2,-8,-3)
    g.fill()
    g.restore()
  }

  const relief = id === 'daytona' ? 7 : id === 'vegas' ? 58 : 32
  for (let layer = 0; layer < 2; layer++) {
    g.fillStyle = layer ? '#17142d' : '#21143982'
    g.beginPath()
    g.moveTo(0, h)
    for (let x = 0; x <= w; x += 8) {
      const p = x * TAU / w
      const wave = Math.sin(p * 13 + layer * 2) * .21 + Math.cos(p * 31) * .09
      const dip = Math.min(1, Math.abs(x - sx) / 220)
      g.lineTo(x, y + 5 - relief * dip * (.63 - layer * .29 + wave + rand() * .14))
    }
    g.lineTo(w, h)
    g.fill()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  return { map, fog, rim }
}

// A single texture lookup. Charlotte grades from amber through violet to a
// blood moon without uploading new canvases or recompiling between laps.
export function createSky(map: THREE.Texture) {
  const material = new THREE.ShaderMaterial({
    uniforms: { panorama: { value: map }, shift: { value: 0 }, mist: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = vec2(uv.x, uv.y * 2.0 - 0.6666667);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D panorama;
      uniform float shift;
      uniform float mist;
      void main() {
        vec3 sky = texture2D(panorama, vUv).rgb;
        float disc = smoothstep(0.65, 1.0, sky.r);
        vec3 night = sky * mix(vec3(.24, .14, .56), vec3(1., .052, .085), disc);
        sky = mix(sky, night, shift);
        float veil = mist * (1.0 - smoothstep(.33, .57, vUv.y));
        gl_FragColor = vec4(mix(sky, vec3(.27, .082, .33), veil * .55), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1520, 96, 48), material)
  sky.renderOrder = 10 // opaque geometry can reject hidden sky pixels first
  sky.frustumCulled = false
  return sky
}
