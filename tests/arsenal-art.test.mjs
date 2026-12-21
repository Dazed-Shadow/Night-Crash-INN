import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene} from 'three'
import {ITEMS} from '../src/data/items.ts'
import {FORMS,FORM_TIME} from '../src/data/forms.ts'
import {newCar} from '../src/sim/car.ts'
import {formGeometry} from '../src/render/formArt.ts'
import {createFormFx} from '../src/render/formFx.ts'
import {createPocketDisplay,relicGeometry} from '../src/render/relics.ts'

test('ten distinct solid powers fit the display and use valid indices',()=>{
  const designs=new Set()
  for(const {id} of ITEMS){
    const geo=relicGeometry(id)
    geo.computeBoundingBox()
    const {position,color,normal}=geo.attributes
    assert.equal(color.count,position.count)
    assert.equal(normal.count,position.count)
    for(const a of [position,color,normal])assert.ok(a.array.every(Number.isFinite),id)
    assert.ok(geo.index.array.every(i=>i<position.count))
    assert.ok(geo.index.count>60&&geo.index.count<8000,id)
    assert.ok(position.array.every(x=>Math.abs(x)<1.3),id)
    assert.ok(geo.boundingBox.max.z-geo.boundingBox.min.z>.1)
    designs.add(position.array.toString())
    geo.dispose()
  }
  assert.equal(designs.size,10)
})

test('only the front pocket is visible, releasing a power or changing cameras clears it',()=>{
  const scene=new Scene(),display=createPocketDisplay(scene),pose=new Group()
  const car=newCar(0,0,0,{chassisId:'phantom-coupe'})
  car.mc.queue=['hook','oil']
  function check(expected,hood=false){
    display.update(car,pose,hood)
    assert.deepEqual(scene.children.filter(m=>m.visible).map(m=>m.name),expected?['Pocket / '+expected]:[])
  }
  check('hook')
  check(null,true)
  car.mc.queue.reverse()
  check('oil')
  car.mc.form.active={def:FORMS[0],variant:false}
  check(null)
  car.mc.form.active=null
  car.spin=1
  check(null)
  car.spin=0
  car.mc.queue.shift()
  check('hook')
  car.mc.queue.shift()
  check(null)
  let disposed=0
  for(const mesh of scene.children)mesh.geometry.addEventListener('dispose',()=>disposed++)
  display.dispose()
  assert.equal(disposed,2)
  assert.equal(scene.children.length,0)
})

test('all 14 shells articulate on paired axes, keep fixed panels and share a countdown',()=>{
  const scene=new Scene(),pose=new Group(),fx=createFormFx(scene,()=>{},1)
  const car=newCar(0,0,0,{chassisId:'phantom-coupe'})
  for(const def of FORMS)for(const variant of [false,true]){
    const choice={def,variant}
    const {geometry:g}=formGeometry(choice)
    const {surface,joint,position}=g.attributes
    const angles=new Set(joint.array)
    assert.equal(joint.count,position.count)
    assert.ok(angles.size===3&&angles.has(0)&&Math.max(...angles)===-Math.min(...angles))
    for(let i=0;i<position.count;i++){
      if(surface.getX(i)===2)assert.equal(joint.getX(i),0)
      if(joint.getX(i))assert.ok(position.getZ(i)*joint.getX(i)>0)
    }
    g.dispose()
    car.mc.form.active=choice
    for(const [time,left] of [[1,9.92],[2,7],[3,.08],[0,9.99],[4,0]]){
      car.mc.form.left=left
      fx.begin(time);fx.add(car,pose);fx.end()
      const meshes=scene.children.filter(m=>m.visible)
      assert.equal(meshes.length,left?1:0)
      if(!left)continue
      const phase=meshes[0].geometry.attributes.phase
      assert.ok(Math.abs(phase.getY(0)-left/FORM_TIME)<1e-5)
      assert.equal(phase.getX(0)===1,time===0||time===2)
    }
  }
  fx.dispose()
  assert.equal(scene.children.length,0)
})
