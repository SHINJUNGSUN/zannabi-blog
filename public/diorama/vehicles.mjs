import * as T from './three.mjs'
import {grade} from './clearance.mjs'

// One instanced mesh per vehicle. Local +X is forward, +Z is curbside.
export function miniature(shape,length,paint,trim,night){
 const doors=[],parts=[],ink=0x182b37,alloy=0x99a9b3,white=0xf1ede2,red=0xd63829
 const pane=night?0xd69d60:0x41677a
 function part(col,x,y,z,w,h,d,a=0){
  const mat=new T.Matrix4().makeRotationZ(a).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
  parts.push([mat,col])
 }
 function disc(col,x,y,z,r,d){
  for(let i=0;i<4;i++)part(col,x,y,z,r*1.85,r*.765,d,i*Math.PI/4)
 }
 const sides=[-1,1]
 if(length===1.55){
  part(ink,0,.08,0,1.46,.12,.96)
  part(paint,0,.265,0,1.55,.34,1.06)
  part(trim,0,.41,0,1.57,.055,1.08)
  part(pane,0,.684,0,1.52,.495,1.04)
  part(red,0,.955,0,1.56,.065,1.08)
  part(white,0,1.018,0,1.61,.075,1.1)
  part(alloy,0,1.072,0,1.25,.04,.63)
  for(const s of sides){
   part(ink,s*.746,.68,0,.042,.51,1.074)
   part(white,s*.763,.68,0,.023,.5,.035)
   part(alloy,s*.39,1.11,0,.27,.058,.41)
   part(ink,s*.14,1.34,0,.053,.58,.083,s*.46)
   for(const z of sides){
    part(ink,s*.318,.56,z*.538,.03,.83,.022)
    part(alloy,s*.079,.344,z*.545,.025,.1,.018)
    part(ink,s*.515,.533,z*.525,.152,.17,.018)
    disc(0x352f2c,s*.515,.665,z*.527,.071,.02)
   }
  }
  part(ink,0,.55,0,.021,.83,1.083)
  part(ink,0,1.645,0,.074,.22,.09)
  const slope=grade*.56/.7
  part(alloy,0,1.741,0,.5,.052,.12,-Math.atan(slope))
  for(const s of sides){
   disc(ink,s*.17,1.741-s*.17*slope,0,.076,.136)
   disc(alloy,s*.17,1.741-s*.17*slope,0,.034,.15)
  }
 }else{
  const L=length/2
  part(paint,0,.54,0,length, .83,1.045)
  part(trim,0,.365,0,length+.012,.085,1.062)
  part(ink,0,.714,0,length+.016,.446,1.066)
  part(white,0,.979,0,length,.085,1.06)
  part(alloy,-.17,1.07,0,length*.45,.106,.722)
  for(let i=-2;i<=2;i++)part(ink,-.17+i*.138,1.126,0,.046,.013,.49)
  for(const s of sides){
   for(let j=0;j<6;j++){
    const x=length*((j+.5)/6-.5)
    if(s===1&&(j===2||j===5)){
     part(ink,x,.549,.541,length*.16,.826,.029)
     for(const k of sides){
      doors.push([parts.length,k,x+k*length*.039])
      part(pane,x+k*length*.039,.595,.559,length*.067,.646,.014)
     }
     part(0xffbb41,x,.158,.565,length*.15,.026,.012)
    }else part(j%3?pane:night?0xeebc7d:0x385c70,x,.716,s*.538,length*.148,.352,.021)
   }
   part(pane,L*s,.655,0,.035,.256,.932)
   part(ink,L*s,.88,0,.043,.165,.92)
   part(ink,L*s,.187,0,.034,.067,1.052)
   part(0xffbf38,L*s,.268,0,.045,.094,.251)
   for(const k of sides){
    part(s>0?white:red,L*s,.354,k*.403,.048,.103,.16)
    disc(ink,length*.292*s,.154,k*.521,.168,.088)
    disc(alloy,length*.292*s,.154,k*.521,.095,.103)
    disc(ink,length*.292*s,.154,k*.521,.047,.119)
   }
  }
  // Front destination display, viewed from +X.
  for(const face of sides)for(const [i,rows] of [['101','101','111','001','001'],['111','001','111','100','111']].entries())
   rows.forEach((row,j)=>[...row].forEach((bit,k)=>{
    if(bit==='1')part(0xffc446,face*(L+.026),.88+(.054-j*.027),face*(.09-i*.12-k*.03),.014,.024,.027)
   }))
 }
 const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial(),parts.length)
 parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))})
 if(length===3||length===2.25){
  const color=new T.Color(),tmp=new T.Matrix4()
  let trimmed=false
  mesh.computeBoundingSphere()
  mesh.userData.trimEdge=()=>{
   const x=mesh.position.x,dir=mesh.rotation.y===0?1:-1
   const trim=mesh.visible&&Math.abs(x)>31.77
   if(!trim&&!trimmed)return
   trimmed=trim
   const edge=(32.77-Math.abs(x))/mesh.scale.x,sign=Math.sign(x)*dir
   for(let j=0;j<parts.length;j++){
    const matrix=parts[j][0],a=matrix.elements
    tmp.copy(matrix)
    const width=Math.abs(a[0])+Math.abs(a[4]),left=sign*a[12]-width/2
    if(trim&&left+width>edge){
     const portion=Math.max(0,edge-left)/width
     if(portion===0)tmp.makeScale(1e-6,1e-6,1e-6).setPosition(sign*(edge-.00001),a[13],a[14])
     else{
      tmp.elements[0]*=portion;tmp.elements[4]*=portion
      tmp.elements[12]=sign*(left+width*portion/2)
     }
    }
    mesh.setMatrixAt(j,tmp)
   }
   mesh.instanceMatrix.needsUpdate=true
  }
  mesh.userData.specialRun=on=>{
   if(mesh.userData.golden===on)return
   mesh.userData.golden=on
   for(const [i,[m,c]] of parts.entries())if(c===paint||c===trim||c===white||c===0xffc446)
    mesh.setColorAt(i,color.set(!on?c:c===paint?0xd78c1d:c===trim?0x18634f:c===white?0xffe6a4:0xfff2a4))
   mesh.instanceColor.needsUpdate=true
  }
 }
 mesh.userData.openDoor=f=>{
  if(mesh.userData.open===f)return
  mesh.userData.open=f
  for(const [n,k,x] of doors){
   const m=parts[n][0];m.elements[0]=length*.067*(1-.88*f);m.elements[12]=x+k*.09*f;mesh.setMatrixAt(n,m)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 return mesh
}
