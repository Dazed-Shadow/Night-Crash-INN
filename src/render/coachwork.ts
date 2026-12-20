import * as T from 'three'

// Local axes +X forward, +Y up, +Z right. Static colored pieces share one indexed mesh.
export type Pt = [number, number, number]
export const ink = '#0a1020', carbon = '#192539', steel = '#96acc8', ice = '#efffff'
const vec = new T.Vector3()
const color = new T.Color()
const spheres = new Map<number,T.SphereGeometry>()
export class Batch {
  pos: number[] = []
  col: number[] = []
  idx: number[] = []
  private alphaRanges:{start:number;end:number;opacity:number}[]=[]
  // A small translucent insert can live in an otherwise opaque draw. Only
  // batches containing inserts need a fourth channel in their color attribute.
  translucent(opacity:number,emit:()=>void):void{
    const start=this.pos.length/3
    emit()
    this.alphaRanges.push({start,end:this.pos.length/3,opacity})
  }
  get hasAlpha(){return this.alphaRanges.length>0}
  // Compose local-space pieces before uploading the one final buffer.
  append(piece:Batch,origin:Pt,scale:Pt=[1,1,1]):void{
    const base=this.pos.length/3
    for(let i=0;i<piece.pos.length;i++){
      this.pos.push(origin[i%3]+piece.pos[i]*scale[i%3])
      this.col.push(piece.col[i])
    }
    for(const id of piece.idx)this.idx.push(base+id)
    for(const {start,end,opacity} of piece.alphaRanges){
      this.alphaRanges.push({start:base+start,end:base+end,opacity})
    }
  }
  spike(c:string,a:Pt,b:Pt,r:number,sides=6):void{
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u=new T.Vector3(0,Math.abs(dir.y)<.8?1:0,Math.abs(dir.y)<.8?0:1).cross(dir).normalize()
    const v=new T.Vector3().crossVectors(u,dir)
    const ring:Pt[]=Array.from({length:sides},(_,i)=>{
      const angle=i*Math.PI*2/sides
      vec.fromArray(a).addScaledVector(u,r*Math.cos(angle)).addScaledVector(v,r*Math.sin(angle))
      return [vec.x,vec.y,vec.z]
    })
    for(let i=0;i<sides;i++)this.face(c,ring[i],ring[(i+1)%sides],b)
    this.face(c,...ring.reverse())
  }
  vertex(p: Pt, c: string, brightness = 1): number {
    color.set(c)
    this.col.push(color.r*brightness, color.g*brightness, color.b*brightness)
    return this.pos.push(...p)/3-1
  }
  face(c: string,...points: Pt[]): void {
    const base = this.pos.length/3
    for (const p of points) this.vertex(p,c)
    for(let i=2;i<points.length;i++) this.idx.push(base,base+i-1,base+i)
  }
  // Loft successive sections of an open or closed profile. Duplicate edge vertices for crisp creases.
  loft(c: string, a: Pt[], b: Pt[], closed=false): void {
    for(let i=0;i<a.length-(closed?0:1);i++){
      const j=(i+1)%a.length
      this.face(c,a[i],b[i],b[j],a[j])
    }
  }
  // Bevel the four corners of a horizontal plate.
  plate(c:string,x:number,y:number,z:number,l:number,h:number,w:number,r=0):void{
    const a=l/2,b=w/2
    const profile = (v:number): Pt[] => (r>0
      ? [[a-r,b],[a,b-r],[a,-b+r],[a-r,-b],[-a+r,-b],[-a,-b+r],[-a,b-r],[-a+r,b]]
      : [[a,b],[a,-b],[-a,-b],[-a,b]]
    ).map(([s,t])=>[s+x,v,t+z])
    const bottom=profile(y-h/2), top=profile(y+h/2)
    this.loft(c,bottom,top,true)
    this.face(c,...top)
    this.face(c,...bottom.reverse())
  }
  orb(c:string,x:number,y:number,z:number,a:number,b:number,d:number,n=10,rz=0,rx=0):void{
    let geo=spheres.get(n)
    if(!geo) {
      geo=new T.SphereGeometry(1,n,Math.ceil(n*.65))
      spheres.set(n,geo)
    }
    const start=this.pos.length/3
    const p=geo.attributes.position
    const rot=new T.Euler(rx,0,rz)
    for(let i=0;i<p.count;i++){
      vec.set(p.getX(i)*a,p.getY(i)*b,p.getZ(i)*d).applyEuler(rot)
      this.vertex([x+vec.x,y+vec.y,z+vec.z],c,1.08+.23*vec.y/b)
    }
    for(const id of geo.index!.array) this.idx.push(start+id)
  }
  rod(c:string,a:Pt,b:Pt,r:number,sides=6):void{
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u=new T.Vector3(0,Math.abs(dir.y)<.8?1:0,Math.abs(dir.y)<.8?0:1).cross(dir).normalize()
    const v=new T.Vector3().crossVectors(u,dir)
    const ring=(p:Pt):Pt[]=>Array.from({length:sides},(_,i)=>{
      const t=i*Math.PI*2/sides
      vec.fromArray(p).addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t))
      return [vec.x,vec.y,vec.z]
    })
    const start=ring(a),end=ring(b)
    this.loft(c,start,end,true)
    this.face(c,...start)
    this.face(c,...end.reverse())
  }
  geometry():T.BufferGeometry {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    if(this.hasAlpha){
      const rgba=new Float32Array(4*this.pos.length/3)
      for(let i=0,j=0;i<this.col.length;i+=3,j+=4){
        rgba[j]=this.col[i];rgba[j+1]=this.col[i+1];rgba[j+2]=this.col[i+2];rgba[j+3]=1
      }
      for(const {start,end,opacity} of this.alphaRanges){
        for(let i=start;i<end;i++)rgba[i*4+3]=opacity
      }
      geo.setAttribute('color',new T.BufferAttribute(rgba,4))
    }else geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    return geo
  }
}
