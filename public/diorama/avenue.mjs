import * as T from './three.mjs'
import {avenue,crossing,portals} from './transit.mjs'
export function traffic(root,shape,movers,night){
 const mat=new T.Matrix4(),col=new T.Color()
 function batch(name,parts,material=new T.MeshStandardMaterial()){
  const mesh=new T.InstancedMesh(shape,material,parts.length)
  mesh.name=name
  parts.forEach(([color,x,y,z,w,h,d],i)=>{
   mesh.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z))
   mesh.setColorAt(i,col.set(color))
  })
  root.add(mesh)
  return mesh
 }
 for(const i of [0,1]){
  const c=i?0xff8527:0xe4e4e1
  const parts=[[c,0,.215,0,1.31,.28,.57],[0x263c4a,-.065,.431,0,.78,.183,.512],[c,-.065,.551,0,.735,.065,.53],
   [0x36444e,0,.126,0,1.345,.085,.578]]
  if(i)parts.push([0xffe6a9,-.074,.614,0,.16,.073,.22])
  for(const s of [-1,1]){
   parts.push([c,-.18,.421,s*.258,.037,.21,.022])
   for(const k of [-1,1]){
    parts.push([0x202329,s*.424,.065,k*.247,.212,.21,.101],[0x9c998e,s*.424,.065,k*.3,.104,.104,.01],[s>0?0xffeead:0xed351b,s*.657,.24,k*.18,.033,.092,.135])
   }
  }
  const obj=batch(i?'taxi':'sedan',parts)
  if(night)obj.material.emissive.setHex(0x110d06)
  obj.computeBoundingSphere()
  let cropped=false
  movers.push(t=>{
   avenue(t,obj,i)
   if(!obj.visible)return
   const x=obj.position.x,lo=i?x-portals[1]:portals[0]-x,hi=i?x-portals[0]:portals[1]-x
   const clip=lo>-.674||hi<.674
   if(!clip&&!cropped)return
   cropped=clip
   parts.forEach(([,u,y,z,w,h,d],j)=>{
    const a=Math.max(lo,u-w/2),b=Math.min(hi,u+w/2)
    if(a>=b)mat.makeScale(0,0,0).setPosition(Math.max(lo,Math.min(hi,u)),y,z)
    else mat.makeScale(b-a,h,d).setPosition((a+b)/2,y,z)
    obj.setMatrixAt(j,mat)
   })
   obj.instanceMatrix.needsUpdate=true
  })
 }
 const sign=batch('signal',[[0x111111,26.71,1.31,18.98,.22,.06,.14],[0x111111,23.53,1.31,20.99,.22,.06,.14]],new T.MeshBasicMaterial())
 let last=''
 movers.push(t=>{
  const h=crossing(t),code=h>=-.25&&h<6.7?0xff3320:h>=-1.93&&h<-.25?0xffae16:0x4ceb91
  if(code===last)return
  last=code;sign.setColorAt(0,col.set(code));sign.setColorAt(1,col);sign.instanceColor.needsUpdate=true
 })
}
