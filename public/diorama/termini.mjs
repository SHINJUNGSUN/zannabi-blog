import {road as path} from './transit.mjs'
// The lower approach joins the bus avenue. Only the summit needs a turning pad.
export function termini({box,cyl,line,put,surface,route,steel,ink,road,stone,glow,ivory}){
 const amber=0xf6bb37,jade=0x20655d
 // End the uphill asphalt with a tangent semicircle. The downhill half is
 // the road surface itself so the tyres cannot drop off a horizontal disk.
 const start=5.95/path.length,center=path.getPointAt(start),axis=path.getTangentAt(start)
 const heading=Math.atan2(axis.z,axis.x)+Math.PI*.5
 function rim(u,r,h){
  const a=heading+u*Math.PI
  return [center.x+r*Math.cos(a),center.y+h,center.z+r*Math.sin(a)]
 }
 surface('turnPaving',32,1,(u,v)=>rim(u,.94224*v,0),road)
 surface('turnFacing',32,1,(u,v)=>rim(u,.94224+.035*v,-.72*v),0x81796e)
 for(let j=0;j<24;j++){
  line(stone,rim(j/24,.931,.031),rim((j+1)/24,.931,.031),.065)
  if(j<8){
   if(j%2===0)line(steel,rim(j/24,.931,.034),rim(j/24,.931,.314),.039)
   line(0x905837,rim(j/24,.931,.314),rim((j+1)/24,.931,.314),.041)
  }
 }
 for(let j=0;j<16;j++){
  const a=(5.95+j*.127)/path.length,b=(5.95+(j+1)*.127)/path.length
  line(stone,route(a,-.77,.031),route(b,-.77,.031),.063)
  line(0x905837,route(a,-.77,.314),route(b,-.77,.314),.041)
  if(j%2===0)line(steel,route(a,-.77,.028),route(a,-.77,.314),.04)
 }
 // Stonework follows the hillside. The cable landing sits above a continuous plinth.
 const timber=0x905837,cap=0x445752
 for(let k=0;k<5;k++)for(let j=0;j<7;j++){
  const z=-10.99+j*.302+(k%2)*.084
  box((j+k)%3===0?0xa49a88:0xb6ac99,.927,9.31+.184*k,z,.059,.176,.294)
 }
 // Inbound curb follows the road grade and widens into the landing.
 function landing(u,v){
  const [x,y,z]=route((5.95+1.56*u)/path.length,.825,.103)
  return [x,y+(9.237-y)*v,z+(-11.154-z)*v]
 }
 surface('bayPath',30,3,landing,0xd5c8b5)
 surface('bayOuter',1,2,(u,v)=>{const p=landing(1,u);p[1]-=v*1.182;return p},0x93887b)
 surface('bayEdge',30,1,(u,v)=>{const p=landing(u,0);p[1]-=v*.918;return p},0x847f74)
 for(let i=0;i<24;i++){
  const d=5.95+.065*i
  line(stone,route(d/path.length,.812,.06),route((d+.066)/path.length,.812,.06),.094)
  if(i>=3&&i<16)line(amber,route(d/path.length,.733,.02),route((d+.066)/path.length,.733,.02),.043)
 }
 for(let i=1;i<7;i++)line(0xb4aa96,landing(i/7,0),landing(i/7,1),.01)
 // Eight steps from the platform to the tower terrace.
 for(let i=0;i<8;i++){
  const x=.931+i*.166,y=10.207-.124*i
  box(0xafa493,x,y-.719,-11.593,.166,1.438,.877)
  box(0xd9d0bd,x,y-.029,-11.593,.169,.059,.874)
  if(i===0||i===4||i===7)for(const z of [-11.996,-11.194])cyl(cap,x,y+.178,z,.018,.021,.39,8)
 }
 box(stone,.551,9.956,-11.595,.598,.49,.868)
 for(const z of [-11.996,-11.194])line(timber,[.931,10.572,z],[2.093,9.704,z],.047)
 // A timber bench, slim canopy and two louvred end frames face the bus.
 box(0x8f877b,2.934,8.552,-11.627,1.618,1.281,1.002)
 box(0xd4c9b5,2.934,9.201,-11.627,1.621,.074,1.01)
 for(const x of [2.396,3.434]){
  box(cap,x,9.714,-11.916,.053,1.007,.052)
  box(cap,x,9.717,-11.435,.046,.982,.045)
  for(let j=0;j<6;j++)box(timber,x,9.551+j*.099,-11.677,.039,.039,.464)
 }
 for(let i=0;i<3;i++)box(timber,2.912,9.461,-11.796+i*.071,.881,.036,.062)
 for(const x of [2.574,3.244])box(ink,x,9.344,-11.727,.045,.217,.178)
 box(cap,2.918,10.224,-11.676,1.315,.071,.746)
 box(0x6a8b7b,2.918,10.276,-11.676,1.238,.038,.681)
 box(glow,2.918,10.173,-11.435,.681,.024,.039)
 for(let i=0;i<7;i++)box(amber,2.284+i*.103,9.249,-11.17,.082,.018,.085)
 // Planting on the retaining wall, clear of the turning envelope.
 for(let i=0;i<11;i++){
  const a=1.023+i*.084
  put('leaf',i%2?0x526c39:0x748147,1.86+1.254*Math.cos(a),8.919-.112*Math.cos(a),-10+1.254*Math.sin(a),.225,.154,.19,i)
 }
 for(let k=0;k<5;k++){
  box(0xafa391,3.751,8.43+k*.174,-11.66,.056,.158,.923)
 }
 // Signed curb outside the turning envelope, with a tiny bus pictogram.
 function stop(x,y,z,a){
  const p=(u,h,v)=>[x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a)]
  cyl(ink,x,y+.571,z,.031,.046,1.14,8)
  box(jade,...p(0,1.02,0),.493,.472,.086,a)
  box(ivory,...p(0,1.05,.052),.297,.194,.023,a)
  box(ink,...p(0,1.084,.067),.231,.061,.018,a)
  for(const s of [-1,1])box(amber,...p(.096*s,.949,.067),.048,.066,.014,a)
  box(steel,...p(0,.583,0),.238,.325,.069,a)
  for(let j=0;j<4;j++)box(j?ivory:jade,...p(0,.697-j*.062,.039),.183,.028,.012,a)
 }
 stop(3.585,9.231,-11.357,.317)
 // Bottom approach: lane dashes, crossing and clear mouth to the main road.
 for(let j=0;j<8;j++){
  const a=(path.length-9.64+j*.651)/path.length
  line(amber,route(a,0,.026),route(a+.0067,0,.026),.031)
 }
 for(let s of [-1,1]){
  for(let j=0;j<8;j++){
   const d=path.length-7.9+j*.373
   line(stone,route(d/path.length,s*.756,.034),route((d+.366)/path.length,s*.756,.034),.078)
  }
  box(stone,8+s*.83,.156,9.923,.14,.146,1.14)
 }
 box(stone,6.852,.072,7.012,.646,.316,1.696)
 stop(6.744,.23,7.182,.56)
 box(ivory,7.627,.174,10.31,.627,.018,.06)
 for(let j=0;j<3;j++)line(amber,route(1-(3.56-j*.65)/path.length,0,.02),route(1-(3.19-j*.65)/path.length,0,.02),.035)
}
