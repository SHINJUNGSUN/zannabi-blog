import {visitors} from './visitors.mjs'
import {fitout} from './service.mjs'
import {plant} from './plant.mjs'
import {pavement} from './pavement.mjs'
import {plaza} from './plaza.mjs'
import {termini} from './termini.mjs'
import {activities} from './actions.mjs'
import {streetscape,rooftop,streetLife} from './street.mjs'
import {miniature} from './vehicles.mjs'
import {traffic} from './avenue.mjs'
import {precipitationState,litter,bind} from './climate.mjs'
import {sidewalks,crowd} from './people.mjs'
import {road as roadSpline,trainDistance,buses,uphill,bridgeRise,inbound,outbound} from './transit.mjs'
import {river,stream,waterMaterial,level} from './water.mjs'
import {groves} from './groves.mjs'
import {viaduct,carriage,trackZ,piers} from './rail.mjs'
import {village} from './village.mjs'
import {plan,wire,upperDock,lowerDock,grade as cableGrade,terminalZ,support,cabinAt,cabinSwing} from './clearance.mjs'
import {drift} from './water.mjs'
import {trailAt,walk} from './namsan.mjs'
import {summit} from './summit.mjs'
import {partition} from './visibility.mjs'
import {districts} from './districts.mjs'
import {atmosphere} from './light.mjs'
import {material} from './finishes.mjs'
import {shops} from './shops.mjs'
import * as T from './three.mjs'
export function city(season='fall',night=false,snow=false){
const root=new T.Group(),V=T.Vector3,pi=Math.PI,{cos,sin,abs,max,min,exp}=Math
let seed=42
const r=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(r()*a.length)]
const batches=new Map(),shapes={box:new T.BoxGeometry(),orb:new T.IcosahedronGeometry(1,0),ball:new T.SphereGeometry(1,32,16),rock:new T.DodecahedronGeometry(1,0)}
const dusk={value:night?1:.28}
for(let key of ['brick','pane','wood'])shapes[key]=shapes.box
let obj=new T.Object3D()
function put(k,c,x,y,z,w,h,d,a=0,b=0,f=0){
 if(season==='winter'&&k==='orb'&&[0x53652f,0x83934a,0x637838,0x546736,0x62743a,0x788946,0x576537,0x848543,0x485b34,0x69793f,0x515f31].includes(c)){
  c=0x8c795e;h*=.57
 }
 if(k==='rock'&&x< -25&&z<5.51&&z> -3.4&&y+h>1.22)return
 if(k==='rock'&&Math.abs(z-trackZ(x))<d+1.16&&Math.abs(x)>25&&Math.abs(x)<28.31+w&&y+h>3.12)return
 if(k==='rock'&&z>0&&z<10&&x>5.5&&x<11.6&&nearest(x,z)[0]<.85+Math.max(h,w,d)*1.33)return
 if(k==='rock'&&z<0&&x>-12&&x<16&&blocked(x,y-h,z,Math.max(w,d)*1.13,h*2))return
 if(season==='winter'&&(k==='leaf'||k==='pine')){
  if(k==='pine'){
   w*=.63;d*=.63;h*=.48
   c=snow&&c>0xb00000&&sin(x*13+z*19)>.24?0xefe8d9:[0x615e42,0x514e32,0x62603d,0x484931][Math.floor(Math.abs(x*13+z*7))%4]
  }else{
   h*=.32;w*=.54;d*=.54
   c=snow?0xeee7d9:[0x967e5e,0x796548,0x77654d][Math.floor(Math.abs(x*8+z))%3]
  }
 }
 if(!batches.has(k))batches.set(k,[])
 obj.position.set(x,y,z);obj.rotation.set(b,a,f,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
 // Keep the rotated rear outcrops inside the rounded plinth, including low LOD.
 if(k==='rock'&&z< -19){
  const m=obj.matrix.elements
  const edge=19.96+Math.sqrt(Math.max(0,9-Math.max(0,Math.abs(x)+1.32-30)**2))
  const scale=Math.min(1,(edge+z)/(1.04*Math.hypot(m[2],m[6],m[10])))
  if(scale<.16)return
  for(const j of [2,6,10])m[j]*=scale
 }
 batches.get(k).push([obj.matrix.clone(),c])
}
const box=(c,...p)=>put(c===wood?'wood':c===glass||c===0x4a656f?'pane':'box',c,...p)
function cyl(c,x,y,z,t,b,h,n=24){
 let k='c'+[Math.round(t/b*50),n]
 if(x===-3&&z===-11&&n===48){
  if(h>7&&b===.62)k='towerShaft'
  else if(y>19.25&&y<21.7&&h<.4&&h>.10&&t===b&&[0x295067,0x4f8597,0xffc06a].includes(c))k='towerGlass'
 }
 shapes[k]??=new T.CylinderGeometry(t/b,1,1,n)
 put(k,c,x,y,z,b,h,b)
}
function line(c,a,b,width){
 let u=new V(...a),v=new V(...b),mid=u.clone().lerp(v,.5)
 obj.position.copy(mid);obj.scale.set(width,u.distanceTo(v),width);obj.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize());obj.updateMatrix();batches.get('box').push([obj.matrix.clone(),c])
}
function surface(name,n,m,p,c){
 let arr=[],idx=[],geo=new T.BufferGeometry()
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
 arr.push(...p(i/n,j/m));let a=i*(m+1)+j,b=a+m+1
 if(i<n&&j<m)idx.push(a,a+1,b,b,a+1,b+1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setIndex(idx);geo.computeVertexNormals();shapes[name]=geo;put(name,c,0,0,0,1,1,1)
}
const slate=0x303b49,ink=0x1e303b,ivory=0xffedce,glow=0xffc06a,steel=0x9aabb5,glass=night?0xffb359:0x55818a,stone=0xc7b6a0,road=0x56606a,brick=0xa3563e,wood=0x763d29
const ground=snow?0xe5e7ec:season==='winter'?0xb5a996:0x686b43
const both=[-1,1],mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>min(b,max(a,x))
function tint(c,f){return new T.Color(c).multiplyScalar(f).getHex()}
function colorize(g,fn){
 let p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++)colors.push(...fn(p.getX(i),p.getY(i),p.getZ(i),i).toArray())
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}
function rim(w,d,rad,y,c){
 const path=new T.Shape()
 path.moveTo(-w+rad,-d);path.lineTo(w-rad,-d);path.quadraticCurveTo(w,-d,w,-d+rad);path.lineTo(w,d-rad);path.quadraticCurveTo(w,d,w-rad,d);path.lineTo(-w+rad,d);path.quadraticCurveTo(-w,d,-w,d-rad);path.lineTo(-w,-d+rad);path.quadraticCurveTo(-w,-d,-w+rad,-d)
 let k='slab'+y
 shapes[k]=new T.ExtrudeGeometry(path,{depth:.18,bevelThickness:.08,bevelSize:.06,bevelSegments:3}).rotateX(-pi/2)
 put(k,c,0,y,0,1,1,1)
}
box(ink,0,-4.96,0,61,.68,41)
rim(33,23,3,-5.33,ink);rim(32.98,22.98,3,-5.06,0x956747);rim(33,23,3,-4.88,0x293337)
rim(33,23,3,-.26,0x908474)
box(ink,0,-2.53,23.03,1,.1,.1)
function edge(t){
 let side=Math.floor(t*4)%4,u=(t*4)%1,x=33,z=23
 if(side===0)x=66*u-33
 if(side===1)z=23-46*u
 if(side===2){x=33-66*u;z=-23}
 if(side===3){x=-33;z=46*u-23}
 let a=max(abs(x)-30,0),b=max(abs(z)-20,0),l=Math.hypot(a,b)
 return [x-Math.sign(x)*a*(1-3/l),z-Math.sign(z)*b*(1-3/l)]
}
// Continuous strata follow all four faces, including the rounded corner seams.
// Keep the original random stream for the streets above this cross section.
for(let i=0;i<641*27*2;i++)r()
const layers=[0x463731,0x604a40,0x745848,0x816650,0x937a60,0x796552,0x9c8367,0x89765b,0x69513e,0x574633]
surface('clay',640,40,(t,v)=>{
 const [x,z]=edge(t),u=t*pi*2,f=sin(pi*v)
 const seam=(Math.round(v*40)%4===0)
 const e=f*(.077*sin(33*u+3*v)+.042*cos(92*u+5*v)+.045*sin(16*u-29*v)-(seam?.107:0))
 const h=-4.69+4.56*v+f*(.133*sin(9*u+4*v)+.066*cos(29*u-6*v)+.032*sin(81*u+v))
 const nx=x-clamp(x,-30,30),nz=z-clamp(z,-20,20)
 return [x+nx*e/3,h,z+nz*e/3]
},0xffffff)
colorize(shapes.clay,(x,y,z,i)=>{
 const k=i%41,j=Math.min(9,Math.floor(k/4))
 return new T.Color(layers[j]).multiplyScalar((k%4===0?.68:1)+.055*cos(.75*x+.91*z+4*y))
})
box(0x998f7a,0,-.32,0,65,.16,42)
box(snow?0xe1e2e7:0xb9af99,0,.006,16.45,64,.05,12.5)
box(stone,20,.006,1,24,.06,17)
const samples=Array.from({length:201},(_,i)=>roadSpline.getPointAt(i/200))
function nearest(x,z){
 let best=1e3,y=0
 for(let a of samples){let d=(x-a.x)**2+(z-a.z)**2;if(d<best){best=d;y=a.y}}
 return [Math.sqrt(best),y]
}
const blocked=plan(nearest,trailAt)
function height(x,z){
 const d=((x+3)/17.1)**2+((z+11)/12.4)**2
 let rough=(.7*sin(x*.87+z*.43)+.52*cos(z*1.56+x*.72)+.27*cos(x*3.7-z*1.7)+.13*cos(z*6+x*3))
 const ridge=1.15*sin(x*.39+z*.24)+.62*cos(z*.68-x*.32)+.42*sin(z*.99+x*.79)
 let h=11.8*(1-d)+(.62*rough+ridge)*min(1,d*3.7)*clamp(2.1-d)
 if(z<-.35&&z>-21&&x>-16&&x<13){
  const shoulder=Math.max(0,1-((x-6.6)/6.19)**2-((z+11.9)/8.44)**2)
  const spur=Math.max(0,1-((x+11.8)/4.1)**2-((z+9.13)/7.13)**2)
  const gap=clamp((abs(z-wire(x)[2])-1.46)/1.78)
  h+=1.78*shoulder*gap*gap*(3-2*gap)+1.16*spur
 }
 if(x>12)h=max(h,4.1-.047*(x-24)**2-.091*(z+16)**2+rough*.55)
 if(z<-12)h=max(h,2.8-.22*(z+18)**2+rough*.38)
 h=clamp(h,0,10.1)*clamp((z+22.9)*.6)
 if(x>-10&&x<12&&z>-14){
 // Blend neighboring switchbacks instead of stepping at their bisector.
 let sum=0,weights=0,l=10
 for(const p of samples){
  const d=(p.x-x)**2+(p.z-z)**2
  if(d>12.4)continue
  const w=1/((.15+d)**3)
  sum+=w*p.y;weights+=w;l=min(l,d)
 }
 if(weights){
  const f=clamp((Math.sqrt(l)-.87)/2.65)
  h=mix(sum/weights-.19,h,f*f*(3-2*f))
 }
 }
 if(x>14&&z>-11.8)h*=clamp((18-x)/4)
 if(z>-15&&x<-16.6)h*=clamp((x+18.05)/1.4)
 const [distance,grade]=trailAt(x,z)
 const w=clamp((distance-.96)/1.64)
 const profile=mix(max(0,grade-.43),h,w*w*(3-2*w))
 if(x< -12.25&&z> -4.2)return profile*clamp((-z-2.67)/1.53)
 // Feather the cut into the ridge. Leave room for both cabin tracks,
 // including the downhill corners when sampled between mesh rows.
 if(x>0&&x<17.5&&z<-4){
  const [,cy,cz]=wire(x)
  const u=clamp((abs(z-cz)-1.36)/2.98)
  const opening=clamp((x-.42)/1.52)
  const cap=cy-2.16-.24*opening
  const shave=.5*(profile-cap+Math.hypot(profile-cap,.28))
  const cut=max(0,profile-shave*(1-u*u*(3-2*u))*clamp(x/.79))
  // Blend the exposed edge of the turning apron back into the slope.
  const d=Math.hypot(x-1.86,z+10)
  const fill=clamp((2.04-d)/.92)*clamp((-z-7.84)/.92)
  if(x<2.91&&z>-11.24&&d<2.04){
   const taper=clamp((2.91-x)/.86)*clamp((z+11.24)/.57)
   return mix(cut,max(cut,9.177),fill*taper)
  }
  return cut
 }
 return profile
}
surface('hill',222,112,(u,v)=>{let x=u*63-31.5,z=v*30-22.9;return[x,height(x,z)-.052,z]},ground)
colorize(shapes.hill,(x,y,z)=>new T.Color(snow?0xffffff:season==='winter'?0xf0ece9:0xffefdb).multiplyScalar(.81+.15*r()+.18*cos(x*.75+z)+.1*sin(z*3)))
// Coalesce only coplanar terrain cells. Keep the sampled ridge silhouette.
{
 const g=shapes.hill,p=g.attributes.position,idx=[]
 for(let u=0;u<222;u+=2)for(let v=0;v<112;v+=2){
  const a=u*113+v
  let flat=true
  for(const j of [0,1,2,113,114,115,226,227,228])if(p.getY(a+j)>-.0519)flat=false
  const d=flat?2:1
  for(let i=0;i<2;i+=d)for(let j=0;j<2;j+=d){
   const k=a+113*i+j,l=k+113*d
   idx.push(k,k+d,l,l,k+d,l+d)
  }
 }
 g.setIndex(idx)
}
let colors={spring:[0xf2c4c3,0xffdbda,0xe89caa,0xa4bd62,0x7fa546],summer:[0x416d43,0x5c8143,0x9bad4b,0x507b38],fall:[0xa83819,0xd86626,0xe9a724,0x8e4924,0xb73114,0xd88019,0x9b8928],winter:[0x81786b,0x958677,0x736656]}[season]
// Irregular crowns with vertex shading and varied silhouettes at two distances.
function crown(pine,low){
 if(low===true){
 let g=pine?new T.OctahedronGeometry(1.18,0):new T.IcosahedronGeometry(1.075,0)
 colorize(g,(x,y)=>new T.Color().setScalar(.72+.37*y));return g
 }
 let pos=[],idx=[],vcols=[],rings=low===2?3:pine?4:5,sides=low===2?5:8
 for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){
 let t=j/rings,a=(i+(j%2)*.49)*pi*2/sides,rad=pine?Math.pow(sin(pi*t),.48)*(1.22-.61*t):Math.pow(sin(pi*t),.61)
 if(j===0||j===rings)rad=0
 let rr=rad*(.71+.58*r()),y=t*2-1+(r()-.5)*.29*rad
 pos.push(rr*cos(a),y,rr*sin(a))
 let f=(.33+.84*t)*(.68+.65*r())
 vcols.push(f,f,f)
 if(j){let k=(j-1)*sides+i,l=(j-1)*sides+(i+1)%sides;if(j>1)idx.push(k,k+sides,l);if(j<rings)idx.push(l,k+sides,l+sides)}
 }
 // Preserve the district seed when reducing the high-detail crown ring by one vertex.
 if(!low)for(let i=0;i<(rings+1)*3;i++)r()
 let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(vcols,3));g.computeVertexNormals();return g
}
shapes.leaf=crown(false,false);shapes.pine=crown(true,false)
// Separate branch collars and foliage clusters break up the skyline.
function tree(x,z,y=0,h=2){
 // Reject whole plants before emitting any trunk, branches or leaf clusters.
 if(z<0&&x>-18&&x<13&&y<height(x,z)-.24)y=height(x,z)-.06

 if(blocked(x,y,z,.45*h,h*1.44))return
 if(y>6&&Math.hypot(x+7.67,z+10.75)<2.5+h*.39)return
 const mountain=y>.14&&z<1&&x>-18&&x<12
 if(trailAt(x,z)[0]<1.59)return
 const grove=.5+.24*sin(x*.78+z*.54)+.24*cos(x*.51-z*.86)
 const pine=r()<(mountain?.19+.43*grove:.37)
 const c=pine?pick([0x1e4534,0x2f5133,0x36583e,0x415a37]):mountain?colors[Math.floor((grove*.75+r()*.25)*colors.length)]:pick(colors)
 // Consume the original non-mountain seed so the town stays in place.
 if(!mountain&&abs(x-27.11)<1.05+.32*h&&z>=-12.34&&z< -6.97){
  for(let n=0;n<(pine?1:6);n++)r()
  return
 }
 const ring=(n)=>Math.abs(Math.sin(x*78.13+z*37.6+n*97.931)*1901.56)%1
 if(y>7&&(Math.hypot(x+7.76,z+10.8)<2.46||Math.hypot(x+3,z+11)<4.18)){if(pine)r();else for(let j=0;j<6;j++)r();return}
 // Retain occasional evergreen clusters among bare winter branches.
 if(season==='winter'&&pine&&ring(11)>.34){
  if(!mountain)r()
  const fork=[x,y+h*.415,z]
  line(0x544337,[x,y-.13,z],fork,.047*h)
  for(let j=0;j<4;j++){
   const a=j*2.4+ring(3)*6,q=.225-.028*j
   const joint=[x+q*h*cos(a),y+h*(.63+.073*j),z+q*h*sin(a)]
   line(0x645043,fork,joint,.021*h)
   for(const s of both)line(snow&&s>0?0xe8dfd1:0x765e4d,joint,[joint[0]+.123*h*cos(a+s),joint[1]+.149*h,joint[2]+.123*h*sin(a+s)],.013*h)
  }
  return
 }
 if(mountain&&pine){
  const a=ring(5)*6.28,base=[x,y-.11,z],bend=[x+.146*h*cos(a),y+.43*h,z+.146*h*sin(a)]
  const tip=[x+.035*h*cos(a),y+.89*h,z+.035*h*sin(a)]
  line(0x623b29,base,bend,h*.073);line(0x73432d,bend,tip,h*.049)
  for(let i=0;i<5;i++){
   const t=i/4,angle=a+i*2.4,k=h*(.32-.118*t),v=y+h*(.5+.115*i)
   const xx=mix(bend[0],tip[0],t)+cos(angle)*k*(1-t),zz=mix(bend[2],tip[2],t)+sin(angle)*k*(1-t)
   if(i<4)line(0x593628,[mix(bend[0],tip[0],t),v-h*.11,mix(bend[2],tip[2],t)],[xx,v,zz],h*.027)
   put('pine',snow&&i>1?0xc4d6df:tint(c,.74+.14*i),xx,v,zz,k*1.24,h*(.107+.009*i),k,angle,.09,.05)
  }
  return
 }
 if(mountain&&season==='winter'&&!pine){
  const base=[x,y+h*.39,z]
  line(0x593a2b,[x,y-.14,z],base,h*.057)
  for(let i=0;i<5;i++){
   const a=i*2.4+x,xx=x+cos(a)*h*.21,zz=z+sin(a)*h*.21,v=y+h*(.62+i*.065)
   line(0x634539,base,[xx,v,zz],h*.025)
   line(0x735342,[xx,v,zz],[xx+.13,v+.21,zz-.06],.026)
   if(snow&&i%2===0)line(0xf7f1e6,[xx,v+.016,zz],[xx+.104,v+.184,zz-.048],.022)
  }
  return
 }
 let tilt=(ring(1)-.5)*.26
 cyl(0x513933,x,y+h*.32,z,.014*h,.031*h,h*.74,6)
 if(pine){
 let rot=r()*6
 for(let i=0;i<5;i++){
 let a=i*2.4+rot,k=(.28-i*.032)*h,dx=cos(a)*k*.46,dz=sin(a)*k*.46
 let v=y+h*(.448+i*.127)
 if(i<3)line(0x533828,[x,v-.129*h,z],[x+dx*1.55,v,z+dz*1.55],h*.021)
 put('pine',snow&&i>0?0xc8d9da:tint(c,.72+i*.12),x+dx,v,z+dz,k*1.32,h*(.129+i*.006),k*1.11,a,.16,tilt)
 }
 }else for(let i=0;i<3;i++){
 let a=i*2.1+x,b=h*(.188+.075*r()),tone=tint(snow&&i===2?0xe7edf6:c,.77+.44*r())
 let dx=cos(a)*h*.153,dz=sin(a)*h*.153,v=y+h*(.55+i*.13)
 line(0x563d2c,[x,y+h*.29,z],[x+dx,v,z+dz],.024*h)
 if(season==='winter'){
  for(const s of both){
   const b=a+s*.85
   line(0x704832,[x+dx,v,z+dz],[x+dx+h*.148*cos(b),v+.174*h,z+dz+h*.148*sin(b)],.012*h)
  }
  continue
 }
 put('leaf',tone,x+dx,v,z+dz,b*1.12,b*1.06,b,a,tilt,.21)
 if(h>1.05)put('leaf',tint(tone,1.19),x+dx*1.67,v+.092*h,z+dz*1.53,b*.63,b*.7,b*.75,-a)
 }
}
function bush(x,y,z,h){
 if(trailAt(x,z)[0]<1.5||blocked(x,y-h,z,h*1.12,h*2))return
 const shade=snow?0xe3e7eb:pick([0x41562b,0x516936,0x819043,0x6d7833]),angle=r()*6
 if(abs(x-27.11)<.83+h&&z>=-12.34&&z< -6.97)return
 if(season==='winter'){
  if(sin(x*31+z*7)>.16)return
  y-=h*.34
 }
 put('leaf',shade,x,y,z,h,h*.76,h,angle)
}
for(let i=0;i<4150;i++){
 let x=r()*63-31.5,z=r()*27-22.8,y=height(x,z)
 if(trailAt(x,z)[0]<1.86)continue
 if(x>14.4&&x<30&&z<-11.5&&z>-20.8)continue
 if((y<.2&&z>-16)||y>9.65||x<-17&&z>-15||x>15&&z>-10||nearest(x,z)[0]<1.37)continue
 if(r()<.13)put('rock',pick([0x817166,0x928576,0x6d675f]),x,y-.15,z,.39+r()*.82,.67+r()*1.15,.5+r()*.64,r()*6,.17,.2)
 else tree(x,z,y-.18,.72+r()*1.53)
}
for(let i=0;i<128;i++){
 let x=-12+r()*4,z=-7+r()*5,y=height(x,z)
 if(y<.2||nearest(x,z)[0]<1.5||trailAt(x,z)[0]<2.1)continue
 put('rock',pick([0x71645b,0x988a74,0x635c58,0xa89e8e]),x,y,z,.28+r()*.66,.48+r()*1.38,.3+r()*.49,1,.25,-.28)
}
// Restore low cover in the clearings without raising crowns into the wires.
for(let j=0;j<520;j++){
 const x=-8+15*((j*.61803398875)%1),z=-8.8+7.8*((j*.34364542)%1)
 const [d]=nearest(x,z)
 if(d<1.31||d>3.5||Math.hypot(x+3,z+11)<4.24)continue
 const y=height(x,z),h=min(d-.97,.56)
 if(j%4===0)tree(x,z,y-.11,h*2.35)
 else bush(x,y+.06,z,h*.85)
}
walk({tree,box,cyl,put,line,ink,wood,stone,glow,snow,season,height,nearest})
function route(t,lane,dy=0){
 let p=roadSpline.getPointAt(t),a=roadSpline.getTangentAt(t),l=Math.hypot(a.x,a.z)
 const flare=clamp((t*roadSpline.length-5.95)/1.845)
 lane*=1+.208*(1-flare*flare*(3-2*flare))
 return [p.x+lane*a.z/l,p.y+dy,p.z-lane*a.x/l]
}
termini({box,cyl,line,put,surface,route,steel,ink,road,stone,glow,ivory})
const paved=t=>(5.95+(roadSpline.length-7.45)*t)/roadSpline.length
surface('winding',2,320,(u,t)=>route(paved(t),(u-.5)*1.56),road)
for(let s of both){
 surface('retaining'+s,1,200,(u,t)=>route(paved(t),.77*s,-1.2*u),0x847f74)
 for(let i=24;i<121;i++){
 let a=i/150,b=(i+1)/150
 line(0xe8e3d8,route(a,.624*s,.013),route(b,.624*s,.013),.026)
 line(stone,route(a,.73*s,.035),route(b,.73*s,.035),.097)
 line(ivory,route(a,.7*s,.28),route(b,.7*s,.28),.032)
 if(i%2===0)line(steel,route(a,.7*s),route(a,.7*s,.3),.046)
 if(s>0&&i%4<2&&i>25&&i<126)line(0xffce6f,route(a,0,.015),route(b,0,.015),.039)
 if(i%13===0&&i>=20&&i<131){
 let [x,y,z]=route(a,.78*s)
 if(abs(z-wire(x)[2])<1.35&&x>=0&&x<=9)continue
 cyl(ink,x,y+.66,z,.031,.044,1.32,6);put('orb',glow,x,y+1.38,z,.105,.11,.105)
 }
 }
}

const X=-3,Z=-11
summit({box,put,line,cyl,surface,night,snow,glow,glass,ink,slate,steel,ivory,stone,wood})
// Server hall cutaway
box(0xb39669,0,-2.53,23.17,29,3.92,.15)
 for(let i=-14;i<=11;i++){
  box(0x6c4b32,i,-2.43,23.28,.07,3.35,.079)
  box(glow,i,-1.19,23.36,.853,.038,.047)
 }
for(let i=-12;i<=11;i+=1.35){
 if(Math.abs(i)>10||Math.abs(i)<1.3||Math.abs(i-6)<.6){for(let j=0;j<13;j++)r();continue}
 box(0x162023,i,-2.71,23.34,1.15,2.95,.34)
 for(let j=0;j<13;j++){box(0x384649,i,-4+j*.207,23.53,1,.085,.1);box(r()<.8?0x9fff74:glow,i-.32,-4+j*.207,23.6,.094,.044,.07)}
}
for(let i=-14;i<=14;i+=3.5)box(steel,i,-2.53,23.66,.085,3.8,.1)
for(let i of [-.68,-4.4])box(glow,0,i,23.58,28.9,.1,.16)
box(stone,13,-2.55,23.33,3,3.88,.5)
for(let [x,y,w,h] of [[12.04,-1.8,.1,.63],[12.36,-2.1,.7,.1],[12.59,-2,.1,1],[13.39,-1.52,.69,.1],[13.69,-1.8,.1,.61],[13.39,-2.1,.69,.1],[13.1,-2.34,.1,.56],[13.39,-2.6,.69,.1]])box(ink,x,y,23.61,w,h,.09)
for(let j=0;j<3;j++){
 const x=-8+j*4.05
 box(ivory,x,-1.368,23.609,.442,.152,.02)
 for(let k=0;k<=j;k++)box(ink,x-.13+k*.117,-1.368,23.625,.045,.094,.013)
}
for(const x of [-1.21,-.54])box(steel,x,-3.89,23.678,.041,.714,.141)
for(const y of [-4.181,-3.734])box(slate,-.874,y,23.678,.788,.061,.241)
box(0xb65c36,-.874,-3.58,23.678,.414,.248,.227)
// Urban stream and promenade
function strip(k,c,y,x,w){surface(k,2,100,(u,v)=>[river(23*v)+x+w*(u-.5),y,23*v],c)}
strip('walk',stone,.055,0,11);strip('bank',0x8a8780,.081,0,7.6)
stream({surface,put,box,line,shapes,colorize,season,night,snow})
// Advance the historic stream seed without coupling the planting to mesh detail.
for(let n=0;n<230*6;n++)r()
for(let i=0;i<2;i++)for(let z=1;z<23;z+=1.85)tree(river(z)+(i?-5:5),z,.08,1.35+r()*1.4)
function street(x,z,w,d){
 box(road,x,.08,z,w,.12,d)
 if(w<d){
  box(0xe9b241,x,.151,z,.055,.012,3.63)
  return
 }
 const mid=z===12?12:19.98
 const spans=z===12?(x<0?[[-32.77,-19.55],[-17.31,-11]]:[[9.51,17.31],[19.55,23.59],[26.46,32.77]]):[[7.72,23.23],[26.97,32.76]]
 for(const [a,b] of spans){
  box(0xf2b643,(a+b)/2,.15,mid,b-a,.016,.057)
  for(let u=a+.43;u<b-.18;u+=1.27)box(0xffe8ab,u,.161,mid,.068,.012,.064)
  if(z!==12)box(0xe4ddcd,(a+b)/2,.149,21.07,b-a,.013,.044)
 }
}
street(-21.885,12,21.77,3);street(19.66,12,26.22,3);street(20.08,19.7,25.36,3)
street(25,15.85,2.8,4.7)
// Curbside boarding bays and Korean bus stencils face the westbound driver.
for(const x of [-15,15]){
 for(let j=-4;j<=4;j++)box(ivory,x+j*.34,.153,11.874,.213,.012,.036)
 for(const s of both)for(let j=0;j<3;j++)box(ivory,x+s*1.51,.153,10.826+j*.36,.038,.012,.211)
}
if(typeof document!=='undefined'){
 const c=document.createElement('canvas');c.width=256;c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fff8e6';ctx.font='bold 109px sans-serif';ctx.textAlign='center'
 ctx.fillText('버',128,110);ctx.fillText('스',128,233)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const paint=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 for(const x of [-15,15]){
  const text=new T.Mesh(new T.PlaneGeometry(.59,1.29),paint)
  text.rotation.set(-pi/2,0,pi/2);text.position.set(x,.158,11.312);root.add(text)
 }
}
// Continuous two-lane deck. Keep the edges open at both T junctions.
for(const [a,b] of [[-32.77,-19.55],[-17.31,-11],[9.52,17.31],[19.55,32.77]]){
 for(const s of both){
  const start=s>0&&a===9.52?6.55:a,end=s>0&&a===19.55?23.59:b
  box(0xe4ddcd,(start+end)/2,.149,12+s*1.37,end-start,.013,.044)
  if(end<b)box(0xe4ddcd,29.615,.149,13.37,6.31,.013,.044)
 }
}
for(let j=0;j<54;j++){
 const dx=17.55/54,x=-11+(j+.5)*dx,y=.14+bridgeRise(x)
 const a=Math.atan2(bridgeRise(x+dx/2)-bridgeRise(x-dx/2),dx),w=dx/cos(a)
 box(road,x,y-.079,12,w+.029,.158,3,0,0,a)
 box(0xf2b643,x,y+.012,12,w+.002,.014,.057,0,0,a)
 for(const s of both){
  box(0xe4ddcd,x,y+.011,12+s*1.34,w+.002,.012,.044,0,0,a)
  box(stone,x,y-.031,12+s*1.48,w+.026,.248,.152,0,0,a)
  box(0x445657,x,y+.469,12+s*1.48,w+.01,.059,.075,0,0,a)
  box(0x697775,x,y+.276,12+s*1.48,w+.01,.036,.043,0,0,a)
  if(j%2===0)box(steel,x,y+.279,12+s*1.48,.055,.436,.066)
 }
 if(x< -5.46||x>2.82)box(stone,x,y*.5-.07,12,dx+.001,y,2.92)
}
for(const x of [-3.35,.92]){
 box(stone,x,.48,12,.26,.53,2.64)
 box(0x92877a,x,.565,12,.49,.157,2.86)
}
for(const s of both)box(ivory,25-.68*s,.16,15.85+2.07*s,1.21,.018,.098)
// A planted cut-and-cover entrance keeps the stream path uninterrupted.
// River-facing retaining wall and trailing foliage.
for(let j=0;j<4;j++)for(let i=0;i<5;i++)
 box([0xa39986,0xb2a694,0x998f7b][(i+2*j)%3],7.34,.153+j*.296,19.08+i*.45,.158,.285,.439)
for(let i=0;i<8;i++)for(let j=0;j<=i%3;j++)
 put('orb',snow&&j===0?ivory:[0x546736,0x62743a,0x788946][(i+j)%3],7.211,1.305-j*.19,19.03+i*.27,.136,.198,.173)
for(let i=0;i<3;i++){
 const x=8.04+i*.41
 box(0x706e64,x,1.111,19.98,.068,.086,1.99)
 for(const s of both)box(0x69685f,x,.61,19.98+s*.974,.069,1.04,.042)
}
box(0x222528,7.51,.62,19.98,.16,1.19,2.22)
for(const s of both){
 const z=19.98+s*1.063
 box(0x948d7f,8.26,.605,z,1.81,1.21,.148)
 box(stone,9.15,.63,z,.185,1.26,.183)
 for(let j=0;j<3;j++)box(j===1?ink:0xeeba4f,9.248,.29+j*.144,z,.02,.132,.128)
 box(glow,8.89,1.132,19.98+s*.53,.32,.048,.116)
}
box(stone,8.27,1.26,19.98,2.06,.192,2.38)
box(0x586038,8.25,1.375,19.98,1.91,.068,2.23)
for(let i=0;i<4;i++)for(let j=0;j<5;j++)
 put('orb',snow?ivory:[0x53652f,0x83934a,0x637838][(i+j*2)%3],7.52+i*.47,1.42,19.08+j*.45,.324,.235+.09*cos(i*3+j),.308)
for(const [x,z,width] of [[-18.42,12,1.21],[18.42,12,1.21],[25.1,19.7,1.88]]){
 const mid=z===12?12:19.98
 for(let i=-5;i<=5;i++)box(0xf8f4df,x,.161,z+i*.246,width,.019,.153)
 for(const s of both){
  const curb=z+s*1.61,edge=z+s*1.39
  box(ivory,x-s*(width*.5+.39),.159,(mid+edge)/2,.119,.021,abs(edge-mid)-.065)
  box(0xe5a62f,x,.17,curb,width*.72,.025,.19)
  for(let i=-3;i<=3;i++)box(0xffce68,x+i*width*.094,.187,curb,.035,.01,.127)
 }
}
// Direction arrows on the two approaches, clear of the crossings.
for(const [x,z,s] of [[-21,12.67,1],[-28.54,11.335,-1],[29.44,12.665,1],[11.86,12.67,1],[20.52,11.33,-1],[20.2,20.53,1],[28.4,19.43,-1]]){
 box(ivory,x,.158,z,.64,.016,.08)
 for(const k of both)box(ivory,x+s*.19,.16,z+k*.094,.36,.017,.074,k*s*.62)
}
// tunnel portals and retaining hills
for(let sign of [-1,1]){
 for(let i=0;i<38;i++){
 let x=sign*(30.22+r()*1.4),z=(sign<0?6:5)+r()*(sign<0?3.13:4.13)
 const rise=2.85+r()*.91
 put("rock",[0x777465,0x686958,0x88816c][i%3],x,1.66,z,Math.min(1.16,(32.46-Math.abs(x))*.95),rise,1.22)
 tree(x,z,1.66+rise*.84,.72+r()*1.11)
 }
 // Battered stone wall outside each portal, staggered joints and mossy ledges.
 for(let row=0;row<7;row++){
  const face=32.84-row*.102,lo=(sign<0?5.67:4.29)+row*.13,hi=10.31-row*.142
  for(let z=lo;z<hi-.01;){
   const end=Math.min(hi,z+(z===lo&&row%2?.43:.93))
   box([0x938577,0xa49982,0x84796b,0x9b9182][(row+Math.floor(z*3))%4],sign*(face-.49),.17+row*.34,(end+z)/2,.98,.326,end-z-.009)
   z=end
  }
  if(row===6||row===2)for(let j=0;j<11;j++){
   const z=lo+.18+(hi-lo-.36)*j/10
   put('orb',snow?0xe2e6e5:[0x576537,0x848543,0x485b34][j%3],sign*(face-.14),.33+row*.34,z,.21,.09+.14*Math.sin(j*7)**2,.24)
  }
 }
 box(stone,sign*28.45,2.66,7,.45,5.32,3.1)
 box(ink,sign*28.19,4.01,7,.08,2.11,2.19)
}
for(let x=-30;x<32;x+=1.32){
 if(abs(x)<7)continue
 for(let z of [13.7,21.55]){if(abs(x+18)<1.45||abs(x-25)<1.46)continue
 if(r()>.62&&z<20&&abs(x+18)>2.4)tree(x,z,0,1.1+r())}
}
for(let x=12;x<31;x+=3.8){
 pick([ivory,0xf38729,road])


}

for(let i of [-1,1])for(let x of (i<0?[8.4,16.8,23.7,31.5]:[9,14,19,24,29])){
 cyl(ink,i*x,1.67,21.39,.05,.08,3.17,6)
 line(ink,[i*x,3.18,21.39],[i*x,3.18,22.1],.092)
 put('orb',glow,i*x,3.13,22.1,.21,.21,.21)
}
for(let j=-12;j<12;j+=1.2)box(0xb98954,j,-.48,23.11,.73,.2,.3)
viaduct({box,line,cyl,put,ink,glow})
// curtain wall library under two rising, copper-lined eaves
box(stone,-24,.25,-10,14,.47,9.55)
const roof=x=>5.17+1.48*Math.pow(abs(sin((x+24)*pi/7)),.84)-.32*cos((x+24)*pi/7)
for(let i=0;i<56;i++){
 let x=-30.875+i*.25,h=roof(x)
 box(snow?0xffffff:0xd2d2c7,x,h,-10,.276,.19,8.85,0,0,Math.atan((roof(x+.125)-roof(x-.125))/.25))
 if(i<3||i>=53)continue
 box(0x38494b,x,h/2,-10,.257,h-.08,7.24)
 for(let s of both){
 let z=-10+3.65*s
 if(i%2===0)box(0xb5aaa0,x,h/2,z+s*.11,.045,h,.12)
 for(let k=0;k<4;k++){
 let y=k*1.27+.97
 if(y>h-.23)continue
 put('pane',pick([0xd19a5e,0x997451,glow,0xb0916a,0x586974]),x,y,z,.235,1.04,.065)
 box(0x624936,x,y-.29,z+s*.055,.26,.048,.046)
 box(0x8c8178,x,y+.58,z+s*.04,.26,.092,.16)
 }
 box(ivory,x,h-.15,-10+4.39*s,.26,.19,.11)
 }
}
for(let s of both)for(let i=0;i<13;i++){
 let z=-13.42+i*.565
 box(0x4a656f,-24+6.27*s,2.67,z,.12,5.4,.54)
 box(ivory,-24+6.34*s,2.67,z,.07,5.4,.056)
 for(let k=0;k<4;k++)box(steel,-24+6.34*s,1.53+k*1.17,z,.085,.08,.57)
}
for(let j=0;j<5;j++)box(stone,-24,.42-j*.079,-5.42+j*.205,5.1+j*.3,.17,.26)
box(0x726356,-24,2.23,-5.72,5,.135,1.7)
for(let x of [-26,-22])cyl(steel,x,1.2,-5.1,.068,.09,2,8)
streetscape({box,line,cyl,ink,wood,steel,ivory,night,snow})
// Separate the village seed from the other city districts.
seed=1662490178
shapes.carving=shapes.box
shapes.lattice=new T.PlaneGeometry(1,1)
village({box,put,line,cyl,surface,wood,ink,glow,night,snow,season,glass,slate})
// The gallery curves around a glazed courtyard.
function ddp(u,v){
 let a=u*2*pi,R=1+.1*sin(2*a+.4)+.06*cos(3*a),l=1-.7*v+.194*sin(2*pi*v)
 return [21+8.65*cos(a)*R*l+v,2.21+3.04*sin(pi*.82*v)+sin(2*a+.47)*(.71+v*.52),-.87+5.28*sin(a)*R*l]
}
surface('ddp',144,42,ddp,0xb3b5c1)
const panelUV=[]
for(let i=0;i<=144;i++)for(let j=0;j<=42;j++)panelUV.push(i/144,j/42)
shapes.ddp.setAttribute('uv',new T.Float32BufferAttribute(panelUV,2))
surface('skylight',96,4,(u,v)=>{let [x,y,z]=ddp(u,1);return [mix(x,22,v),mix(y,3.9,v),mix(z,-.87,v)]},0x57717b)
// Curved rim and concentric glazing bars follow the actual skylight.
for(let j=0;j<96;j++){
 const rib=(k,f)=>{
  const [x,y,z]=ddp(k/96,1)
  return [mix(x,22,f),mix(y,3.9,f)+.036,mix(z,-.87,f)]
 }
 for(const f of [0,.37,.72])line(f?steel:slate,rib(j,f),rib(j+1,f),f?.028:.084)
 if(j%4===0)line(steel,rib(j,0),rib(j,1),.047)
}
for(const v of [6/42,15/42,27/42,36/42]){
 const seam=i=>{
  const [x,y,z]=ddp(i/144,v)
  return [x+.023*cos(i*pi/72),y+.024,z+.023*sin(i*pi/72)]
 }
 for(let i=0;i<144;i++)line(0x8c929e,seam(i),seam(i+1),.037)
}
surface('gallery',144,1,(u,v)=>{let [x,y,z]=ddp(u,0);return [x,y*(1-v),z]},glass)
for(let j=0;j<96;j++){
 let a=j/96,b=(j+1)/96
 let [x,y,z]=ddp(a,0)
 line(glow,ddp(a,0),ddp(b,0),.087)
 box(steel,x,y/2,z,.072,y,.07)
 line(0x594a43,[x,y*.56,z],[ddp(b,0)[0],ddp(b,0)[1]*.56,ddp(b,0)[2]],.054)

 if(j%3!==0)box(glow,x+.07*cos(2*pi*a),y*.51,z+.07*sin(2*pi*a),.055,y*.76,.06)
}
for(let x=11;x<30;x+=.8)tree(x,-7.91,0,.9+r()*1.7)
for(let j=0;j<35;j++){
 let a=j/35*2*pi
 if(sin(a)>.85||sin(a)<-.65)continue
 let x=21+10.42*cos(a),z=-1+7.3*sin(a)
 bush(x,.31,z,.57)
 if(j%2===0)tree(x,z,0,1.63)
}

function block(x,z,w,h,d,factory=false){
 let c=pick([0x8c4d3b,0x704137,0x8a503b,0x945940,0x986448]),front=z+d/2
 if(x===-25.65)c=0xb27758
 if(x===-14.65)c=0x834732
 if(factory)c=x===21?0x793c2e:0xa35940
 put('brick',c,x,h/2,z,w,h,d)
 box(snow?0xf2f5fa:factory?slate:pick([0x64847a,0x5d726b,0x66887c]),x,h,z,w+.08,.12,d+.06)
 if(!factory){
 rooftop({box,line,x,z,h,snow,night})
 if(x===-25.65&&z>17)root.userData.catRoof=h
 if(z<17){
  if(x===-29.7||x===-10.44){
   for(let i=0;i<4;i++){
    const u=x+.16+i*.287
    cyl(0xa16146,u,h+.206,z+.723,.121,.082,.265,8)
    put('leaf',snow?ivory:i%2?0x55743c:0x577b59,u,h+.435,z+.723,.117,.149,.121)
   }
  }else if(x===-25.65){
   box(ink,x+.689,h+.565,z-.043,.756,.469,.067)
   box(night?glow:glass,x+.689,h+.565,z-.006,.681,.376,.025)
   box(wood,x+.689,h+.328,z+.098,.828,.055,.223)
  }else if(x===-21.37){
   for(let i of both)box(steel,x+.638+i*.572,h+.554,z+.67,.036,.98,.036)
   box(steel,x+.638,h+1.031,z+.67,1.157,.029,.028)
   if(!snow)for(let i=0;i<3;i++)box([ivory,0x38607e,0xb48c65][i],x+.268+i*.37,h+.803,z+.67,.315,.455,.029)
  }else{
   for(let i=0;i<4;i++)box(wood,x+.691,h+.124+i*.104,z+.708,1.32,.087,.261,.02*i)
   box(0xba4934,x+.822,h+.609,z+.69,.459,.214,.24)
  }
 }
 let tankX=x-.75,tankZ=z-.72
 box(c,x+.72,h+.48,z-.7,1.14,.96,1.26);box(stone,x+.72,h+1,z-.7,1.27,.095,1.4)
 box(ink,x+.74,h+.47,z-.046,.5,.81,.04)
 if((z>17?[-29.7,-21.37]:[-25.65,-10.44]).includes(x)){
 const enamel=x===-29.7?0x476a66:x===-10.44?0x977256:x===-21.37?0x939898:0x375e83
 for(const s of both)box(ink,tankX+s*.22,h+.112,tankZ,.087,.118,.58)
 cyl(steel,tankX,h+.158,tankZ,.39,.39,.055,16)
 cyl(enamel,tankX,h+.57,tankZ,.36,.35,.83,16)
 for(let i=0;i<4;i++)cyl(tint(enamel,1.41),tankX,h+.21+i*.25,tankZ,.371,.371,.039,16)
 cyl(0x253b48,tankX,h+1.03,tankZ,.19,.38,.108,16)
 cyl(steel,tankX,h+1.115,tankZ,.117,.117,.066,12)
 for(let s of both)box(steel,tankX+.412,h+.574,tankZ+s*.118,.028,.976,.028)
 for(let j=0;j<6;j++)box(steel,tankX+.412,h+.197+j*.148,tankZ,.034,.029,.24)
 const outlet=tankZ+.4
 box(0xa76c45,tankX,h+.32,outlet,.061,.061,.18)
 box(0xa76c45,tankX+.424,h+.32,outlet+.06,.889,.067,.064)
 box(0xb73322,tankX+.295,h+.37,outlet+.06,.158,.044,.064)
 }else if(x===-14.65||x===-29.7){
 for(let m=0;m<3;m++){
  let u=x-1.17+m*.425
  box(steel,u,h+.43,z-.75,.414,.07,1.22,0,.43)
  box(snow?ivory:0x34485b,u,h+.47,z-.75,.389,.028,1.196,0,.43)
  for(let k=-2;k<=2;k++)box(steel,u,h+.492-.202*k*sin(.43),z-.75+.202*k*cos(.43),.384,.009,.012,0,.43)
  box(ink,u,h+.356,z-1.22,.055,.62,.053)
 }
 }else{
 for(let j=0;j<3;j++){
  box(wood,x-.841,h+.169,z-1.22+j*.408,1.32,.23,.36)
  for(let k=-1;k<=1;k++)put('leaf',snow?ivory:[0x67703e,0x40542f,0xa85a24][j],x-.84+k*.39,h+.39,z-1.22+j*.408,.229,.22,.22)
 }
 }
 for(let j=0;j<(x===-10.44?0:x===-21.37?2:1);j++){
 let u=x-.97+.64*j
 box(0xb5b9ac,u,h+.271,z+.76,.52,.46,.41)
 if((x===-29.7||x===-14.65||j===1)){
  put('tyre',ink,u,h+.274,z+.982,.179,.179,.036)
  for(let k=0;k<4;k++)box(steel,u,h+.274,z+1.005,.329,.02,.016,0,0,k*pi/4)
  put('tyre',stone,u,h+.274,z+1.019,.047,.047,.031)
 }else for(let i=0;i<5;i++)put('lattice',0x566465,u,h+.135+i*.065,z+.98,.41,.029,1)
 }
 for(let s of both){
 box(c,x,h+.19,z+s*d/2,w,.29,.13);box(stone,x,h+.341,z+s*d/2,w+.12,.066,.154)
 box(c,x+s*w/2,h+.19,z,.13,.29,d);box(stone,x+s*w/2,h+.341,z,.16,.066,d)
 }
 if(r()>.43){
 cyl(steel,x+.94,h+1.64,z-.66,.018,.034,1.7,6)
 for(let j=0;j<4;j++)box(steel,x+.94,h+2.34-j*.106,z-.66,.31+j*.14,.021,.026)
 }
 }else{
 for(let s of both){
 box(snow?0xf6f9fb:0x414851,x+s*w/4,h+.43,z,w*.554,.16,d+.34,0,0,-s*.355)
 for(let i=0;i<16;i++)box(0x66737b,x+s*w/4,h+.52,z-d*.53+i*d*.07,w*.553,.036,.037,0,0,-s*.355)
 }
 for(let j=0;j<10;j++)box(c,x,h+.082*j,z,w*(1-j*.1),.104,d)
 box(0x5f5148,x,h+.917,z,.13,.11,d+.46)
 if(x===11||x===21){
  let u=x-1.69
  put('brick',0x904833,u,h+.644,z-1.16,.57,1.38,.61)
  box(stone,u,h+1.34,z-1.16,.68,.1,.71)
  cyl(ink,u,h+1.46,z-1.16,.186,.186,.21,8)
 }
 for(let s of both){
  line(0x563b2d,[x,h+.87,front+.04],[x+s*2.21,h+.035,front+.04],.101)
  for(let j=0;j<(x===16?0:3);j++){
   let u=x+1.13*s,v=z-.94+j*.94
   box(steel,u,h+.561,v,1.41,.103,.814,0,0,-s*.355)
   put('pane',snow?ivory:0x536377,u,h+.62,v,1.32,.041,.729,0,0,-s*.355)
   box(ink,u,h+.654,v,1.351,.043,.041,0,0,-s*.355)
  }
 }
 if(x!==11){
  put('tyre',ink,x,h+.332,front+.031,.295,.295,.067)
  put('tyre',x===16?glow:0xd6af77,x,h+.332,front+.08,.22,.22,.036)
  for(let j=0;j<2;j++)box(ink,x,h+.332,front+.111,.44,.032,.032,0,0,j*pi/2)
 }
 }
 for(let s of both){
 let f=z+s*(d/2+.036)
 for(let row=.82;row<h-.37;row+=1.32)for(let i=0;i<3;i++){
 let j=row+(s===1&&z>15.74&&row>1?.57:0)
 let u=x+(i-1)*w*.307,b=w*.225
 if(j<1&&i===1)continue
 if(s===1&&z>15.74&&j<1)continue
 box(0x322c28,u,j,f,b+.11,1.02,.1)
 let window=pick([0x384655,0x53606a,0x344658,0xd49150,glow,0x995e39])
 put('pane',window,u,j,f+.065*s,b,.84,.06)
 for(let du of (factory?[-.18,.18]:[0]))put('lattice',factory?ink:0xd4c4a7,u+du,j,f+.099*s,.041,.84,1)
 put('lattice',factory?ink:0xa2a7a1,u,j+.17,f+.095*s,b,.036,1)
 box(stone,u,j-.498,f+.075*s,b+.22,.068,.18)
 if(factory?false:r()<.18){
 for(let k=0;k<4;k++)box(ink,u-b/2+k*b/3,j-.255,f+.21*s,.03,.42,.032)
 box(ink,u,j-.035,f+.21*s,b+.1,.046,.062)
 }}
 for(let j=.89;j<h-.31;j+=1.32){
 for(let t of both){
 box(0x322b27,x+s*w*.5,j,z+t*.75,.13,.95,.94)
 box(pick([glass,glow,0x5c6060]),x+s*(w/2+.07),j,z+t*.75,.06,.77,.81)
 box(ivory,x+s*(w/2+.11),j,z+t*.75,.035,.76,.042)
 }}
 box(0x493832,x,.71,f,.71,1.41,.14);box(glow,x+.21,.91,f+.08*s,.18,.59,.054)
 box(steel,x+w*.46,h/2,f+.032*s,.048,h,.051)
 }
 // Service entrances sit on the back wall, inside the footprint of the sidewalk.
 const rear=z-d/2, bay=z>18, right=x===16||x===-25.65||x===-14.65
 const paint=right?0x416961:factory?0x405166:0x875036
 box(paint,x,.742,rear-.122,.647,1.351,.05)
 box(glass,x,.99,rear-.153,.434,.434,.025)
 box(steel,x-.219,.661,rear-.186,.033,.211,.054)
 box(ink,x,1.49,rear-.247,1.024,.051,.485,0,-.09)
 box(night?glow:ivory,x,1.445,rear-.36,.514,.034,.083)
 for(const s of both)line(steel,[x+.42*s,1.251,rear-.026],[x+.42*s,1.49,rear-.446],.033)
 for(let i=0;i<3;i++)box(steel,x+w*.46,.51+i*(h-.89)/2,rear-.083,.111,.048,.061)
 if(factory){
  for(const s of both)line(wood,[x,h+.83,rear-.025],[x+s*w*.47,h+.033,rear-.025],.073)
  for(let j=0;j<4;j++)box(ink,x,h+.14+j*.109,rear-.045,.86-.127*j,.061,.046)
  for(let j=0;j<7;j++)box(steel,x,2.98+j*.065,rear-.058,1.036,.028,.051)
 }else{
  const a=x-w*.308
  box(ink,a,1.562,rear-.161,.914,.099,.31)
  for(let j=-1;j<=1;j++){
   box(0xa4603c,a+j*.234,1.71,rear-.195,.189,.198,.209)
   put('orb',snow?ivory:season==='winter'?0x856643:0x637332,a+j*.234,1.843,rear-.2,.105,.122,.119)
  }
 }
 if(right){
  for(let j=0;j<2;j++){
   const u=x+(x===16?-1:1)*(.602+j*.356)
   box(j?0x657867:0x496686,u,.287,rear-.214,.313,.443,.331)
   box(j?0x8fab75:0x709aa9,u,.521,rear-.214,.345,.056,.362)
   box(ivory,u,.363,rear-.384,.179,.093,.014)
   box(ink,u,.464,rear-.397,.176,.031,.031)
   for(let s of both)put('tyre',ink,u+s*.096,.096,rear-.364,.05,.05,.059)
  }
 }else{
  box(0x7f5f46,x-.69,.035,rear-.24,.529,.07,.38)
  for(let j=0;j<(bay?1:2);j++){
   const u=x-.69+j*.06
   box(j?0xd2a577:0xb57e46,u,.202+j*.268,rear-.24,.48-j*.09,.264,.352)
   box(0xecd0a1,u,.207+j*.268,rear-.42,.067,.261,.012)
   box(ivory,u+.11,.233+j*.268,rear-.426,.117,.086,.012)
   box(0xe7c593,u,.339+j*.268,rear-.24,.069,.012,.349)
  }
 }
 if(z<15.74&&r()<.48){
 box(pick([0x28524a,0xba6b36,0x8b3932]),x,1.54,front+.31,w*.89,.095,.64,0,.29)
 box(wood,x,1.869,front+.05,w*.72,.18,.09)

 }
 for(let i=0;i<4;i++)bush(x-w*.42,.17,front+.24+i*.069,.16)
}
for(let [j,z] of [15.7,20.08].entries())for(let [i,x] of [-29.7,-25.65,-21.37,-14.65,-10.44].entries()){
 let base=j?0:[.42,.96,1.42,.78,.29][i],turn=j?0:[.063,-.078,-.106,.081,-.07][i]
 const before=new Map([...batches].map(([k,l])=>[k,l.length]))
 block(x,z,(j?3.45:3.3)+r()*.38,1.49+(j?.62:0)+1.32*([3,2,3,2,2,1,2,1,2,1][j*5+i]),3.22)
 if(!j){
 let tr=new T.Matrix4().makeTranslation(x,base,z).multiply(new T.Matrix4().makeRotationY(turn)).multiply(new T.Matrix4().makeTranslation(-x,0,-z))
 for(let [k,l] of batches)for(let n=before.get(k)||0;n<l.length;n++)l[n][0].premultiply(tr)
 box(0x887a6c,x,base*.5,z,4.07,base,3.93)
 for(let k=0;k<6;k++)box(stone,x,base*(1-k/6),z+1.94+k*.113,1.18,.13,.15)
 }
}
for(let x of [11,16,21,28.8])block(x,15.77,4.42,3.68,3.65,true)
const poles=[-31.62,-27.68,-23.51,-19.25,-16.62,-12.58,-8.53]
for(let [i,x] of poles.entries()){
 cyl(0x636763,x,2.51,22.34,.041,.093,5.02,8)
 box(ink,x,4.75,22.34,.092,.09,.78)
 if(i>0)for(let s of both)for(let j=0;j<8;j++){
 let p=t=>[mix(x,poles[i-1],t),4.77-.35*sin(pi*t),22.34+.29*s]
 line(ink,p(j/8),p((j+1)/8),.023)
 }
}

for(let s of [-1,1])for(let x=8;x<32;x+=1.65){
 if(abs(x-15)>2.45)tree(x*s,9.48,0,1.7+r()*1.35)
 tree(x*s,22.39,0,.88+r()*.64)
 if(abs(x-18.42)<1.16||s>0&&abs(x-25)<1.57)continue
 if(s>0&&(abs(x-11.3)<.01||abs(x-16.25)<.01))continue
 const post=s*x
 cyl(ink,post,1.07,13.47,.046,.059,2.14,6);put('orb',glow,post,2.21,13.47,.17,.23,.17)
}
const walkers=[],candidates=[]
const seedBeforeCrowd=seed
for(let pass=0;pass<3;pass++){
for(let j=0;j<235;j++){
 let z=r()*21+1,x=river(z)+(r()<.5?-4:4)
 if(j<95){x=9+r()*21;z=6.2+r()*4.2}

 if(j>=195){x=-29+r()*18;z=22+r()*.75}
 if(j<95){
  if(x<10.25||x>26.18||z<6.5||z>8.42||[13,17.64,23.7].some(k=>abs(x-k)<.58))continue
 }else if(j<195){
  if(abs(z-12)<1.9||[5.33,7,12.76,17,20.5].some(k=>abs(z-k)<1.1))continue
  x=river(z)+Math.sign(x-river(z))*4.34
 }else if(abs(x+18)<1.39||poles.some(k=>abs(k-x)<.38))continue

 let scale=.64+r()*.25,y=j<95?.041:j>=195?.036:.066
 candidates.push({x,y,z,scale,c:pick([slate,0xb73720,ivory,0xe89831,0x41617a])})
}
}
seed=seedBeforeCrowd
for(let [i,x] of [9.63,10.13,12.28,14.86,16.71,17.32,19.65,20.38,22.19,28.06,29.79,30.05].entries()){
 candidates.push({x,y:.181,z:18.128+i%3*.057,scale:.75+i%4*.031,c:[0x60312c,ivory,0xcb761f,slate][i%4]})
}
// Open boarding bays, matching wire and cabin geometry on both spans.
const [,head,mastZ]=support
for(let k of both){
 line(ink,wire(upperDock,k),wire(lowerDock,k),.036)
 for(let j=-3;j<=3;j++){
  const x=7.6+j*.119,[,y,z]=wire(x,k)
  box(steel,x,y+.063,z,.13,.084,.122,0,0,-Math.atan(cableGrade))
 }
 const z=mastZ+k*1.42,base=height(7.6,z)-.33
 cyl(steel,7.6,(base+head)/2,z,.073,.124,head-base,8)
 line(steel,[7.6,head-.76,z],[7.6,head+.12,mastZ+k*1.06],.058)

}
box(steel,16.8,5.04,terminalZ,.53,.12,2.89)
for(let s of both)box(steel,16.81,2.55,terminalZ+s*1.41,.116,5.02,.123)
box(slate,7.6,head+.178,mastZ,.24,.177,3.19)
for(let s of both){
 const z=mastZ+s*1.42,y=height(7.6,z)
 box(stone,7.6,y-.06,z,.46,.53,.51)
 box(steel,7.6,y+.227,z,.36,.08,.39)
 line(steel,[7.6,head-.65,z],[7.6,head+.14,mastZ+s*.91],.067)
}
box(ivory,19,1.04,terminalZ,3.6,2.08,3.3)
box(slate,19,2.12,terminalZ,3.72,.14,3.5)
box(ink,20.52,3.03,terminalZ,.55,1.83,3.3)
for(let s of both){
 for(let i=0;i<9;i++)box(0xfabd32,17.67+i*.286,2.199,terminalZ+s*1.18,.217,.015,.07)
 box(ink,18.87,3.694,terminalZ+s*1.683,1.31,.36,.065)
 for(let i=0;i<3;i++)box(ivory,18.53+i*.238,3.692,terminalZ+s*1.723,.167,.095,.021)
 for(let j of both)box(0xffb359,19.247,3.69+j*.051,terminalZ+s*1.724,.184,.041,.021,0,0,-j*.602)
}
box(slate,19,5.16,terminalZ,4,.33,3.7)
for(let side of both){
 box(steel,19,4.45,terminalZ+side*1.67,3.53,1.04,.12)
 for(let j=0;j<6;j++)put('pane',glass,17.53+j*.57,4.41,terminalZ+side*1.77,.49,.84,.09)
 box(glow,18.98,4.924,terminalZ+side*1.79,3.55,.043,.06)
 box(steel,17.29,3.56,terminalZ+side*1.47,.13,2.84,.12)
}
box(ink,20.52,4.44,terminalZ,.55,1.16,3.3)

for(let j=0;j<100;j++){
 let a=j/100*pi*2,d=4.18+r()*.7,x=X+d*cos(a),z=Z+d*sin(a)
 if(nearest(x,z)[0]>1.15&&x>-6.6)bush(x,height(x,z),z,.37+r()*.32)
}
// river terraces, willow embankments, riffles
for(let s of both)for(let j=0;j<92;j++){
 let z=j*.25
 for(let k=0;k<3;k++){
 let w=s*(3.37+k*.29)
 line(k===1?0xa49683:stone,[river(z)+w,.148+k*.078,z],[river(z+.25)+w,.148+k*.078,z+.25],.28)
 }
 if(j>=90)continue
 let x=river(z)+s*(5.16+r()*.83)
 if(j%3===0){const size=1.15+r()*1.33;if(abs(z-12)>2.15)tree(x,z,0,size)}
 if(abs(z-12)>1.85)bush(x,.27,z,.19+r()*.56)
 if(j%6===0&&abs(z-12)>1.85)bush(river(z)+3*s,level(z)+.17,z,.14+r()*.47)
 if(j%11===0){
 if(abs(z-12)<1.86||abs(z-17)<.86||[5.33,12.76,20.5].some(k=>abs(z-k)<.86))continue
 let u=river(z)+4.83*s
 cyl(ink,u,.85,z,.032,.052,1.58,7);put('orb',glow,u,1.68,z,.12,.13,.12)
 }
}
for(let n=0;n<3*29*3;n++)r()
// Mojeongyo-inspired stream crossing. The deck follows the walkers' arch.
{
 const mid=river(17),grade=u=>.53+1.19*cos(pi*u/9.4)
 for(let j=0;j<44;j++){
  const w=9.4/44,u=(j-21.5)*w,x=mid+u,y=grade(u)
  const angle=Math.atan2(grade(u+w/2)-grade(u-w/2),w)
  const depth=y-.09-(.09+1.1*Math.sqrt(Math.max(0,1-(u/3.36)**2)))
  box(0x998d7e,x,y-.09-depth/2,17,w+.002,depth,1.13)
  for(const sign of both){
   const du=sign*w/4
   box(0xcabea9,x+du,grade(u+du)-.072,17,.5*w/cos(angle)+.004,.134,1.23,0,0,angle)
  }
  for(const s of both){
   box(0xb3a48c,x,y+.08,17+s*.544,w/cos(angle)+.005,.17,.125,0,0,angle)
   box(ivory,x,y+.432,17+s*.544,w/cos(angle)+.005,.083,.123,0,0,angle)
   if(j%2===0)box(stone,x,y+.27,17+s*.544,.067,.27,.077)
  }
 }
 for(let s of both){
  for(let j=-5;j<=5;j++){
   const u=j*.929,x=mid+u,y=grade(u)
   box(0xdacbb6,x,y+.24,17+s*.544,.131,.557,.145)
   box(ivory,x,y+.53,17+s*.544,.164,.062,.17)
  }
  for(let j=-14;j<=14;j++){
   const a=j*.101,x=mid+3.36*sin(a),y=.11+1.155*cos(a)
   const angle=Math.atan2(-1.155*sin(a),3.36*cos(a))
   const w=.101*Math.hypot(3.36*cos(a),1.155*sin(a))
   box(j===0?ivory:j%2?0xc1b39e:0xb5a790,x,y,17+s*.575,w-.007,.282,.104,0,0,angle)
  }
  box(0xc4ac79,mid,1.682,17+s*.634,1.88,.39,.066)
  box(0x173931,mid,1.682,17+s*.67,1.826,.344,.018)
 }
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=768;c.height=144
  const ctx=c.getContext('2d')
  ctx.fillStyle='#163e37';ctx.fillRect(0,0,768,144)
  ctx.fillStyle='#fff1d1';ctx.font='bold 94px sans-serif';ctx.textAlign='center'
  ctx.fillText('청계천 · 모전교',384,106,724)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map})
  for(const s of both){
   const plate=new T.Mesh(new T.PlaneGeometry(1.81,.332),material)
   plate.position.set(mid,1.682,17+s*.684);plate.rotation.y=s<0?pi:0
   root.add(plate)
  }
 }
}
// planting beds, stream rocks and alley details
for(let i=0;i<860;i++){
 let x=r()*64-32,z=r()*44-22
 if(x>14.4&&x<30&&z<-11.5&&z>-20.8)continue
 if(abs(x)>30.6&&z<3||abs(x)>31.2&&z<10||x<-17&&z<-14.7||x>12&&z<-9.5||x<-11&&z>4&&z<6.37||x>10&&z>7.7&&z<9.16||x<-11&&z<-4.29&&z>-5.2){
 let y=height(x,z)
 if(r()<.6)tree(x,z,y,1.2+r()*1.76)
 else bush(x,y+.27,z,.31+r()*.68)
 }
}
for(let i=0;i<160;i++){
 let x=-32+64*r(),z=5+r()*4
 if(x>0||z<5.89||abs(x)<10||abs(x)>26||abs(abs(x)-15)<2.36&&z>8.19)continue
 put('rock',0x777263,x,.1,z,.49,.34,.58)
 bush(x,.53,z,.43+r()*.73)
}
for(let j=0;j<400;j++){
 let x=-15+r()*32,z=-15+18*r(),y=height(x,z)
 if(y>.2&&y<9.07&&nearest(x,z)[0]>.99)bush(x,y+.25,z,.26+.52*r())
}
// DDP plaza joints, bollards and stair plaza
for(let i=0;i<20;i++)box(0x928d82,10+i*1.1,.044,2.6,.026,.012,14.4)
for(let i=0;i<14;i++)box(0x928d82,20.6,.044,-4.3+i*1.05,21.5,.012,.024)
for(let i=0;i<6;i++){
 box(0xafa292,20,.06+i*.073,6.01-.37*i,9-i*.2,.11,.43)
 box(ivory,20,.12+i*.073,6.14-.37*i,9-i*.2,.026,.04)
}
for(let i of both){
 // Mount the curb flush at zebra crossings, the rear doors and the alley.
 for(let j=0;j<32;j+=3){
  const x=i*(8+j*.76)
  if(abs(abs(x)-18.42)<1.67||i>0&&(abs(x-25)<2.34||abs(x-11)<1.56))continue
  box(0xa49380,x,.118,13.61,1.77,.079,.189)
 }
}
plant(box,line,glow)
fitout(box,line,glow)
// Server hall framing and copper risers
for(let s of both){
 for(let i=0;i<4;i++){
 let x=s*(14.63+i*.21)
 box(0x573a2a,x,-2.48,23.35,.195,3.91,.19)
 cyl(0xc18050,x,-2.48,23.57,.078,.078,3.93,9)
 box(0xc18050,x+s*.95,-.54+.087*i,23.32,1.93,.083,.12)
 }
 box(0xe5d5bc,s*14.1,-2.53,23.45,.17,3.94,.34)
}
for(let y of [-.57,-4.53])box(0x423b35,0,y,23.57,31,.15,.41)
for(let i=0;i<26;i++)box(glow,-12.6+i,-.83,23.64,.41,.055,.09)
// Station and rail furniture
for(let i of both){
 let f=i*28.04
 for(let j=0;j<=12;j++){
 let a=j/12*pi
 box(stone,f,3.68+1.16*sin(a),7+1.16*cos(a),.21,.34,.29,0,-a)
 }
 for(let k of both)box(stone,f,3.34,7+k*1.16,.24,1.06,.26)
 for(let j=0;j<93;j++){
 let a=j/93*pi*2,x=i*(29.4+2.14*sin(a)),z=7+2.72*cos(a),y=.36+r()*1.66
 if(i<0&&z<5.82||z>5.4&&z<8.6&&abs(x)<29)continue
 put('rock',pick([0x645c51,0x807567,0x504e48]),x,y,z,.75,2.34,.95,a)
 tree(x,z,y+1.72,r()+1.05)
 }
}
for(let s of both){
 box(0x585349,19,3.05,terminalZ+s*1.67,3.53,1.83,.17)
 for(let i=0;i<6;i++)box(glass,17.53+i*.57,3.02,terminalZ+s*1.78,.49,1.14,.09)
}


// Scatter ground cover along the edges of the plazas.
for(let i=0;i<80;i++){
 let sign=i%2===0?1:-1,z=-14+r()*8,x=-24+sign*(6.86+r()*.65)
 bush(x,.4,z,.28+r()*.36)
 if(i%6===0)tree(x,z,0,1.6+r()*1.36)
}
for(let i=0;i<52;i++){
 let z=14.15+r()*8,x=(i%2?1:-1)*(6.95+r()*1.16)
 bush(x,.3,z,.24+r()*.37)
 if(i%5===0)tree(x,z,0,1.5+r()*.86)
}
for(let j=0;j<100;j++){
 let a=j*2*pi/100,x=X+4.36*cos(a),z=Z+4.36*sin(a)
 if(nearest(x,z)[0]<1.08||x<-6.37)continue
 put('rock',pick([0x797569,0x877768,0x616252]),x,8.49,z,.63,1.02+r()*.64,.76,a)
 if(j%3===0)tree(x, z,9.51,.85+r())
}
{
 for(let j=0;j<46;j++){
 const x=9.52+j*.51
 if(Math.abs(x-25.1)<1.28)continue
 box(0xc4b39a,x,.141,21.188,.502,.111,.112)
 }
 for(let i=0;i<22;i++){
 let x=-30+i*1.04,z=5.06
 if(x> -13||abs(x+20.15)<.95||abs(x+26.55)<.95)continue
 box(0xb2a18d,x,.141,z,.99,.24,.46)
 bush(x,.49,z,.47)
 }
}
// Taller street trees rooted in the gaps between shop lots.
for(const [x,z,h] of [[8.32,17.56,3.15],[13.49,17.48,2.52],[18.51,17.39,2.38],[23.52,17.69,3.33],[26.66,17.57,2.87],[-8.21,21.44,3.55],[-31.84,21.24,3.17]]){
 let c=colors[Math.floor(Math.abs(x*13))%colors.length]
 cyl(wood,x,.86,z,.052,.086,1.72,6)
 for(let j=0;j<8;j++){
  const a=j*2.4,d=.59-j*.051,u=x+cos(a)*d,v=z+sin(a)*d,y=h*(.598+j*.054)
  line(wood,[x,1.26,z],[u,y,v],.055)
  if(season==='winter')line(wood,[u,y,v],[u+.21*cos(a),y+.27,v+.21*sin(a)],.025)
  else put('leaf',snow?ivory:tint(c,.74+.08*j),u,y,v,h*.161,.398,h*.147,a)
 }
}
// Amber service bay glazing, cable trays and inspection staff.
for(let i of [-12.13,.22,10.73]){
 const z=23.67
 for(let d of [-.065,.065])box(ink,i+d,-4.146,z,.066,.371,.086)
 box(ivory,i,-3.826,z,.23,.321,.14)
 put('orb',wood,i,-3.58,z,.099,.122,.104)
 cyl(0xffb359,i,-3.489,z,.104,.12,.062,8)
}
for(let x of [-11.54,-.18,10.29]){
 box(0x73513b,x,-2.61,23.526,.076,3.4,.143)
 box(glow,x,-2.61,23.62,.023,3.31,.023)
}
for(let y of [-.93,-1.048])box(0xce8242,-.65,y,23.624,24.09,.078,.064)
groves({put,line,height,season,snow,blocked,trailAt,nearest,tint,colors,trackZ,wire})
// Ground contact, soft lamps and small shop lettering.
districts({box,put,cyl,line,tree,bush,height,river,slate,stone,wood,steel,ink,ivory,glass,glow,road,snow,night,shapes})
shapes.tyre=new T.CylinderGeometry(1,1,1,12).rotateX(pi/2)
shapes.awning=shapes.box
const shopLights=shops({root,box,put,cyl,line,night})
plaza({season,snow,night,box,cyl,put,line,ink,ivory,glow,steel})
let lampMaterial,followShadows
const waterClock={value:0}
if(typeof document!=='undefined'){
 let shadows=[],bulbs=[],contacts=new Set()
 for(let [key,list] of batches)for(let [matrix,color] of list){
 let e=matrix.elements,x=e[12],y=e[13],z=e[14]
 if(key==='orb'&&[glow,0xff4522].includes(color))bulbs.push(x,y,z)
 if(key==='pane'&&y<4.2&&z>17.55&&e[0]>.48&&e[5]>.66&&(x>8||z>21.65))bulbs.push(x,y,z+.09)
 if(key==='pane'&&z< -6&&z> -6.46&&x< -16&&y<4.9&&Math.floor(x*4)%6===0)bulbs.push(x,y,z+.19)
 if(key==='box'&&color===glow&&x>11&&z>0&&z<5&&y<2&&e[5]>.63)bulbs.push(x,y,z+.11)
 if((key==='leaf'||key==='pine')&&y<2.1&&abs(x)<31&&abs(z)<22&&height(x,z)<.1){
  const tile=Math.round(x*1.3)*1000+Math.round(z*1.3)
  if(!contacts.has(tile))shadows.push([x,.089,z,2.18,1.8])
  contacts.add(tile)
 }
 }
 for(let x of [-29.7,-25.65,-21.37,-14.65,-10.44])for(let z of [15.7,20.08])shadows.push([x,.076,z,6.6,5.26])
 for(let x of [11,16,21,28.8])shadows.push([x,.076,15.77,7.96,5.94])

 for(let x of piers)shadows.push([x,.138,trackZ(x),1.76,1.6])
 shadows.push([-24,.05,-10,16,13],[21,.068,-1,19.72,13])
 const movingPads=shadows.length
 for(let i=0;i<4;i++)shadows.push([0,0,0,1,1])
 let plane=new T.PlaneGeometry(1,1).rotateX(-pi/2)
 let ao=new T.InstancedMesh(plane,new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){vec2 q=abs(2.*v-1.);float f=mix(max(q.x,q.y),length(q),.44);gl_FragColor=vec4(.09,.047,.075,.41*(1.-smoothstep(.21,1.,f)));}'
 }),shadows.length)
 shadows.forEach(([x,y,z,w,d],i)=>ao.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,y,z)))
 ao.name="streetShadows";root.add(ao)
 ao.frustumCulled=false
 const pad=new T.Matrix4(),stretch=new T.Vector3()
 let cars
 followShadows=()=>{
  cars??=root.children.filter(o=>['sedan','taxi','bus'].includes(o.name))
  cars.forEach((m,i)=>{
   const bus=m.name==='bus'
   pad.makeRotationY(m.rotation.y).scale(stretch.set(bus?Math.max(0,Math.min(2.61,2*(32.77-Math.abs(m.position.x)))):m.visible?Math.max(0,Math.min(1.97,2*(m.position.x-7.72),2*(32.76-m.position.x))):0,1,bus?1.16:.94))
   pad.setPosition(m.position.x,.205+(bus?bridgeRise(m.position.x):0),m.position.z)
   ao.setMatrixAt(movingPads+i,pad)
  })
  ao.instanceMatrix.clearUpdateRanges();ao.instanceMatrix.addUpdateRange(movingPads*16,64)
  ao.instanceMatrix.needsUpdate=true
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(bulbs,3))
 lampMaterial=new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{size:{value:32},power:{value:night?.94:.27}},
 vertexShader:'uniform float size; varying float gain; void main(){bool localLamp=position.x< -10.&&position.z> -5.&&position.z<5.6;bool stringBulb=localLamp&&position.x< -22.&&position.z>.79&&position.z<2.7&&position.y>1.91&&position.y<2.14;gain=stringBulb?.17:(localLamp?.39:1.);vec4 v=modelViewMatrix*vec4(position,1.);v.z+=.14;gl_Position=projectionMatrix*v;gl_PointSize=stringBulb?min(size*.24,17.):(localLamp?min(size*.48,44.):size);}',
 fragmentShader:'uniform float power;varying float gain;void main(){float d=length(gl_PointCoord-.5);float l=exp(-12.*d)+.27*exp(-27.*d*d);gl_FragColor=vec4(1.,.48,.14,l*power*gain);}'
 })
 root.add(new T.Points(g,lampMaterial))
}
// Resolve walkable space after furniture and vegetation have been placed.
const streetCells=new Map(),extent=new T.Box3()
for(const [key,items] of batches){
 const geom=shapes[key]
 if(!geom.boundingBox)geom.computeBoundingBox()
 for(const [mat] of items){
  extent.copy(geom.boundingBox).applyMatrix4(mat)
  if(extent.min.y>.86||extent.max.y<.08||extent.max.z<.8)continue
  const area=extent.clone().expandByScalar(.105)
  for(let x=Math.floor(area.min.x);x<=area.max.x;x++)
  for(let z=Math.floor(area.min.z);z<=area.max.z;z++){
   const k=x*100+z
   if(!streetCells.has(k))streetCells.set(k,[])
   streetCells.get(k).push(area)
  }
 }
}
const lanes=sidewalks(streetCells)
for(const {x,y,z,scale,c} of candidates){
 if(lanes.some(l=>x>=l.a-.36&&x<=l.b+.36&&abs(z-l.z)<.36))continue
 if(walkers.length>=95)break
 if(z>21.8&&Math.abs(x-10.75)<.776)continue
 if(z>21.8&&(Math.abs(x+14.65)<.78||Math.abs(x+26.15)<.966))continue
 if(x< -8&&z>21.8&&(z>22.481||[-29.7,-25.65,-21.37,-14.65,-10.44].some(u=>abs(u-x)<.376)))continue
 const cell=streetCells.get(Math.floor(x)*100+Math.floor(z))
 if(cell?.some(b=>x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z&&b.max.y>y+.14&&b.min.y<y+.81))continue
 if(walkers.some(p=>Math.hypot(x-p.x,z-p.z)<.31))continue
 walkers.push({x,y,z,scale,c})
}
streetCells.clear()
const wind=precipitationState()
let scatter=atmosphere(root,batches,night,snow,dusk)
litter(root,season,batches,wind,dusk)
// Bake the small, static cylinder families into one indexed mesh.
// Retain large instanced groups for spatial culling and all luminous parts.
function bake(key,accept){
 const pos=[],norm=[],rgb=[],index=[],v=new V(),normal=new T.Matrix3(),color=new T.Color()
 for(const [name,items] of batches){
  if(!accept(name,items.length)||items.some(([,c])=>[glow,0xff4522,0x9fff74,0xffb359].includes(c)))continue
  const g=shapes[name],a=g.attributes
  for(const [mat,c] of items){
   const start=pos.length/3
   normal.getNormalMatrix(mat);color.set(c)
   for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(mat).toArray(pos,pos.length)
    v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(norm,norm.length)
    color.toArray(rgb,rgb.length)
   }
   for(const i of g.index.array)index.push(start+i)
  }
  batches.delete(name)
 }
 if(!index.length)return
 const g=shapes[key]=new T.BufferGeometry()
 for(const [attr,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(attr,new T.Float32BufferAttribute(data,3))
 g.setIndex(index);put(key,0xffffff,0,0,0,1,1,1)
}
bake('metalwork',(k,n)=>/^c[0-9]/.test(k)&&n<24)
bake('tileRoofs',k=>k.startsWith('tile'))
let details=[]
for(let [k,arr] of batches){
 let mesh=new T.InstancedMesh(shapes[k],material(k,shapes[k],dusk),arr.length)
 let lights=new T.InstancedMesh(shapes[k],new T.MeshBasicMaterial({side:T.DoubleSide}),arr.length)
 let i=0,j=0
 for(let [matrix,c] of arr){
 let lit=k!=='pane'&&k!=='towerGlass'&&[glow,0x9fff74,0xff4522,0xffb359].includes(c),ob=lit?lights:mesh,idx=lit?j++:i++
 ob.setMatrixAt(idx,matrix);ob.setColorAt(idx,new T.Color(c))
 }
 mesh.name=k;mesh.count=i;lights.count=j
 if(k==='rock'&&i){
  const low=new T.IcosahedronGeometry(1.04,0)
  details.push({mesh,high:mesh.geometry,mid:low,low})
 }
 if((k==="leaf"||k==="pine")&&i){let high=mesh.geometry,low=crown(k==="pine",true),mid=crown(k==="pine",2);details.push({mesh,high,low,mid})} if(i){root.add(mesh);mesh.receiveShadow=true;mesh.castShadow=true}
 if(k==='water'){
  mesh.castShadow=false
  waterMaterial(mesh.material,waterClock,dusk)
 }
 if(['box','winding','water','pane'].includes(k))bind(mesh.material,k,wind)
 if(j){if(k==='orb')lights.name='beacons';root.add(lights)}
}
let movers=[]
function car(length,c,stripe){
 if(length<4){
  const model=miniature(shapes.box,length,c,stripe,night)
  root.add(model)
  return model
 }
 let parts=[]
 function part(color,x,y,z,w,h,d){
 parts.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),color])
 }
 part(c,0,.54,0,length,1,1.07);part(stripe,0,.27,0,length+.02,.18,1.12)
 for(let x=-length/2+.35;x<length/2-.23;x+=.61)part(night||length>4?glow:ink,x,.74,0,.49,.43,1.09)
 part(ink,0,.76,0,length+.055,.41,.93)
 part(steel,0,1.065,0,length*.81,.09,.79)
 for(let side of both){
  part(ink,side*length*.317,.041,0,.47,.18,.92)
  part(glow,side*length*.504,.33,.26,.039,.135,.21)
  if(length>2)part(0x9fa7a9,side*length*.24,.595,0,.043,.77,1.125)
 }
 const group=new T.InstancedMesh(shapes.box,new T.MeshStandardMaterial(),parts.length)
 parts.forEach(([mat,col],i)=>{group.setMatrixAt(i,mat);group.setColorAt(i,new T.Color(col))})
 root.add(group);return group
}
let trainLead=0
movers.push(t=>{trainLead=trainDistance(t)})
for(let i=0;i<3;i++){
 let m=car(4.3,ivory,0x217957)
 m.name='train'
 // Clip each cuboid at the tunnel mouths, keeping window spacing constant.
 const original=m.instanceMatrix.array.slice()
 m.computeBoundingSphere()
 let cropped=false
 movers.push(t=>{
  const [x,z,yaw]=carriage(trainLead+i*4.49)
  m.visible=abs(x)<30.27
  m.position.set(x,3.25,z);m.rotation.y=yaw
  if(!m.visible)return
  if(abs(x)>25.9){
   const buf=m.instanceMatrix.array
   for(let k=0;k<buf.length;k+=16){
    const center=x+original[k+12],half=original[k]*.5
    const left=clamp(center-half,-28.135,28.135),right=clamp(center+half,-28.135,28.135)
    buf[k]=max(.00001,right-left);buf[k+12]=(left+right)*.5-x
   }
   cropped=true;m.instanceMatrix.needsUpdate=true
  }else if(cropped){
   m.instanceMatrix.array.set(original);m.instanceMatrix.needsUpdate=true;cropped=false
  }
 })
}
for(let i of both){
 const m=car(1.55,0xd73526,ivory)
 m.name='cabin';m.scale.set(.56,.7,.7)
 movers.push(t=>{
  const [x,y,z]=cabinAt(t,i)
  const yaw=-Math.atan((terminalZ+10)/19)
  const roll=cabinSwing(t,i)
  m.rotation.set(0,yaw,roll,'YXZ')
  m.position.set(x+1.219*sin(roll)*cos(yaw),y-1.219*cos(roll),z-1.219*sin(roll)*sin(yaw))
 })
 const bus=car(3,0x2775ba,0xf7f3cf)
 bus.name='bus';bus.userData.localService=i>0;bus.scale.set(.625,.69,.605)
 movers.push(t=>{
  if(i<0)outbound(t,bus)
  else inbound(t,bus)
  bus.userData.openDoor(i<0?0:Math.max(buses[0].door(t+7),buses[1].door(t+17)))
  bus.userData.trimEdge()
 })
}
const shuttle=car(2.25,0x76a336,ivory)
shuttle.name='shuttle';shuttle.scale.set(.40,.44,.413)
movers.push(t=>{
 const u=t+12
 uphill(u,shuttle)
  shuttle.userData.trimEdge()
 const dt=((u-uphill.lastArrival)%uphill.period+uphill.period)%uphill.period
 shuttle.userData.openDoor(Math.max(uphill.door(u),Math.min(1,dt/.31,Math.max(0,(uphill.dwell-dt)/.31))))
})
traffic(root,shapes.box,movers,night)
const cull=partition(root)
let detailBand=-1
const localBus=root.children.find(m=>m.userData.localService)
const animateBuildings=activities(root,shapes.box,season,snow,wind)
const life=streetLife(root,shapes.box,snow)
const pedestrians=crowd(root,lanes,walkers,shapes.box,wind)
const hikers=visitors(root,shapes.box),foam=drift(root,shapes.orb,wind.air)
movers.push(pedestrians.update)
const weatherLife=pavement(root,shapes.box,wind,snow,pedestrians.people)
return {dusk,wind,root,details,height,walkers,moving:pedestrians.people,light:value=>{
 dusk.value=value
 if(lampMaterial)lampMaterial.uniforms.power.value=.09+value*1.16
},update:(t,zoom=4,camera=null,full=false,scale=1,hour=12,paused=false)=>{
 shopLights(hour,dusk.value)
 life(t,hour,wind.air.value.z)
 if(typeof innerWidth!=="undefined"){
  const density=Math.min(devicePixelRatio,1.65)
  // Preserve CSS-space crown and halo diameters as the buffer scales.
  scatter(Math.min(innerWidth/86,innerHeight/(innerHeight<650?63:57))*zoom*density*scale)
  if(lampMaterial)lampMaterial.uniforms.size.value=min(138,zoom*innerWidth*.026*density)*scale
 }
 const coarse=zoom<1.55&&!full
 hikers(t,coarse);foam(t,coarse)
 waterClock.value=t
 for(const move of movers)move(t)
 localBus.userData.specialRun(Math.floor(hour*60+1e-6)%60===42)
 animateBuildings(t,hour,wind.air.value.z>.1||snow,zoom,paused,pedestrians.people,localBus,full?null:camera)
 weatherLife(t,hour,zoom)
 followShadows?.()
 const band=zoom<1.55?0:zoom<3.2?1:2
 if(band!==detailBand){
  for(const d of details)d.mesh.geometry=band===0?d.low:band===1?d.mid:d.high
  detailBand=band
 }
 cull(camera,zoom,full)
}}
}
