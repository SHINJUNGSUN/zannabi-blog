import * as T from './three.mjs'
// These dynamic meshes regenerate the entire active prefix every frame.
// Discard stale ranges even if a previous frame was skipped by the renderer.
export function uploadActive(mesh,colors=true){
 for(let i=0;i<(colors?2:1);i++){
  const field=i?mesh.instanceColor:mesh.instanceMatrix
  if(!field)continue
  field.clearUpdateRanges()
  if(!mesh.count)continue
  if(mesh.count<field.count)field.addUpdateRange(0,mesh.count*field.itemSize)
  field.needsUpdate=true
 }
}
// Partition static instance streams once. Keep a single draw per material.
// Copy cell ranges only when the camera crosses a visibility boundary.
export function partition(root){
 const streams=[],matrix=new T.Matrix4(),bounds=new T.Box3(),point=new T.Vector3()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),prior=new T.Matrix4()
 root.traverse(m=>{
 const instances=m.isInstancedMesh
 if(!instances&&!m.isPoints)return
 const g=m.geometry,n=instances?m.count:g.attributes.position.count
 if(n<220||m.name==="streetShadows")return
 const pointSize=new T.Vector3(2,2,2),size=new T.Vector3(),buckets=new Map(),fields=instances?[m.instanceMatrix,m.instanceColor].filter(Boolean):Object.values(g.attributes)
 g.computeBoundingBox()
 if(instances)m.computeBoundingSphere()
 else g.computeBoundingSphere()
 // Cache original bounds so Three can still cull whole batches.
 if(m.boundingSphere)m.boundingSphere.radius+=2
 for(let i=0;i<n;i++){
 if(instances){
 m.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix)
 bounds.copy(g.boundingBox).applyMatrix4(matrix)
 }else{
 point.fromBufferAttribute(g.attributes.position,i)
 bounds.setFromCenterAndSize(point,pointSize)
 }
 const b=bounds.getSize(size),maxDim=Math.max(b.x,b.y,b.z)
 // Keep the entire spray at close range. At city scale thin the
 // leaf sprites independently from the crowns to avoid overdraw.
 const micro=m.name==="carving"||m.name==="lattice"||(!instances&&!!g.attributes.diameter&&i%5<2)||instances&&m.name==='box'&&maxDim<1.6&&Math.min(b.x,b.y,b.z)<.042&&b.x*b.y*b.z<.008
 const key=(((Math.floor(point.x/2.25)*256+Math.floor(point.z/2.25))*256+Math.floor(point.y/2.25))*2)+(micro?1:0)
 if(!buckets.has(key))buckets.set(key,{bounds:new T.Box3(),ids:[],micro})
 const group=buckets.get(key)
 group.bounds.union(bounds);group.ids.push(i)
 }
 const ranges=[...buckets.values()],buffers=fields.map(a=>new Float32Array(a.array.length))
 let p=0
 for(let cell of ranges){
 cell.show=false;cell.bounds.expandByScalar(.42);cell.start=p;cell.length=cell.ids.length
 for(let i of cell.ids){
 fields.forEach(({array,itemSize:s},k)=>{for(let j=0;j<s;j++)buffers[k][p*s+j]=array[i*s+j]})
 p++
 }
 delete cell.ids
 }
 fields.forEach(a=>a.setUsage(T.DynamicDrawUsage))
 const all=new T.Box3()
 for(const cell of ranges)all.union(cell.bounds)
 streams.push({m,fields,buffers,ranges,all,count:0,slot:new Uint32Array(n),id:new Uint32Array(n),add:[],remove:[],dirty:[]})
 })
 let previousFull,previousBand
 return (camera,zoom,full)=>{
 if(!camera)return
 const band=zoom<1.55?0:1
 vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 if(previousFull===full&&band===previousBand&&vp.equals(prior))return
 previousFull=full;previousBand=band;prior.copy(vp);frustum.setFromProjectionMatrix(vp)
 for(const stream of streams){
  const {ranges,add,remove,all}=stream
  const inside=full||contains(frustum,all)
  if(inside&&stream.inside&&stream.band===band)continue
  stream.inside=inside;stream.band=band
  for(let i=0;i<ranges.length;i++){
   const cell=ranges[i]
   const show=(!cell.micro||band===1)&&(inside||frustum.intersectsBox(cell.bounds))
   if(cell.show===show)continue
   cell.show=show
   if(show)add.push(cell)
   else remove.push(cell)
  }
  if(add.length||remove.length||!stream.ready){patch(stream);stream.ready=true}
 }
 }
}
function contains(frustum,box){
 const lo=box.min,hi=box.max
 for(const p of frustum.planes){
  const {x,y,z}=p.normal
  if(x*(x<0?hi.x:lo.x)+y*(y<0?hi.y:lo.y)+z*(z<0?hi.z:lo.z)+p.constant<0)return false
 }
 return true
}
// The active prefix is dense. Each departing element trades slots with
// the tail. Only the final occupants of dirty slots need copying.
function patch(stream){
 const {add,remove,dirty,slot,id,m,fields,buffers,ranges}=stream
 let n=stream.count
 const rebuild=!n||add.length+remove.length>ranges.length*.09
 if(rebuild){
  n=0
  for(const cell of ranges)if(cell.show){
   for(let i=cell.start,end=i+cell.length;i<end;i++){slot[i]=n;id[n++]=i}
  }
 }else{
  for(const cell of remove){
   for(let i=cell.start,end=i+cell.length;i<end;i++){
    const at=slot[i],tail=id[--n]
    if(at===n)continue
    id[at]=tail;slot[tail]=at;dirty.push(at)
   }
  }
  for(const cell of add){
   for(let i=cell.start,end=i+cell.length;i<end;i++){slot[i]=n;id[n++]=i}
  }
 }
 const append=n-add.reduce((total,c)=>total+c.length,0)
 if(!rebuild)dirty.sort((a,b)=>a-b)
 for(let j=0;j<fields.length;j++){
  const a=fields[j],size=a.itemSize,dst=a.array,src=buffers[j]
  // A culled mesh might still have pending uploads from a previous frame.
  let whole=rebuild||a.updateRanges.length>0||dirty.length>96
  a.clearUpdateRanges()
  let start=-1,last=-1
  if(!rebuild)for(const at of dirty){
   if(at>=append||at===last)continue
   for(let k=0;k<size;k++)dst[at*size+k]=src[id[at]*size+k]
   if(start<0)start=at
   if(at-last>64&&last>=0){
    if(!whole)a.addUpdateRange(start*size,(last-start+1)*size)
    start=at
   }
   last=at
  }
  if(start>=0&&!whole)a.addUpdateRange(start*size,(last-start+1)*size)
  const begin=rebuild?0:append
  for(let at=begin;at<n;at++){
   const offset=id[at]*size
   for(let k=0;k<size;k++)dst[at*size+k]=src[offset+k]
  }
  if(whole||a.updateRanges.length>24){
   a.clearUpdateRanges()
   if(n)a.addUpdateRange(0,n*size)
  }else if(n>begin)a.addUpdateRange(begin*size,(n-begin)*size)
  if(a.updateRanges.length)a.needsUpdate=true
 }
 stream.count=n
 if(m.isInstancedMesh)m.count=n
 else m.geometry.setDrawRange(0,n)
 add.length=remove.length=dirty.length=0
}
