import * as T from './three.mjs'
import {length as railLength} from './rail.mjs'
const {PI,sin,cos,abs,hypot,atan2,min,max}=Math
const wrap=(v,d)=>v-d*Math.floor(v/d)
const V=T.Vector3
// Matched tangents on both sides of each hairpin. Survey stations, mesh,
// verge, terrain grading and the vehicle lanes use one distance coordinate.
function hillside(){
 const path=new T.CurvePath()
 let p=new V(-4,10.15,-10)
 function to(a,b,c){
  const q=new V(...c)
  path.add(new T.CubicBezierCurve3(p,new V(...a),new V(...b),q))
  p=q
 }
 to([-2.1,10.08,-10],[.2,9.21,-10],[1.76,9.21,-10])
 to([3.05,9.21,-10],[4,8.44,-9.17],[4,8.09,-8.12])
 to([4,7.74,-7.07],[2.85,7.39,-6.34],[1.46,7.11,-6.15])
 to([-.625,6.69,-5.865],[-2.01,6.39,-6.04],[-3.92,5.95,-5.82])
 to([-5.41,5.607,-5.648],[-6.08,5.48,-4.97],[-6.08,5.13,-4.13])
 to([-6.08,4.78,-3.29],[-5.12,4.45,-2.69],[-3.74,4.21,-2.61])
 to([-.98,3.73,-2.45],[3.05,3.04,-2.93],[5.46,2.51,-1.95])
 to([7.388,2.086,-1.166],[8,1.48,.43],[8,1.07,2.4])
 to([8,.66,4.37],[8,.19,5.1],[8,.19,6.78])
 to([8,.19,8.46],[8,.14,10.74],[8,.14,12])
 // CurvePath.getPoint takes normalized arc length.
 const L=path.getLength(),tangent=new V()
 return {length:L,getPointAt:t=>path.getPoint(t),getTangentAt(t){
  return tangent.subVectors(path.getPoint(min(1,t+.00025)),path.getPoint(max(0,t-.00025))).normalize().clone()
 }}
}
export const road=hillside()

// Tabulate a closed course once, including curvature-limited speeds,
// acceleration limits and stop dwell. Runtime only interpolates adjacent poses.
function schedule(points,stops,cruise,corner,accel,dwell,park=false){
 const n=points.length
 const dist=new Float64Array(n),speed=new Float64Array(n),angles=new Float64Array(n),pitch=new Float64Array(n)
 for(let i=0;i<n;i++){
  const p=points[i],q=points[(i+1)%n],a=points[(i+n-3)%n],b=points[(i+3)%n]
  dist[i]=p.distanceTo(q)
  angles[i]=atan2(a.z-b.z,b.x-a.x)
  pitch[i]=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
  const turn=abs(atan2((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x),(p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z)))
  const curvature=turn/max(.001,(a.distanceTo(p)+b.distanceTo(p))*.5)
  speed[i]=(park&&i===0)||stops.includes(i)?0:cruise/Math.sqrt(1+corner*curvature*curvature)
 }
 for(let dir of [1,-1])for(let k=0;k<2*n;k++){
  let i=wrap(dir*k,n),j=wrap(i+dir,n)
  speed[j]=min(speed[j],Math.sqrt(speed[i]**2+2*accel*dist[dir>0?i:j]))
 }
 const time=new Float64Array(n+1)
 for(let i=0;i<n;i++)time[i+1]=time[i]+(speed[i]===0?dwell:0)+2*dist[i]/(speed[i]+speed[(i+1)%n])
 const sample=(t,m)=>{
  t=wrap(t,time[n])
  let i=0,end=n
  while(end-i>1){let j=(i+end)>>1;if(time[j]<=t)i=j;else end=j}
  const j=(i+1)%n,pause=speed[i]===0?dwell:0,dt=max(0,t-time[i]-pause),duration=time[i+1]-time[i]-pause
  const f=dt*(speed[i]+.5*dt*(speed[j]-speed[i])/duration)/dist[i]
  const yaw=angles[i]+f*(wrap(angles[j]-angles[i]+PI,2*PI)-PI)
  const tilt=pitch[i]+f*(pitch[j]-pitch[i])
  m.position.lerpVectors(points[i],points[j],f)
  m.rotation.set(0,yaw,tilt,'YXZ')
 }
 sample.period=time[n];sample.arrival=time[stops[0]]
 sample.lastArrival=time[stops[stops.length-1]]
 sample.dwell=dwell
 sample.sinceStop=t=>wrap(t-sample.arrival+sample.period/2,sample.period)-sample.period/2
 sample.door=t=>{
  const u=sample.sinceStop(t),x=max(0,min(1,u/.4,(dwell-u)/.4))
  return x*x*(3-2*x)
 }
 return sample
}
// A single westbound 42 serves both stops. The other carriageway is a through service.
const period=50,cruise=1.82,ramp=2.08,dwell=2.55,first=2.83436482
const second=first+dwell+30/cruise+ramp
export function bridgeRise(x){
 const u=max(0,min(1,(x+11)/5,(6.55-x)/3.55))
 return .64*u*u*(3-2*u)
}
const distance=u=>cruise*(u<ramp?u*u/(2*ramp):u-ramp/2)
function pose(m,x,dir){
 const grade=(bridgeRise(x+.55)-bridgeRise(x-.55))/1.1
 m.position.set(x,.19+bridgeRise(x),12+.665*dir)
 m.rotation.set(0,dir>0?0:PI,dir*Math.atan(grade),'YXZ')
 m.visible=abs(x)<33.76
}
export function inbound(t,m){
 const v=wrap(t+10.5,period)-10.5
 const east=v<(first+second+dwell)/2,u=v-(east?first:second)
 pose(m,(east?15:-15)+(u<0?distance(-u):-distance(max(0,u-dwell))),-1)
}
export function outbound(t,m){
 pose(m,1.65*(wrap(t-7,period)-25),1)
}
// Station clocks share one physical vehicle and have distinct boarding windows.
function stationClock(side){
 const offset=side<0?7:17,arrival=offset+(side<0?second:first)
 const run=(t,m)=>inbound(t-offset,m)
 run.period=period;run.arrival=arrival;run.dwell=dwell
 run.sinceStop=t=>wrap(t-arrival+period/2,period)-period/2
 run.door=t=>{
  const u=run.sinceStop(t),a=max(0,min(1,u/.4,(dwell-u)/.4))
  return a<1e-9?0:a*a*(3-2*a)
 }
 return run
}
function mountainLoop(){
 const P=[],stops=[],start=5.95,finish=road.length-1.7
 const widen=d=>{const f=min(1,max(0,d/1.57));return .51-.185*f*f*(3-2*f)}
 const add=(x,y,z)=>P.push(new V(x,y,z))
 // Enter from the east, board at the lower shelter, turn right onto the hill.
 for(let j=0;j<513;j++){
  if(j===400)stops.push(P.length)
  add(35-j*.05,.195,11.335)
 }
 const y0=road.getPointAt(finish/road.length).y+.055
 for(let j=0;j<40;j++){
  const a=PI/2*(1+j/40)
  add(9.36+1.035*cos(a),.195+(y0-.195)*j/40,10.3+1.035*sin(a))
 }
 for(const dir of [-1,1]){
  const step=(finish-start)/880
  for(let j=0;j<880;j++){
   const s=dir>0?start+j*step:finish-j*step
   const t=s/road.length,p=road.getPointAt(t),a=road.getTangentAt(t)
   const w=dir*widen(s-start)/hypot(a.x,a.z)
   if(dir<0&&j===871)stops.push(P.length)
   add(p.x-w*a.z,p.y+.055,p.z+w*a.x)
  }
  if(dir<0){
   const t=start/road.length,p=road.getPointAt(t),a=road.getTangentAt(t)
   const phi=atan2(a.z,a.x)
   for(let j=0;j<50;j++){
    const angle=phi+PI/2-PI*j/50
    add(p.x-.51*cos(angle),p.y+.055,p.z-.51*sin(angle))
   }
  }
 }
 // Descend onto the eastbound lane. All reversal happens outside the island.
 for(let j=0;j<80;j++){
  const a=PI-PI*.5*j/80
  add(10.04+2.365*cos(a),y0+(.195-y0)*j/80,10.3+2.365*sin(a))
 }
 for(let j=0;j<500;j++)add(10.04+24.96*j/500,.195,12.665)
 for(let j=0;j<60;j++){
  const a=PI*j/60
  add(35+.665*sin(a),.195,12+.665*cos(a))
 }
 const route=schedule(P,stops,1.21,1.53,.58,1.48,true)
 // Offset the junction movements from both 42s and the pedestrian phase.
 const offset=20
 const run=(t,m)=>{
  const u=wrap(t-offset,150)
  route(min(u,route.period),m)
  m.visible=m.position.x<33.24
 }
 run.period=150;run.arrival=route.arrival+offset;run.lastArrival=route.lastArrival+offset
 run.dwell=route.dwell
 run.sinceStop=t=>wrap(t-run.arrival+75,150)-75
 run.door=t=>Math.abs(run.sinceStop(t))<2?route.door(route.arrival+run.sinceStop(t)):0
 return run
}
export const uphill=mountainLoop(),buses=[stationClock(-1),stationClock(1)]
// All three train cars share a single distance clock. Smooth speed changes
// on the two bends keep the couplings at a fixed separation.
const N=800,run=railLength+25,clock=new Float64Array(N+1)
for(let i=0;i<N;i++){
 const s=(i+.5)*run/N-12.5+4.49
 const rate=2.46-.53*Math.exp(-(((s-22)/5.4)**2))-.32*Math.exp(-(((s-36)/5)**2))
 clock[i+1]=clock[i]+run/N/rate
}
export function trainDistance(t){
 t=wrap(t+clock[Math.round(N*36/run)],clock[N])
 let i=0,j=N
 while(j-i>1){const k=(i+j)>>1;if(clock[k]<=t)i=k;else j=k}
 return (i+(t-clock[i])/(clock[j]-clock[i]))*run/N-12.5
}

// The off-stage reset is staggered so that each lane can clear the crossing.
const cycle=24
export function crossing(t){return wrap(t,cycle)-10}
export const portals=[7.72,32.76]
export function avenue(t,obj,i=0){
 const lead=i?5.6:10,dir=i?-1:1
 const phase=wrap(t-10+lead,cycle)-lead
 const dt=phase<0?phase:max(0,phase-6.7),u=abs(dt)
 const distance=u<1.85?u*u/1.85:2*u-1.85
 const x=(i?27.3:22.7)+dir*Math.sign(dt)*distance
 obj.position.set(x,.2,19.98+.55*dir)
 obj.rotation.y=i?PI:0
 obj.visible=x>portals[0]-.674&&x<portals[1]+.674
}
avenue.period=cycle*2
