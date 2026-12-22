import { Color } from 'three'
import { FORMS, FORM_TIME, type FormChoice } from '../data/forms.ts'
import type { Track, TrackFrame } from '../track/track.ts'
import type { CarState } from '../sim/types.ts'

// One half of each crest, in metres forward, outboard and above the road.
// The two halves open from the doors. A bright spine sits inside a soft halo.
type Node = [number,number,number?]
type Stroke = { a:Node; b:Node; width:number }
type Vertex = (x:number,y:number,z:number,r:number,g:number,b:number,a:number)=>void
const lifetime=1.35
export const MAX_SHIFT_QUADS=128

function pattern(name:string){
  const strokes:Stroke[]=[]
  function path(width:number,...nodes:Node[]){
    for(let i=1;i<nodes.length;i++)strokes.push({a:nodes[i-1],b:nodes[i],width})
  }
  function arc(x:number,z:number,r:number,start:number,end:number,n:number,width:number){
    const points:Node[]=[]
    for(let i=0;i<=n;i++){
      const t=start+(end-start)*i/n
      points.push([x+Math.cos(t)*r,z+Math.sin(t)*r])
    }
    path(width,...points)
  }
  const pi=Math.PI
  switch(name){
    case 'Comet':
      for(let j=0;j<3;j++)path(.23-j*.04,[6-2*j,.1],[3-2*j,1.6],[.7-j,2+j*.32],[-5.2+j,2.4+j*.55,j*.42])
      break
    case 'Supernova':
      arc(0,0,2.75,0,pi,10,.12)
      for(let i=0;i<9;i++){
        const a=(i+.5)*pi/9, x=Math.cos(a),z=Math.sin(a)
        path(.22,[2.1*x,2.1*z],[x*(i%2?4:6),z*(i%2?3.4:4.3),i%2?0:1.25])
      }
      break
    case 'Bastion':
      path(.24,[-4.8,0],[-3.2,2.25],[2.7,2.25],[4.3,0])
      for(let i=-2;i<=2;i+=2)path(.18,[i-.74,2.35],[i-.74,2.9,.9],[i+.74,2.9,.9],[i+.74,2.35])
      break
    case 'Juggernaut':
      for(let j=0;j<7;j++)path(.36,[4-j*1.37,1.4],[3.7-j*1.37,2.1],[3-j*1.37,2.8,j%2?.48:0])
      path(.18,[5,1.42],[3.8,3.1],[-3.9,3.1])
      break
    case 'Specter':
      for(let j=0;j<2;j++){
        const points:Node[]=[]
        for(let i=0;i<=10;i++)points.push([4.3-i,1.75+j*.82+.48*Math.sin(i*.88+j),i*i*.014])
        path(.18-j*.06,...points)
      }
      break
    case 'Mirage':
      for(let j=0;j<3;j++)path(.19-j*.04,[4-j*1.7,.05],[3.55-j*1.7,1.75+j*.74],[2.5-j*1.7,2+j*.74],[-2.4-j,2+j*.74,.35*j],[-3.6-j,1.25+j*.74])
      break
    case 'Oracle':
      arc(-3.95,0,.67,0,pi,6,.22)
      path(.16,[-5.1,0],[-4.87,1.5],[-3.95,3.15],[-3.03,1.5],[-2.8,0])
      for(let j=0;j<4;j++)path(.15,[-3.1+1.5*j,2.2],[-2+j*1.8,3.2-j*.27,.55])
      break
    case 'Hex':
      path(.21,[5,0],[2.5,3],[-2.5,3],[-5,0],[2.5,3])
      path(.14,[5,0],[-2.5,3],[2.5,3])
      arc(0,3,.64,0,2*pi,6,.18)
      break
    case 'Tempest':
      path(.24,[6,1],[1.2,2.7],[2,1.7],[-2.7,3.1],[-2,1.8],[-6,2.8])
      path(.13,[1.2,2.7],[-.55,3.95,.65],[-.36,3.1,.85],[-2.7,3.9,1.45])
      break
    case 'Thunderhead':
      for(let j=0;j<3;j++)path(.22,[4.8-j*3,.2],[4.9-j*3,2.55],[3.8-j*3,3.25,.65],[2.8-j*3,2.64,.8],[2-j*3,3.8,1.4])
      break
    case 'Warden':
      for(let j=0;j<4;j++)path(.17,[3-j*1.7,1.15],[2.6-j*1.7,2.15],[3-j*1.7,2.65,.56],[4.65-j*1.7,2.2,1.25])
      break
    case 'Revenant':
      for(let j=0;j<3;j++)path(.22,[2.35+j,1.4+j*.5],[-2.6+j,1.4+j*.65],[-4+j,1.9+j*.65,.72],[-3.1+j,2.2+j*.65,1.86])
      break
    case 'Eclipse':
      arc(0,0,3.7,0,pi,10,.22)
      arc(.87,0,2.84,0,pi,10,.12)
      break
    case 'Totality':
      arc(0,0,3.05,0,pi,10,.22)
      for(let i=0;i<5;i++){
        const a=i*pi/5,b=a+pi/5
        path(.13,[3.05*Math.cos(a),3.05*Math.sin(a)],[5*Math.cos((a+b)/2),4*Math.sin((a+b)/2),.87],[3.05*Math.cos(b),3.05*Math.sin(b)])
      }
  }
  if(!strokes.length||strokes.length*6>MAX_SHIFT_QUADS)throw Error('Invalid shift crest '+name)
  return strokes
}

const styles=new Map(FORMS.flatMap(f=>[f,f.alt]).map(s=>[s.name,{strokes:pattern(s.name),color:new Color(s.color)}]))
const frame:TrackFrame={pos:[0,0,0],tangent:[0,0,0],right:[0,0,0],up:[0,0,0],bank:0,curvature:0}

export function shiftMarks(track:Track,c:CarState,choice:FormChoice,steady:boolean,vertex:Vertex){
  const age=FORM_TIME-c.mc.form.left
  if(age<0||age>=lifetime||c.spin||c.mc.eliminated)return
  const {strokes,color}=styles.get((choice.variant?choice.def.alt:choice.def).name)!
  const t=steady ? .46 : age/lifetime
  const open=1-Math.pow(1-Math.min(1,t*2.6),3)
  const power=steady ? .52 : Math.min(1,.42+9*t,(1-t)*2.4)
  const reach=.52+open*.48
  const lift=steady?0:Math.sin(t*Math.PI)
  const shift=steady?0:1.05-2.6*t
  function point(x:number,z:number,h:number,alpha:number,white:number){
    const lateral=Math.max(-track.def.halfWidth-track.def.apronWidth,Math.min(track.def.halfWidth,c.x+z))
    const {pos,up}=track.frameInto(frame,c.s+x,lateral)
    vertex(pos[0]+up[0]*h,pos[1]+up[1]*h,pos[2]+up[2]*h,color.r+white,color.g+white,color.b+white,alpha*power)
  }
  for(const {a,b,width} of strokes){
    const ax=a[0]+shift,bx=b[0]+shift,az=a[1]*reach,bz=b[1]*reach
    const ah=.065+(a[2]??0)*lift,bh=.065+(b[2]??0)*lift
    const len=Math.hypot(bx-ax,bz-az)||1
    const dx=(bz-az)*width/len,dz=(ax-bx)*width/len
    for(let side=-1;side<=1;side+=2){
      for(let k=-1;k<=1;k++){
        const lo=k<0?-2.1:k>0?.43:-.43,hi=k>0?2.1:k<0?-.43:.43
        const light=k===0 ? .33 : 0
        const inside=k<0 ? 0 : k>0 ? .57 : 1
        const outside=k>0 ? 0 : k<0 ? .57 : 1
        point(ax+dx*lo,side*(az+dz*lo),ah,inside,light)
        point(bx+dx*lo,side*(bz+dz*lo),bh,inside,light)
        point(bx+dx*hi,side*(bz+dz*hi),bh,outside,light)
        point(ax+dx*hi,side*(az+dz*hi),ah,outside,light)
      }
    }
  }
}
