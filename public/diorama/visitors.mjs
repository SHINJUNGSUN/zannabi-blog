import {uploadActive} from './visibility.mjs'
import * as T from './three.mjs'
import {path,terrace} from './namsan.mjs'
const {sin,cos,PI,min,max,floor}=Math
const guests=[[-5.56,-9.45],[-5.86,-9.6],[-6.06,-11.08],[-6.12,-11.45],[-4.27,-7.77],[-3.94,-7.82],[-2.7,-8.21],[-7.49,-8.94],[-3.09,-13.54]]
const coats=[0xb63324,0x305d65,0xd69027,0x377b78,0x903e39,0xb63422,0x274152,0x335376,0xebdcc5,0x457465,0xbc3922,0x3c536d,0x569287,0xe9a83f]
const dark=0x263443,skin=0xe6ac82
const ease=u=>u*u*(3-2*u)
export function visitors(root,shape){
 const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial(),260)
 mesh.name='summitVisitors';mesh.frustumCulled=false;mesh.castShadow=true;root.add(mesh)
 const p=new T.Object3D(),base=new T.Matrix4(),out=new T.Matrix4(),color=new T.Color()
 let n=0,init=true
 function part(c,x,y,z,w,h,d,a=0,b=0){
  p.position.set(x,y,z);p.scale.set(w,h,d);p.rotation.set(a,b,0,'YXZ');p.updateMatrix()
  mesh.setMatrixAt(n,out.multiplyMatrices(base,p.matrix))
  if(init)mesh.setColorAt(n,color.set(c))
  n++
 }
 function limb(c,x,y,z,Y,Z,w){
  part(c,x,(y+Y)/2,(z+Z)/2,w,Math.hypot(y-Y,z-Z)+.012,w,Math.atan2(Z-z,Y-y))
 }
 let last=-Infinity,detail
 return (t,coarse=false)=>{
  if(t===last&&detail===coarse)return
  if(coarse&&detail===coarse&&t>=last&&t-last<1/18)return
  detail=coarse;last=t
  n=0
  for(let i=0;i<14;i++){
   let x,y,z,a,step=0,run=0,prior=0,next=0,rest=0,swing=0,foot=0,look=.52*sin(t*1.1+i),lift=0
   const coat=coats[i],hike=i<5
   if(hike){
    // Each direction owns a lane. Change lanes on the flat end landings.
    const q=(t*.024+i/5)%1*2,down=q<1,u=q%1,dir=down?1:-1
    const turn=ease(max(0,(u-.92)/.08)),r=73*min(1,u/.92)
    const progress=min(72,max(0,r-.5)),idx=floor(r)
    const at=k=>path[down?min(k,72):max(0,72-k)].y
    rest=at(idx);prior=at(max(0,idx-1));next=at(min(72,idx+1))
    const k=down?progress:72-progress,j=min(71,floor(k)),v=k-j,l=path[j],b=path[j+1]
    const yaw=l.angle+Math.atan2(sin(b.angle-l.angle),cos(b.angle-l.angle))*v
    const side=dir*.27*cos(PI*turn)
    x=l.x+(b.x-l.x)*v+side*cos(yaw);z=l.z+(b.z-l.z)*v-side*sin(yaw)
    y=.5*(rest+prior+(next-prior)*ease(r-idx))+.012
    a=yaw+(down?0:PI)+turn*PI
    if(r===73)y=rest+.012
    step=r-floor(r);run=r===73?0:Math.hypot(l.x-b.x,l.z-b.z);swing=sin(PI*r);foot=cos(PI*r)

    if(turn>0)foot=sin(turn*4*PI)*.45
   }else{
    ;[x,z]=guests[i-5];y=terrace.y+.011
    const phase=t*(.71+.047*(i%4))+i*2.2
    lift=ease(min(1,max(0,(sin(phase)+.12)*1.8)))
    a=[-1.9,1.14,-2.93,.16,1.56,-1.5,.3,-.1,3.1][i-5]+.53*cos(phase)
    if(i===12){
     const s=sin(t*.43)
     x+=.88*s;z-=.16*s*s
     a=1.55*Math.tanh(5*cos(.43*t));swing=sin(s*17)*cos(t*.43);foot=swing
     lift*=Math.pow(s,6)
    }
   }
   base.makeRotationY(a).setPosition(x,y,z)
   const bob=.009*Math.abs(swing)+.006*sin(2*t+i)
   part(coat,0,.278+bob,0,.151,.196,.125,.08)
   part(skin,0,.438+bob,.012,.119,.128,.118,0,look)
   part(dark,0,.502+bob,0,.144,.065,.135,0,look)
   part(hike?coat:dark,.047*sin(look),.482+bob,.047*cos(look),.142,.023,.108,0,look)
   if(hike)part(0x524236,0,.297,-.093,.133,.158,.082)
   for(const s of [-1,1]){
    const f=s*foot,advancing=s*swing>0||(swing===0&&s===1)
    const k=advancing?ease(step):0
    const heel=hike?.037+(advancing?prior+(next-prior)*k:rest)-y+.124*max(0,s*swing):.027+.048*max(0,s*swing)
    const ankle=hike?run*((advancing?2*k-1:0)+.5-step):.076*f
    limb(dark,s*.041,.202+bob,0,heel,ankle,.052)
    part(0x352f28,s*.041,heel,ankle+.018,.061,.048,.094)
    const high=lift*(i%3===0&&s<0?.15:1)
    const hand=.171+.225*high+bob,reach=.02-.097*f+.143*high
    limb(coat,s*.091,.346+bob,0,hand,reach,.049)
    part(skin,s*.091,hand,reach,.049,.055,.049)
   }
   if(!hike&&i%3!==0)part(dark,0,.18+.224*lift+bob,.046+.145*lift,.145,.077,.024)
  }
  init=false;mesh.count=n;uploadActive(mesh,false)
 }
}
