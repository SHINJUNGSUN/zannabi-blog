import {uploadActive} from './visibility.mjs'
import * as T from './three.mjs'
export const river=z=>1.4*Math.sin(z*.34)
const offset=x=>.124*Math.sin(2.3*x)+.077*Math.cos(4.5*x)
const falls=[[3,.34],[10,.29],[14.5,.21]]
export function level(z,x=0){
 let y=.12
 for(const [lip,drop] of falls){
  const t=Math.max(0,Math.min(1,(z-lip-offset(x))/.36))
  y+=drop*(1-t*t*(3-2*t))
 }
 return y
}
export function stream({surface,put,box,line,shapes,colorize,season,night,snow}){
 let seed=1009,r=()=> (seed=seed*16807%2147483647)/2147483647
 const {abs,cos,sin}=Math
 // Concentrate samples in the falls, retaining a single continuous surface.
 const rows=Array.from({length:116},(_,i)=>i/5)
 for(const [z] of falls)for(let i=-5;i<20;i++)rows.push(z+i*.035)
 const zs=[...new Set(rows.map(z=>+z.toFixed(3)))].sort((a,b)=>a-b)
 surface('water',32,zs.length-1,(u,t)=>{
  const z=zs[Math.round(t*(zs.length-1))],w=(u-.5)*6.6
  return [river(z)+w,level(z,w),z]
 },0xffffff)
 colorize(shapes.water,(x,y,z)=>{
  const d=x-river(z),bank=abs(d)/3.3
  let c=new T.Color(night?0x17364b:0x245866).lerp(new T.Color(night?0x345c63:0x618e82),.16+bank*bank*.84)
  c.multiplyScalar(.87+.11*cos(x*1.7+z)+r()*.15)
  for(const [lip] of falls){
   let a=z-lip-offset(d)
   if(a>0&&a<.58)c.lerp(new T.Color(0xb9e7e5),(.32+.56*r())*Math.sin(a/.58*Math.PI))
  }
  return c
 })
 for(const side of [-1,1]){
  // Stone revetment sits within the existing promenade edge.
  for(let i=0;i<92;i++){
   const z=i*.25+.125,x=river(z)+side*3.27,y=level(z-.155,side*3.2)
   if(z<14.97)box(0x746959,x,y*.5,z,.285,y+.128,.284,-Math.atan(-.476*cos(.34*z)))
   const a=river(z)+side*(2.71+.56*r()),b=.15+r()*.32
   if(abs(z-17)>.61&&abs(z-19)>.65)put('rock',[0x73685b,0x605f53,0x817f72,0x989383][i%4],a,y-.11,z,b,.14+r()*.29,.169+r()*.29,r()*5)
   if(i%3===2&&abs(z-17)>.77)put('leaf',snow?0xe2e7ee:0x697335,x-side*.17,y+.114,z,.241,.117,.214,i)
  }
 }
 for(const [lip] of falls){
  for(let i=0;i<31;i++){
   const d=(i-15)*.197,z=lip+.035+offset(d),x=river(z)+d
   let h=level(z,d)
   if(r()<.34||abs(d)>2.48)put('rock',0x545c54,x,h-.084,z-.034,.15+r()*.13,.122+r()*.11,.155,r())
   const n=Math.floor(r()*5)
   for(let j=0;j<n;j++){
    let w=z+.26+r()*.63
    // Preserve the bank seed while moving the old stationary foam into drift().
    r();r();r();r()
   }
  }
 }
 // Mixed stepping stones, each set into the same pool.
 for(let i=0;i<13;i++){
  const z=19+.28*sin(i*.71)
  put('rock',i%3?0xa3a096:0x878e85,river(z)+i*.51-3.06,.178,z,.272,.116,.306,r()*3)
 }
 // Weeping branches lean towards the stream, keeping the outer path clear.
 for(let [z,s,h] of [[4.44,-1,2.76],[6.08,1,2.31],[15.22,-1,2.24],[15.06,1,2.27],[21.36,-1,1.95]]){
  const x=river(z)+s*3.09,y=level(z),base=[x,y,z],fork=[x-s*.28,y+h*.56,z-.05]
  line(0x523e2d,base,fork,.164)
  for(let i=0;i<8;i++){
   let a=i*2.4,X=x-s*(.61+.6*cos(a)),Z=z+.71*sin(a),Y=y+h*(.74+.18*r())
   line(0x624e34,fork,[X,Y,Z],.059)
   if(season==='winter'){
    for(const k of [-1,0,1]){
     const l=h*(.24+(snow?r():.51)*.28)
     line(0x765539,[X,Y,Z],[X+.18*cos(a+k),Y-l,Z+.18*sin(a+k)],.015)
    }
    continue
   }
   const c=snow?0xc9d6df:season==='fall'?[0x85813b,0xa3933b,0x697432][i%3]:0x6c973f
   put('leaf',c,X,Y,Z,.419,.317,.41,a)
   for(let k=-1;k<2;k++){
    const l=h*(.24+r()*.28),u=X+.33*cos(a+k),v=Z+.33*sin(a+k)
    put('leaf',c,u,Y-l*.39,v,.131,l*.61,.137,a,.13,.08)
   }
  }
 }
}
// Intersect the reflected view ray with the canopy, rail and lamp heights.
// No additional scene pass, framebuffer or per-frame texture upload.
export function waterMaterial(m,tide,dusk){
 m.roughness=.34
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{tide,riverDusk:dusk})
  shader.vertexShader='varying vec3 channel;\n'+shader.vertexShader.replace('#include <project_vertex>','channel=position;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 channel; uniform float tide,riverDusk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=channel;
 float d=p.x-1.4*sin(.34*p.z);
 float pace=1.-.54*smoothstep(.5,3.25,abs(d));
 float s=p.z-.11*sin(2.3*d)-.07*cos(4.5*d);
 float wobble=sin(15.*s-tide*5.2+sin(d*3.8-tide*.78))+.49*sin(27.*s-tide*6.3+d*2.7);
 float ripple=sin(42.*s-tide*9.6+wobble*.72+sin(4.*d-tide));
 vec3 eye=normalize(cameraPosition-p);
 vec2 ray=-eye.xz/max(.135,eye.y)+vec2(wobble,ripple)*.094;
 vec2 bridge=p.xz+ray*(3.06-p.y);
 float alignZ=7.+1.335*(1.+cos(3.14159*clamp((bridge.x+6.)/16.,-1.,1.)))-.245*(1.+cos(3.14159*clamp((bridge.x-11.)/11.,-1.,1.)));
 float shadowRail=1.-smoothstep(.46,1.06,abs(bridge.y-alignZ));
 float arch=1.-smoothstep(.35,.78,abs(p.z+ray.y*1.32-17.));
 vec2 lamp=p.xz+ray*(1.68-p.y);
 float lane=abs(lamp.x-1.4*sin(.34*lamp.y));
 // Lamp spacing is 11 samples of .25. Omit the same seats and bridge as the bank.
 float pole=floor(lamp.y/2.75+.5)*2.75;
 float present=step(0.,pole)*step(pole,22.)*step(.86,abs(pole-5.33))*step(.86,abs(pole-17.));
 float spill=present*exp(-2.7*abs(lane-4.83)-3.8*abs(lamp.y-pole));
 float glints=exp(-2.42*abs(abs(d+.13*wobble)-2.38))*pow(max(0.,cos((p.z-1.05)*2.947+wobble*.38)),4.);
 float shore=floor(p.z/2.75+.5)*2.75;
 float litEdge=step(.86,abs(shore-5.33))*step(.86,abs(shore-17.));
 float trail=exp(-3.3*abs(p.z-shore+.074*wobble)-1.68*abs(abs(d)-2.45));
 spill+=litEdge*trail*(.38+.48*smoothstep(-.5,.7,ripple))+.24*glints;
 float bank=pow(min(1.,abs(d)/3.3),3.);
 float grazing=pow(1.-abs(eye.y),3.);
 float sheen=(.065+.245*grazing)*(.82+.16*wobble);
 vec3 sky=mix(vec3(.54,.73,.87),vec3(.23,.17,.31),riverDusk);
 diffuseColor.rgb*=.96+pace*(.063*wobble+.044*ripple);
 float wave=smoothstep(.89,1.,ripple)*smoothstep(.14,.84,sin(p.x*5.+p.z*2.+wobble*.38));
 float run=p.z-.124*sin(2.3*d)-.077*cos(4.5*d)+wobble*.037;
 float crest=1.-smoothstep(.0,.39,min(abs(run-3.32),min(abs(run-10.32),abs(run-14.82))));
 crest*=.64+.36*sin(p.x*18.+wobble+sin(p.z*12.-tide*4.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.88,.91),crest*(.31+.22*ripple));
 totalEmissiveRadiance+=sky*(sheen+.13*wave)*(1.-.8*bank)*(1.-.78*max(shadowRail,arch));
 totalEmissiveRadiance+=vec3(1.,.49,.14)*riverDusk*(.56+.21*wobble)*(spill+wave*.14);
 totalEmissiveRadiance+=vec3(.42,.63,.64)*crest*(.16+.16*ripple);
 `)
 }
}

// Follow the same meander and grade as the water mesh. No new random draws.
export function drift(root,shape,air){
 const m=new T.InstancedMesh(shape,new T.MeshBasicMaterial({color:0xd9f3eb,transparent:true,opacity:.77,depthWrite:false}),156)
 for(let i=0;i<m.count;i++)m.setColorAt(i,new T.Color(0xffffff))
 m.name='riverDrift';m.frustumCulled=false;root.add(m)
 const p=new T.Object3D()
 let last=-Infinity
 return (t,coarse=false)=>{
  m.count=coarse?72:156
  if(coarse&&t>=last&&t-last<1/16)return
  last=t
  for(let i=0;i<m.count;i++){
   const fall=i<108, d=5.22*((i*.618034)%1-.5)
   const period=fall?2.2+(i%7)*.17:39+13*Math.abs(d)+i%8
   const u=(i*.75487766+t/period)%1
   const w=d+.06*Math.sin(i+u*6.28)
   const z=fall?falls[i%3][0]+offset(w)+.26+u*(.82+.09*(i%5)):.36+u*22.44
   const fade=Math.min(1,9*u,6*(1-u))*(fall?1:.55+.28*Math.sin(i+u*52))*(1+.22*air.value.z)
   const y=level(z,w)
   p.position.set(river(z)+w,y+.014,z)
   p.rotation.set(Math.atan((level(z-.025,w)-level(z+.025,w))/.05),Math.atan(.476*Math.cos(z*.34)),0,'YXZ')
   p.scale.set(.026*fade,.012*fade,fade*(fall?.052+.049*u:.14))
   p.updateMatrix();m.setMatrixAt(i,p.matrix)
  }
  uploadActive(m,false)
 }
}
