import {uploadActive} from './visibility.mjs'
import {commute,trade,opening} from './blocklife.mjs'
import {nature} from './nature.mjs'
import {events} from './chance.mjs'
import {serviceTeam,panelSignal} from './service.mjs'
import {square,leafStart} from './plaza.mjs'
import {buses,uphill} from './transit.mjs'
import * as T from './three.mjs'
import {cabinAt,lowerDock} from './clearance.mjs'

const {sin,cos,PI,sqrt,min,max}=Math, tau=2*PI
const ink=0x23303c,paper=0xffefcf,red=0xc7543b,green=0x296454,blue=0x426284,gold=0xf5b848,skin=0xedb184,wood=0x8a5034
const fronts=[-29.7,-25.65,-21.37,-14.65,-10.44,11,16,21,28.8]
const clamp=x=>max(0,min(1,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function pulse(t,a,b,c,d){return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))}

// Local X is along the shop, Y up, Z out of the shop. One buffer per primitive.
export function activities(root,box,season="spring",snow=false,wind=null){
 const basis=new T.Matrix4(),m=new T.Matrix4(),scale=new T.Vector3(),rgb=new T.Color()
 const pool=[box,new T.CylinderGeometry(1,1,1,16),new T.SphereGeometry(1,8,5)].map((g,i)=>{
  const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial(),[2200,220,520][i])
  mesh.name=['actors','turntables','props'][i]
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,rgb);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  root.add(mesh);return mesh
 })
 if(season==='summer'&&!snow){
  for(let i=0;i<2;i++){
   const material=new T.MeshBasicMaterial(i?{transparent:true,opacity:.175,blending:T.AdditiveBlending,depthWrite:false}:{})
   const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material,28)
   mesh.name=i?'glowBugs':'fireflies'
   mesh.frustumCulled=false
   mesh.setColorAt(0,rgb)
   root.add(mesh);pool.push(mesh)
  }
 }
 function light(x,y,z,g){
  at(x,y,z)
  for(let i=0;i<2;i++){
   const size=(i?.141:.034)*g
   m.identity();paint(3+i,i?0xa9ff48:0xfcff93,0,0,0,size,size,size)
  }
 }
 function oval(c,x,y,z,w,h,d){m.identity();paint(2,c,x,y,z,w,h,d)}
 const story={}
 let t,still,near,gait=0
 const clip=new T.Frustum(),vp=new T.Matrix4(),origin=new T.Vector3()
 let culling=false,outside=0
 function at(x,y,z,a=0,size=1){
  basis.makeRotationY(a).scale(scale.setScalar(size)).setPosition(x,y,z)
  outside=0
  if(!culling)return
  origin.set(x,y,z)
  // Distance to any separating plane is a conservative lower bound.
  for(const plane of clip.planes){
   const d=plane.distanceToPoint(origin)
   if(d<0)outside=max(outside,-d)
  }
  outside=outside/Math.abs(size)-.08
 }
 function paint(i,c,x,y,z,w,h,d){
  if(outside>0&&outside>Math.abs(x)+Math.abs(y)+Math.abs(z)+Math.abs(w)+Math.abs(h)+Math.abs(d))return
  const mesh=pool[i],n=mesh.count++
  m.scale(scale.set(w,h,d)).setPosition(x,y,z).premultiply(basis)
  mesh.setMatrixAt(n,m);mesh.setColorAt(n,rgb.set(c))
 }
 function b(c,x,y,z,w,h,d,a=0){m.makeRotationZ(a);paint(0,c,x,y,z,w,h,d)}
 function disk(c,x,y,z,r,h,front=false){m.makeRotationX(front?PI/2:0);paint(1,c,x,y,z,r,h,r)}
 function dot(c,x,y,z,r){m.identity();paint(2,c,x,y,z,r,r,r)}
 function rod(c,x,y,u,v,z,w){
  b(c,(x+u)/2,(y+v)/2,z,w,Math.hypot(x-u,y-v),w,Math.atan2(x-u,v-y))
 }
 const phase=(period,offset=0)=>((t+offset)%period)/period
 // Two equal-length arm segments meet at the outside elbow.
 const axis=new T.Vector3(0,1,0),dir=new T.Vector3(),qArm=new T.Quaternion()
 function segment(c,x,y,z,u,v,w,width){
  dir.set(u-x,v-y,w-z)
  const len=dir.length()
  m.makeRotationFromQuaternion(qArm.setFromUnitVectors(axis,dir.normalize()))
  paint(0,c,(x+u)/2,(y+v)/2,(z+w)/2,width,len+.016,width)
 }
 function person(id,shirt,lx,ly,rx,ry,look=0,nod=0,cap=false,leftDepth=.166,crouch=0){
  const hair=[0x302429,0x472d23,0x222534,0x704d37][id%4]
  const breathe=.009*sin(t*2.57+id)
  const y=.487+breathe-crouch,hx=look*.038,hy=.725+breathe-nod*.033-crouch
  for(const s of [-1,1]){
   const foot=s*gait,up=max(0,foot)*.041
   if(crouch>0){
    segment(ink,s*.068,.336-crouch,0,s*.112,.176-crouch*.286,.173*crouch/.221,.094)
    segment(ink,s*.112,.176-crouch*.286,.173*crouch/.221,s*.071,.052,0,.087)
   }else segment(ink,s*.068,.336,0,s*.071,.052+up,foot*.128,.097)
   b(id%2?paper:0x392b28,s*.074,.036+up,.022+foot*.128,.109,.072,.163)
  }
  b(shirt,0,y,0,.267,.345,.162)
  b(paper,0,y+.115,.083,.115,.045,.014)
  b(id%2?0x38495a:0x865743,0,y-.033,.093,.195,.256,.019)
  b(shirt,0,y-.066,.108,.118,.071,.013)
  b(skin,hx,hy,.017,.196,.185,.175,-look*.085)
  b(hair,hx,hy+.087,-.009,.22,.08,.205,-look*.085)
  b(hair,hx-.079,hy+.024,.029,.053,.092,.17)
  if(cap){
   b(shirt,hx,hy+.137,.003,.234,.09,.209)
   b(shirt,hx,hy+.102,.106,.243,.029,.139)
  }
  for(const s of [-1,1]){
   if(near)b(ink,hx+s*.043+look*.023,hy+.007-nod*.024,.111,.019,.022,.012)
   const x=s<0?lx:rx,v=s<0?ly:ry,ax=.137*s,ay=y+.065
   const dx=x-ax,dy=v-ay,len=max(.001,Math.hypot(dx,dy))
   const k=s*sqrt(max(0,.164**2-len*len*.25))/len
   const ex=(x+ax)*.5-dy*k,ey=(v+ay)*.5+dx*k
   rod(shirt,ax,ay,ex,ey,.079,.071)
   rod(shirt,ex,ey,x,v,.129,.06)
   dot(skin,x,v,.166,.046)
  }
 }
 function page(x,y,z,p){
  const a=PI*ease(p),w=.153
  for(let k=0;k<5;k++){
   const u=(k+.5)/5
   b(paper,x+u*w*cos(a),y+u*w*sin(a)+.026*sin(u*PI)*sin(a),z,w/5+.003,.012,.157,a+.4*cos(u*PI)*sin(a))
  }
 }
 function reader(id){
  const p=phase(8,id),turn=pulse(p,.18,.29,.49,.7)
  person(id,green,-.147,.488,.146-.145*turn,.489+.117*turn,-turn,.5+turn*.4)
  b(red,0,.48,.217,.34,.058,.196)
  b(paper,0,.515,.217,.319,.022,.186)
  page(0,.533,.217,(p-.28)/.22)
 }
 function camera(id){
  const p=phase(id===3?11:12,id*.47),up=pulse(p,.12,.29,.58,.76),y=.44+.283*up
  person(id,blue,-.139,y,.14,y,.25-up*.25,1-up)
  b(ink,0,y,.213,.286,.161,.108)
  disk(0x8699a4,0,y,.28,.077,.048,true)
  disk(ink,0,y,.31,.054,.033,true)
  const flash=!still&&id===3?pulse(p,.422,.433,.442,.47):0
  b(flash?0xfffcda:0xaebec7,.073,y+.102,.234,.094,.049,.065)
  dot(0xfff9cf,.073,y+.1,.287,.002+.082*flash)
 }
 function watering(id,wet,offer=0){
  const p=phase(10,id*.38),q=wet?0:pulse(p,.16,.29,.64,.78)
  const a=q*.47,x=-.22,y=.449+.108*q
  person(id,green,-.124,y,.185+.126*offer,.355+.176*offer,-.91+1.82*offer,q,true)
  b(0x548da0,x,y,.205,.195,.178,.137,a)
  const u=x-.246*cos(a),v=y-.246*sin(a)
  rod(0x548da0,x,y,u,v,.219,.049)
  if(q>.88)for(let i=0;i<5;i++){
   const f=(t*2.61+i*.2)%1
   dot(0x98d8ec,u-.058*f,v-f*f*.239,.22,.015)
  }
  disk(wood,-.506,.104,.202,.117,.201)
  for(let i=-1;i<=1;i++){
   rod(green,-.506,.186,-.506+i*.063,.291-.032*Math.abs(i),.208,.019)
   dot(i?gold:red,-.506+i*.063,.291-.032*Math.abs(i),.208,.044)
  }
 }
 function town(tod,wet){
  const open=tod>=8&&tod<21
  if(open){
   at(-25.317,.467,-5.44)
   const p=phase(9),push=pulse(p,.08,.3,.49,.67)
   person(0,blue,-.17-.105*push,.5+.17*push,.135,.367,-push,push,false,.151-.21*push)
   const insert=pulse(p,.22,.43,.77,.99)
   {
    const z=-5.442-insert*.286
    bAtBook(z)
   }
   at(-19.64,3.102,-6.082);b(wood,0,.012,0,.58,.049,.411);reader(2)
  }
  function bAtBook(z){
   at(-25.64,1.133,z)
   b(red,0,0,0,.263,.048,.194)
   b(paper,0,0,.099,.245,.029,.01)
  }
  for(const [i,x] of fronts.entries()){
   const factory=i>=5,z=factory?17.6:21.69
   at(x,factory?.18:.04,z+.266)
   const rise=1-opening(i,tod)
   if(rise>0){
    const h=max(.02,rise*1.28),w=factory?3.88:3.12
    at(x,0,z+.604)
    b(i%2?0x536261:0x687573,0,1.32-h/2,0,w,h,.041)
    for(let j=1;j<h/.109;j++)b(ink,0,1.32-j*.109,.024,w,.012,.012)
    b(ink,0,1.32-h,.024,w,.049,.042)
    continue
   }
   if(i===0)reader(i)
   if(i===1){
    const p=phase(6),q=pulse(p,.1,.2,.7,.85),u=.087-.122*q+.018*sin(t*15)
    person(1,red,-.126,.421,u,.551+.061*(1-q),-.24,q)
    b(paper,0,.425,.21,.308,.039,.165)
    rod(gold,u,.624+.061*(1-q),u-.059,.452+.061*(1-q),.228,.023)
   }
   if(i===2){
    const f=pulse(phase(7),.12,.44,.57,.84)
    person(2,blue,-.206+.23*f,.468+.16*sin(f*PI),.188,.458,-.58+f,.8)
    b(paper,.089,.457,.2,.205,.077,.132)
    b(0x8db6c5,-.104+.202*f,.458+.11*sin(f*PI)+.065*f,.206,.202,.044,.13,-PI*f)
    for(const s of [-1,1]){
     const a=5*cos(phase(12,s*1.35)*tau)
     for(let j=0;j<3;j++){
      const angle=a+j*2.094
      b([paper,0x80a8b3,gold][j],s*1.24+.106*cos(angle),.55+.106*sin(angle),.054,.068,.034,.013,angle)
     }
    }
   }
   if(i===3){camera(3);portrait(x)}
   if(i===4)florist(x,wet)
   if(factory)workshop(i)
  }
 }
 // Guests share clocks with the existing photographer and watering can.
 function portrait(x){
  const p=phase(11,3*.47),ready=pulse(p,.025,.29,.584,.91),pose=pulse(p,.25,.38,.52,.7)
  gait=sin(ready*PI*4)*.65
  const step=Math.abs(gait)*.014
  at(x+.39-.31*ready,.039+step,22.404,PI-.85*(1-ready),.84)
  person(31,red,-.173,.358,.19+.07*pose,.37+.347*pose,-.5+.5*ready,.2, true)
  for(const s of [-1,1])if(pose>.92)b(skin,.26+s*.023,.763,.175,.018,.076,.021,-s*.29)
  gait=0
  b(0xc8a366,-.145,.377,-.081,.135,.169,.096)
 }
 function florist(x,wet){
  const p=phase(10,4*.38),u=(p+.29)%1
  const approach=pulse(u,.01,.127,.247,.39),offer=pulse(u,.06,.159,.204,.28)
  const reach=pulse(u,.09,.16,.201,.31),received=ease((u-.181)/.021)
  watering(4,wet,offer)
  const dx=.964-.342*approach,dy=.04+.012*Math.abs(sin(approach*PI*3))
  at(x+dx,dy,22.122,-.17*(1-approach))
  const hx=-.15-.161*reach,hy=.376+.155*reach
  person(23,blue,hx,hy,.143,.399,-.89,.56*reach,false,0)
  // A single bouquet stays in the giver's hand until both palms meet.
  const show=pulse(u,.04,.082,.358,.401)
  if(show>0){
   const px=(.185+.126*offer)*(1-received)+(dx+hx)*received
   const py=(.395+.176*offer)*(1-received)+(dy+hy)*received
   at(x+px,py,22.13,0,show)
   b(0xe6be88,0,.046,0,.102,.219,.083,.1)
   b(red,0,.015,.05,.118,.029,.024)
   for(let j=-1;j<=1;j++){
    rod(green,0,.097,j*.082,.237,.005,.016)
    dot(j?0xff7e62:gold,j*.082,.234-.018*Math.abs(j),.012,.061)
   }
  }
 }
 function passengers(){
  for(const s of [-1,1]){
   const line=buses[s<0?0:1],u=line.sinceStop(t+(s<0?7:17)),x=s*15-.78125
   // One rider crosses the threshold only while the bus is stationary.
   const f=ease((u-.44)/1.49),walk=pulse(u,.42,.77,1.49,1.93)
   const queue=ease((u-2.66)/3.9)
   const approach=u<0?1:u<2.53?1:queue
   if(u<1.93||u>=2.53){
    at(x+.536*(1-approach),.185+.142*f*(u<2.53?1:0)+.014*walk*Math.abs(sin(PI*4*f)),10.205+(u<2.53?.958*f:0),0,.74)
    gait=sin(f*PI*6)*walk
    person(29,s>0?red:blue,-.155,.404+.097*walk,.147,.374+.068*walk,.57*(1-walk),.117)
    gait=0
    b(wood,0,.46,-.102,.184,.251,.114)
   }
   const late=s>0&&story.lastsecond
   const rush=late?pulse(u,-10,-6,1.325,3.155):0
   const wave=late?pulse(u,2.593,3.022,3.6,4.393):0
   const sigh=late?pulse(u,3.751,4.547,5.373,6.786):0
   const back=u<0?0:pulse(u,1.75,2.5,4.2,6.47)
   at(x+.684+.417*back+1.082*rush,.185,10.17-.06*back+.198*wave,-.86*wave,.78)
   gait=sin(PI*8*rush)
   person(30,green,-.171,.347,.117+.108*wave,.437+.22*back+.26*wave-.116*sigh,-.8,.27*sin(t)+sigh,true)
   gait=0
  }
 }
 function workshop(i){
  if(i===5){
   const p=phase(5),q=pulse(p,.16,.41,.62,.83)
   person(i,green,-.143,.427+.185*q,.141,.43+.185*q,q-.5,.8-q*.6)
   b(paper,0,.429+.185*q,.193,.31,.211,.023)
   for(let k=0;k<3;k++)b(k?ink:red,0,.477+.185*q-.046*k,.209,.21,.013,.011)
   for(let j=-2;j<=2;j++)if(j){
    const f=phase(5,j*.61)
    b(paper,j*.772,.539,.244+.117*f,.297,.014,.05+.208*f)
   }
  }
  if(i===6){
   const q=pulse(phase(7),.1,.31,.58,.84),x=.18-.103*q,y=.415+.24*q
   person(i,red,-.16,.402,x,y,.58,.64-q*.5,true)
   dot(gold,x,y+.058,.208,.084)
   b(green,x+.025*cos(t),y+.139,.21,.064,.023,.032,sin(t))
   b(wood,-.157,.387,.226,.199,.124,.119)
   dot(red,-.171,.46,.226,.069)
  }
  if(i===7){
   const beat=sin(2*PI*t*1.5)
   person(i,green,-.143,.413,.177,.713,.2*beat,.42+.42*beat)
   for(const s of [-1,1]){
    b(ink,s*.113,.775-.014*beat,.052,.036,.161,.08)
    b(gold,s*.123,.721-.014*beat,.063,.05,.082,.089)
    const a=t*3.49*s
    dot(paper,s*.772+.153*cos(a),.836+.153*sin(a),.139,.021)
   }
   b(ink,0,.867-.014*beat,.047,.242,.037,.059)
  }
  if(i===8){
   const a=t*tau/14
   person(i,wood,-.113,.397,.125,.402,sin(a),.34+.24*cos(a))
   for(const s of [-1,1]){
    m.makeRotationY(a*s)
    paint(0,s>0?green:red,s*1.544,.773,.067,.246,.349,.148)
    dot(s>0?gold:green,s*1.544+.081*cos(a),1.027,.07+.077*sin(a),.087)
   }
  }
 }
 function steam(x,y,z){
  for(let i=0;i<3;i++){
   const f=phase(1.87,i*.623)
   dot(0xfaf1dc,x+.027*sin(6*f+i),y+.206*f,z,.019*(1-f)+.002)
  }
 }
 function village(){
  at(-29.415,.35,.626)
  const sip=pulse(phase(9),.165,.37,.55,.813),cy=.464+.207*sip
  person(11,red,-.092,cy,.093,cy,.13,.5-.4*sip)
  disk(paper,0,cy,.18,.078,.091);disk(wood,0,cy+.048,.18,.065,.007)
  steam(-.019,cy+.061,.181)
  at(-23.724,.35,.678);reader(7)
  at(-24.37,.836,.712);page(0,0,0,(phase(8,7)-.28)/.22)
  at(-16.17,.399,1.014)
  const sweep=sin(phase(7)*tau*3)*pulse(phase(7),0,.12,.76,.96)
  const end=.288*sweep+.122
  person(13,green,.02+.064*sweep,.622,.061+.14*sweep,.387,sweep,.81)
  rod(wood,.004,.733,end,.075,.201,.029)
  b(gold,end,.065,.201,.179,.116,.079,sweep*.19)
  baker()
  pottery()
 }
 function baker(){
  at(-29.146,.36,2.454,PI/2)
  const present=pulse(phase(10),.16,.39,.62,.86)
  const h=.394+present*.125
  person(14,paper,-.176,h,.176,h,0,.6-.4*present,true)
  b(wood,0,h,.179,.434,.036,.126)
  for(let i=-1;i<=1;i++){
   dot(0xc9813f,i*.127,h+.067,.18,.062)
   b(0xffdc9f,i*.127,h+.116,.197,.039,.014,.044,.52)
  }
  steam(.117,h+.144,.184)
 }
 function pottery(){
  at(-22.451,.346,2.873,-PI/2)
  const lift=pulse(phase(9),.1,.48,.67,.97),r=.108-.041*lift
  person(15,blue,-r-.024,.4+.087*lift,r+.024,.4+.087*lift,-.12,.98)
  disk(ink,0,.308,.167,.178,.049)
  disk(0xb26a4a,0,.399+.064*lift,.167,r,.14+.128*lift)
  disk(wood,0,.47+.128*lift,.167,r*.72,.006)
  dot(paper,r*cos(t*4),.407,.167+r*sin(t*4),.015)
 }

 function district(hour,wet){
  if(hour>=8&&hour<21){
   at(21,.013,5.464)
   const q=pulse(phase(7),.15,.34,.62,.87)
   person(16,blue,-.153,.414,.166+.253*q,.373+.292*q,q,.31)
   village()
   requestPhoto()
   at(17.71,2.189,-7.53,-1.56)
   const arrival=ease((cabinAt(t,1)[0]-lowerDock+3)/3)
   person(18,blue,-.167,.356,.205+.059*arrival,.365+.406*arrival,.61,0,true)
   b(gold,.205+.059*arrival,.461+.406*arrival,.169,.041,.243,.037)
   at(-10.017,4.484,16.77);watering(19,wet)
  }
  // Observatory platform and instrument.
  const a=.88*sin(t*.24)
  at(22.3,5.15,-13.177,a)
  for(const s of [-1,1])rod(ink,s*.31,0,0,.735,0,.053)
  segment(ink,0,0,.29,0,.735,0,.055)
  b(paper,0,.841,0,1.047,.188,.187,.37)
  b(blue,.464,1.02,0,.115,.259,.232,.37)
  b(ink,-.53,.633,0,.148,.099,.094,.37)
  controlRoom(hour)
  at(-1.974,-4.284,23.774)
  const read=pulse(phase(8),.13,.31,.68,.81)
  person(20,gold,-.143,.43+.087*read,.145,.43+.087*read,.48-read,read,true)
  b(ink,0,.43+.087*read,.194,.316,.197,.042)
  b(0x75c8ca,0,.43+.087*read,.219,.274,.142,.014)
  for(let j=0;j<6;j++)b(j===Math.floor(t*3)%6?0xe5ffaf:green,-2.6,.54+.207*j,-.128,.086,.044,.042)
 }
 function controlRoom(hour){
  const duty=hour>=19||hour<7
  const rate=duty?1.71:2.48
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   at(-12.518+k*1.074,-1.924-j*1.479,23.835)
   disk(ink,0,0,0,.481,.04,true)
   for(let i=0;i<7;i++){
    const a=t*rate*(1+.071*k+.052*j)+i*tau/7
    b(0x71959c,.273*cos(a),.273*sin(a),.038,.351,.111,.031,a+.34)
   }
   disk(0x3aa5ae,0,0,.065,.121,.03,true)
   dot(paper,0,0,.084,.042)
  }
  const load=i=>.51+.247*sin(t*1.68+i*.725)+.14*cos(i*3+t*.73)
  at(5.99,-1.905,23.825)
  for(let i=0;i<12;i++){
   const x=-.487+i*.089,v=load(i)
   b(v>.716?gold:0x44dbcc,x,-.217+.241*v,0,.051,.482*v,.021)
   b(v>.62?0x6cdbab:0x257f89,x,-.696,0,.049,.049,.016)
   if(i<11)rod(0x81c3ff,x,-1.057+.309*v,x+.089,-1.057+.309*load(i+1),.014,.021)
   b(v>.716?gold:0x54c4b1,-10.31,-2.05+.207*i,-.185,.059,.033,.03)
  }
  if(duty){
   at(5.331,-4.279,23.955,1.16)
   const reach=pulse(phase(9),.147,.396,.643,.883)
   person(35,blue,-.112,.453,.166,.446+.277*reach,-.567,.34-reach,false)
   segment(ink,.166,.44+.277*reach,.166,.268,.66+.222*reach,.232,.022)
   dot(gold,.268,.66+.222*reach,.232,.027)
  }
 }
 function plazaLife(hour){
  const {x:X,y:Y,z:Z}=square
  if(season==='winter'){
   if(hour<10||hour>=22){
    at(X,Y,Z)
    b(0x71432d,0,.861,.345,1.495,.515,.035)
    for(let i=0;i<5;i++)b(wood,0,.646+i*.095,.367,1.47,.017,.018)
    return
   }
   lineUp(story.snackline?phase(12):0)
   const p=phase(12),open=pulse(p,.018,.15,.47,.61)
   const lift=pulse(p,.105,.265,.33,.449)
   const offer=pulse(p,.353,.546,.655,.784)
   const grasp=pulse(p,.431,.553,.654,.82)
   const take=ease((p-.589)/.031)
   const arrive=pulse(p,.121,.439,.749,.982)
   const leftX=-.249+.27*lift,leftY=.514+.202*lift
   const dx=.975-.416*arrive
   // The buyer and seller meet over the counter. The bag has just one owner.
   at(X,Y+.157,Z-.076)
   person(24,red,leftX,leftY,.123+.181*offer,.529+.056*offer,offer-.55,lift,true,.299)
   b(gold,0,.607,.106,.217,.044,.025)
   at(X,Y,Z)
   b(wood,0,.078,-.108,.58,.155,.371)
   const phi=1.36*open
   m.makeRotationX(-phi);paint(0,ink,-.208,.704+.157*sin(phi),-.065+.157*cos(phi),.823,.036,.314)
   for(let j=-1;j<=1;j++){
    const u=-.219+j*.246
    b(0x594035,u,.671,.122,.213,.022,.224)
    if(open>.16&&(j||p<.13||p>.54))fish(u,.69,.134,.73)
   }
   if(p>=.13&&p<=.38){const a=ease((p-.273)/.107);fish(-.219+.24*lift+.102*a,.69+.207*lift-.047*a,.134+.079*lift-.087*a,.73)}
   if(open>.58)steam(-.424,.717,.141)
   at(X+dx,Y,Z+.441,0,.898)
   gait=sin(arrive*PI*4)*.64
   const handX=-.13-.154*grasp,handY=.519+.258*grasp
   person(25,blue,handX,handY,.13,.506,-.86,.51*grasp,true,-.43*grasp+.037)
   gait=0
   b(0xe57e32,0,.597,.098,.247,.061,.06)
   b(0xe57e32,.081,.524,.109,.058,.154,.052)
   dot(paper,0,.949,.012,.049)
   const show=pulse(p,.188,.259,.931,.985)
   if(show>.001){
    const x=(.123+.181*offer)*(1-take)+(dx+handX*.898)*take
    const y=(.686+.056*offer)*(1-take)+handY*.898*take
    at(X+x,Y+y,Z+.092+.386*take*(1-grasp),0,show)
    b(0xcf9051,0,.045,.035,.161,.222,.092)
    b(paper,0,.14,.035,.174,.033,.106)
    if(p>.38){fish(0,.183,.046,.6);steam(0,.234,.052)}
   }
  }else if(season==='summer'&&!(wind?.air.value.z>.1)){
   at(X-.514,Y,Z+.083)
   const f=sin(t*6.4)*.69
   person(27,green,-.176,.349,.176,.471,.49,.4,true)
   for(let j=-3;j<=3;j++){
    const a=f+j*.222
    rod(j%2?paper:0x3ca5ad,.176,.469,.176+.212*sin(a),.469+.212*cos(a),.208,.052)
   }
  }
  if(season==='spring'||season==='fall')leaves()
  if(hour>=6&&hour<23&&!(wind?.air.value.z>.1))dogWalk()
 }
 function fish(x,y,z,k){
  const crust=0xd98729
  b(crust,x,y,z,.18*k,.098*k,.085*k)
  dot(crust,x+.075*k,y,z,.052*k)
  for(const s of [-1,1])b(gold,x-.11*k,y+s*.019*k,z,.073*k,.041*k,.061*k,-s*.56)
  dot(ink,x+.085*k,y+.018*k,z+.047*k,.011*k)
  for(let j=-1;j<=1;j++)b(0xa65318,x+j*.033*k,y,z+.046*k,.009*k,.061*k,.012*k,.37)
 }
 function leaves(){
  const fall=season==='fall'
  for(let j=0;j<34;j++){
   const [x,y,z]=leafStart(j)
   const f=phase(9.6,j*.837),drop=ease(f/.622)
   const k=1-ease((f-.88)/.12),h=(1-drop)*y+.062*drop
   const a=4.4*min(f,.622)+j,flutter=sin(19*f+j)
   const dx=sin(a)*.21*drop+.24*flutter*sin(drop*PI)
   const dz=.341*drop+.116*cos(a)*drop
   at(x+dx,h,z+dz,a)
   m.makeRotationX(PI*.5*drop+flutter*1.81*(1-drop))
   paint(0,fall?[0xe4971f,0xb74719,0xcb3325][j%3]:0xffc4d4,0,0,0,.061*k+.001,.104*k+.001,.012)
   if(fall&&near){m.makeRotationX(PI*.5*drop+flutter*1.81*(1-drop));paint(0,wood,0,0,0,.008,.119*k+.001,.008)}
  }
 }
 function streetHours(hour,rain){
  for(const [i,x] of fronts.entries()){
   const glow=ease((hour-16.8-i*.112)*4)*opening(i,hour)
   if(glow>0){
    at(x,1.339,i>=5?17.924:22.014)
    b(0xffd183,0,0,0,2.59*glow,.043,.061)
    for(const s of [-1,1])dot(0xffedba,s*1.194*glow,-.026,.019,.047)
   }
  }
  if(hour>=5&&hour<8){
   baker()
   at(-25.71,.04,22.35)
   const sweep=.29*sin(t*3)
   person(33,green,-.043,.584,.162+sweep*.36,.39,sweep,.56,true)
   rod(wood,-.126,.757,.265+sweep,.067,.197,.028)
   b(gold,.265+sweep,.061,.196,.185,.104,.102,.18)
   for(let i=0;i<5;i++)b(wood,.178+sweep+i*.041,.028,.206,.013,.03,.101)
  }
  if(rain<=.1||hour<7||hour>=22)return
  const p=phase(14),check=pulse(p,.04,.15,.267,.39),up=pulse(p,.28,.45,.798,.945)
  const spread=pulse(p,.411,.49,.739,.811),radius=.045+.295*spread
  const dash=story.dash?1-ease((p-.048)/.203):0
  const away=1-ease((p-.048)/(story.dash?.203:.348))+ease((p-.817)/.183)
  at(-26.61+.857*away,.042,22.147+.094*up+.256*away,-.46*dash,.908)
  gait=sin(PI*6*away)
  person(34,blue,-.132-.121*check,.404+.127*check+.457*dash-.127*check*dash,.149,.398+.175*up,-check+.34*up,.66*check-.44*up,false,.166+.192*check)
  gait=0
  const h=.714+.365*up
  b(ink,.149,h-.213,.167,.021,.658,.021)
  if(spread>.02)disk(0xf1ad29,.149,h+.008,.167,radius*.912,.038)
  dot(gold,.149,h+.114,.167,.03)
  for(let j=0;j<10;j++){
   const a=j*tau/10,c=j%2?0xe89024:0xf7c440
   const x=.149+radius*cos(a),z=.167+radius*sin(a)
   const edge=h-.266+.216*spread
   segment(c,.149,h+.083,.167,x,edge,z,radius*.36)
   segment(c,x,edge,z,.149+radius*cos(a+.628),edge,.167+radius*sin(a+.628),radius*.148)
  }
 }
 function digits(c,x,y,z,u){
  for(const [i,bits] of ['55711','71747'].entries())for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   if(+bits[j]&(4>>k))b(c,x+(i*4+k-3)*u,y+(2-j)*u,z,u*.92,u*.92,.018)
  }
 }
 function secrets(hour,rain,bus){
  // Passengers wait behind the tactile strip at the summit.
  if(hour>=6&&hour<22){
   const since=(t+12-uphill.lastArrival+uphill.period*1.5)%uphill.period-uphill.period*.5
   if(since<1.124||since>=18){
    const approach=since>=18?0:ease((since+1.3)/1.51),board=since>=18?0:ease((since-.329)/.795)
    const descend=since>=18?1-ease((since-18)/4.7):0
    const dx=2.786-.581*approach-.112*board
    const dz=-11.473+.401*approach+.396*board
    const x=descend?.814+(1-descend)*1.972:dx
    const y=descend?9.245+.123*max(0,8-Math.floor((x-.814)/.166)):9.245+.077*board
    at(x,y,descend?-11.541:dz,-.532+.54*board+1.844*descend,.615)
    gait=sin(Math.PI*(approach*4+board*2+descend*12))
    person(52,red,-.139,.405,.126,.473,-.42,.31,true)
    b(wood,.146,.272,.164,.183,.218,.092)
    gait=0
   }
  }
  if(bus?.userData.golden){
   at(bus.position.x,bus.position.y,bus.position.z,bus.rotation.y)
   for(const s of [-1,1]){
    at(bus.position.x,bus.position.y,bus.position.z,bus.rotation.y+(s<0?PI:0))
    b(0x184633,0,.452,.344,.424,.311,.019)
    digits(0xffde89,0,.452,.361,.047)
    for(const k of [-1,1])dot(0xffda7c,.263*k,.454,.35,.032)
   }
  }
  if(hour<5){
   const relay=panelSignal(t,root.userData.answerAt,still)
   const key=0x1f4e50
   at(-25.65,3.094,21.89)
   b(0x243339,0,.645,.09,2.31,1.392,.133)
   b(0x93613f,0,.009,.236,2.423,.117,.784)
   for(const s of [-1,1]){
    b(wood,s*1.141,.653,.302,.079,1.344,.598)
    b(0xd8a369,s*1.008,.65,.137,.117,1.29,.044)
   }
   b(key,0,1.332,.317,2.467,.101,.691)
   b(0xffca73,0,1.26,.574,2.178,.035,.048)
   for(let i=0;i<7;i++)b(relay>.02&&i<Math.ceil(relay*7)?gold:ink,-.799+i*.259,.066,.625,.195,.034,.027)
   b(wood,-.078,.393,.393,1.928,.064,.307)
   for(const s of [-1,1])b(wood,.816*s,.204,.37,.05,.365,.114)
   b(ink,-.274,.707,.396,.807,.528,.075)
   b(0x163745,-.274,.707,.439,.741,.472,.019)
   b(ink,-.274,.465,.393,.085,.119,.045)
   digits(relay>.2?gold:0x62e2be,-.282,.706,.465,.068)
   for(let j=0;j<6;j++)b(j===Math.floor(t*4)%6?0xffd97d:green,-.654+.126*j,1.106,.202,.091,.033,.026)
   b(ink,.32,.447,.486,.377,.029,.121)
   disk(paper,-.847,.514,.422,.072,.168)
   disk(wood,-.847,.601,.422,.057,.009)
   steam(-.847,.641,.422)
   at(-25.13,3.221,22.132,-.219)
   const tap=.046*sin(18*t),look=pulse(phase(9),.33,.46,.69,.832)
   person(54,blue,-.248,.346+tap,.076,.346-tap,-.91,.873-.67*look)
   b(ink,0,.833,.016,.258,.063,.093)
   for(const s of [-1,1])b(key,s*.117,.746,.013,.068,.136,.124)
   at(-24.824,3.514,22.328)
   rod(ink,0,0,.116,.449,0,.034)
   rod(ink,.116,.449,-.103,.639,0,.031)
   disk(gold,-.116,.592,0,.122,.134)
   dot(0xffedaa,-.116,.512,0,.056)
  }
  if(rain&&hour>=18&&hour<22){
   at(-27.205,1.79,22.117)
   b(wood,0,.234,-.155,.062,.155,.361)
   b(ink,0,0,0,.579,.329,.068)
   digits(0xffca63,0,0,.046,.051)
   for(const s of [-1,1]){
    b(0x46c9bb,0,s*.177,0,.621,.022,.092)
    b(0x46c9bb,s*.296,0,0,.024,.339,.092)
   }
   for(let j=0;j<4;j++){
    const q=phase(1.16,j*.23)
    b(0x99d9ff,-.258+.168*j,.172-.243*q,.063,.014,.043,.015)
   }
  }
 }
 function squarePair(hour,rain){
  if(hour<7||hour>=22)return
  const p=phase(16)
  const meet=story.together?pulse(p,.108,.365,.711,.963):0
  const drop=story.mitten?ease((p-.138)/.064):0
  const rescue=story.mitten?pulse(p,.231,.379,.682,.916):0
  const reach=story.mitten?pulse(p,.431,.536,.62,.735):0
  const bend=story.mitten?pulse(p,.324,.395,.411,.51):0
  const take=story.mitten?ease((p-.568)/.044):0
  const X=19.77,Y=.045,Z=6.463
  const x1=-.587+.353*meet+.255*rescue,x2=.756-.54*meet-.424*rescue
  const walk=rain?meet:rescue
  const hx=.159+.173*reach,hy=.437+.119*reach
  at(X+x1,Y,Z)
  gait=sin(walk*PI*6)
  person(40,blue,-.151,.392,hx,hy,.84*walk,.55*rescue)
  gait=0
  if(rain){
   // Offset the ferrule toward the second walker. Ribs and handle follow it.
   const cx=.038+.195*meet,r=.391+.14*meet
   segment(ink,.159,.437,.166,cx,1.19,.013,.023)
   disk(0xc93931,cx,1.063,.013,r,.054)
   disk(0xdb5140,cx,1.119,.013,r*.734,.064)
   disk(0xed704c,cx,1.169,.013,r*.387,.043)
   dot(gold,cx,1.203,.013,.037)
   for(let j=0;j<10;j++){
    const a=j*tau/10
    segment(0xffb07c,cx,1.196,.013,cx+r*cos(a),1.055,.013+r*sin(a),.011)
    dot(0xffddaa,cx+r*cos(a),1.046,.013+r*sin(a),.021)
   }
  }
  const hand=-.154-.178*reach-.072*bend,high=.435+.121*reach-.397*bend
  const cover=rain?1-meet:0
  at(X+x2,Y,Z)
  gait=-sin(walk*PI*6)
  person(41,red,hand,high,.164-.112*cover,.397+.493*cover,-walk,bend+.41*cover,true,.166,.221*bend)
  gait=0
  if(!rain){
   let x=x1+hx,y=hy
   if(drop>0&&p<.395){x=-.428+.531*drop;y=.437-.407*drop*drop}
   else if(drop>0){x=(x2+hand)*(1-take)+(x1+hx)*take;y=high*(1-take)+hy*take}
   at(X+x,Y+y,Z+.186)
   b(0xe7a227,0,.014,0,.095,.102,.06,.34*drop*(1-take))
   dot(gold,.049,.021,0,.025)
   b(paper,0,-.029,0,.104,.027,.067)
  }
 }
 function kitten(p,dogX){
  const q=pulse(p,.14,.381,.589,.864)
  const y=.045+.012*Math.abs(sin(PI*q*5))
  const close=Math.hypot(dogX-15.167,.018)<.76
  const jump=pulse(p,.433,.498,.685,.753)
  const arc=4*jump*(1-jump)
  const sx=14.668+.499*q-.204*sin(q*PI),sz=5.804+.793*q
  at(sx+(15.611-sx)*jump,y*(1-jump)+.534*jump+.276*arc,sz+(5.892-sz)*jump,-1.154*(1-q)*(1-jump)-.622*jump+.31*(close?1:0)*Math.max(0,1-jump)*Math.max(0,1-Math.abs(dogX-15.167)/.76))
  const fur=0x585462
  b(fur,0,.176,0,.282,.118,.122)
  for(const s of [-1,1]){
   for(const k of [-1,1])b(k<0?fur:paper,.104*k,.073+.018*max(0,s*k*sin(q*PI*6)),s*.041,.046,.153,.045,s*k*.33*sin(q*PI*6))
   b(fur,.145,.365,s*.058,.059,.079,.044,.19)
  }
  b(fur,.147,.267,0,.146,.159,.161)
  b(paper,.216,.239,0,.067,.062,.122)
  dot(ink,.238,.262,0,.018)
  for(const side of [-1,1])dot(gold,.184,.293,side*.084,.015)
  rod(fur,-.115,.196,-.221,.306,0,.038)
  rod(fur,-.221,.306,-.204+.051*sin(5*t),.423,0,.033)
 }
 function lineUp(p){
  const front=pulse(p,.32,.682,.79,.985)
  for(let i=0;i<2;i++){
   const u=pulse(p,.021+.058*i,.273+.083*i,.758+.031*i,.984+.012*i)
   const x=15.169+.435*i+.686*(1-u)-.324*front
   at(x,.044,6.887+.051*i,-.72*u+1.334*(1-u),.795+.056*i)
   gait=sin((u+front)*PI*5)
   person(42+i,i?blue:green,-.115,.48,.118,.466,-.6,.247*front,true)
   b(i?gold:red,0,.594,.049,.244,.056,.172)
   gait=0
  }
 }
 function requestPhoto(){
  const p=story.snapshot?phase(12):0
  const ask=pulse(p,.035,.137,.205,.299),pose=pulse(p,.283,.415,.646,.792)
  const apart=pulse(p,.189,.387,.698,.92)
  const x=-7.588+.22*apart,z=-10.541-.511*apart
  at(x,10.61,z,-.44*apart,.816)
  gait=sin(apart*PI*4)
  person(45,red,-.201-.083*ask,.411+.209*ask,.168+.095*pose,.364+.457*pose,-.676,.321*ask,true)
  gait=0
  if(pose>.01){
   for(const s of [-1,1])rod(skin,.263,.825,.263+.036*s,.895,.166,.019)
  }
  const up=story.snapshot?pulse(p,.232,.409,.637,.759):pulse(phase(12),.166,.32,.57,.751)
  at(-7.973,10.61,-10.505,1.993*apart)
  const y=.424+.292*up
  person(46,blue,-.129,y,.129,y,.73*ask,1-up)
  b(ink,0,y,.213,.264,.153,.105)
  disk(0x859daa,0,y,.287,.072,.054,true)
  disk(ink,0,y,.319,.053,.021,true)
  const flash=still?0:pulse(p,.505,.52,.533,.559)
  dot(0xfff3cb,.081,y+.099,.27,.019+.081*flash)
 }

 function dogWalk(){
  const p=phase(14),run=pulse(p,.07,.347,.61,.887)
  const detour=story.nose?0:(.67+.38*sin(t*.22))*(1-run)
  if(season==='spring'||season==='fall')kitten(story.nose?p:((t+.86*sin(.29*t))%23)/23,16.57-.738*run+detour)
  const pause=(story.nose?.188:1)*pulse(p,.341,.412,.526,.59)
  const yaw=PI*pulse(p,.553,.638,.878,.981)
  const x=16.57-.738*run+detour,owner=17.072-.428*run-.064*pause+detour
  const wag=sin(t*8),step=sin((run-detour)*PI*8)
  at(owner,.044,6.651,-.85,.891)
  gait=step
  person(32,season==='winter'?red:green,-.168,.416,.16,.373,-.88,pause,true)
  gait=0
  at(x,.044,6.615,yaw)
  const fur=0xca8342
  b(fur,0,.209,0,.414,.155,.16)
  for(const s of [-1,1]){
   for(const k of [-1,1])b(s<0?fur:paper,k*.145,.095+.022*max(0,s*k*step),s*.054,.061,.181,.057,.23*s*k*step)
   b(0x70402a,-.234,.385-.192*pause,s*.058,.052,.087,.041,s*.22)
  }
  b(red,-.163,.247,0,.05,.173,.186)
  b(fur,-.244,.304-.181*pause,0,.177,.166,.162,.3*pause)
  b(paper,-.329,.286-.185*pause,0,.108,.079,.12)
  dot(ink,-.389,.302-.195*pause,0,.028)
  dot(ink,-.267,.331-.182*pause,.081,.014)
  rod(fur,.19,.219,.274+.047*wag,.377+.026*wag,0,.053)
  at(x,.044,6.615)
  const end=owner-x-.19,neck=-.161*cos(yaw),mid=(neck+end)*.5
  segment(ink,neck,.31,.161*sin(yaw),mid,.182+.093*run,.068,.016)
  segment(ink,mid,.182+.093*run,.068,end,.372,.079,.016)
  if(season==='spring'||season==='fall'){
   b(season==='fall'?0xc54b1b:0xffbfcb,15.43-x-.038*pause,.019+.05*pause*max(0,wag),0,.129,.019,.078,.33*pause)
  }
 }

 return (time,hour,wet,zoom,paused=false,people=[],bus=null,camera=null)=>{
  culling=!!camera&&zoom>=1.55
  if(culling)clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  t=time;still=paused;near=zoom>=2
  const rain=(wind?.air.value.z||0)>.1
  events(story,t,hour,season,rain,root.userData.visitSeed||0,root.userData.eventPreview)
  for(const mesh of pool)mesh.count=0
  serviceTeam({at,b,dot,segment,person,gait:v=>{gait=v}},t,panelSignal(t,root.userData.answerAt,still))
  secrets(hour,rain,bus)
  squarePair(hour,rain)
  streetHours(hour,wind?.air.value.z||0)
  passengers()
  const tools={at,b,dot,oval,person,gait:v=>{gait=v}}
  commute(tools,t,rain)
  trade(tools,t,hour)
  town(hour,wet)
  district(hour,wet)
  plazaLife(hour)
  nature({at,b,dot,oval,segment,light},t,hour,season,wind?.air.value,snow,people,bus,near)
  for(const mesh of pool)uploadActive(mesh)
 }
}
