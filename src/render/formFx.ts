import * as THREE from 'three'
import { FORM_TIME } from '../data/forms.ts'
import type { FormChoice } from '../data/forms.ts'
import type { CarState } from '../sim/types.ts'
import { chassisSpec } from './stockBody.ts'
import type { ChassisRenderSpec } from './stockBody.ts'
import { formGeometry } from './formArt.ts'

// One indexed shell per design, shared by every racer wearing it. Body panels,
// luminous inlays and the ten-second tail strip all use the same depth pass.
function formMaterial(){
  return new THREE.ShaderMaterial({
    vertexColors:true, side:THREE.DoubleSide, fog:true,
    uniforms:THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader:`
      #include <fog_pars_vertex>
      attribute float surface;
      attribute float joint;
      attribute vec4 chassis;
      attribute vec3 phase;
      varying vec3 paint;
      void main(){
        // The hood camera rides 1.3 m above and .6 m ahead of the origin.
        // Suppress the entire shell there, including when the car spins.
        vec3 eye = cameraPosition - instanceMatrix[3].xyz;
        if(dot(eye, eye) < 4.0){
          gl_Position = vec4(2., 2., 2., 1.);
          return;
        }
        // Extend from the sills to the outer tips, then fold in on expiry.
        float open = smoothstep(.18, 1., phase.x);
        float shell = smoothstep(.2, .66, phase.x);
        float angle = joint * (1. - smoothstep(.36, .99, phase.x));
        mat2 hinge = mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec3 p = position;
        vec2 hub = vec2(1.04,sign(joint)*1.14);
        p.yz = hub + hinge * (p.yz - hub);
        float extended = joint==0. ? shell : open;
        p = mix(vec3(clamp(p.x, -2.22, 2.1), .62, clamp(p.z, -.83, .83)), p, extended);
        p.x *= p.x < 0. ? chassis.x : chassis.y;
        p.z += clamp(p.z, -1., 1.) * chassis.z;
        p.y += chassis.w;
        mat4 pose = modelViewMatrix * instanceMatrix;
        vec4 mvPosition = pose * vec4(p, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>

        // A camera-relative soft box keeps the facets legible on dark tracks.
        vec3 localN = normal;
        localN.yz = hinge * localN.yz;
        vec3 n = mat3(pose) * localN;
        n *= sign(n.z);
        float light = max(0., dot(n, vec3(-.44, .56, .70)));
        float edge = 1. - min(1., abs(n.z));
        paint = color * (.32 + .81 * light + .23 * max(0., n.y)) +
          vec3(.66,.79,1.) * (.34 * pow(light, 18.) + .059 * edge * edge);
        if(surface > .5){
          float ignition = smoothstep(.12,.65,open+.13*position.x);
          paint = color * phase.z * (.32+.92*ignition);
        }
        if(surface > 1.5){
          float remaining = smoothstep(-.08, .08, phase.y * .88 - abs(position.z));
          paint = color * mix(.055, 1.35, remaining);
        }
        paint += 2. * open * (1. - open) * (color + vec3(.38));
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 paint;
      void main(){
        gl_FragColor = vec4(paint, 1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}

function makeBatch(choice:FormChoice,material:THREE.ShaderMaterial,capacity:number){
  const {geometry,lens,color}=formGeometry(choice)
  const chassis=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  const phase=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  geometry.setAttribute('chassis',chassis.setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('phase',phase.setUsage(THREE.DynamicDrawUsage))
  // Allow room for the longest overhang and tallest suspension in the roster.
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),4.5)
  const mesh=new THREE.InstancedMesh(geometry,material,capacity)
  mesh.name='Form / '+(choice.variant?choice.def.alt:choice.def).name
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.count=0
  return {mesh,chassis,phase,lens,color}
}

type Point=(x:number,y:number,z:number,r:number,g:number,b:number,a:number)=>void
const circle=Array.from({length:11},(_,j)=>[Math.cos(j*Math.PI/5),Math.sin(j*Math.PI/5)])

// Feed two small, depth-tested lens glows into the existing exhaust batch.
// Their vertices stay behind the hood camera. Skip them during a spin.
function glow(pt:Point,x:number,y:number,z:number,r:number,color:THREE.Color,power:number){
  for(let side=-1;side<=1;side+=2){
    for(let i=0;i<10;i++){
      const a=circle[i],b=circle[i+1]
      pt(x,y,z*side,color.r,color.g,color.b,power)
      pt(x,y+r*a[0],z*side+r*a[1],color.r,color.g,color.b,0)
      pt(x,y+r*b[0],z*side+r*b[1],color.r,color.g,color.b,0)
      pt(x,y,z*side,color.r,color.g,color.b,power)
    }
  }
}

export function createFormFx(scene:THREE.Scene,pt:Point,capacity:number){
  const material=formMaterial()
  const batches=new Map<string,ReturnType<typeof makeBatch>>()
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const matrix=new THREE.Matrix4()
  let clock=0
  function clear(){
    for(const {mesh} of batches.values()){
      mesh.removeFromParent()
      mesh.dispose()
      mesh.geometry.dispose()
    }
    batches.clear()
  }
  return {
    clear,
    dispose(){clear();material.dispose()},
    begin(time:number){
      // The race passes zero for its own reduced-motion setting.
      clock=reduced?.matches?0:time
      for(const {mesh} of batches.values())mesh.count=0
    },
    add(car:CarState,pose:THREE.Group){
      const form=car.mc.form, choice=form?.active
      if(!choice||form.left<=0||car.mc.eliminated)return
      if(pose.userData.low?.visible||pose.userData.high?.visible===false||pose.userData.disposed)return
      const style=choice.variant?choice.def.alt:choice.def
      let batch=batches.get(style.name)
      if(!batch){
        batch=makeBatch(choice,material,capacity)
        batches.set(style.name,batch)
        scene.add(batch.mesh)
      }
      const {mesh,chassis,phase,lens,color}=batch
      const i=mesh.count++
      mesh.setMatrixAt(i,matrix.compose(pose.position,pose.quaternion,pose.scale))
      const spec:ChassisRenderSpec=pose.userData.spec??chassisSpec(car.look?.chassisId)
      // The underglow bounds run between the stock rear and nose stations.
      // Fit each overhang independently, especially on the long-wheelbase Hearse.
      const front=spec.frontMount[0], rear=(spec.underglowBounds.length-front)/2.362
      const width=spec.width-1, lift=spec.cockpitMount[1]-.91
      chassis.setXYZW(i,rear,front/2.38,width,lift)
      // Start just under the bodywork so the reveal reads on the first beat.
      const open=clock ? .22+.78*Math.min(1,(FORM_TIME-form.left)/.46,form.left/.34) : 1
      const light=clock?1+.12*Math.sin(clock*4+car.id):1
      phase.setXYZ(i,open,form.left/FORM_TIME,light)
      if(lens&&open>.58&&car.spin<=0){
        const [x,y,z,r]=lens
        const strength=THREE.MathUtils.smoothstep(open,.58,.88)
        glow(pt,x*rear,y+lift,z+width,r,color,strength*(.48*light+1.6*(1-open)))
      }
    },
    end(){
      for(const {mesh,chassis,phase} of batches.values()){
        mesh.visible=mesh.count>0
        if(!mesh.visible)continue
        mesh.instanceMatrix.needsUpdate=chassis.needsUpdate=phase.needsUpdate=true
        mesh.computeBoundingSphere()
      }
    },
  }
}
