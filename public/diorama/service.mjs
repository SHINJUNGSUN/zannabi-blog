const clamp=x=>Math.min(1,Math.max(0,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const ramp=(v,a,b)=>smooth((v-a)/(b-a))
const band=(v,a,b,c,d)=>ramp(v,a,b)-ramp(v,c,d)
export function shiftAt(t){
 const p=(t%16+16)%16
 const floor=band(p,3.25,6.05,10.85,13.65)
 const upper=1-band(p,2.55,3.18,13.78,14.4)
 const lower=band(p,6.16,6.78,10.12,10.74)
 const entry=band(p,.13,2.43,14.51,15.96)
 const exit=band(p,6.87,7.97,8.97,10.03)
 const door=band(p,.88,2.2,12.44,13.84)
 const carry=band(p,3.48,5.51,8.19,10.57)
 const pull=band(p,2.45,3.48,10.57,11.81)
 const swap=ramp(p,5.57,6.37),take=ramp(p,7.12,7.99)
 return {p,floor,upper,lower,entry,exit,door,carry,pull,swap,take,ready:p>=12.13||p<.49}
}
export const panelSignal=(t,start,still)=>start==null?0:still?1:band(t-start,0,2.1,9.3,10.1)
export const litCount=strength=>Math.round(42*strength)
const ink=0x192d38,steel=0x8598a0,ivory=0xf2e5c9,amber=0xffae42,aqua=0x4ee3cb,brick=0xc45536
const letters={D:'65556',E:'74747',P:'75744',T:'72222',H:'55755',O:'75557',U:'55557',G:'74757'}

export function fitout(box,line,glow){
 const B=(c,x,y,w,h,d=.052,z=23.79)=>box(c,x,y,z,w,h,d)
 // Cable ladder and exposed raceway under the inspection aisle.
 for(let i=0;i<32;i++){
  B(steel,-9.89+i*.245,-.969,.026,.302,.029,23.786)
  B(steel,-9.89+i*.245,-4.505,.041,.233,.054,23.805)
 }
 for(let i=0;i<3;i++)B([amber,0x4787c6,aqua][i],-6.136,-4.436-i*.068,7.68,.04,.045,23.838)
 for(const side of [-1,1]){
  B(steel,-7.95+side*.564,-2.75,.049,2.957,.122,23.72)
  B(ink,-7.95+side*.233,-3.77,.043,.042,.495,23.829)
 }
 B(0x344550,-7.529,-4.339,4.469,.103,1.443,24.204)
 for(let i=0;i<11;i++){
  const x=-9.54+i*.403
  B(steel,x,-4.279,.389,.017,1.22,24.241)
  B(i%2?amber:ink,x,-4.347,.401,.049,.038,24.936)
 }
 // Two-level cart. Two shelf heights leave room for a second module.
 for(const side of [-1,1]){
  const x=-6.526+side*.403
  B(steel,x,-3.898,.043,.634,.043,23.954)
  B(ink,x,-4.216,.144,.135,.107,24.014)
  B(steel,x,-4.216,.067,.067,.038,24.083)
 }
 B(ink,-6.526,-4.159,.864,.033,.467,23.984)
 B(amber,-6.023,-3.608,.215,.049,.069,23.971)
 B(ink,-6.047,-3.861,.108,.212,.126,23.98)
 // External shaft and the footbridge from the bicycle promenade.
 B(ink,10.75,-2.18,1.55,4.243,.112,23.844)
 B(steel,10.75,.016,1.52,.078,1.504,23.012)
 B(ink,10.75,-4.365,2.024,.159,1.831,24.401)
 for(const side of [-1,1]){
  const x=10.75+.716*side
  B(steel,x,-1.415,.086,6.13,.205,24.247)
  B(ink,x,.309,.047,.54,.051,22.727)
  B(ink,x,.51,.054,.049,1.167,23.09)
  B(amber,x,.301,.041,.032,1.167,23.09)
  B(steel,x,1.011,.078,1.12,.098,23.562)
  for(let j=0;j<15;j++)B(j%3?steel:amber,x,-4.152+j*.378,.113,.051,.269,24.247)
 }
 B(0x23505c,10.75,1.564,1.739,.147,1.204,24.045)
 B(glow,10.75,1.476,1.086,.044,.092,24.588)
 B(0x263841,10.75,1.305,.625,.225,.081,24.557)
 for(const s of [-1,1])for(const k of [-1,1])
  box(s<0?aqua:amber,10.75+s*.131+k*.043,1.304,24.604,.116,.028,.026,0,0,.86*s*k)
 // A brass nameplate above the original seven-segment 42.
 B(ink,12.889,-1.021,2.191,.394,.058,23.851)
 let x=11.899
 for(const ch of 'DEEP THOUGHT'){
  if(ch===' '){x+=.091;continue}
  for(let r=0;r<5;r++)for(let c=0;c<3;c++)if(Number(letters[ch][r])&(4>>c))
   B(0xf6c580,x+c*.046,-.924-r*.049,.041,.045,.018,23.896)
  x+=.177
 }
 B(ink,12.9,-3.463,1.969,1.334,.081,23.707)
 for(const s of [-1,1])B(steel,12.9+.962*s,-3.463,.03,1.334,.08,23.765)
}
export function serviceTeam({at,b,dot,segment,person,gait},t,signal){
 const {p,floor,upper,lower,entry,exit,door,carry,pull,swap,take,ready}=shiftAt(t)
 const {sin,PI}=Math
 // A folding rack door swings out towards the left aisle.
 at(-8.505,-2.755,23.837,-door*1.89)
 for(const side of [0,1])b(ink,side*1.09,0,0,.052,2.904,.054)
 for(let i=0;i<16;i++)b(0x344d57,.546,-1.423+i*.19,0,1.094,.024,.035)
 for(let i=0;i<6;i++)b(ink,.116+.17*i,0,0,.016,2.834,.023)
 b(steel,1.016,-.672,.063,.052,.335,.084)
 at(-7.95,-4.278,23.81)
 for(let i=0;i<5;i++)dot(ready?aqua:i===Math.floor(t*5)%5?amber:0x764929,-.336+i*.149,2.939,.055,.039)
 const walk=Math.sin(carry*PI*8)
 const reach=band(p,2.25,2.62,11.85,12.34),hand=.461+.092*reach-.298*band(p,5.57,6.37,6.53,7.12)+.068*band(p,6.53,7.12,7.2,8.02)
 const safe=1-band(p,2.12,2.86,11.88,12.53)
 const x=-7.95+carry*1.424,z=24.072+.211*pull+.128*carry
 at(x+.736*safe,-4.278,z,PI+.53*safe)
 gait(walk)
 person(36,0x468c91,-.172,hand,.172,hand,.72*carry,.64*reach,true)
 gait(0)
 b(ivory,0,.528,-.091,.191,.043,.017)
 // First tray travels to the lower shelf. The second leaves the top shelf.
 for(let i=0;i<2;i++){
  const shelf=i?1-take:swap
  const cycle=PI*ramp(p,12.18,15.59)
  const shelfY=-3.8365+(i?1:-1)*.1825*Math.cos(cycle)
  const shelfZ=23.969+(i?-1:1)*.231*Math.sin(cycle)
  at(-6.526,shelfY-.087,shelfZ)
  b(0x387c83,0,0,0,.768,.054,.406)
  for(const side of [-1,1])segment(steel,side*.373,0,0,side*.373,-3.9235-(shelfY-.087),23.969-shelfZ,.029)
  const y=(-3.746+.038*pull)*(1-shelf)+shelf*shelfY
  at(x*(1-shelf)-6.526*shelf,y,(23.729+.345*pull+.067*carry)*(1-shelf)+shelf*shelfZ)
  b(steel,0,0,0,.537,.107,.301)
  b(ink,0,0,.157,.517,.093,.018)
  for(let k=-2;k<=2;k++)b(k===-2?((i+Math.floor(t/16))%2?aqua:amber):steel,k*.091,0,.173,.058,.041,.017)
 }
 // The second engineer watches the status strip, then acknowledges the repair.
 const ok=band(p,12.17,12.83,14.36,15.11)
 at(-5.682-.116*ok,-4.278,24.076,-1.07)
 person(37,brick,-.168,.423,.157,.417+.235*ok,-.71,.26+.49*ok,true)
 b(ink,-.188,.455,.194,.233,.315,.031)
 b(ready?aqua:amber,-.188,.461,.217,.182,.232,.017)
 // Interlocked landing gates remain at the promenade when the car descends.
 at(10.75,.056,23.66)
 for(const k of [-1,1]){
  const u=k*(.289+.309*upper)
  b(0x265262,u,.265,0,.574,.53,.045)
  b(steel,u,.819,0,.563,.042,.043)
  b(amber,u,.505,0,.575,.045,.056)
  for(const s of [-1,1])b(steel,u+s*.255,.68,0,.033,.315,.032)
  dot(upper>.99?aqua:amber,k*.686,.938,.012,.046)
 }
 // Vertical transport. Door travel is disjoint from the hoist interval.
 const y=.056-4.334*floor
 at(10.75,y,24.158)
 b(steel,0,-.041,0,1.332,.082,.794)
 b(0x21485a,0,1.146,0,1.333,.094,.805)
 b(amber,0,-.017,.413,1.31,.053,.028)
 for(const k of [-1,1]){
  b(0x3b646d,k*.613,.552,0,.076,1.116,.717)
  b(steel,k*.441,(Math.max(.01,.334-y))*.5+1.144,0,.024,Math.max(.01,.334-y),.024)
  for(const rear of [0,1]){
   const u=k*(.272+.276*(rear?upper:lower)),v=rear?-.368:.365
   b(0x265262,u,.143,v,.536,.286,.032)
   for(const s of [-1,1])b(steel,u+s*.253,.686,v,.029,.836,.032)
   b(amber,u,.947,v,.517,.022,.031)
  }
 }
 const stride=sin(entry*PI*10)+sin(exit*PI*6)
 const heading=PI*(ramp(p,8,8.93)-ramp(p,15.61,16))
 at(10.75,y,22.47+1.65*entry+.778*exit,heading)
 gait(stride)
 person(38,0x3d6992,-.151,.438,.153,.414,-.48*exit,.34,true)
 gait(0)
 b(amber,0,.379,.179,.309,.204,.103)
 b(ink,0,.42,.239,.294,.027,.017)
 at(12.9,-3.448,23.807)
 const n=litCount(signal)
 for(let i=0;i<42;i++){
  const k=i%6,r=Math.floor(i/6)
  b(i<n?(k%2?0x63e8d1:0xffbf64):i===Math.floor(t*2)%42?0x548f98:0x283f49,(k-2.5)*.242,.504-r*.127,0,.162,.067,.039)
 }
 for(let k=0;k<6;k++){
  const x=(k-2.5)*.242,c=n===42?ivory:0x58747b
  if(k%2){
   for(const s of [-1,1]){
    b(c,x+s*.04,-.473,0,.022,.161,.031)
    b(c,x,-.473+s*.071,0,.087,.022,.031)
   }
  }else b(c,x,-.473,0,.027,.161,.031)
 }
}
