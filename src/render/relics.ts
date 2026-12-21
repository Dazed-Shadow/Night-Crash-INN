import * as T from 'three'
import type {PowerId,CarState} from '../sim/types.ts'
import {Batch,carbon,ice,ink,steel,type Pt} from './coachwork.ts'
import {colors} from './powerArt.ts'
import {chassisSpec} from './stockBody.ts'

const gold='#efad50',bone='#ffefd0',sides=[-1,1],tau=Math.PI*2
// Model space faces +Z. Build the same relic for the turntable and the
// equipped pocket. Each has a distinct outline with a bright internal mark.
export function relicGeometry(id:PowerId){
  const b=new Batch(),c=colors[id],hot='#'+new T.Color(c).lerp(new T.Color(ice),.52).getHexString()
  const dark='#'+new T.Color(c).lerp(new T.Color(ink),.83).getHexString()
  function ring(x:number,y:number,z:number,r:number,w:number,color:string,n=24,start=0,span=tau){
    const at=(i:number,r:number,d:number):Pt=>[x+r*Math.cos(start+span*i/n),y+r*Math.sin(start+span*i/n),z+d]
    for(let i=0;i<n;i++){
      b.face(color,at(i,r,0),at(i+1,r,0),at(i+1,r-w,0),at(i,r-w,0))
      b.face(dark,at(i,r,0),at(i+1,r,0),at(i+1,r,-w),at(i,r,-w))
      b.face(steel,at(i,r-w,0),at(i+1,r-w,0),at(i+1,r-w,-w),at(i,r-w,-w))
      b.face(carbon,at(i,r,-w),at(i+1,r,-w),at(i+1,r-w,-w),at(i,r-w,-w))
    }
  }
  function plate(path:number[][],z:number,depth:number,color:string){
    const outline=path.map(([x,y])=>new T.Vector2(x,y))
    const front=path.map(([x,y]):Pt=>[x,y,z]),back=path.map(([x,y]):Pt=>[x,y,z-depth])
    b.loft(dark,back,front,true)
    for(const [a,m,n] of T.ShapeUtils.triangulateShape(outline,[])){
      b.face(color,front[a],front[m],front[n])
      b.face(carbon,back[n],back[m],back[a])
    }
  }
  function gem(x:number,y:number,z:number,r:number){
    b.spike(c,[x,y,z],[x,y+r*1.6,z+.05],r,5)
    b.spike(hot,[x,y,z],[x,y-r*1.4,z+.05],r,5)
  }
  function tube(x:number,y:number,h:number,r:number,col:string){
    b.rod(col,[x,y,0],[x,y+h,0],r,16)
  }
  switch(id){
    case 'nitro':
      for(let j=-2;j<=2;j++){
        b.spike(c,[j*.22,.2,0],[j*.31,1.12-.17*Math.abs(j),.01],.25,7)
        b.spike(gold,[j*.22,.17,.14],[j*.29,.88-.14*Math.abs(j),.13],.15,6)
      }
      b.orb(bone,0,-.09,0,.66,.61,.49,16)
      b.plate(bone,0,-.49,0,.81,.52,.73,.09)
      for(let j=-2;j<=2;j++)b.plate(ice,j*.156,-.73,.33,.127,.25,.19,.023)
      for(const d of sides){
        b.orb(ink,d*.28,-.14,.445,.259,.181,.113,10,d*.48)
        b.orb(c,d*.28,-.14,.546,.14,.079,.03,9,d*.48)
        b.spike(ink,[d*.054,-.477,.405],[0,-.285,.463],.075)
      }
      break
    case 'shield':
      for(const [r,z,color] of [[1,.13,c],[.89,.18,ink],[.74,.22,dark]] as const){
        const points=[[0,1],[.86,.66],[.77,-.19],[.56,-.56],[0,-1],[-.56,-.56],[-.77,-.19],[-.86,.66]]
        plate(points.map(([x,y])=>[x*r,y*r]),z,.21,color)
      }
      for(const d of sides)for(let j=0;j<3;j++){
        const y=.4-j*.28
        b.rod(j===0?ice:c,[0,y-.32,.285],[d*(.54-j*.07),y,.26],.062)
      }
      gem(0,.07,.32,.21)
      break
    case 'pulse':
      for(const d of sides)for(let i=0;i<2;i++){
        const a=d===1?-.8:Math.PI-.8,r=.64+i*.26
        ring(0,0,.06,r,.132,i?c:hot,12,a,1.6)
        for(const s of sides)b.orb(steel,d*.696*r,s*.717*r,0,.1,.1,.1,8)
      }
      ring(0,0,.1,.44,.21,ink)
      ring(0,0,.12,.39,.04,c)
      b.orb(c,0,0,0,.27,.27,.27)
      plate([[-.7,-.05],[-.4,-.05],[-.13,.8],[.13,-.29],[.26,.13],[.68,.13],[.68,0],[.35,0],[.12,-.8],[-.13,.23],[-.25,-.19],[-.7,-.19]],.32,.09,ice)
      break
    case 'oil':
      tube(0,-.72,1.08,.59,carbon)
      for(const y of [-.72,-.52,.13,.33])tube(0,y,.09,.641,steel)
      tube(.29,.41,.24,.21,gold)
      tube(.29,.62,.086,.23,ink)
      b.rod(steel,[-.39,.38,0],[-.39,.74,0],.087)
      b.rod(steel,[-.39,.74,0],[.086,.74,0],.087)
      b.orb(c,0,-.23,.57,.294,.285,.127)
      b.spike(c,[0,-.17,.57],[0,.35,.57],.269)
      b.orb(hot,-.128,-.26,.694,.046,.091,.023,7)
      break
    case 'bomb':
      for(let j=0;j<10;j++){
        const a=j*tau/10
        b.orb(j%2?c:'#fa671d',.41*Math.cos(a),-.15,.41*Math.sin(a),.389,.653,.389,12)
      }
      tube(0,.4,.19,.197,'#49854a')
      b.rod(ink,[0,.49,0],[.18,.83,0],.061)
      b.rod(ink,[.18,.83,0],[.42,.89,0],.052)
      for(let j=0;j<7;j++)b.spike(gold,[.42,.89,0],[.42+.25*Math.sin(tau*j/7),.89+.25*Math.cos(tau*j/7),.04],.05)
      for(const d of sides){
        plate([[.07*d,-.08],[.5*d,.21],[.48*d,-.14]],.774,.11,ink)
        plate([[.2*d,-.059],[.431*d,.083],[.39*d,-.082]],.784,.02,ice)
      }
      plate([[-.51,-.25],[-.24,-.35],[-.12,-.25],[0,-.35],[.18,-.26],[.31,-.35],[.52,-.21],[.27,-.51],[-.22,-.51]],.75,.13,ink)
      break
    case 'hook':
      b.rod(steel,[0,-.69,0],[0,.49,0],.14)
      b.rod(gold,[-.27,.36,0],[.27,.36,0],.091)
      ring(0,.68,.11,.32,.14,steel)
      for(const d of sides){
        plate([[0,-.9],[d*.52,-.74],[d*.76,-.37],[d*.82,.24],[d*.32,-.18],[d*.54,-.18],[d*.33,-.46],[0,-.57]],.12,.25,c)
        b.rod(ice,[d*.03,-.82,.127],[d*.46,-.68,.127],.035)
      }
      gem(0,-.61,.14,.157)
      break
    case 'magnet':
      ring(0,-.11,.15,.794,.37,c,24,Math.PI,Math.PI)
      ring(0,-.11,.17,.692,.083,ice,24,Math.PI,Math.PI)
      for(const d of sides){
        b.plate(c,d*.61,.11,0,.37,.481,.39,.04)
        b.plate(ink,d*.61,.41,0,.38,.144,.41)
        b.plate(steel,d*.61,.647,0,.39,.31,.41,.063)
        b.plate(ice,d*.61,.82,0,.41,.059,.45)
      }
      gem(0,.25,0,.207)
      break
    case 'spikes':
      for(let j=-1;j<=1;j++){
        const x=j*.54
        b.plate(steel,x,-.55,0,.69,.26,.56,.095)
        b.plate(ink,x,-.39,0,.55,.12,.47,.08)
        b.spike(c,[x,-.32,0],[x*1.39,1-.41*Math.abs(j),0],.26,6)
        b.spike(ice,[x,-.32,.18],[x*1.34,.8-.41*Math.abs(j),0],.094,4)
        b.orb(c,x,-.56,.26,.109,.109,.059,7)
      }
      break
    case 'scythe':
      b.rod(carbon,[-.52,-.96,0],[-.24,.89,0],.091)
      for(let i=0;i<5;i++)b.rod(gold,[-.5+i*.024,-.88+i*.16,0],[-.494+i*.024,-.84+i*.16,0],.11)
      plate([[-.8,.39],[-.53,.74],[.06,.79],[.56,.62],[.94,.16],[1,-.54],[.72,-.04],[.26,.204],[-.24,.247]],.08,.18,steel)
      plate([[-.73,.41],[-.22,.25],[.26,.21],[.72,-.04],[1,-.54],[.65,.12],[.24,.36],[-.22,.37]],.09,.05,ice)
      ring(-.26,.51,.13,.257,.124,gold)
      break
    case 'thunder':
      for(let j=-2;j<=2;j++)b.orb(j%2?steel:carbon,j*.297,.414,0,.387,.53-.104*Math.abs(j),.36)
      for(const d of sides)b.spike(c,[d*.49,.26,0],[d*.74,-.6,0],.164,5)
      for(const r of [1,.7])plate([[-.11,.52],[.42,.52],[.126,-.019],[.5,-.019],[-.29,-1.07],[-.089,-.27],[-.4,-.27]].map(([x,y])=>[x*r,y*r]),r===1?.41:.432,.13,r===1?c:ice)
      break
  }
  return b.geometry()
}

// Keep the selected pocket separate from permanent cosmetic mounts. It
// follows the rear deck, retracting for Hood, spins and deployed forms.
export function createPocketDisplay(scene:T.Scene){
  const meshes=new Map<string,T.Mesh>()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.26,side:T.DoubleSide})
  let current:T.Mesh|undefined
  function clear(){
    for(const mesh of meshes.values()){
      mesh.removeFromParent()
      mesh.geometry.dispose()
    }
    current=undefined
    meshes.clear()
  }
  return {
    clear,
    dispose(){clear();material.dispose()},
    update(car:CarState,pose:T.Group,hood:boolean){
      if(current)current.visible=false
      const id=car.mc.queue[0] as PowerId
      if(hood||!id||!Object.hasOwn(colors,id)||car.spin>0||car.mc.eliminated||car.mc.form.active||!pose.visible)return
      let mesh=meshes.get(id)
      if(!mesh){
        mesh=new T.Mesh(relicGeometry(id),material)
        mesh.name='Pocket / '+id
        meshes.set(id,mesh)
        scene.add(mesh)
      }
      current=mesh
      const spec=pose.userData.spec??chassisSpec(car.look.chassisId)
      mesh.visible=true
      mesh.position.set(spec.rearMount[0]-.37,spec.rearMount[1]+.27,0).applyQuaternion(pose.quaternion).add(pose.position)
      mesh.quaternion.copy(pose.quaternion)
      mesh.rotateY(-Math.PI/2)
      mesh.scale.setScalar(.36)
    }
  }
}
