import {opening} from './blocklife.mjs'
import {display} from './displays.mjs'
import * as T from './three.mjs'
// Wall signs, projecting cabinets, bracket lights, storefronts and awnings
export function shops({root,box,put,cyl,line,night}){
 const iron=0x383e3e,bronze=0x81623d,bulb=0xffc06a
 const fronts=[-29.7,-25.65,-21.37,-14.65,-10.44,11,16,21,28.8,-24]
 const paints=[0x4f3529,0x953829,0x174877,0x282522,0x385644,0x305357,0x853e2f,0x827353,0x383838,0x493f36]
 const cloth=[0x3f6051,0xab4335,0x295081,0x303038,0xb18978,0x356c67,0xa54c39,0x575c51,0x2e3336]
 // Pack the full neighbourhood into one draw, including perpendicular signs.
 const positions=[],uv=[],colors=[],indices=[],owners=[]
 function label(id,x,y,z,w,h,rot=0){
  owners.push(id<9?id:id>=10&&id<16?id-10:id>=22?id-16:-1)
  const n=id<10?id:id<16?id+6:id<22?id-6:id
  const upright=n>=16
  const left=upright?(n-16)%3*680:n%2*1024,top=upright?1536+Math.floor((n-16)/3)*168:Math.floor(n/2)*192
  const a=positions.length/3,light=night?(id===2||id===1||id>9?1.2:.77):.94
  for(let j of [0,1])for(let i of [0,1]){
   positions.push(x+(i-.5)*w*Math.cos(rot),y+(j-.5)*h,z-(i-.5)*w*Math.sin(rot))
   colors.push(light,light,light)
   uv.push((left+6+(upright?(1-j)*668:i*1012))/2048,1-(top+6+(upright?(1-i)*156:(1-j)*180))/2048)
  }
  indices.push(a,a+1,a+2,a+2,a+1,a+3)
 }
 label(16,-29.3,1.517,.775,1.68,.354)
 label(17,-23.46,1.727,.856,1.68,.354)
 label(18,-16.1,1.648,3.518,1.165,.266)
 fronts.forEach((x,i)=>{
 let factory=i>4&&i<9,lib=i===9
 const z=lib?-5.97:factory?17.6:21.69
 let y=lib?2.68:factory?1.875:1.79,w=lib?4.09:factory?3.18:i===3?2.29:2.67,h=w*.1875
 box(iron,x,y,z+.123,w+.085,h+.095,.19)
 box(paints[i],x,y,z+.216,w+.06,h+.047,.077)
 label(i,x,y,z+.258,w,h)
 if(lib)return
 const width=factory?3.86:3.1
 box(iron,x,.77,z+.119,width,1.45,.116)
 for(let j=0;j<5;j++){
 let tx=x+width*(j-2)/5
 put('pane',j===2?0x344a50:0x9e7450,tx,.808,z+.192,width/5-.064,1.245,.048)
 if(j!==2){
 const trim=(c,u,v,w,h,d=.246)=>put('lattice',c,u,v,z+d,w,h,1)
 const palette=[0xe9a939,0x537567,0xa5402d,0xffde9d,0x517491]
 if((i===2||i===7)&&(j===0||j===4)){
  box(i===2?0xede6ce:0x563227,tx,.62,z+.228,width/5-.09,.8,.068)
  for(const [r,c] of [[.21,iron],[.166,i===2?0x537799:0x20232a],[.073,i===2?0x8eb2c2:palette[j]]])
   put('tyre',c,tx,.59,z+.29-r*.09,r,r,.018)
  trim(bulb,tx+.09,.94,.15,.033,.267)
 }else if((i===3||i===8)&&(j===1||j===3)){
  trim(iron,tx,.78,.49,.73)
  trim(0xffedc4,tx,.78,.43,.675,.251)
  trim(palette[j],tx,.81,.35,.46,.255)
  trim(0x40363d,tx,.71,.25,.26,.26)
  put('orb',0xffca83,tx,.89,z+.265,.086,.108,.018)
 }else{
 display(i,j,tx,z+.219,{box,cyl,put})
 }
 }else box(bronze,tx+.193,.78,z+.239,.03,.31,.04)
 }
 box(iron,x,1.374,z+.24,width*.86,.036,.045)
 if(![3,8].includes(i)){
 let n=[1,4,6].includes(i)?17:1
 for(let j=0;j<n;j++){
 let tx=x-width/2+width*(j+.5)/n,c=j%2?0xead5ae:cloth[i]
 box(c,tx,1.46,z+.454,width/n+.002,.049,.63,0,.259)
 put('awning',c,tx,1.312,z+.75,width/n,.14,.034)
 }
 }else box(iron,x,1.514,z+.356,width,.055,.52)
 {
 let tx=x+width*.47
 for(let dy of [1.68,2.58])box(iron,tx,dy,z+.43,.068,.066,.875)
 box(paints[i],tx,2.13,z+.697,.14,1.23,.41)
 for(let s of [-1,1])label(i<6?i+10:i+16,tx+s*.072,2.13,z+.697,.356,1.16,s*Math.PI/2)
 }
 if([0,3,4,6,8].includes(i))for(let s of [-1,1]){
 let tx=x+s*w*.324
 line(iron,[tx,y+.31,z],[tx,y+.435,z+.508],.034)
 cyl(iron,tx,y+.393,z+.508,.04,.12,.103,12)
 cyl(bulb,tx,y+.339,z+.508,.097,.085,.022,10)
 }
 if(i===4||i===0)for(let j=0;j<5;j++){
 let tx=x-1.28+j*.196
 cyl(0x8f5039,tx,.206,z+.51,.102,.081,.31,8)
 put('leaf',0x507332,tx,.422,z+.51,.159,.204,.176)
 for(let k=0;k<4;k++)put('orb',[0xfad8bf,0xc34663,0xffad52][j%3],tx+.08*Math.sin(k*2),.54+.056*Math.cos(k),z+.51+.082*Math.cos(k*2),.056,.053,.048)
 }
 })

 for(let [id,x,y,z,w] of [[19,-18,3.25,21.7,1.81],[20,11,3.73,17.65,2.18],[21,-14.65,3.37,21.91,2.04]]){
  box(iron,x,y,z,w+.06,w*.21,.09)
  label(id,x,y,z+.049,w,w*.1875)
 }
 line(iron,[-20,3.25,21.68],[-16,3.25,21.68],.052)
 const geo=new T.BufferGeometry()
 for(let [key,values,n] of [['position',positions,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(values,n))
 geo.setIndex(indices)
 let map=null
 if(typeof document!=='undefined'&&document.createElementNS){
  map=new T.TextureLoader().load(new URL('./signs/atlas.webp',import.meta.url).href)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 }
 const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true}))
 signs.userData.print=0
 root.add(signs)
 // The print atlas has four vertices per label. Recolour only on clock changes.
 const panes=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.19
 }),36)
 const mat=new T.Matrix4(),tint=new T.Color(),hues=[0xffc76d,0xffb786,0x8cdcf5,0xffbb8d,0xb8dba0,0x87dad5,0xffc56e,0xe5abff,0xe0bb86]
 for(let i=0;i<9;i++){
  const f=i>4
  panes.setMatrixAt(2*i,mat.makeScale(f?3.76:3.06,1.135,1).setPosition(fronts[i],.776,f?17.821:21.911))
  panes.setMatrixAt(2*i+1,mat.makeScale(f?3.24:2.49,.042,1).setPosition(fronts[i],1.366,f?17.948:22.038))
  const width=f?3.18:i===3?2.29:2.67
  for(let k=0;k<2;k++)panes.setMatrixAt(18+i*2+k,mat.makeScale(width-.028,.022,1).setPosition(fronts[i],(f?1.875:1.79)+(k-.5)*width*.19,f?17.867:21.957))
 }
 panes.name='shopLights';root.add(panes)
 let last=-1
 return (hour,dusk)=>{
  const stamp=Math.floor(hour*120)*101+Math.round(dusk*100)
  if(last===stamp)return
  last=stamp;panes.visible=dusk>.015
  const attribute=geo.attributes.color
  for(let i=0;i<9;i++){
   const lit=opening(i,hour)*dusk
   tint.set(hues[i]).multiplyScalar(lit)
   panes.setColorAt(2*i,tint)
   panes.setColorAt(2*i+1,tint.multiplyScalar(3.1))
   tint.multiplyScalar(i===2||i===7?1.29:.31)
   panes.setColorAt(18+i*2,tint);panes.setColorAt(19+i*2,tint)
  }
  for(let j=0;j<owners.length;j++){
   const i=owners[j]
   if(i<0||i>=9)continue
   const lit=opening(i,hour)
   tint.set(hues[i]).lerp(new T.Color(0xffffff),.74).multiplyScalar(1.46)
   tint.lerp(new T.Color(.19,.22,.29),1-lit).lerp(new T.Color(.94,.94,.94),1-dusk)
   for(let k=0;k<4;k++)attribute.setXYZ(4*j+k,tint.r,tint.g,tint.b)
  }
  attribute.needsUpdate=true;panes.instanceColor.needsUpdate=true
 }
}
