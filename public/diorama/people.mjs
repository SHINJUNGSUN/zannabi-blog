import {crossing,avenue} from './transit.mjs'
import * as T from './three.mjs'
import {river} from './water.mjs'
const {PI,sin,cos,min,max,abs}=Math
const ease=t=>t*t*(3-2*t)
const coats=[0x315276,0xffe5c2,0x99342b,0xe7953d,0x3b5343,0x483a49,0xbb694e]
const center=river(17)
const arch=x=>.53+1.19*cos((x-center)*PI/9.4)
// Keep exclusive intervals for moving people. Test the entire lane at build
// time so no pedestrian needs collision queries during a frame.
export function sidewalks(cells){
 const lanes=[]
 function lane(a,b,z,y){
  let first=null
  for(let j=0;j<=Math.ceil((b-a)*25);j++){
   let x=a+j*.04
   const cell=cells.get(Math.floor(x)*100+Math.floor(z))
   const blocked=x>=b||cell?.some(o=>x>=o.min.x-.04&&x<=o.max.x+.04&&z>=o.min.z-.04&&z<=o.max.z+.04&&o.max.y>y+.15&&o.min.y<y+.79)
   if(!blocked&&first===null)first=x
   if(blocked&&first!==null){
    const len=x-first-.12
    if(len>1.45){
     const n=Math.ceil(len/5.4)
     for(let k=0;k<n;k++)lanes.push({a:first+k*len/n+.04,b:first+(k+1)*len/n-.36,y,z})
    }
    first=null
   }
  }
 }
 for(let z of [7.35,7.95,8.49])lane(10,26.3,z,.04)
 lane(8.72,23.06,18.55,.18);lane(26.95,31,18.55,.18)
 lane(-31.1,-8.92,22.735,.038)
 for(let z of [16.805,17.195])lanes.push({a:center-4.43,b:center+4.43,z,bridge:true,y:0})
 lanes.push({a:0,b:2.91,z:18.44,y:.19,crosswalk:true})
 return lanes
}
// Constant cruise with cosine acceleration, followed by a paused turn.
export function stride(t,p){
 if(p.crosswalk){
  const h=crossing(t),back=Math.floor(t/(avenue.period/2))%2===1
  const progress=min(1,max(0,(h-.66)/5.7))
  const s=progress-.068*sin(2*PI*progress)
  p.x=25.1;p.z=18.43+2.88*(back?1-s:s);p.y=.19
  p.yaw=(back?PI/2:-PI/2)+PI*ease(min(1,max(0,(h-6.5)/1.2)))
  p.swing=sin(PI*s*16)*min(1,progress*12,(1-progress)*12)
  p.bob=.012*p.swing*p.swing
  return
 }
 const u=(t+p.offset)%(2*p.leg),back=u>=p.leg,h=back?u-p.leg:u
 const ramp=.51,T=p.leg-p.pause,k=min(h,T-h)
 const d=k<=0?0:k<ramp?(k-ramp*sin(PI*k/ramp)/PI)*.5:k-ramp*.5
 const s=h<T/2?d*p.speed:p.b-p.a-d*p.speed
 const v=k<=0?0:k>=ramp?1:.5-.5*cos(PI*k/ramp)
 const turn=ease(min(1,max(0,(h-T)/p.pause)))
 p.x=back?p.b-s:p.a+s
 p.y=p.bridge?arch(p.x):p.base
 p.yaw=(back?PI:0)+PI*turn
 p.swing=v*sin(s*PI/p.step)
 p.bob=v*.016*(1-2*p.swing*p.swing)
}
// One dynamic batch with scratch matrices shared across the crowd.
export function crowd(root,lanes,waiting,shape,wind){
 const people=lanes.map((p,i)=>{
  const scale=.71+(i*23%14)*.011,speed=.45+.028*(i*11%7)
  const pause=.96+(i%4)*.47,leg=(p.b-p.a)/speed+.51+pause
  return {...p,base:p.y,scale,speed,pause,leg,offset:leg*2*((i*.618+.32)%1),step:.247*scale,c:coats[i%coats.length]}
 })
 const all=[...people,...waiting]
 const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial(),all.length*16)
 mesh.name='pedestrians'
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const col=new T.Color(),mat=new T.Matrix4(),base=new T.Matrix4()
 all.forEach((p,i)=>{
  const skin=[0xefbd8b,0xbe865f,0xf2c7a6][i%3]
  const pants=i%2?0x243044:0x3d3835
  ;[p.c,skin,i%5?0x312520:0x7c4932,pants,p.c,skin,0x282528,pants,p.c,skin,0x282528,i%2?0xc88036:0x374458,i%3?0xf3c769:0xb94135,i%4?0x48372a:p.c,p.c,p.c].forEach((c,k)=>mesh.setColorAt(i*16+k,col.set(c)))
 })
 root.add(mesh)
 const hats=new T.InstancedMesh(new T.ConeGeometry(.19,.09,10),new T.MeshStandardMaterial({side:T.DoubleSide}),all.length)
 hats.name='umbrellas';hats.frustumCulled=false
 all.forEach((p,i)=>hats.setColorAt(i,col.set([0x2c4158,0xbe4131,0xf2c155,0x879da3][i%4])))
 const stems=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color:0x394452}),all.length)
 for(let i=0;i<all.length;i++)stems.setColorAt(i,col.set(0x394452))
 stems.name='umbrellaStems';stems.frustumCulled=false
 root.add(hats,stems)
 let idx=0
 function part(x,y,z,w,h,d,angle=0){
  const c=cos(angle),s=sin(angle)
  mat.set(c*w,-s*h,0,x,s*w,c*h,0,y,0,0,d,z,0,0,0,1)
  mesh.setMatrixAt(idx++,mat.premultiply(base))
 }
 const elbows=[new Float64Array(7),new Float64Array(7)]
 function update(t){
  stems.visible=hats.visible=wind.air.value.z>.09;idx=0
  for(let i=0;i<all.length;i++){
   const p=all[i],active=i<people.length
   if(active)stride(t,p)
   const a=active?p.yaw:(p.z>14?PI/2:i*2.4)+.16*sin(t*.73+i)
   const bob=active?p.bob:.005*sin(t*2+i),swing=active?p.swing:0
   const c=cos(a)*p.scale,s=sin(a)*p.scale
   base.set(c,0,s,p.x,0,p.scale,0,p.y,-s,0,c,p.z,0,0,0,1)
   if(hats.visible){
    const width=1.12+.48*min(1,wind.air.value.z)+.036*sin(t*2+i)
    hats.setMatrixAt(i,mat.makeScale(width,1.22,width).setPosition(.053,.979+bob,.034).premultiply(base))
    stems.setMatrixAt(i,mat.makeScale(.016,.531,.016).setPosition(.131,.713+bob,.119).premultiply(base))
   }
   part(0,.452+bob,0,.166,.325,.193)
   const glance=.032*sin(t*.91+i)*(.32+.68*cos(t*.4+i)**4)
   const nod=.014*sin(t*1.83+i)
   part(.012,.691+bob,glance,.151,.155,.156,nod*4)
   part(-.009,.762+bob,glance,.171,.072,.169,nod*4)

   for(let side of [-1,1]){
    const leg=side*swing*.426
    const wave=!active&&side===1&&i%3===1?Math.max(0,sin(t*.86+i))**6:0
    const hold=hats.visible&&side===1,arm=hold?.56:-side*swing*.46+.47*wave,fore=hold?2.61:arm+.19+.22*Math.abs(swing)+1.35*wave
    const lift=active?.025*Math.max(0,side*swing):0
    const ex=.13*sin(arm),ey=.547-.13*cos(arm)+bob
    part(.15*sin(leg),.3-.15*cos(leg)+bob+lift*.5,side*.054,.072,.3-lift,.073,leg)
    part(ex/2,.547-.065*cos(arm)+bob,side*.119,.063,.136,.058,arm)
    part(ex+.125*sin(fore),ey-.125*cos(fore),side*.119,.058,.065,.055,fore)
    part(.3*sin(leg)+.022,.319-.3*cos(leg)+bob+lift,side*.054,.118,.047,.078,leg*.61)
    const e=elbows[side<0?0:1]
    e[0]=ex+.062*sin(fore);e[1]=ey-.062*cos(fore);e[2]=side*.119
    e[3]=.056;e[4]=.133;e[5]=.055;e[6]=fore
   }
   if(i%3===0)part(-.13,.473+bob,0,.093,.196,.158)
   else if(i%3===1)part(-.018,.379+bob,.132,.149,.119,.059)
   else part(.088,.481+bob,0,.024,.276,.031,.14)
   part(.005,.601+bob,0,.192,.053,.203)
   if(i%4===0)part(.034,.796+bob,0,.234,.049,.191)
   else part(-.079,.713+bob,0,.046,i%2?.111:.182,.155)
   for(const e of elbows)part(...e)
  }
  mesh.instanceMatrix.needsUpdate=true;if(hats.visible)stems.instanceMatrix.needsUpdate=hats.instanceMatrix.needsUpdate=true
 }
 update(0)
 return {update,people}
}
