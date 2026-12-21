import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { TRACKS } from '../src/data/tracks.ts'
import { TOUR } from '../src/track/tour.ts'
import { buildTrack } from '../src/track/track.ts'
import { buildTrackMesh, disposeTrackMesh } from '../src/render/trackMesh.ts'
import { addDeadlight, DEADLIGHT, site } from '../src/render/daytona.ts'
import { buildCrowd, buildHaunt } from '../src/render/daytonaLife.ts'
import { sections, addDaytonaLap, landmarks, landmarkSite } from '../src/render/daytonaLap.ts'
import { updateCamera } from '../src/render/camera.ts'
import { addVegas,strip,vegasSections,vegasSite } from '../src/render/vegas.ts'
import { addBristol,bowl,bristolSections } from '../src/render/bristol.ts'
import { addIndy,speedway,indySections } from '../src/render/indy.ts'
import { addDarlington,marsh,darlingtonSections } from '../src/render/darlington.ts'
import { addTalladega,pines,talladegaSections } from '../src/render/talladega.ts'
import { addCharlotte,crypt,charlotteSections } from '../src/render/charlotte.ts'
import { createWorld } from '../src/sim/world.ts'
import { gates } from '../src/sim/patches.ts'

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
    'putImageData', 'clearRect', 'fillRect', 'beginPath', 'moveTo', 'lineTo', 'bezierCurveTo', 'stroke',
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
    const district=group.children.find(m=>m.userData.daytona)
    assert.equal(!!district,id==='daytona')
    assert.equal(!!group.getObjectByName('Daytona spectators'),id==='daytona')
    assert.equal(!!group.getObjectByName('Vegas spectators'),id==='vegas')
    assert.equal(!!group.getObjectByName('Bristol spectators'),id==='bristol')
    assert.equal(!!group.getObjectByName('Charlotte spectators'),id==='charlotte')
    assert.equal(!!group.getObjectByName('Talladega spectators'),id==='talladega')
    for(const name of ['indy','darlington']){
      const area=group.children.find(m=>m.userData[name])
      assert.equal(!!area,id===name)
      if(!area)continue
      const {stage,position}=area.geometry.attributes
      assert.equal(stage.count,position.count)
      for(const key of [1,2,3,4,5,6,7,20,21,22,23,24])assert.ok(stage.array.includes(key))
      const shader={vertexShader:'#include <begin_vertex>',uniforms:{}}
      area.material.onBeforeCompile(shader)
      for(const progress of [0,2.5,5,0]){
        scene.userData.atmosphere={time:0,progress,shift:.75}
        area.onBeforeRender(null,scene)
        assert.equal(shader.uniforms.goal.value,progress)
        assert.equal(shader.uniforms.clock.value,0)
      }
      delete scene.userData.atmosphere
    }
    const county=group.children.find(m=>m.userData.talladega)
    assert.equal(!!county,id==='talladega')
    if(county){
      const {stage,position}=county.geometry.attributes
      assert.equal(stage.count,position.count)
      for(const key of [1,2,3,4,5,6,7,10,24])assert.ok(stage.array.includes(key))
      const shader={vertexShader:'#include <begin_vertex>',uniforms:{}}
      county.material.onBeforeCompile(shader)
      for(const bigOne of [0,1,2,3,4,0]){
        scene.userData.atmosphere={time:0,progress:bigOne,shift:1}
        county.onBeforeRender(null,scene)
        assert.equal(shader.uniforms.awakened.value,Number(bigOne>=2))
        assert.equal(shader.uniforms.clock.value,0)
      }
      delete scene.userData.atmosphere
    }
    const city=group.children.find(m=>m.userData.charlotte)
    assert.equal(!!city,id==='charlotte')
    if(city){
      const {stage,position}=city.geometry.attributes
      assert.equal(stage.count,position.count)
      for(const key of [1,2,3,4,5,6,7,8,10,20,21,22,23,24,25,26,30,36,38,60])assert.ok(stage.array.includes(key))
      const shader={vertexShader:'#include <begin_vertex>',uniforms:{}}
      city.material.onBeforeCompile(shader)
      for(const shift of [0,.25,.5,.75,1]){
        scene.userData.atmosphere={time:0,shift}
        city.onBeforeRender(null,scene)
        assert.equal(shader.uniforms.phase.value,shift)
        assert.equal(shader.uniforms.clock.value,0)
      }
      delete scene.userData.atmosphere
    }
    const arena=group.children.find(m=>m.userData.bristol)
    assert.equal(!!arena,id==='bristol')
    if(arena){
      const {stage,position}=arena.geometry.attributes
      assert.equal(stage.count,position.count)
      for(const key of [1,2,3,4,6,10,20,40])assert.ok(stage.array.includes(key))
    }
    const casino=group.children.find(m=>m.userData.vegas)
    assert.equal(!!casino,id==='vegas')
    if(casino){
      const {stage,position}=casino.geometry.attributes
      assert.equal(stage.count,position.count)
      for(const key of [1,2,4,60])assert.ok(stage.array.includes(key))
    }
    assert.equal(!!group.getObjectByName('Inn window performances'),id==='daytona')
    if(district){
      const camera=new THREE.PerspectiveCamera()
      const range=x=>{
        camera.position.set(x,3,0)
        district.onBeforeRender(null,scene,camera)
        return district.geometry.drawRange.count
      }
      assert.equal(range(560),district.geometry.index.count)
      assert.equal(range(0),district.userData.daytona.detail)
      assert.equal(range(-520),district.userData.daytona.grounds)
      assert.equal(range(610),district.geometry.index.count)
    }
    disposeTrackMesh(group)
    assert.equal(scene.children.length, 0)
    assert.equal(group.children.length, 0)
    assert([...resources.values()].every(count => count === 1), id)
  }
})

for(const [id,build,seats,sites,count] of [
  ['bristol',addBristol,bristolSections,bowl,56],
  ['charlotte',addCharlotte,charlotteSections,crypt,38],
  ['talladega',addTalladega,talladegaSections,pines,54],
  ['indy',addIndy,indySections,speedway,54],
  ['darlington',addDarlington,darlingtonSections,marsh,27]
]){
test(id+' selects the nearest seating section and keeps the banking clear',()=>{
  const track=buildTrack(TRACKS.find(t=>t.id===id).track)
  const layout=seats(track)
  const [straight,turn]=track.def.segments
  assert.equal(layout.length,count)
  const camera=new THREE.PerspectiveCamera(68,1.78,.3,1800)
  const stands=buildCrowd(track,layout),scene=new THREE.Scene()
  for(const {anchor,i} of layout){
    const p=site(track,anchor)
    camera.position.set(...p(0,-24,6))
    camera.lookAt(...p(0,6,8))
    camera.updateMatrixWorld()
    stands.onBeforeRender(null,scene,camera)
    assert.equal(stands.material.uniforms.base.value[0].w,i-17)
  }
  // Spatial buckets of closely sampled centreline points cover all four
  // rectangular bends and the two unequal ends on Darlington.
  const buckets=new Map()
  const special=id==='indy'||id==='darlington'
  const key=(x,z)=>Math.floor(x/24)*1000+Math.floor(z/24)
  if(special)for(let s=0;s<track.length;s+=.75){
    const [x,,z]=track.frame(s).pos
    for(const a of [-24,0,24])for(const b of [-24,0,24]){
      const i=key(x+a,z+b)
      if(!buckets.has(i))buckets.set(i,[])
      buckets.get(i).push([x,z])
    }
  }
  let quads=0,cables=0
  const writer={sprite(){},begin(){},quad(c,...points){
    quads++
    const vertices=points.slice(0,4)
    for(let j=0;j<4;j++){
      const [x,y,z]=vertices[j],[a,b,d]=vertices[(j+1)%4]
      // Sample the full length of overhead cables and infield edges.
      const n=Math.ceil(Math.hypot(x-a,y-b,z-d)/4)+1
      for(let u=0;u<n;u++){
        const X=x+(a-x)*u/n,Z=z+(d-z)*u/n
        if(special){
          const distance=track.def.halfWidth+track.def.apronWidth+.45
          const samples=buckets.get(key(X,Z))
          if(samples)for(const [x,z] of samples){
            if((X-x)**2+(Z-z)**2<distance**2)assert.fail(id+' clearance at '+[X,Z])
          }
          continue
        }
        const gap=Math.hypot(Math.max(0,X-straight.length,-96-X),Z+turn.radius)-turn.radius
        if(gap>track.def.halfWidth+.45||gap< -track.def.halfWidth-track.def.apronWidth-.45)continue
        assert.ok(id==='bristol'&&y+(b-y)*u/n>60,id+' clearance at '+[x,y,z])
        cables++
      }
    }
  }}
  for(const t of TRACKS.filter(t=>t.id!==id))build(buildTrack(t.track),writer,()=>{})
  assert.equal(quads,0)
  build(track,writer,()=>{})
  assert.ok(quads>0)
  assert.equal(cables>0,id==='bristol')
})

test(id+' landmarks and the three gate approaches project in both cameras and lanes',()=>{
  const track=buildTrack(TRACKS.find(t=>t.id===id).track)
  const world=createWorld(track,[])
  gates(world)
  assert.equal(world.mc.pickups.length,3)
  for(const mode of ['chase','hood'])for(const x of [-4,4]){
    const camera=new THREE.PerspectiveCamera(68,667/375,.3,1800)
    const project=(s,v)=>{
      updateCamera(camera,track,{s,x},mode,0)
      camera.updateMatrixWorld()
      return new THREE.Vector3(...v).project(camera)
    }
    for(const [name,a] of Object.entries(sites)){
      const v=project(a.s-158,site(track,a)(0,0,36))
      assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1,name+' '+mode+' '+v.toArray())
    }
    for(const gate of world.mc.pickups){
      const p=track.frame(gate.s,gate.x).pos
      p[1]+=2.22
      const v=project(gate.s-40,p)
      assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1)
    }
  }
})

}

for(const [id,seats] of [['charlotte',charlotteSections],['talladega',talladegaSections],['indy',indySections],['darlington',darlingtonSections]])
test(id+' keeps the crowd moving but reserves fine geometry for close views on smaller profiles',()=>{
  const track=buildTrack(TRACKS.find(t=>t.id===id).track)
  const layout=seats(track),mesh=buildCrowd(track,layout),p=site(track,layout[0].anchor)
  const camera=new THREE.PerspectiveCamera(68,1.78,.3,1800),scene=new THREE.Scene()
  scene.userData.atmosphere={time:3.5}
  function count(quality,d){
    scene.userData.quality=quality
    camera.position.set(...p(0,6-d,8))
    camera.lookAt(...p(0,6,8))
    camera.updateMatrixWorld()
    mesh.onBeforeRender(null,scene,camera)
    assert.equal(mesh.material.uniforms.clock.value,3.5)
    return mesh.geometry.drawRange.count
  }
  for(const [level,reach] of [44,23,17,14].entries()){
    assert.equal(count(level,reach-1),Infinity)
    const coarse=count(level,reach+1)
    assert.ok(coarse>0&&Number.isFinite(coarse))
  }
})

test('Vegas leaves the oval and both Roulette Gate approaches clear',()=>{
  const track=buildTrack(TRACKS.find(t=>t.id==='vegas').track)
  const layout=vegasSections(track)
  assert.equal(layout.length,41)
  const camera=new THREE.PerspectiveCamera(68,1.78,.3,1800)
  const stands=buildCrowd(track,layout),scene=new THREE.Scene()
  for(const {anchor,i} of layout){
    const p=site(track,anchor)
    camera.position.set(...p(0,-24,6))
    camera.lookAt(...p(0,6,8))
    camera.updateMatrixWorld()
    stands.onBeforeRender(null,scene,camera)
    assert.equal(stands.material.uniforms.base.value[0].w,i-17)
  }
  let quads=0
  const writer={sprite(){},begin(){},quad(c,...points){
    quads++
    for(const [x,y,z] of points.slice(0,4)){
      const offset=Math.hypot(Math.max(0,x-587,-96-x),z+264)-264
      assert.ok(Number.isFinite(y)&&Math.abs(offset)>track.def.halfWidth+track.def.apronWidth+.45)
    }
  }}
  for(const t of TRACKS.filter(t=>t.id!=='vegas'))addVegas(buildTrack(t.track),writer,()=>{})
  assert.equal(quads,0)
  addVegas(track,writer,()=>{})
  assert.ok(quads>0)
  for(const mode of ['chase','hood'])for(const x of [-4,4]){
    const project=(s,v)=>{
      updateCamera(camera,track,{s,x},mode,0)
      camera.updateMatrixWorld()
      return new THREE.Vector3(...v).project(camera)
    }
    for(const [name,a] of Object.entries(strip)){
      const v=project(a.s-120,vegasSite(track,name)(0,0,26))
      assert.ok(v.x>0&&v.x<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1,name)
    }
    for(const f of [.24,.71]){
      const s=track.length*f
      const gates=[-3,4].map(lane=>{
        const pos=track.frame(s,lane).pos
        pos[1]+=2.22
        return project(s-40,pos)
      })
      for(const v of gates)assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1)
      assert.ok(gates[1].x-gates[0].x>.08)
    }
  }
})

test('Daytona lap scenery stays off the track and leaves all other venues alone',()=>{
  const track=buildTrack(TRACKS[0].track)
  let quads=0
  // Distance from the straight joining the centres of the two 355 m arcs.
  const clearance=([x,,z])=>Math.hypot(Math.max(0,x-808,-96-x),z+355)-355
  const writer={sprite:()=>{},quad(c,a,b,d,e){
    quads++
    for(const v of [a,b,d,e]){
      assert.ok(v.every(Number.isFinite))
      const offset=clearance(v)
      assert.ok(offset>track.def.halfWidth+.45||offset< -track.def.halfWidth-track.def.apronWidth-1)
    }
  }}
  for(const stop of TRACKS.slice(1))addDaytonaLap(buildTrack(stop.track),writer)
  assert.equal(quads,0)
  addDaytonaLap(track,writer)
  assert.ok(quads>0)
  const sites=sections(track)
  assert.equal(sites.length,57)
  assert.equal(sites.filter(s=>s.i===17).length,1)
  assert.ok(!sites.some(({i})=>i>17&&i<=22))
  const crowd=buildCrowd(track),scene=new THREE.Scene()
  const cam=new THREE.PerspectiveCamera(68,1.7,.3,1800)
  for(const {anchor,i} of sites){
    const p=site(track,anchor)
    cam.position.set(...p(0,-24,6))
    cam.lookAt(...p(0,6,8))
    cam.updateMatrixWorld()
    crowd.onBeforeRender(null,scene,cam)
    assert.equal(crowd.material.uniforms.base.value[0].w,i-17)
    assert.equal(crowd.geometry.drawRange.count,Infinity)
  }
})

test('each new landmark projects into both race cameras on approach',()=>{
  const track=buildTrack(TRACKS[0].track)
  for(const [name,{s}] of Object.entries(landmarks)){
    const p=landmarkSite(track,name)
    for(const mode of ['chase','hood'])for(const x of [-4,4]){
      const cam=new THREE.PerspectiveCamera(68,1.78,.3,1800)
      updateCamera(cam,track,{x,s:s-120},mode,0)
      cam.updateMatrixWorld()
      const v=new THREE.Vector3(...p(0,0,name==='Hollow'?16:28)).project(cam)
      assert.ok(v.z>0&&v.z<1&&v.x>0&&v.x<1&&Math.abs(v.y)<1,name+' '+mode)
    }
  }
})

test('Section 17 has stable seating and clear aisles',()=>{
  const track=buildTrack(TRACKS[0].track)
  const crowd=buildCrowd(track).geometry
  const seats=crowd.getAttribute('seat'),traits=crowd.getAttribute('traits')
  assert.equal(seats.count,crowd.instanceCount)
  assert.equal(seats.count,435)
  assert.deepEqual(traits.array,buildCrowd(track).geometry.getAttribute('traits').array)
  const used=new Set()
  let flags=0
  const mid=site(track,DEADLIGHT.stand)(0,0,0)
  for(let i=0;i<seats.count;i++){
    const u=mid[0]-seats.getX(i)
    assert.ok((u>-16&&u< -5.6)||(u> -3.4&&u<5.7)||(u>6.7&&u<16))
    assert.ok(seats.getZ(i)>track.def.halfWidth+1)
    used.add(u+' '+seats.getY(i))
    flags+=traits.getW(i)
  }
  assert.equal(used.size,seats.count)
  assert.equal(flags,8)
})

test('Daytona performances use the race clock and reduce detail with distance and profile',()=>{
  const track=buildTrack(TRACKS[0].track)
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera()
  for(const mesh of [buildCrowd(track),buildHaunt(track)]){
    const range=(d,time,quality=0)=>{
      camera.position.copy(mesh.geometry.boundingSphere.center)
      camera.position.z-=d
      camera.lookAt(mesh.geometry.boundingSphere.center)
      camera.updateMatrixWorld()
      scene.userData.atmosphere={time}
      scene.userData.quality=quality
      mesh.onBeforeRender(null,scene,camera)
      assert.equal(mesh.material.uniforms.clock.value,time)
      return mesh.geometry.drawRange.count
    }
    assert.equal(range(20,8.32),Infinity)
    const far=range(215,8.32)
    assert.ok(far>0&&far<mesh.geometry.index.count)
    const boundary=mesh.geometry.isInstancedBufferGeometry?36:153
    const reduced=range(boundary,0,3)
    assert.ok(reduced>0&&reduced<mesh.geometry.index.count)
    assert.equal(range(400,0),0)
    assert.equal(range(boundary,1),Infinity)
    if(!mesh.geometry.isInstancedBufferGeometry)assert.equal(range(117,1,3),Infinity)
  }
})

test('Deadlight keeps the lane clear and leaves a passage under the balcony',()=>{
  const track=buildTrack(TRACKS[0].track)
  const parts=new Map()
  let layer
  addDeadlight(track,{
    begin(name){layer=[];parts.set(name,layer)},
    quad(c,a,b,d,e){layer.push(...a,...b,...d,...a,...d,...e)},
    sprite(p){assert.ok(p[2]>track.def.halfWidth)}
  })
  assert.deepEqual([...parts.keys()],['grounds','stand','inn','sign','detail'])
  for(const points of parts.values()){
    assert.ok(points.length>0)
    for(let i=2;i<points.length;i+=3)assert.ok(points[i]>track.def.halfWidth+.45)
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(parts.get('inn'),3))
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}))
  const p=site(track,DEADLIGHT.inn)
  function hits(x,h){
    const from=new THREE.Vector3(...p(x,-15,h)),to=new THREE.Vector3(...p(x,13,h))
    return new THREE.Raycaster(from,to.sub(from).normalize(),0,28).intersectObject(mesh).length
  }
  for(const x of [-3,0,3])assert.equal(hits(x,4),0)
  assert.ok(hits(0,10)&&hits(-12,4)&&hits(12,4))
  geo.dispose()
  mesh.material.dispose()
})

test('the vacancy sign pulls away from the entrance in both lanes and race cameras',()=>{
  const track=buildTrack(TRACKS[0].track)
  const sign=site(track,DEADLIGHT.sign),inn=site(track,DEADLIGHT.inn)
  for(const mode of ['chase','hood'])for(const x of [-4,4])for(const aspect of [667/375,844/390]){
    const cam=new THREE.PerspectiveCamera(68,aspect,.3,1800)
    function at(s){
      updateCamera(cam,track,{x,s},mode,0)
      cam.updateMatrixWorld()
      const project=p=>new THREE.Vector3(...p).project(cam)
      const opening=project(inn(0,-7,5.3)),marquee=project(sign(0,0,15))
      assert.ok(opening.x>0&&opening.x<1&&Math.abs(opening.y)<1)
      if(s===550)assert.ok(marquee.x<1&&marquee.x>opening.x&&Math.abs(marquee.y)<1)
      return marquee.x-opening.x
    }
    assert.ok(at(550)>at(500)+.04)
    assert.ok(at(600)>.45)
  }
})
