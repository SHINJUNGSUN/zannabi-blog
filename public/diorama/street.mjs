import {uploadActive} from './visibility.mjs'
import * as T from './three.mjs'

export function streetscape({box,line,cyl,ink,wood,steel,ivory,night,snow}){
 // Reading nooks on either side of the library entrance.
 const brass=0xba914a,frame=0x27423f
 const entry=(c,x,y,z,w,h,d)=>box(c,x-24,y,z-6.26,w,h,d)
 entry(frame,0,1.32,0,2.78,1.72,.15)
 for(const side of [-1,1]){
  entry(night?0xbf935e:0x568082,side*.536,1.22,.1,1,.4+1,.064)
  entry(night?0x956236:0x385857,side*1.204,1.22,.1,.212,1.4,.064)
  entry(brass,side*.116,1.2,.182,.037,.393,.047)
  for(const y of [1.04,1.36])entry(brass,side*.116,y,.155,.032,.03,.09)
  entry(brass,side*.533,.597,.14,1.02,.088,.029)
 }
 entry(steel,0,.492,.2,2.8,.035,.48)
 for(let i=-3;i<=3;i++)entry(night?0xffc06a:0x80999a,i*.38,2.047,.1,.35,.143,.049)
 // Return slot and a paperback half way in.
 entry(frame,-1.64,.875,.34,.532,.81,.484)
 entry(brass,-1.64,1.291,.34,.57,.044,.504)
 entry(ink,-1.64,1.14,.59,.398,.102,.033)
 for(let j=-1;j<2;j++)entry(ivory,-1.64+j*.074,.932,.59,.05,.13-.034*j,.022)
 for(const dx of [-.304,.304]){
  entry(steel,1.575+dx,.858,.357,.028,.653,.039)
  for(const z of [.218,.483])entry(ink,1.575+dx,.553,z,.094,.107,.079)
 }
 for(const y of [.638,.942]){
  entry(wood,1.575,y,.353,.668,.047,.352)
  for(let j=0;j<6;j++)entry([frame,ivory,0xaa4736,brass][j%4],1.35+j*.084,y+.134,.35,.075,.22-.019*(j%3),.238)
 }
 for(const x of [-28.4,-19.6]){
  for(const y of [1,2.27,3.54]){
   box(wood,x,y-.29,-6.21,1.84,.068,.24)
   const row=Math.round(y)+(x<-24?0:3)
   for(let i=0;i<6+row%4;i++){
    const h=.24+.052*((i*7+row)%4)
    box([0x995442,0x546e68,0xc59d5f,0x4f5364,ivory][(i+row)%5],x-.826+i*.11,y-.256+h/2,-6.19,.098,h,.14)
    if(i%2)box(ivory,x-.826+i*.11,y-.192,-6.113,.093,.021,.017)
   }
   for(let j=0;j<2+row%2;j++)box([ink,ivory,0xa54f38][j],x+.267+j*.017,y-.222+j*.072,-6.19,.327,.066,.17)
   cyl(ink,x+.59,y-.03,-6.19,.021,.021,.45,8)
   cyl(night?0xffc06a:0xa64934,x+.59,y+.15,-6.19,.087,.19,.152,10)
  }
 }
 // Graphic banners follow the gallery's curved frontage.
 for(let i=0;i<3;i++){
  const x=19.8+i*1.09,z=4.56-.085*(x-21)**2
  box(ink,x,.975,z,.93,1.58,.085)
  box([0xce633e,0x30535b,0xd1af65][i],x,1,z+.051,.858,1.427,.022)
  for(let j=0;j<4;j++)box(ivory,x-.23+j*.153,1.14,z+.074,.086,.28+.145*((j+i)%4),.017,0,0,-.28)
  for(let j=0;j<2;j++)box(ink,x-.052*j,.52-j*.088,z+.071,.64-j*.104,.04,.014)
 }
 // The information counter sits below the banners.
 box(0x3f555e,21,.346,4.96,2.23,.692,.429)
 box(steel,21,.721,4.96,2.31,.068,.491)
 box(0xffc06a,21,.623,5.184,2.086,.033,.021)
 for(const x of [20.25,21.75]){
  box(ink,x,.905,4.952,.041,.311,.056)
  box(ink,x,1.093,4.952,.423,.283,.081)
  box(0x85b9c3,x,1.093,5,.364,.239,.018)
  for(const y of [1.06,1.127])box(ivory,x,y,5.016,.25,.024,.013)
 }
 // Lanterns on the library-side approach.
 for(const x of [-26,-22]){
  line(ink,[x,2.11,-4.95],[x,1.94,-4.95],.021)
  cyl(night?0xffb359:0xb83323,x,1.78,-4.95,.119,.119,.294,10)
  for(const y of [1.62,1.94])cyl(ink,x,y,-4.95,.094,.094,.036,10)
 }
 // Patch leads on the rack faces, below the promenade.
 for(const x of [-7.95,-3.9,2.85,8.25]){
  for(let j=0;j<3;j++){
   const c=[0x358fc4,0xd28c37,0x75aaa4][j],y=-1.52-j*.65
   line(c,[x+.04,y,23.61],[x+.263,y-.23,23.68],.028)
   line(c,[x+.263,y-.23,23.68],[x+.39,y-.414,23.615],.028)
  }
 }
}
export function rooftop({box,line,x,z,h,snow,night}){
 if(z<17||![-29.7,-21.37,-10.44].includes(x))return
 for(const s of [-1,1])box(0x575956,x+.77+s*.614,h+.576,z+.73,.034,1.05,.034)
 line(0xc7b8a1,[x+.156,h+1.075,z+.73],[x+1.384,h+1.075,z+.73],.018)
 if(!snow&&!night)for(let i=0;i<4;i++){
  const u=x+.338+i*.289
  box([0xddd4bb,0xad5940,0x7596a9,0xebc98a][i],u,h+.869,z+.73,.243,.406-i*.025,.024,0,.038*i)
  box(0x674c38,u-.087,h+1.072,z+.741,.026,.08,.04)
 }
}

// Keep animated details in one draw and out of the static visibility buckets.
export function streetLife(root,shape,snow){
 const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial(),90)
 mesh.name='streetLife';mesh.frustumCulled=false
 root.add(mesh)
 const m=new T.Matrix4(),scale=new T.Vector3(),col=new T.Color()
 const catRotation=new T.Matrix4()
 let count=0,turning=false,anchor=0,heading=0
 function part(c,x,y,z,w,h,d,a=0){
  m.makeRotationZ(a).scale(scale.set(w,h,d))
  if(turning){
   const u=x-anchor,v=z-21.69
   m.premultiply(catRotation)
   x=anchor+u*Math.cos(heading)+v*Math.sin(heading)
   z=21.69-u*Math.sin(heading)+v*Math.cos(heading)
  }
  m.setPosition(x,y,z)
  mesh.setMatrixAt(count,m);mesh.setColorAt(count++,col.set(c))
 }
 return (t,hour,wet)=>{
  count=0
  // Walk the parapet, slowing down to look over each end.
  const phase=.345*t+.38*Math.sin(.38*t),pace=Math.cos(phase)
  const x=-25.65+1.04*Math.sin(phase),y=.49+root.userData.catRoof+.016*Math.abs(pace*Math.sin(t*6)),z=21.69,fur=0xba6a36
  heading=Math.PI*(.5-.5*Math.tanh(6*pace))
  anchor=x;turning=true;catRotation.makeRotationY(heading)
  part(fur,x,y,z,.34,.19,.17)
  part(fur,x+.145,y+.133,z,.174,.16,.186)
  for(const s of [-1,1]){
   part(fur,x+.153,y+.238,z+s*.065,.061,.076,.045)
   part(0xffe9c9,x+s*.12+.041*s*Math.sin(phase*23)*pace,y-.073,z,.072,.089,.19)
  }
  for(const s of [-1,1]){
   part(0x24201f,x+.235,y+.161,z+s*.052,.015,.026,.024)
   part(0x382920,x+.19,y+.151,z+s*.094,.026,.026,.009)
   part(0xffdfab,x+.229,y+.097,z+s*.029,.044,.046,.063)
   part(0xdf8a70,x+.179,y+.237,z+s*.065,.013,.049,.025)
  }
  for(let i=0;i<3;i++)part(0x813d24,x-.114+i*.071,y+.056,z,.024,.085,.178)
  part(0x492d23,x+.256,y+.11,z,.012,.017,.027)
  part(fur,x-.207,y+.065,z,.065,.277,.063,.33+.38*Math.sin(t*1.76))
  turning=false
  if(wet>.12&&!snow)for(let i=0;i<24;i++){
   const x=-30.6+i*.557
   const y=4.85+1.48*Math.abs(Math.sin((x+24)*Math.PI/7))**.84-.32*Math.cos((x+24)*Math.PI/7)
   part(0x9fbdcc,x,y-((t*1.23+i*.618)%1)**2*(y-.6),-5.55,.018,.13,.02)
  }
  if(snow)for(let i=0;i<5;i++)part(0x9ca8ad,-24+.098*(i%2),.511-i*.079,-5.42+i*.205,.054,.009,.067)
  if(hour<5){
   // Power indicator and a pool of lamplight on the desk in the new bay window.
   part(0x9ef6ba,-25.643,3.465,22.339,.043,.019,.015)
   part(0xfabd6c,-24.957,3.526,22.303,.211,.009,.114)
  }
  mesh.count=count;uploadActive(mesh)
 }
}
