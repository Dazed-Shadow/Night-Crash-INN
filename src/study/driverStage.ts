import * as T from 'three'
import { DRIVERS } from '../data/drivers.ts'
import { Batch } from '../render/coachwork.ts'
import { makeHelmet, makeDriver, headPosition } from '../render/pilot.ts'

// Turntables use the exact hero meshes, with the wheel and the stock loadout
// for each driver. No Studio state or save is loaded by the study.
export function driverStage(){
  const scene=new T.Scene(),group=new T.Group()
  scene.background=new T.Color('#101529')
  const accent=new T.Color()
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,uniforms:{accent:{value:accent}},
    vertexShader:`varying vec2 uvScreen;
    void main(){
      uvScreen=position.xy;
      gl_Position=vec4(position.xy,.99999,1.);
    }`,
    fragmentShader:`varying vec2 uvScreen;
    uniform vec3 accent;
    void main(){
      vec2 p=uvScreen;
      p.x*=dFdy(p.y)/dFdx(p.x);
      float r=length(p-vec2(0.,.09));
      vec3 sky=vec3(.029,.043,.096)+vec3(.12,.14,.19)*exp(-r*r*2.1);
      sky+=accent*(.18*exp(-r*r*2.5)+.16*(1.-smoothstep(.001,.004,abs(r-.737))));
      gl_FragColor=vec4(sky,1.);
    }`
  }))
  backdrop.frustumCulled=false
  scene.add(backdrop)
  scene.add(group,new T.HemisphereLight(0xecefff,0x8395bb,1.04))
  for(const [x,y,z,c,p] of [[4,6,-3,0xfff1e6,2.1],[-3,3,2,0x69eaff,3.1],[1,1,5,0xc8baff,1.12]]){
    const lamp=new T.DirectionalLight(c,p)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:62,specular:0x656888})
  const teams=DRIVERS.map((driver,i)=>{
    const bust=new Batch(),head=new Batch()
    makeDriver(bust,i,true)
    makeHelmet(head,i,true)
    const stand=new T.Group()
    const helmet=new T.Mesh(head.geometry(),paint)
    helmet.position.set(...headPosition)
    stand.add(helmet,new T.Mesh(bust.geometry(),paint))
    const plinth=new T.Mesh(new T.CylinderGeometry(.91,.98,.15,64),new T.MeshStandardMaterial({color:'#141d30',metalness:.35}))
    plinth.position.set(-.2,.69,0)
    const ring=new T.Mesh(new T.TorusGeometry(.933,.009,8,72),new T.MeshBasicMaterial({color:driver.secondary}))
    ring.rotation.x=Math.PI/2
    ring.position.set(-.2,.725,0)
    const shade=new T.Mesh(new T.CircleGeometry(.67,64),new T.MeshBasicMaterial({color:'#0b1224'}))
    shade.position.set(-.26,.768,0)
    shade.rotation.x=-Math.PI/2
    stand.add(shade)
    stand.add(plinth,ring)
    group.add(stand)
    return {stand,helmet}
  })
  function pose(index:number,time:number){
    accent.set(DRIVERS[index].primary)
    for(const [i,t] of teams.entries())t.stand.visible=i===index
    teams[index].helmet.rotation.y=Math.sin(time*1.32)*.143
    teams[index].helmet.rotation.z=.026*Math.sin(time*1.86)
  }
  return {pose,scene}
}
