import {level} from './water.mjs'
import {terminalZ} from './clearance.mjs'
import * as T from './three.mjs'
export function districts({box,put,cyl,line,tree,bush,height,river,slate,stone,wood,steel,ink,ivory,glass,glow,road,snow,night,shapes}){
 const {cos,sin,PI:pi}=Math,side=[-1,1],yellow=0xf8bc2f,jade=0x187262,blue=0x2563a4,red=0xbf4936
 let state=388,rand=()=> (state=state*16807%2147483647)/2147483647
 function lamp(x,y,z,h=1.6){
 cyl(ink,x,y+h*.5,z,.03,.056,h,6)
 cyl(ink,x,y+.14,z,.081,.1,.26,6)
 cyl(glow,x,y+h,z,.113,.088,.245,6)
 cyl(slate,x,y+h+.172,z,.018,.176,.133,8)
 }
 function bench(x,y,z){
 for(let j=0;j<4;j++)box(wood,x,y+.287,z+j*.081,1.24,.071,.063)
 for(let k of side)box(ink,x+k*.47,y+.143,z+.12,.061,.28,.29)
 box(wood,x,y+.486,z-.035,1.23,.183,.067)
 }
 function parapet(a,b,count){
 let at=(t,dy)=>a.map((x,k)=>x+(b[k]-x)*t+(k===1?dy:0))
 for(let i=0;i<=count;i++)line(ink,at(i/count,0),at(i/count,.47),.043)
 for(let y of [.23,.47])line(0x75523b,at(0,y),at(1,y),.046)
 }
 // Terraced installation along the northeast ridge
 for(let [i,x] of [17.25,22.3,27.15].entries()){
 const base=[3.69,5.12,4.42][i],z=-16.12,w=4.65
 box(0x8d8376,x,base/2,z,w,base,8.24)
 box(stone,x,base,z,w+.14,.16,8.37)
 for(let j=0;j<7;j++){
 box(0x71685c,x,base-j*.48,-11.985,w,.038,.11)
 for(let k=0;k<4;k++)box(0x746d60,x-w/2+k+(.46*(j%2)),base-.239-.48*j,-11.97,.035,.46,.09)
 }
 for(let s of side){
  const edge=-16.12+s*4.12
  if(i===2&&s===1){
   // Keep the landing open between the two stair rails.
   for(const dir of side)parapet([x+dir*2.27,base+.08,edge],[27.11+dir*.78,base+.08,edge],2)
  }else parapet([x-2.27,base+.08,edge],[x+2.27,base+.08,edge],6)
 }
 if(i===1){
 cyl(slate,x,base+.37,z,1.82,1.97,.66,32)
 cyl(ivory,x,base+1.03,z,1.61,1.62,.93,32)
 cyl(glass,x,base+1.56,z,1.67,1.67,.39,32)
 cyl(steel,x,base+1.84,z,1.73,1.73,.18,32)
 shapes.dome=new T.SphereGeometry(1,36,18,0,2*pi,0,pi/2)
 put('dome',0xd2d4cc,x,base+1.88,z,1.65,1.49,1.65)
 for(let j=0;j<32;j++){
 let a=j*pi/16
 box(steel,x+1.69*cos(a),base+1.59,z+1.69*sin(a),.047,.54,.047)
 for(let k=0;k<8;k++){
 let p=t=>[x+1.66*cos(a)*cos(t),base+1.88+1.5*sin(t),z+1.66*sin(a)*cos(t)]
 line(0x98a0a4,p(k*pi/16),p((k+1)*pi/16),.022)
 }
 }
 box(slate,x,base+2.75,z,.39,1.22,2.75)
 for(let s of side){
  for(let j=0;j<10;j++){
   const edge=k=>[x+s*.217,base+1.88+1.51*sin(k*pi/20),z+1.665*cos(k*pi/20)]
   line(ink,edge(j),edge(j+1),.045)
  }
 }
 box(ink,x,base+3.405,z,.46,.068,.81)
 }else{
 box(ivory,x,base+1.23,z,3.92,2.41,4.74)
 for(let s of side){
 for(let j=0;j<6;j++){
 box(glass,x-1.57+j*.627,base+1.42,z+2.395*s,.55,1.2,.081)
 box(glass,x+1.982*s,base+1.4,z-1.92+.765*j,.059,1.13,.672)
 }
 }
 for(const s of side){
  box(steel,x+s*1.182,base+.398,z+2.761,.637,.795,.49)
  for(let j=0;j<4;j++)box(ink,x+s*1.182,base+.203+j*.1,z+3.014,.447,.036,.018)
  box(i===0?yellow:jade,x+s*1.182,base+.702,z+3.014,.51,.096,.018)
 }
 box(slate,x,base+2.504,z,4.15,.15,5.02)
 for(let j=0;j<3;j++){
  const row=z-1.54+j*1.36
  for(let k=0;k<4;k++){
   const u=x-1.42+k*.94
   box(0x344963,u,base+2.83,row,.868,.093,1.18,0,.32)
   for(const s of side){
    const h=.213-.42*s*Math.tan(.32)
    box(steel,u,base+2.574+h/2,row+s*.42,.58,h,.047)
   }
  }
 }
 }
 lamp(x-1.85,base,-12.47)
 for(let k=0;k<9;k++)bush(x-2+k*.51,base+.16,-19.73,.37)
 }
 // Match both landings; no last double-height drop or handrail across the top.
 const top=4.50,foot=.053,steps=22,depth=.229,entry=-12.013
 for(let j=0;j<steps;j++){
  const y=top-(top-foot)*j/steps,z=entry+j*depth
  box(stone,27.11,y*.5,z,1.68,y,depth+.004)
  if(j%3===0)for(const s of side)box(steel,27.11+.78*s,y+.24,z,.045,.49,.042)
 }
 const lastStep=entry+(steps-1)*depth
 for(const s of side)line(ink,[27.11+.78*s,top+.47,entry],[27.11+.78*s,foot+(top-foot)/steps+.47,lastStep],.058)
 box(stone,27.11,foot*.5,lastStep+.485,1.68,foot,.754)
 for(let x of [-29.65,-19.1]){bench(x,.042,-4.81);lamp(x-.81,.04,-4.54,1.21)}
 // Garden pool with a timber deck and islands
 put('ball',0x397b7a,-10.39,.163,1.74,3.24,.154,2.17)
 for(let j=0;j<56;j++){
 let a=j/56*pi*2,x=-10.39+3.13*cos(a),z=1.74+2.09*sin(a)
 if(z>3.42&&x< -9.57)continue
 put('rock',0x8a8278,x,.22,z,.286,.17+rand()*.26,.29,a)
 if(j%4===0)bush(x,.38,z,.322)
 }
 for(let j=4;j<20;j++)box(wood,-10.28,.62,-.4+j*.231,.97,.104,.22)
 for(let j=0;j<5;j++)box(0xbfb4a1,-10.28,.085+.054*j,4.67-j*.113,1,.17+.108*j,.116)
 // A viewing pier, with a closed end clear of the rocks and trees.
 for(let s of side){
  const xx=-10.28+s*.47
  parapet([xx,.655,.47],[xx,.655,4.05],7)
  for(const z of [.51,1.69,2.88,4.03])box(wood,xx,.31,z,.093,.62,.095)
 }
 for(const h of [.885,1.125])box(wood,-10.28,h,.47,.944,.045,.045)
 for(let j=0;j<22;j++)cyl(0x507349,-9.2+rand(),.312,1.07+rand(),.096,.097,.022,9)
 // Fortress stones follow the contour on the reverse slope
 let last
 for(let j=0;j<=93;j++){
 let x=-24+j*.41,z=-17.1-2.13*sin(j*.075),y=height(x,z)
 let p=[x,y+1.2,z]
 if(last){
 for(let k=0;k<6;k++)line(k===0?0x5c5952:0x9e9585,[last[0],last[1]-.27*k,last[2]],[x,p[1]-.27*k,z],.293)
 if(j%2)box(stone,x,p[1]+.24,z,.456,.33,.392)
 if(j%12===0){
 box(0x847968,x,p[1]-.18,z,1.08,1.98,1.05)
 box(slate,x,p[1]+.81,z,1.24,.152,1.3)
 lamp(x,p[1]+.84,z,.65)
 }
 }
 last=p
 }
 // Alley stairs, retaining walls, balcony cages and rooftop gardens
 for(let j=0;j<24;j++){
 let z=13.94+j*.357,y=.1+Math.min(j,23-j)*.113
 box(0xa39782,-18,y/2,z,1.83,y,.387)
 box(0xdcc7a2,-18,y+.006,z+.149,1.58,.018,.054)
 for(let s of side){
  put('brick',0x835042,-18+s*1.16,y*.5,z,.56,y+.24,.36)
  box(stone,-18+s*1.16,y+.131,z,.58,.056,.36)
  if(j%4===1)box(glow,-18+s*.88,y+.084,z,.028,.069,.188)
 }
 }
 for(let s of side){
 parapet([-18+s*.82,.1,13.94],[-18+s*.82,1.4,17.98],8)
 parapet([-18+s*.82,1.4,17.98],[-18+s*.82,.1,22.15],8)
 lamp(-18+s*1.08,.11,21.81)
 }
 for(let [i,x] of [-29.7,-25.65,-21.37,-14.65,-10.44].entries()){
 let y=2.11+[1,2,1,2,1][i]*1.32
 for(let j=0;j<6;j++){
 let u=x-.4+j*.228
 cyl(0x965a35,u,y+.215,21.246,.103,.083,.263,8)
 bush(u,y+.396,21.246,.127+.085*rand())
 }
 for(let k=0;k<(i%2?2:1);k++){
 let u=x+1.35,v=y-1.05-k*1.26
 box(steel,u,v,21.87,.416,.342,.267)
 for(let j=0;j<5;j++)box(ink,u,v-.114+j*.056,22.013,.327,.021,.022)
 }
 let w=x-1.55
 cyl(0x896653,w,y/2,21.792,.035,.043,y,7)
 box(steel,w,1.291,21.88,.204,.287,.117)
 for(let j=0;j<4;j++)box(0x6c6760,x-1.53,.37+j*.179,21.9,.278,.047,.081)
 if(i%2===1){
 for(let s of side)cyl(steel,x+s*1.24,y+.62,20.24,.028,.036,1.21,6)
 line(ink,[x-1.24,y+1.18,20.24],[x+1.24,y+1.18,20.24],.022)
 for(let j=0;j<5;j++)box([ivory,blue,ivory,red,jade][j],x-1+j*.413,y+.953,20.24,.331,.419,.022,0,.11)
 }
 }
 // Transit shelters, zebra crossings, curb paint and bollards
 for(let s of side){
 let x=15*s
 for(let k of side){
 box(ink,x+k*1.74,.89,9.64,.095,1.76,.089)
 box(0x297975,x+k*1.74,1.1,9.41,.089,1.09,.61)
 }
 box(0x48656c,x,.99,9.12,3.59,1.43,.068)
 for(let j=-2;j<=2;j++)box(steel,x+j*.842,1,9.17,.046,1.58,.061)
 box(slate,x,1.817,9.62,3.95,.129,1.34)
 box(jade,x,1.755,10.297,3.89,.199,.053)
 box(glow,x,1.64,10.29,3.6,.035,.059)
 bench(x,.155,9.51)
 box(ivory,x-1.25,1,9.23,.634,.92,.056)
 for(let j=0;j<6;j++)box(j%2?blue:jade,x-1.26,1.31-j*.117,9.27,.503,.035,.039)
 cyl(steel,x+2.15,1.11,10,.047,.056,2.2,6)
 box(blue,x+2.15,2.09,10,.53,.62,.127)
 box(ivory,x+2.15,2.14,10.081,.337,.183,.023)
 box(yellow,x,.174,10.31,4.32,.051,.139)
 for(let z of [10.31,13.65]){
 let a=s*19.37
 cyl(0x637077,a,1.37,z,.052,.078,2.74,8)
 line(ink,[a,2.74,z],[a,2.74,12],.083)
 if(z<12)box(ink,a,2.562,12,.186,.354,1.06)
 // Both directions share a timed signal head.
 for(let j of [-1,1])cyl(0xec902d,s*(18.42+j*.792),.324,z<12?10.106:13.76,.047,.065,.54,8)
 }

 }
 for(const [x,z] of [[26.67,18.98],[23.57,20.99]]){
  cyl(ink,x,.71,z,.028,.044,1.15,8)
  box(ink,x,1.31,z,.182,.288,.114)
 }
 for(let [a,b] of [[8.48,23.48],[26.62,32.76]]){
  box(stone,(a+b)/2,.107,18.213,b-a,.144,1.22)
  for(let x=a+.25;x<b;x+=.49)box(0xddccab,x,.182,18.78,.477,.066,.119)
  for(let x=a+.57;x<b;x+=1.13)box(0x8d8477,x,.181,18.21,.02,.012,.99)
 }
 for(let x of [8.97,13.14,18.07,23.06,27.04,30.64]){
  box(0x85533a,x,.349,18.058,.52,.33,.374)
  put('leaf',snow?ivory:0x617032,x,.639,18.056,.34,.33,.28)
 }
 // Public bike racks
 shapes.wheel=new T.TorusGeometry(.192,.024,4,16)
 for(let i=0;i<9;i++){
 let x=11.96+i*.43,z=21.91
 box(steel,x,.372,z-.38,.104,.561,.097)
 box(jade,x,.68,z-.38,.13,.129,.129)
 if(i===2||i===6)continue
 for(let k of side)put('wheel',ink,x,.304,z+k*.34,1,1,1,pi/2)
 for(let [a,b] of [[[0,.34],[.34,.3]],[[0,.34],[-.34,.3]],[[0,.34],[.17,.66]],[[.17,.66],[.34,.3]],[[.17,.63],[-.29,.62]],[[-.34,.3],[-.251,.81]]])
 line(jade,[x,a[1],z+a[0]],[x,b[1],z+b[0]],.037)
 box(ink,x,.712,z+.17,.123,.066,.18)
 box(ink,x,.826,z-.25,.246,.047,.06)
 }
 // Public square and shaded tables
 for(let i=0;i<4;i++){
 let x=24.6+i*1.34,z=5.74
 cyl(steel,x,.68,z,.032,.049,1.34,7)
 cyl(i%2?ivory:0xc15f43,x,1.43,z,.062,.721,.292,8)
 cyl(wood,x,.54,z,.365,.36,.06,10)
 for(let s of side)cyl(wood,x+.48*s,.216,z,.138,.147,.318,7)
 }
 for(let x of [11.28,13.1,15.16]){
 bench(x,.19,5.051);box(stone,x,.267,4.398,1.652,.47,.696)
 for(let k=0;k<3;k++)bush(x-.56+.5*k,.672,4.43,.31)
 }
 shapes.sculpture=new T.TorusGeometry(.86,.141,7,36)
 box(stone,12.04,.231,2.57,2.241,.428,1.688)
 for(let a of side)put('sculpture',a>0?0xb36a37:steel,12.04,1.38,2.57,1.1,1,1,.61*a,0,.41)
 // Cascades, reeds, lit banks and riverside seats
 for(let k of side){
 for(let j=0;j<78;j++){
 let z=.88+rand()*21.45,x=river(z)+k*(2.62+rand()*.61)
 if(Math.abs(z-12)<1.88||Math.abs(z-17)<.76||Math.abs(z-19)<.56)continue
 for(let n=0;n<4;n++){
 let a=x+rand()*.18,b=z+rand()*.14
 line(n===0?0xc7ae64:0x778445,[a,level(b),b],[a+(rand()-.5)*.23,level(b)+.17+rand()*.4,b-.07],.021)
 }
 }
 for(let z of [5.33,20.5]){
 let x=river(z)+k*4.68
 bench(x,.093,z)
 // Low planting on the landward half of each seat, leaving the towpath clear.
 const u=x+.35*k
 box(0x967c60,u,.152,z-.376,.93,.185,.365)
 box(0x513b2c,u,.25,z-.376,.87,.038,.312)
 for(let i=-2;i<=2;i++){
  const v=u+i*.162
  put('orb',snow?0xf5edde:i%2?0x69793f:0x515f31,v,.29,z-.38,.135,.131+.03*cos(i*3),.139)
  if(!snow&&i%2)put('orb',0xe9b469,v,.393,z-.311,.046,.036,.045)
 }
 }
 for(let j=0;j<20;j++){
 let z=1+j*1.066
 box(glow,river(z)+k*3.872,.497,z,.083,.05,.147)
 }
 }
 for(let i=0;i<3*66*2;i++)rand()
 // The same exposed geology now wraps every side of the island.
 const outlet=river(23)
 for(const s of side){
  const end=outlet+s*3.54
  box(0x968775,end,.17,22.84,.46,.35,.52)
  box(stone,end,.453,22.84,.29,.36,.31)
  box(ink,end,.656,22.84,.36,.067,.361)
  box(glow,end,.71,22.84,.21,.048,.21)
  const spans=s<0?[[-30.53,end]]:[[end,9.96],[11.54,30.53]]
  for(const [a,b] of spans){
   const n=Math.ceil((b-a)/.86)
   for(let i=0;i<=n;i++)box(ink,a+(b-a)*i/n,.257,22.96,.041,.56,.045)
   for(const y of [.235,.5])box(y>.3?wood:ink,(a+b)/2,y,22.96,b-a,.035,.043)
  }
 }
 box(0x255763,outlet,.034,22.995,6.6,.167,.024)
 box(0x6b9999,outlet,.106,23.009,6.6,.022,.009)
 for(let i=0;i<198;i++){
 const x=14.53+rand()*15.58,z=i%2?-11.67+rand()*1.54:-20.54-rand()*1.24
 if(i%2&&(Math.abs(x-27.12)<1.06||Math.abs(x-19)<3.1))continue
 let y=height(x,z),high=(x<19.6?3.62:x<24.7?5.07:4.38)
 let crest=high*(.51+.36*rand())
 let top=Math.max(crest,y)
 put('rock', [0x6b645c,0x948772,0x786f5e][i%3],x,top*.42,z,.62+rand()*.4,top*.61,.53+rand()*.51,rand(),.08,.14)
 if(i%3===0)tree(x,z,top*.92,1.16+rand()*1.82)
 else bush(x,top,z,.45+rand()*.33)
 }
 for(let [x,y] of [[17.25,3.69],[27.15,4.42]]){
 for(let sideX of side){
 let xx=x+sideX*1.73
 cyl(steel,xx,y+1.29,-13.63,.043,.052,2.54,6)
 for(let s of side)box(0xa69a86,xx,y+1.07,-16.12+s*2.44,.161,2.34,.14)
 }
 box(0x324956,x,y+.95,-13.655,1.02,1.84,.12)
 box(0xf1e5c7,x,y+1.87,-13.42,1.83,.119,.72)
 box(glow,x,y+1.785,-13.44,1.43,.034,.37)
 for(let j=0;j<3;j++)box(stone,x,y+.138-j*.031,-13.45+j*.249,1.44,.137,.275)
 }
 // Summit stone beacon stacks
 for(let j=0;j<5;j++){
 const x=-5.72+j*.69,z=-14.21,y=10.14
 box(0x817965,x,y-.6,z,.697,1.41,1.001)
 cyl(0x62584f,x,y+.439,z,.238,.315,.769,12)
 cyl(0x282c29,x,y+.836,z,.172,.17,.026,10)
 for(let k=0;k<4;k++)cyl(0x998c78,x,y+.156+k*.178,z,.332-k*.021,.321-k*.021,.027,12)
 }
 // Bike route along Seongsu street
 for(let i=0;i<38;i++){
 let x=8.3+i*.626
 box(0x984e46,x,.069,21.19,.627,.059,.579)
 if(i%3===0)box(ivory,x,.109,21.47,.59,.019,.042)
 }
 for(let j=0;j<4;j++){
 let x=17.62+j*3.068
 bench(x,.1,21.83)
 for(let i of side)box(0x6c6c64,x+.842*i,.25,21.86,.25,.391,.51)
 }
 // Surface conduits and relay cabinets on the station roof
 box(0x5a696e,19,5.39,terminalZ,2.75,.23,2.55)
 for(let j=0;j<4;j++){
 let x=18.09+j*.619
 box(0x9fadae,x,5.72,terminalZ-.67,.438,.497,.676)
 for(let k=0;k<4;k++)box(ink,x,5.58+k*.08,terminalZ-.315,.352,.039,.021)
 }
 for(let s of side){
 let z=terminalZ+s*1.45
 parapet([17.31,5.327,z],[20.72,5.327,z],7)
 }
}
