import * as THREE from 'three'
import type { Track, Vec3 } from '../track/track.ts'
import { TOUR } from '../track/tour.ts'
import { addDeadlight } from './daytona.ts'
import { buildCrowd, buildHaunt } from './daytonaLife.ts'
import { addVegas, animateVegas, vegasSections, vegasStand, vegasVista } from './vegas.ts'
import { addIndy,animateIndy,indySections,indyStand } from './indy.ts'
import { addDarlington,animateDarlington,darlingtonSections,darlingtonStand } from './darlington.ts'
import { addTalladega,animateTalladega,talladegaSections,talladegaStand } from './talladega.ts'
import { addCharlotte,animateCharlotte,charlotteSections,charlotteStand } from './charlotte.ts'
import { addBristol,animateBristol,bristolSections } from './bristol.ts'
import { addDaytonaLap, animateWheel, isPavilion, openVista } from './daytonaLap.ts'

const TAU = Math.PI * 2
const INK = '#0b0a1f', BONE = '#f7f3e8', WHITE = '#ffffff', CYAN = '#26ffe6'
const RED = '#ff1f4b', ORANGE = '#ff6a1a'
const SIZE = 1024
const tiles = {
  solid: [860,908,928,976], crowd: [3,3,509,189], windows: [515,3,1021,189],
  venue: [2,194,510,286], race: [514,194,1022,286], city: [2,290,510,382],
  ad: [514,290,1022,382], lamp: [2,386,254,478], pumpkin: [258,386,446,574],
  casino: [515,387,1021,603], movie: [3,611,509,925], tree: [515,611,765,1019],
  gargoyle: [771,611,1021,861],
  marquee:[517,389,818,515], vacancy:[517,524,818,602],
  number17:[828,388,1019,540], lobby:[828,551,1019,602],
  seal:[408,94,507,185],
  bricks:[4,3,506,80],timing:[6,90,190,185],mill:[3,3,401,91],river:[3,98,401,188],
  lastStop:[3,3,299,90],water:[3,98,299,189],death:[306,2,403,94],thirteen:[406,3,509,100],rip:[305,102,509,188],
  vegas:[3,3,300,104],phantom:[3,110,300,186],ace:[310,4,399,94],suit:[406,4,506,94],hotel:[309,100,507,186],
}
type Tile = keyof typeof tiles

// Original cutouts, posters and marquee lettering. One texture and material
// for the entire solid district, including the faces of the grandstands.
function atlas(stop: typeof TOUR[number], rand: () => number) {
  const { id, venue, city, accent } = stop
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')!
  function rect(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(x,y,w,h)
  }
  function oval(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x,y,w,h,0,0,TAU)
    g.fill()
  }
  function shape(color: string, ...coords: number[]) {
    g.fillStyle = color
    g.beginPath()
    for (let i = 0; i < coords.length; i += 2) g.lineTo(coords[i], coords[i+1])
    g.fill()
  }
  function type(label: string, x: number, y: number, w: number, size: number, color: string) {
    g.font = 'italic 900 ' + size + 'px "Arial Black", Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = color
    g.fillText(label.toUpperCase(),x,y,w)
  }
  function skull(x: number, y: number, r: number, color: string) {
    g.save()
    g.translate(x,y)
    g.scale(r/50,r/50)
    oval(0,-10,48,39,color)
    rect(-38,0,76,25,color)
    for (let i=-2; i<=2; i++) rect(i*11-4,20,8,23-Math.abs(i)*2,color)
    shape(INK,-6,17,0,4,6,17)
    for (const d of [1,-1]) {
      g.save()
      g.scale(d,1)
      shape(INK,6,-4,40,-16,35,6,17,12,7,5)
      g.restore()
    }
    g.restore()
  }

  rect(816,880,192,128,WHITE)
  rect(0,0,512,192,'#251939')
  const fans = ['#453357','#634878','#342343','#786289','#413660', BONE, accent]
  for (let y=0; y<192; y+=8) {
    rect(0,y,512,3,INK)
    for (let x=0; x<512; x+=7) {
      if (x%128 < 14) continue
      rect(x+rand()*2,y+1,5,5,fans[Math.floor(rand()*fans.length)])
      if (rand() < .06) rect(x,y,4,2,WHITE)
    }
  }
  rect(512,0,512,192,'#17132c')
  if(id==='indy'){
    rect(0,0,512,192,INK)
    type('CURSED BRICKS',255,46,475,63,'#caff52')
    type('13   •   13',100,143,172,71,CYAN)
  }
  if(id==='darlington'){
    rect(0,0,512,192,INK)
    type('DREAD MILL',206,55,370,72,'#ffb461')
    type('BLACK WATER',206,150,370,65,'#fff1cc')
  }
  if(id==='talladega'){
    rect(0,0,512,192,INK)
    g.clearRect(303,0,209,192)
    type('Last Stop',150,54,275,62,'#ffcf71')
    type('Talladega',150,137,273,54,BONE)
    rect(18,176,264,5,RED)
    skull(355,50,47,WHITE)
    type('13',457,58,91,94,WHITE)
    type('R.I.P.',407,150,192,84,WHITE)
  }
  if(id==='vegas'){
    // Vegas uses modelled seating. Reclaim the crowd tile for neon type.
    rect(0,0,512,192,INK)
    g.shadowColor='#ff3484'
    g.shadowBlur=8
    type('VEGAS',152,60,266,92,'#fff2b4')
    type('PHANTOM 400',151,151,275,45,'#ff80c5')
    type('ROYAL',408,146,183,48,'#fff1ba')
    g.shadowBlur=0
    rect(306,0,206,96,'#fff1d3')
    type('A',354,51,70,92,'#231129')
    type('A',455,51,70,92,'#b72349')
  }
  if(id==='indy'||id==='darlington'){
    g.clearRect(406,91,106,101)
    type('13',458,146,90,85,WHITE)
  }
  for (let y=6; y<192; y+=18) for (let x=518; x<1022; x+=28) {
    rect(x,y,15,8,rand()<.78 ? '#2d2048' : rand()<.65 ? '#ffc58f' : accent)
  }
  for (const [i,label] of [venue,'NIGHT CRASH INN',city,'MIDNIGHT MOTOR CLUB'].entries()) {
    const x = (i%2)*512, y = 192 + Math.floor(i/2)*96
    rect(x,y,512,96,i === 1 ? accent : INK)
    const paint = i === 1 ? INK : i === 2 ? accent : BONE
    g.shadowColor = accent
    g.shadowBlur = i === 1 ? 0 : 12
    if (i === 3) skull(x+50,y+48,33,accent)
    type(label,x+(i === 3 ? 291 : 256),y+53,i === 3 ? 395 : 464,64,paint)
    g.shadowBlur = 0
  }

  const lamp = id === 'darlington' ? '#ffb242' : '#dbedff'
  rect(0,384,256,96,'#3c324b')
  g.shadowBlur = 15
  g.shadowColor = lamp
  for (let y=392; y<474; y+=29) for (let x=8; x<254; x+=31) rect(x,y,24,22,lamp)
  g.shadowBlur = 0

  // Jack-o'-lantern balloons.
  shape(INK,345,430,349,395,376,389,362,430)
  for (const i of [-2,2,-1,1,0]) oval(352+i*24,487,43,78-Math.abs(i)*4,i%2 ? '#b4291a' : '#ef4819')
  for (const d of [-1,1]) shape(INK,352+9*d,478,352+63*d,452,352+50*d,491)
  shape(INK,278,492,318,516,322,505,360,518,383,510,389,518,425,488,397,531,361,546,353,535,342,544,309,530)
  shape('#fff09a',303,511,354,526,405,510,380,530,360,537,348,529,329,532)

  // The skull casino and the drive-in's double feature share the same emblem.
  rect(512,384,512,224,INK)
  for (let x=525; x<1024; x+=19) for (const y of [397,595]) oval(x,y,5,5,'#ffed9c')
  g.shadowColor = accent
  g.shadowBlur = 18
  skull(608,496,79,accent)
  type('Phantom',842,462,320,72,BONE)
  type('C A S I N O',842,536,291,50,accent)
  g.shadowBlur = 0
  // Daytona has no casino boards. Share their space with the four signs.
  if(id==='daytona'){
    rect(512,384,512,224,'#211331')
    g.shadowColor=RED
    g.shadowBlur=9
    type('NIGHT CRASH',668,427,278,43,'#ffede0')
    g.shadowColor=CYAN
    type('I N N',668,480,192,71,'#c6fff4')
    rect(514,521,308,85,'#7f1031')
    g.shadowColor='#ff731a'
    type('VACANCY',668,567,291,53,'#fff6b0')
    g.shadowBlur=0
    rect(824,384,200,160,INK)
    type('SECTION',923,412,160,29,CYAN)
    type('17',923,490,164,126,BONE)
    rect(824,547,200,61,'#602b49')
    type('MOTOR LODGE',924,577,177,26,'#ffe1a3')
  }

  rect(0,608,512,320,INK)
  rect(9,617,494,302,accent)
  rect(14,622,484,292,'#21112b')
  const bristol = id === 'bristol'
  const poster = bristol ? RED : CYAN
  g.shadowColor = poster
  g.shadowBlur = 20
  skull(256,732,68,poster)
  for (let j=0; j<3; j++) {
    for (const d of [-1,1]) rect(256+d*(84+j*7),708+j*16,d*(102-j*14),6,poster)
  }
  type(bristol ? 'Blood Bowl' : 'Deadlight',256,835,435,73,BONE)
  g.shadowBlur = 0
  type(bristol ? 'B R I S T O L   /   L I V E' : 'M I D N I G H T   D R I V E - I N',256,888,410,24,poster)

  // Backlit palms, sawtooth pines and skeletal branches.
  g.save()
  g.translate(640,613)
  if (id === 'daytona') {
    shape('#147587',-19,403,7,219,-20,112,-7,106,20,220,3,403)
    shape(INK,-19,403,7,219,-20,112,-11,112,15,214,-5,403)
    for (let i=0; i<12; i++) {
      const side = i%2 ? 1 : -1
      const span = side * (45 + rand()*67), bend = rand()*130 - 38
      const leaf = (t: number) => 112 + bend*t - 66*Math.sin(t*Math.PI)
      for (let j=0; j<17; j++) {
        const t = j/17, b = (j+1)/17
        const fringe = 8 + 24*Math.sin(t*Math.PI) * rand()
        shape(i%3 ? '#105367' : CYAN, -12+span*t,leaf(t)-2,-12+span*b,leaf(b)-2,-12+span*b,leaf(b)+3,-12+span*t,leaf(t)+3)
        shape(i%3 ? INK : '#10243b', -12+span*t,leaf(t),-12+span*b,leaf(b),-12+span*(t+.12),leaf(t)+fringe)
      }
    }
  } else if (id === 'talladega' || id === 'bristol') {
    rect(-9,254,18,151,INK)
    for (let j=0; j<8; j++) {
      const r = 42+j*11, y = j*36+5
      shape(j%2 ? INK : '#14142c',0,y,-r,y+106,-r*.5,y+94,0,y+109,r*.42,y+86,r,y+106)
    }
  } else {
    shape(INK,-24,403,0,209,-18,102,6,25,-2,123,19,218,5,403)
    for (const d of [-1,1]) for (let j=0; j<4; j++) {
      const y = 312 - j*62 + d*9
      shape(INK,0,y,d*79,y-38,d*90,y-96,d*68,y-51,0,y-26)
      shape(INK,62*d,y-37,122*d,y-76,100*d,y-64,61*d,y-50)
    }
  }
  g.restore()
  g.save()
  g.translate(896,740)
  for (const d of [1,-1]) {
    shape(INK,0,55,d*78,92,d*71,46,d*119,53,d*111,-95,d*57,-45,0,3)
    shape('#4d3072',d*35,0,d*105,-76,d*90,28,d*85,-32)
    shape(INK,0,15,d*60,-107,d*42,20,0,99)
    shape(RED,6*d,-8,d*43,-24,d*28,2)
  }
  shape(BONE,-18,32,-7,64,-4,32,12,32,14,61,24,32)
  g.restore()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 2
  return tex
}

// One additive draw. These quads stay outside the racing surface. Animation
// uses the caller's clock, so a paused race and a replay keep the same sky.
function atmosphereBatch() {
  const xyz: number[] = [], rgb: number[] = [], params: number[] = [], indices: number[] = []
  const color = new THREE.Color()
  const corners = [[-1,-1],[1,-1],[1,1],[-1,1]]
  function sprite(p: Vec3, width: number, height: number, paint: string, kind: number, opacity: number) {
    color.set(paint)
    const k = xyz.length / 3
    for (const [a,b] of corners) {
      xyz.push(...p)
      rgb.push(color.r,color.g,color.b)
      params.push(a*width*.5,b*height*.5,kind,opacity)
    }
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  function build() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb,3))
    geometry.setAttribute('effect', new THREE.Float32BufferAttribute(params,4))
    geometry.setIndex(indices)
    const uniforms = { clock: { value: 0 }, haze: { value: 0 } }
    const material = new THREE.ShaderMaterial({
      uniforms, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float clock;
        uniform float haze;
        attribute vec4 effect;
        varying vec2 vUv;
        varying vec4 tint;
        varying float bolt;
        void main() {
          vec4 p = modelViewMatrix * vec4(position, 1.);
          float phase = position.x * .82 + position.z * .37;
          float alpha = effect.w;
          bolt = 0.;
          if (effect.z == 1.) {
            // Thin drifting banks around the infield and above the mill.
            p.x += sin(clock * .32 + phase) * 4.;
            p.y += sin(clock * .46 + phase) * .75;
            alpha *= .78 + haze + .18 * sin(clock * .84 + phase);
          } else if (effect.z == 2.) {
            // Local dimming of the marquee and amber floodlights.
            alpha *= .75 + .18 * sin(clock * 9. + phase) + .07 * sin(clock * 19.);
          } else if (effect.z == 4.) {
            // The lighthouse lens sweeps slowly across the horizon.
            alpha *= .075 + .925 * pow(.5 + .5*cos(clock*1.32), 4.);
            p.x += 14.*sin(clock*1.32);
          } else if (effect.z == 5.) {
            alpha *= .48 + .52*sin(clock*2.5 + phase*.24);
          } else if (effect.z == 3.) {
            float t = mod(clock + abs(phase), 16.);
            alpha *= 1. - smoothstep(.0, .59, t);
            bolt = 1.;
          }
          alpha *= 1. - smoothstep(85., mix(580., 255., haze), -p.z);
          vUv = sign(effect.xy);
          p.xy += effect.xy;
          tint = vec4(color, alpha);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec2 vUv;
        varying vec4 tint;
        varying float bolt;
        void main() {
          float falloff = max(0., 1. - dot(vUv, vUv));
          float strength = falloff * falloff * falloff;
          if (bolt > .5) {
            float y = vUv.y;
            float x = .28 * y + .21 * abs(fract(3. * y) - .5) + .086 * abs(fract(9. * y) - .5);
            strength = .25 * strength + (1. - smoothstep(.01, .04, abs(vUv.x - x))) * falloff;
          }
          gl_FragColor = vec4(tint.rgb, tint.a * strength);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.onBeforeRender = (_renderer, scene) => {
      const atmosphere = scene.userData.atmosphere
      uniforms.clock.value = atmosphere?.time ?? 0
      uniforms.haze.value = atmosphere?.fog ? 1 : 0
    }
    return mesh
  }
  return { sprite, build }
}

const districts={
  vegas:{build:addVegas,seats:vegasSections,animate:animateVegas},
  bristol:{build:addBristol,seats:bristolSections,animate:animateBristol},
  indy:{build:addIndy,seats:indySections,animate:animateIndy},
  darlington:{build:addDarlington,seats:darlingtonSections,animate:animateDarlington},
  talladega:{build:addTalladega,seats:talladegaSections,animate:animateTalladega},
  charlotte:{build:addCharlotte,seats:charlotteSections,animate:animateCharlotte}
}

export function buildDistrict(track: Track): THREE.Mesh {
  const { id, halfWidth: hw } = track.def
  const custom=Object.hasOwn(districts,id)?districts[id as keyof typeof districts]:null
  const index = TOUR.findIndex(s => s.id === id)
  const stop = TOUR[index] ?? TOUR[0]
  const { accent } = stop
  let seed = 9 + Math.max(0, index) * 157
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = []
  const paint = new THREE.Color()
  const { sprite, build } = atmosphereBatch()

  function quad(color: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, tile: Tile = 'solid', upper?:string) {
    const base = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    paint.set(color)
    col.push(paint.r,paint.g,paint.b,paint.r,paint.g,paint.b)
    if(upper)paint.set(upper)
    col.push(paint.r,paint.g,paint.b,paint.r,paint.g,paint.b)
    const [left, top, right, bottom] = tiles[tile]
    uv.push(left,SIZE-bottom,right,SIZE-bottom,right,SIZE-top,left,SIZE-top)
    idx.push(base,base+1,base+2,base,base+2,base+3)
  }
  function block(x: number, z: number, base: number, top: number, w: number, d: number, color: string, tile: Tile = 'solid') {
    const p = (a: number, b: number, y: number): Vec3 => [x + a*w/2, y, z + b*d/2]
    for (const i of [-1,1]) {
      quad(color, p(-i,i,base), p(i,i,base), p(i,i,top), p(-i,i,top), tile)
      quad(tile === 'solid' ? color : '#937eaa', p(i,i,base), p(i,-i,base), p(i,-i,top), p(i,i,top), tile)
    }
    quad(INK,p(1,1,top),p(-1,1,top),p(-1,-1,top),p(1,-1,top))
  }
  function board(x: number, z: number, y: number, width: number, height: number, angle: number, tile: Tile, color = WHITE) {
    const dx = Math.sin(angle)*width*.5, dz = -Math.cos(angle)*width*.5
    quad(color,[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+height,z+dz],[x-dx,y+height,z-dz],tile)
  }
  function tree(x: number, z: number, y: number, h: number, angle: number) {
    board(x,z,y,h*.64,h,angle,'tree')
    board(x,z,y,h*.55,h*.93,angle+Math.PI/2,'tree','#9485a9')
  }
  function spire(x: number, z: number, y: number, r: number, h: number) {
    const p = (i: number): Vec3 => [x+Math.sin(i*TAU/4)*r,y,z+Math.cos(i*TAU/4)*r]
    for (let j=0; j<4; j++) quad(j%2 ? INK : '#372249',p(j),p(j+1),[x,y+h,z],[x,y+h,z])
    block(x,z,y+h-.4,y+h+1,.8,.8,RED)
  }

  // The drive-in sits left of the moon in the showroom. Its second screen
  // faces the grid. A dark outline keeps the poster legible through the haze.
  function screen(x: number, z: number, w: number, angle: number) {
    const h = w*.62
    for (const side of [-1,1]) {
      const a = .39*w*side
      block(x+Math.sin(angle)*a,z-Math.cos(angle)*a,-14,-2,1.6,1.6,INK)
    }
    board(x,z,-2,w,h,angle,'movie')
    sprite([x, h*.43, z],w*1.65,h*1.9,CYAN,0,.15)
  }
  if (id === 'daytona') {
    screen(-68,-91,42,.62)
    screen(169,-65,52,2.7)
    // Swamp lagoon, following the infield. The bank and reflections stay
    // below both aprons even through the high-banked ends of the oval.
    const mid = track.frame(track.length/2).pos
    const cx = mid[0]/2, cz = mid[2]/2
    const bank = (i: number): Vec3 => [cx+558*Math.cos(i*TAU/72),-3.8,cz+249*Math.sin(i*TAU/72)]
    for (let i=0; i<72; i++) quad('#0b6372',[cx,-3.8,cz],bank(i),bank(i+1),[cx,-3.8,cz])
    for (let i=0; i<540; i++) {
      const a = rand()*TAU, r = Math.sqrt(rand())
      const x = cx + r*541*Math.cos(a), z = cz + r*244*Math.sin(a)
      const l = rand()*11+1
      const reflection = Math.abs((x-60)/z-.62)<.15
      quad(reflection ? '#81ffe8' : i%2 ? '#229a9c' : '#12425c',
        [x,-3.76,z],[x+l,-3.76,z],[x+l,-3.76,z+.88],[x,-3.76,z+.88])
    }
    for (const x of [-53,-42,15,20,42,51,82,101,127,184,221]) {
      const z = x>60 ? -29 : -48
      tree(x,z,-5,11+rand()*5,.82)
      sprite([x,-.2,z+1],14,7,CYAN,0,.43)
    }

  }

  // Track-relative placement keeps the stands, lights and trees behind the
  // walls on the straights, in the corners and through banking transitions.
  const count = Math.round(track.length / 32)
  const span = track.length / count
  for (let i=0; i<count; i++) {
    const s = i*span
    const f = track.frame(s,hw+2)
    const p = (along: number, out: number, y: number): Vec3 => [
      f.pos[0]+f.tangent[0]*along-f.tangent[2]*out,
      f.pos[1]+y, f.pos[2]+f.tangent[2]*along+f.tangent[0]*out,
    ]
    const facing = Math.atan2(-f.tangent[0],f.tangent[2])
    const panel = (w: number, z: number, y: number, h: number, c: string, tile: Tile = 'solid', slope = 0) =>
      quad(c,p(w,z,y),p(-w,z,y),p(-w,z+slope,y+h),p(w,z+slope,y+h),tile)
    const advert = (w: number, y: number, h: number, tile: Tile) => {
      for (const side of [-1,1]) {
        const a = side*w*.72
        quad(INK,p(a,3,-10),p(a+.32,3,-10),p(a+.32,3,y),p(a,3,y))
      }
      panel(w,3,y,h,WHITE,tile)
    }
    const belowMoon = (x: number, z: number) => z<0 && Math.abs((x-60)/z-(id==='bristol' ? 1 : .62))<.21
    const [ox,,oz] = p(0,35,0)
    const clear = belowMoon(ox,oz)
    const daytona=id==='daytona'
    const vegas=id==='vegas'
    const stands = id==='indy'?indyStand(i):id==='darlington'?darlingtonStand(i):id==='talladega'?talladegaStand(i):id==='charlotte'?charlotteStand(i):vegas?vegasStand(i):daytona ? isPavilion(i) : id === 'bristol' || (!clear && (i<8 || i>=count-3 || i%13<5))
    const gap=vegas?vegasVista(i):!!custom||daytona&&openVista(i)
    if (stands&&!daytona&&!custom) {
      const h = 13
      const w = span*.5*(1+f.curvature*36)+.3
      panel(w,8,-12,13,INK)
      panel(w,8,1,h,WHITE,'crowd',14)
      panel(w,22,-12,h+13,INK)
      panel(w,22,h+1,4,WHITE,['race','venue','city','ad'][i%4] as Tile)
      panel(w,22,h+5,1.8,'#2d2442','solid',-8)
      panel(w,14,h+6.5,.45,accent)
    } else if (!clear&&!stands&&(daytona||vegas)) {
      // Consume the same scenery samples through the opening so trees and
      // buildings beyond it retain their original seeded positions.
      const [x,,z] = p(0,63+rand()*75,0)
      if (id === 'daytona') {
        const skyline = 12 + rand() ** 2 * (id === 'daytona' ? 36 : 76)
        // Step down the three towers directly behind the butterfly roof.
        const h=id==='daytona'&&i>=23&&i<=25?skyline*.34:skyline
        if(!gap){
          block(x,z,-14,h,21,17,WHITE,'windows')
          block(x,z,h,h+.9,22,18,accent)
          if (i%3 === 0) block(x,z,h,h+9,11,10,INK)
        }
      }
      if (id === 'daytona') {
        for (let j=0; j<3; j++) {
          const [a,b,c] = p(rand()*29-14,rand()*16+9,-7)
          const h=15+rand()*12
          if(!gap&&!daytona)tree(a,c,b,h,facing)
        }
      }
      if (i%2&&!gap) advert(8,1.6,3.4,i%3 ? 'city' : 'ad')
    }

    // Catchfence uprights follow the banking independently of the seats.
    // Slim rails give a sense of speed without a transparent chain-link pass.
    if (stands || id === 'charlotte' || id === 'talladega' || id === 'indy' || id === 'darlington') {
      const post = (s: number, y: number, offset = 0): Vec3 => {
        const frame = track.frame(s, hw+.86)
        return [frame.pos[0]+offset*frame.tangent[0], frame.pos[1]+y, frame.pos[2]+offset*frame.tangent[2]]
      }
      for (let j=0; j<4; j++) {
        const start = s + (j-2)*span/4, end = start + span/4
        quad(INK, post(start,1),post(start,1,.14),post(start,5.1,.14),post(start,5.1))
        for (const rail of [3.35,5]) {
          quad('#554669',post(start,rail),post(end,rail),post(end,rail+.058),post(start,rail+.058))
        }
      }
    }
    if (!clear && !gap && i%2 === 0) {
      const [x,y,z] = p(0,4,23)
      board(x,z,y-31,.6,31,facing-.68,'solid',INK)
      board(x,z,y,9.1,3.5,facing-.68,'lamp')
      board(x,z,y-.25,9.1,.25,facing-.68,'solid',accent)
      const amber = id === 'darlington'
      sprite(p(0,3,24.5),23,14,amber ? ORANGE : '#c9bcff',amber ? 2 : 0,.58)
      sprite(p(0,2,24.5),34,3,amber ? '#ffb861' : '#b2ecff',0,.55)
    }
    const [a,,b] = p(0,-hw-48,0)
    if (i>4 && i<count-6 && !belowMoon(a,b)) {
      if (i%3 === 0) {
        const hue = id === 'vegas' || id === 'bristol' ? '#bc76ff' : CYAN
        for (let j=0; j<3; j++) sprite([a+rand()*24,-1+rand()*4,b],55+rand()*45,7+rand()*6,hue,1,.19)
      }
      if (i%11 === 0 && !custom && !daytona) {
        const [x,,z] = p(0,-hw-62,0)
        const top = 19+rand()*12
        board(x,z,-14,.15,top+14,facing,'solid',INK)
        board(x,z,top,13,13,facing+Math.PI*1.26,'pumpkin')
        sprite([x,top+6,z],24,24,ORANGE,2,.25)
      }
    }
    if (!clear && i%17 === 8) sprite(p(0,133,51),54,102,'#cabfff',3,.95)
  }

  // The only overhead structure is the finish arch. It spans the entire
  // apron, leaving both lanes and the pickup sightlines clear.
  const archStart=idx.length
  const left = -hw-track.def.apronWidth-1, right = hw+1
  for (const z of [left,right]) {
    block(0,z,-14,9,1.6,1.6,INK)
    block(-.88,z,-1,8,.2,.54,accent)
    spire(0,z,9,1.7,3.5)
    const foot = z>0 ? z-4 : z+4
    quad(INK,[-.6,z,4],[-.6,z,8],[-.6,foot,8],[-.6,foot,7])
    sprite([-1,9,z],9,11,accent,0,.5)
  }
  const width = right-left, mid = (left+right)*.5
  block(0,mid,7.6,11,1.1,width,INK)
  board(custom?-1.28:-.6,mid,7.7,width-.6,3.2,Math.PI,'venue')
  for (const h of [7.45,11]) block(0,mid,h,h+.25,1.4,width,accent)
  if(id==='vegas'){
    for(const y of [7.48,11.14])for(let j=0;j<33;j++){
      const z=left+j*width/32
      block(-1.24,z,y,y+.19,.18,.22,j%2?BONE:'#ffb94f')
    }
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const tip=mid+s*(9-j*1.5),h=11.7+j*.46
      quad(j%2?accent:'#ffca66',[-1, h,mid],[-1,h+.73,tip],[-1,h+1.07,tip],[-1,h+.27,mid])
    }
    board(-1.18,mid,11.27,4.65,3.99,Math.PI,'gargoyle')
  }else if(id==='bristol'){
    for(const sign of [-1,1])for(let j=0;j<5;j++){
      const z=mid+sign*(3.6+j*1.34)
      const top=11.9+Math.abs(j-2)*1.35
      spire(0,z,10.94,1.48,top-10.94)
      block(-.91,z,10.82,top-.5,.33,.17,j%2?RED:'#ffad55')
      sprite([-1,top-.4,z],3,5,RED,0,.42)
    }
    board(-1.35,mid,11.06,8.4,7,Math.PI,'gargoyle')
  }else if(id==='indy'){
    for(let i=-4;i<=4;i++){
      const z=mid+i*2,h=20-1.68*Math.abs(i)
      block(0,z,11.24,h,1.66,1.88,'#264868')
      block(-1,z,11.27,h-.7,.21,.49,accent)
      block(0,z,h-.4,h,1.77,1.98,BONE)
    }
    board(-1.36,mid,11.53,14.6,2.6,Math.PI,'bricks')
  }else if(id==='darlington'){
    for(const d of [-1,1])for(let j=0;j<3;j++){
      const z=mid+d*(3.6+j*2.36),h=15+j
      block(0,z,11.24,h,1.44,1.61,'#76303b')
      block(0,z,h-.4,h,1.58,1.81,accent)
      sprite([0,h,z],7,9,ORANGE,0,.44)
    }
    board(-1.31,mid,11.34,6.5,5.12,Math.PI,'gargoyle')
  }else if(id==='talladega'){
    for(let j=-2;j<=2;j++){
      const z=mid+4.2*j,h=18.3-Math.abs(j)*1.66
      block(0,z,11.23,h-1,2,3.9,'#5e4764')
      block(0,z,h-1,h,1.86,2.71,'#b78775')
      block(-1.1,z,11.27,11.67,.2,4,'#ff934e')
      board(-1.24,z,h-4,2.75,2.75,Math.PI,j?'death':'thirteen')
      sprite([-1.3,h-1,z],5,6,ORANGE,0,.34)
    }
  }else if(id==='charlotte'){
    for(let j=-2;j<=2;j++){
      const z=mid+j*3.7,h=19.4-Math.abs(j)*1.91
      quad('#b56f48',[-1,11.23,z-2.44],[-1,h,z],[-1,h,z],[-1,11.23,z+2.44],'solid','#ffdd94')
      quad('#8151b7',[-1.1,11.24,z-1.98],[-1.1,h-1.48,z],[-1.1,h-1.48,z],[-1.1,11.24,z+1.98])
      sprite([-1.3,h,z],4,4,'#ffe3ab',0,.6)
    }
    board(-1.24,mid,11.4,6.55,5.7,Math.PI,'gargoyle')
  }else board(-.8,mid,10.6,6.4,5.3,Math.PI,'gargoyle')

  const layers:Record<string,number>={}
  const weights:number[]=[]
  if(custom){
    layers.lap=archStart
    let effect=0
    custom.build(track,{begin:()=>{},quad,sprite},next=>{
      while(weights.length<pos.length/3)weights.push(effect)
      effect=next
    })
    while(weights.length<pos.length/3)weights.push(0)
  }
  if(id==='daytona'){
    layers.lap=idx.length
    let pivot=0
    addDaytonaLap(track,{begin:()=>{},quad,sprite},next=>{
      while(weights.length<pos.length/3)weights.push(pivot)
      pivot=next
    })
  }
  addDeadlight(track,{begin:name=>{layers[name]=idx.length},quad,sprite})
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col,3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map(v => v / SIZE),2))
  geo.setIndex(idx)
  const district = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, map: atlas(stop,rand), vertexColors: true, alphaTest: .42,
  }))
  district.add(build())
  if(custom){
    district.userData[id]=layers
    district.add(buildCrowd(track,custom.seats(track)))
    const move=custom.animate(track,geo,district.material,weights)
    district.onBeforeRender=(_renderer,scene)=>{
      const sky=scene.userData.atmosphere
      move(sky?.time??0,id==='charlotte'?sky?.shift??0:sky?.progress??0)
    }
  }
  if(id==='daytona'){
    while(weights.length<pos.length/3)weights.push(0)
    const rotate=animateWheel(track,geo,district.material,weights)
    district.userData.daytona=layers
    district.add(buildCrowd(track),buildHaunt(track))
    // Keep the approach in the existing solid draw. Omit the small palms at
    // long range and the entire bay on the other side of the 4 km oval.
    district.onBeforeRender=(_renderer,_scene,camera)=>{
      rotate(_scene.userData.atmosphere?.time??0)
      const dx=camera.position.x-620,dz=camera.position.z-40
      const d=dx*dx+dz*dz
      geo.setDrawRange(0,d>930*930?layers.grounds:d>420*420?layers.detail:idx.length)
    }
  }
  return district
}
