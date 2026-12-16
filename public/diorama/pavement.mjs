import {uploadActive} from './visibility.mjs'
import * as T from './three.mjs'
import {stride} from './people.mjs'
import {inbound,outbound,bridgeRise} from './transit.mjs'

export function pavement(root,box,wind,snow,people){
 const {cos,sin,PI,min}=Math
 const mat=new T.Matrix4(),sc=new T.Vector3(),color=new T.Color()
 function batch(name,g,n,opacity){
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,side:T.DoubleSide}),n)
  m.name=name;m.frustumCulled=false;m.count=0
  m.setColorAt(0,color);root.add(m)
  return m
 }
 const rays=batch('roadLight',box,240,.53)
 const circles=batch('splash',new T.RingGeometry(.82,1,20),56,.69)
 const marks=batch('tracks',box,people.length*12+120,.58)
 const bus=new T.Group(),foot={}
 function draw(m,c,x,y,z,w,h,d,a=0){
  if(m===circles)mat.makeRotationX(-PI/2)
  else mat.makeRotationY(a)
  mat.scale(sc.set(w,h,d)).setPosition(x,y,z)
  m.setMatrixAt(m.count,mat);m.setColorAt(m.count++,color.set(c))
 }
 return (t,hour,zoom)=>{
  const air=wind.air.value,rain=air.z,dark=hour>=17||hour<7
  rays.count=circles.count=marks.count=0
  if(rain>.1&&!snow){
   for(let i=0;i<12;i++){
    const q=(i-5.5)/5.65,u=(t*(1.04+.61*rain)+i*.382)%1,r=min(1,u/.74)
    const x=-16.1+1.28*q,z=3.641
    if(u<.74)draw(rays,0xc3eaff,x,.122+(1.829+.198*q*q)*(1-r*r),z,.021,.068+.118*r,.021)
    else draw(circles,0xc5eaff,x,.128,z,(u-.74)*.493,(u-.74)*.493,1)
   }
   for(const [x,y,z] of [[-29.7,.045,22.46],[-25.65,.045,22.46],[-21.37,.045,22.46],[-10.44,.045,22.46],[11,.185,18.38],[16,.185,18.38],[21,.185,18.38]]){
    for(let i=0;i<6;i++){
     const u=(t*(1.06+rain*.65)+i*.618+Math.abs(x))%1
     const r=min(1,u/.67),dx=-1.31+i*.52
     if(u<.67)draw(rays,0xc5ebff,x+dx,1.22-(1.22-y)*r*r,z,.018,.041+.103*r,.018)
     else{
      const radius=.014+(u-.67)*.361
      draw(circles,0xc1edff,x+dx,y+.007,z,radius,radius,1)
     }
    }
   }
   for(let j=0;j<16;j++){
    const x=(j%2?1:-1)*(11+2.14*(j>>1))
    draw(rays,0x36556b,x,.144,10.84,.78,.002,.274)
    if(dark)for(let k=0;k<4;k++)draw(rays,k===0?0xffcc84:0xb68862,x+.059*sin(7*k+3*t+j),.148,10.74+.064*k,.37-k*.056,.002,.041)
   }
  }
  if(snow&&zoom>1.55)for(const p of people){
   if(p.crosswalk||p.bridge)continue
   Object.assign(foot,p)
   // Re-sample the same stride clock. Seeking and pausing never grow a trail.
   const period=p.step/p.speed
   for(let k=0;k<12;k++){
    const n=Math.floor((t+p.offset-.255)/period)-k
    stride(n*period+.255-p.offset+2*p.leg*10,foot)
    if(k>0&&Math.abs(foot.x-foot.last)<.053)continue
    foot.last=foot.x
    draw(marks,0x79919e,foot.x,foot.y+.008,foot.z+(n%2?.052:-.052),.087-.003*k,.004,.042,foot.yaw)
   }
  }
  if(snow||rain>.1)for(let i=0;i<2;i++){
   const now=t
   for(let k=0;k<(snow?28:1);k++){
    ;(i?inbound:outbound)(now-k*.129,bus)
    if(!bus.visible)continue
    const {x,z}=bus.position,a=bus.rotation.y
    for(const side of [-1,1]){
     const dx=side*.199*sin(a),dz=side*.199*cos(a)
     if(snow&&Math.abs(x+dx)<32.6)draw(marks,0x697e89,x+dx,.146+bridgeRise(x),z+dz,.278,.003,.057,a)
     else if(!snow)for(let j=0;j<8;j++){
      const r=1.01+j*.124
      if(Math.abs(x+dx+r*cos(a))>32.65)continue
      draw(rays,dark?0xffda96:0xb6d3da,x+dx+r*cos(a),.149+bridgeRise(x+dx+r*cos(a)),z+dz-r*sin(a),.103,.003,(.189-.017*j)*rain,a)
     }
    }
   }
  }
  for(const m of [rays,circles,marks]){
   m.visible=m.count>0
   if(m.visible)uploadActive(m)
  }
 }
}
