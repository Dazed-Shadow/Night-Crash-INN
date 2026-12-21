import * as T from 'three'
import type { Track } from '../track/track.ts'
import { banks, DEADLIGHT, floors, roomX, seatCount, seatX, site, tread } from './daytona.ts'
import { sections } from './daytonaLap.ts'

// Each performance is one batch. Both use race time, including the pause,
// replay and reduced-motion rules, without timers or updates per spectator.
function performanceMesh(name:string,geometry:T.BufferGeometry,vertex:string,fragment:string,range:number,coarse:number,detailRange:number){
  const clock={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock},
    side:T.DoubleSide,fog:true,
    vertexShader:`
      #include <fog_pars_vertex>
      uniform float clock;
      varying vec3 pigment;
      ${vertex}
        vec4 mvPosition=modelViewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 pigment;
      ${fragment}
        gl_FragColor=vec4(rgb*rgb,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.onBeforeRender=(_renderer,scene,camera)=>{
    clock.value=scene.userData.atmosphere?.time??0
    const d=camera.position.distanceTo(geometry.boundingSphere!.center)
    const quality=scene.userData.quality??0
    geometry.setDrawRange(0,d>range?0:d>detailRange/(1+.18*quality)?coarse:Infinity)
  }
  return mesh
}

// Indexed rings for the seated figure. The first few strips alone are
// enough for the far stands. Surface codes are paired with the shader below.
export function buildCrowd(track:Track,layout=sections(track)){
  const at=site(track,track.def.id==='daytona'?DEADLIGHT.stand:layout[0].anchor)
  let state=117
  function sample(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const origins:number[]=[],traits:number[]=[],shirts:number[]=[]
  const team=['#ea465f','#3ee5d9','#7a81bc','#fbbf56','#f4e0d0','#5d43a6','#b3cfda','#a32955','#2686c8','#322854']
  for(const [l,r] of banks)for(let j=0;j<14;j++)for(let i=0;i<seatCount(l,r);i++){
    if(sample()<.19)continue
    const {y,z}=tread(j)
    const x=seatX(l,r,i)
    origins.push(...at(x,z-.145,y))
    const flag=j%5===2&&i===((j*3+Math.floor(r))%9)+1
    traits.push(.86+.21*sample(),sample()*6.28,sample(),flag?1:0)
    const c=new T.Color(team[Math.floor(sample()*team.length)]).convertLinearToSRGB()
    // The trusses cast cool diagonal bands, with pockets of light along the stairs.
    const shadow=.44+.56*Math.min(1,Math.abs(Math.sin((x+.25*j+4.5)*.294))*1.7)
    shirts.push(...c.toArray(),shadow*(j>=11?.62:1))
  }
  const geo=new T.InstancedBufferGeometry()
  const pos:number[]=[],params:number[]=[],indices:number[]=[],slots:number[]=[]
  // Render the closest section in relief. Adjacent stands share lighter,
  // articulated silhouettes in the same indexed draw. Emit farthest first
  // so shortening the range never leaves a gap at the near end.
  const limit=10
  for(let slot=limit-1;slot>0;slot--){
    function panel(id:number,arm:number,x:number,y:number,w:number,h:number,z:number){
      const b=pos.length/3
      for(const sign of [-1,1])for(const side of [-1,1]){
        pos.push(x+side*w,y+sign*h,z)
        params.push(id,arm,sign>0?1:.52)
        slots.push(slot)
      }
      indices.push(b,b+1,b+2,b+2,b+1,b+3)
    }
    panel(1,0,0,.58,.223,.34,.04)
    panel(2,0,0,1.082,.143,.158,.068)
    panel(3,0,0,1.226,.156,.067,.1)
    for(const arm of [-1,1])panel(2,arm,arm*.261,1.123,.054,.32,.088)
  }
  const perBay=indices.length/(limit-1)
  // [height, width radius, depth radius, horizontal and forward offsets]
  type Ring=[number,number,number,number,number]
  function strip(code:number,arm:number,n:number,...rows:Ring[]){
    for(let k=0;k<rows.length;k++)for(let i=0;i<n;i++){
      const [y,w,d,x,z]=rows[k],a=i*2*Math.PI/n
      const b=pos.length/3,c=b+(i===n-1?1-n:1)
      pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
      params.push(code,arm,.67+.31*Math.cos(a-.84)+(k? .13:-.07))
      if(k)indices.push(b-n,c-n,b,b,c-n,c)
    }
  }
  strip(1,0,6,[.23,.185,.145,0,0],[.82,.262,.154,0,.045],[.93,.12,.093,0,.053])
  strip(2,0,7,[.918,.07,.082,0,.11],[.992,.119,.132,0,.093],[1.095,.152,.159,0,.073],[1.23,.119,.115,0,.051])
  strip(3,0,7,[1.14,.161,.165,0,.057],[1.265,.127,.135,0,.05],[1.31,0,0,0,.05])
  for(const a of [-1,1]){
    strip(1,a,5,[.73,.074,.081,a*.195,.043],[1.055,.085,.083,a*.284,.048])
    strip(2,a,5,[1.035,.071,.073,a*.284,.049],[1.42,.043,.047,a*.325,.151])
  }
  const coarse=indices.length
  // Separate fringe, ear defenders, shoulder piping and jaw contour.
  strip(13,0,9,[.844,.157,.138,0,.054],[.903,.149,.115,0,.061],[.947,.106,.099,0,.076])
  strip(14,0,9,[.963,.164,.121,0,-.01],[1.134,.169,.17,0,.033],[1.222,.131,.157,0,.035])
  for(const a of [-1,1]){
    strip(15,0,6,[.999,.04,.062,.148*a,.067],[1.082,.058,.077,.152*a,.073],[1.138,.032,.053,.149*a,.067])
    strip(16,0,5,[1.119,.057,.017,.062*a,.215],[1.136,.051,.013,.064*a,.211])
    strip(17,a,6,[1.29,.062,.06,a*.311,.119],[1.34,.059,.061,a*.319,.131])
    strip(4,0,5,[.02,.058,.071,a*.13,.398],[.355,.091,.095,a*.12,.36],[.403,.087,.089,a*.12,.311],[.36,.11,.14,a*.11,.08])
    strip(5,0,6,[.004,.085,.121,a*.13,.449],[.089,.08,.12,a*.13,.441],[.121,0,0,a*.13,.39])
    strip(2,a,5,[1.395,.067,.066,a*.325,.14],[1.512,.071,.078,a*.319,.146],[1.55,0,0,a*.32,.14])
    strip(5,a,5,[.975,.087,.091,a*.265,.045],[1.019,.089,.09,a*.276,.048])
    // Eyes and heavy dark sockets, with occasional luminous pupils.
    for(const code of [4,6]){
      const w=code===4?.031:.014,z=code===4?.216:.232
      strip(code,0,5,[1.087-w,w,.014,.061*a,z],[1.087+w,w,.014,.061*a,z])
    }
  }
  strip(11,0,5,[.996,.03,.01,0,.224],[1.02,.045,.012,0,.226])
  // Racing stripe across the chest.
  strip(12,0,6,[.667,.247,.155,0,.037],[.724,.258,.157,0,.041])
  strip(7,0,7,[1.14,.17,.202,0,.112],[1.18,.173,.216,0,.112],[1.19,.11,.15,0,.074])
  strip(8,0,4,[1.37,.013,.013,.32,.23],[2.39,.013,.013,.32,.23])
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    const b=pos.length/3
    for(const [x,y] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){
      pos.push(.32+x*.109,1.9+y*.117,.23)
      params.push(9+((i+j)%2),1,1)
    }
    indices.push(b,b+1,b+2,b,b+2,b+3)
  }
  while(slots.length<pos.length/3)slots.push(0)
  geo.setAttribute('bay',new T.Float32BufferAttribute(slots,1))
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(params,3))
  geo.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(origins),3))
  geo.setAttribute('traits',new T.InstancedBufferAttribute(new Float32Array(traits),4))
  geo.setAttribute('jersey',new T.InstancedBufferAttribute(new Float32Array(shirts),4))
  geo.setIndex(indices)
  geo.instanceCount=origins.length/3
  geo.boundingSphere=new T.Sphere(new T.Vector3(...at(0,6,8)),22)
  const id=track.def.id
  const mesh=performanceMesh(id[0].toUpperCase()+id.slice(1)+' spectators',geo,`
    attribute float bay;
    uniform vec4 base[${limit}];
    uniform vec2 along[${limit}];
    uniform vec3 origin;
    attribute vec3 part, seat;
    attribute vec4 traits,jersey;
    void main(){
      int slot=int(bay);
      vec4 centre=base[slot];
      vec2 axis=along[slot];
      float id=part.x,arm=part.y,seed=mod(traits.y+centre.w,6.28),skin=traits.z;
      bool flag=traits.w>.5;
      float swell=smoothstep(.55,.98,sin(clock*1.23+(seat.x+centre.w*3.19)*.235-seat.y*.19));
      float beat=.5+.5*sin(clock*(2.9+skin)+seed*4.+arm*seed);
      float lift=max(swell,beat*step(.46,fract(seed*3.7+arm*.19)));
      vec3 p=position;
      bool banner=id>=8.&&id<=10.;
      if(banner&&!flag)p=vec3(0.,.42,0.);
      if(banner&&id>=9.&&flag){
        float u=p.x-.32;
        p.z+=u*.24*sin(6.*clock-9.*u+seed);
        p.y+=u*(.15*sin(4.*clock+seed)-.2);
      }
      if(arm!=0.){
        float theta=flag&&arm>0.?.25+.24*sin(3.*clock+seed):mix(2.69,.19,lift);
        vec2 q=p.yz-vec2(.805,.045);
        p.yz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*q+vec2(.805,.045);
        p.x+=arm*lift*(p.y-.8)*.14;
      }
      float torso=arm!=0.?1.:smoothstep(.31,.91,p.y);
      if(arm==0.&&p.y>.91){
        float angle=.36*sin(seed*4.+clock*.73);
        p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
      }
      p.x+=torso*.044*sin(clock*2.+seed);
      p.y+=torso*(.16*swell+.046*beat);
      p.y=.23+(p.y-.23)*traits.x;
      if((id==7.&&seed<=3.6)||(id==14.&&seed>2.1)||(id==15.&&seed<2.1))p=vec3(0.,.44,0.);
      vec3 d=seat-origin+vec3(-p.x,p.y,-p.z);
      vec3 world=centre.xyz+vec3(axis.x*d.x-axis.y*d.z,d.y,axis.y*d.x+axis.x*d.z);
      vec3 flesh=mix(vec3(.55,.29,.25),vec3(1.,.78,.59),skin);
      if(skin<.105)flesh=vec3(.68,.91,.88);
      vec3 ink=vec3(.083,.071,.16);
      vec3 c=jersey.rgb;
      if(id==2.)c=flesh;
      if(id==3.)c=seed>3.6?jersey.rgb:mix(ink,vec3(.62,.32,.17),skin*skin);
      if(id==4.)c=ink;
      if(id==5.||id==8.)c=vec3(.83,.85,.87);
      if(id==6.)c=skin<.105?vec3(.2,1.,.94):ink;
      if(id==13.||id==17.)c=seed>3.1?vec3(.9,.88,.7):jersey.brg;
      if(id==14.)c=mix(ink,vec3(.85,.36,.09),skin*skin);
      if(id==15.)c=seed>4.1?jersey.brg:ink;
      if(id==16.)c=ink;
      if(id==11.)c=ink;
      if(id==12.)c=seed>3.6?vec3(.98,.87,.71):jersey.rgb*.77;
      if(banner&&id>=9.)c=id==9.?ink:vec3(1.,.88,.64);
      float bright=smoothstep(.19,1.25,p.y);
      pigment=c*part.z*mix(.15,1.,bright)*jersey.w+vec3(.022,.024,.073)
        +vec3(.01,.16,.19)*max(0.,1.-part.z)*bright;
      if(banner&&id>=9.)pigment=c;
      if(id==6.&&skin<.105)pigment=c;
  `,`void main(){vec3 rgb=pigment;`,295,coarse,64)
  const bases=Array.from({length:limit},()=>new T.Vector4())
  const axes=Array.from({length:limit},()=>new T.Vector2())
  Object.assign(mesh.material.uniforms,{
    base:{value:bases},along:{value:axes},origin:{value:new T.Vector3(...at(0,0,0))}
  })
  const stands=layout.map(({anchor,i})=>{
    const point=site(track,anchor),[x,y,z]=point(0,0,0)
    const [dx,,dz]=track.frame(anchor.s).tangent
    return {base:new T.Vector4(x,y,z,i-17),axis:new T.Vector2(dx,dz),
      sphere:new T.Sphere(new T.Vector3(...point(0,6,8)),21),distance:0}
  })
  const visible:typeof stands=[],frustum=new T.Frustum(),matrix=new T.Matrix4()
  // Reserve small accessories and facial features for close views on
  // the lower profiles of these circuits. The coarse figure still cheers and turns.
  const detailMetres=['charlotte','talladega','indy','darlington'].includes(id)?[44,23,17,14]:null
  mesh.frustumCulled=false
  mesh.onBeforeRender=(_renderer,scene,camera)=>{
    mesh.material.uniforms.clock.value=scene.userData.atmosphere?.time??0
    const quality=scene.userData.quality??0
    visible.length=0
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const stand of stands){
      stand.distance=stand.sphere.center.distanceTo(camera.position)
      if(stand.distance<295&&frustum.intersectsSphere(stand.sphere))visible.push(stand)
    }
    visible.sort((a,b)=>a.distance-b.distance)
    const n=Math.min(limit,visible.length)
    if(!n){geo.setDrawRange(0,0);return}
    for(let i=0;i<n;i++){
      bases[i].copy(visible[i].base)
      axes[i].copy(visible[i].axis)
    }
    const offset=(limit-n)*perBay
    const reach=detailMetres?.[quality]??44/(1+.18*quality)
    geo.setDrawRange(offset,visible[0].distance>reach?coarse-offset:Infinity)
  }
  return mesh
}


// Frosted glass turns the occupants into moving silhouettes. The backlight,
// apparition and reaching hand sit at separate depths inside the jambs.
// The long pane behind the central mullions carries a single pacing figure.
export function buildHaunt(track:Track){
  const at=site(track,DEADLIGHT.inn),geo=new T.BufferGeometry()
  const pos:number[]=[],coords:number[]=[],data:number[]=[],indices:number[]=[]
  function pane(x:number,y:number,z:number,w:number,h:number,kind:number,seed:number,cold:boolean){
    const b=pos.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(...at(x+u*w/2,z,y+v*h/2))
      coords.push(u,v)
      data.push(kind,seed,cold?1:0)
    }
    indices.push(b,b+1,b+2,b,b+2,b+3)
  }
  for(const y of floors)for(let i=-5;i<=5;i++){
    if(Math.abs(i)<2)continue
    const x=roomX(i)+.87,cold=(i+(y===floors[0]?1:0))%3===0
    const seed=(i+3)*1.63+(y===floors[0]?3.8:0)
    pane(x,y+2.18,-.873,2.29,2.18,0,seed,cold)
    // Reflected window light fans out across the gallery floor.
    const start=pos.length/3
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      pos.push(...at(x+u*(1.07+.46*v),-.66-2.4*v,y+(y===floors[0]?.014:.057)))
      coords.push(u,v)
      data.push(5,seed,cold?1:0)
    }
    indices.push(start,start+1,start+2,start,start+2,start+3)
  }
  pane(0,floors[1]+2.33,-.635,11.63,4.42,3,.8,false)
  const coarse=indices.length
  for(const y of floors)for(let i=-5;i<=5;i++){
    if(Math.abs(i)<2)continue
    const x=roomX(i)+.87
    const seed=(i+3)*1.63+(y===floors[0]?3.8:0)
    if((i+(y===floors[0]?1:0))%3===0){
      pane(x,y+2.18,-1.026,2.28,2.17,1,seed,true)
      pane(x,y+2.18,-1.164,2.28,2.17,2,seed,true)
    }
  }
  pane(0,floors[1]+2.33,-.691,11.63,4.42,4,0,false)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geo.setAttribute('room',new T.Float32BufferAttribute(data,3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  const vary=`
    varying vec2 paneUV;
    varying vec3 detail;
    varying float time;
  `
  return performanceMesh('Inn window performances',geo,vary+`
    attribute vec3 room;
    void main(){
      vec3 world=position;
      detail=room;
      paneUV=uv;
      time=clock+room.y;
      float pulse=.5+.5*sin(clock*1.4+room.y*3.);
      float lamp=smoothstep(-.62,.28,sin(clock*.92+room.y*2.1+.84));
      pigment=mix(vec3(1.,.39,.18),vec3(.4,1.,.98),room.z)*(.38+.52*lamp+.1*pulse);
  `,vary+`
    float finger(vec2 q,vec2 start,vec2 end){
      vec2 d=end-start;
      float t=clamp(dot(q-start,d)/dot(d,d),0.,1.);
      return length(q-start-d*t)-mix(.037,.017,t);
    }
    void main(){
      vec2 q=paneUV;
      vec3 rgb;
      float kind=detail.x;
      if(kind==5.){
        rgb=vec3(.094,.06,.15)+pigment*.38*pow((1.-abs(q.x))*(1.-q.y),.72);
        rgb*=.67+.33*smoothstep(0.,.07,abs(q.x-.15*q.y));
      }else if(kind==0.||kind==3.){
        float band=kind==3.?cos(22.*q.x)*.12:0.;
        float pool=1.-.57*length(q-vec2(.21*sin(time),.27))+band;
        rgb=vec3(.085,.046,.16)+pigment*pool;
        rgb+=mix(vec3(.14,.28,.14),vec3(.28,.065,.08),detail.z)*pow(max(pool,0.),3.);
        // Slow eddies of cold vapour collect at the bottom of the glass.
        float mist=.5+.5*sin(4.*q.x+9.*q.y+sin(6.*q.y+time)+time);
        rgb+=detail.z*vec3(.09,.22,.29)*mist*smoothstep(.06,1.,-q.y);
        rgb*=1.-.36*smoothstep(.68,1.,max(abs(q.x),abs(q.y)));
        // Shadows from venetian blinds just below the lintel.
        rgb*=1.-.23*step(.52,q.y)*smoothstep(.1,.16,fract(q.y*8.))*step(fract(q.y*8.),.45);
      }else if(kind==2.){
        float retreat=smoothstep(.38,.95,-sin(time*.91+.8));
        q-=vec2(.39+.055*cos(time*2.),-.08+.13*sin(time*1.6)-retreat*1.76);
        q*=1.+.19*(1.-sin(time*1.24));
        float hand=length(q*vec2(.96,.82))-.127;
        hand=min(hand,finger(q,vec2(-.082,.065),vec2(-.165,.259)));
        hand=min(hand,finger(q,vec2(-.028,.085),vec2(-.055,.344)));
        hand=min(hand,finger(q,vec2(.038,.088),vec2(.097,.36)));
        hand=min(hand,finger(q,vec2(.084,.055),vec2(.215,.274)));
        hand=min(hand,finger(q,vec2(-.088,-.024),vec2(-.224,.064)));
        float wrist=abs(q.x-.022-.84*(q.y+.106))-.069+.127*q.y;
        hand=min(hand,max(wrist,q.y+.097));
        if(hand>0.)discard;
        rgb=mix(vec3(.04,.075,.14),vec3(.57,1.,.91),smoothstep(-.032,0.,hand)*smoothstep(-.72,0.,q.y));
      }else{
        bool pacing=kind==4.;
        float sway=sin(time*1.21);
        if(pacing){
          q.x=q.x*2.63-2.13*sin(time*.81);
          q.y+=.33+.036*sin(time*6.3);
        }else{
          q.x+=.346+.112*sin(time*.91);
          q.y+=.055-.07*sway+1.9*smoothstep(.38,.95,-sin(time*.91+.8));
        }
        // The Bellkeeper. Long shroud, a bent hood and two pin lights.
        vec2 head=q-vec2(.04*sway,.15);
        head.x+=head.y*.18*sway;
        float edge=length(head*vec2(1.,.72))-.23;
        float coat=abs(q.x+.074*sin(time*1.6+q.y*6.))-.438-.14*q.y;
        coat=max(coat,q.y+.018+.84*abs(q.x)-.15);
        float fringe=abs(q.x)-.266-.055*cos(28.*q.x+time)-.055*sin(10.*q.y+time*2.);
        edge=min(edge,min(coat,max(fringe,q.y-.152)));
        if(edge>.006)discard;
        rgb=vec3(.026,.027,.096)+smoothstep(-.078,.006,edge)*pigment*.42;
        float face=length(head*vec2(1.,.73));
        rgb+=vec3(.036,.088,.098)*smoothstep(.16,.19,face)*step(face,.2);
        vec2 eye=vec2(abs(head.x)-.074,head.y-.024);
        float gaze=length(eye*vec2(1.,.56));
        rgb+=vec3(.68,1.,.85)*(.23*exp(-gaze*18.)+1.-smoothstep(.016,.025,gaze))
          *smoothstep(-.99,-.92,sin(time*2.));
      }
  `,325,coarse,192)
}
