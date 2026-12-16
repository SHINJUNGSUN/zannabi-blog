import {terrace} from './namsan.mjs'
// Heights in metres relative to the tower foot. Widths and plaza distances
// are estimated from photographs and compressed into the miniature streets.
export function summit({box,put,line,cyl,surface,night,snow,glow,glass,ink,slate,steel,ivory,stone,wood}){
 const {PI,cos,sin}=Math,turn=2*PI,step=turn/8,X=-3,Z=-11,H=10.21
 const Y=m=>H+m*20.4/236.7
 const polar=(a,r,y,x=X,z=Z)=>[x+sin(a)*r,y,z+cos(a)*r]
 const around=(n,f)=>{for(let i=0;i<n;i++)f(i*turn/n,i,(i+1)*turn/n)}
 const ring=(color,m,h,r,b=r,n=48)=>cyl(color,X,Y(m+h/2),Z,r,b,h*20.4/236.7,n)
 const pearl=0xe9e4d9,metal=0xb3bec3,red=0xc63327,blue=0x344857
 // Summit terrace and the recessed, glazed lower concourse
 for(const [x,z,r] of [[X,Z,3.94],[terrace.x,terrace.z,terrace.r]]){
  cyl(0x82776c,x,9.42,z,r-.08,r+.16,1.32,40)
  cyl(snow?0xf5f6f6:0xd0c5b5,x,H-.06-(x===X?0:.003),z,r,r,.12,40)
 }
 box(stone,-6.86,H-.094,-10.84,3.46,.18,4.62)
 for(let i=0;i<14;i++){
  const z=-12.94+i*.328
  box(i%4===0?0x968d82:0xb8ac9c,-6.48,H+.003,z,4.62,.008,i%4===0?.064:.017)
  for(let j=0;j<5;j++)box(0xb7ac9c,-8.48+j*.88+i%2*.44,H+.003,z+.164,.012,.008,.32)
 }
 // Solid stone base beneath the cable station, above the turning bay.
 box(0x887d70,.786,9.612,-10,.278,1.182,2.148)
 box(stone,.853,10.174,-10,.329,.102,2.29)
 for(let s of [-1,1]){
  box(blue,-.15,11.4,-10+s*1.21,1.83,2.39,.14)
  box(glass,-.15,11.67,-10+s*1.29,1.62,.84,.033)
  box(glow,.84,12.13,-10+s*.69,.057,.057,.61)
  box(steel,.59,11.79,-10+s*1.17,.13,1.47,.076)
 }
 box(slate,-.19,12.59,-10,2.37,.152,2.86)
 box(pearl,-.19,12.67,-10,2.29,.06,2.78)
 ring(blue,0,13.6,2.05)
 for(let j=0;j<2;j++){
  let m=j*6.8
  ring(glass,m+.4,5.37,2.072)
  ring(pearl,m+5.78,1.02,2.18)
  around(48,(a,i)=>box(i%4?ink:metal,...polar(a,2.086,Y(m+3.1)),i%4?.028:.076,.5,.044,a))
 }
 ring(ink,13.6,.7,2.22);ring(metal,14.3,.6,2.23)
 for(let i=0;i<5;i++)ring(i%2?stone:pearl,14.9+i*.82,.82,1.91-i*.22)
 for(let a of [-1.46,-.44,2.8]){
  box(ink,...polar(a,2.07,H+.29),.89,.56,.16,a)
  box(night?glow:ivory,...polar(a,2.29,H+.61),1.12,.072,.77,a)
  for(let s of [-1,1])box(steel,...polar(a+s*.163,2.55,H+.3),.042,.6,.042)
 }
 // Concrete shaft, service galleries and lower radial steelwork
 ring(night?0x66bace:pearl,18,82,.51,.62)
 for(let m of [49,56]){
  ring(blue,m,.66,.96);ring(metal,m+.68,.34,.96)
  around(24,(a,i,b)=>{
   line(steel,polar(a,.94,Y(m)),polar(a,.94,Y(m+2.6)),.018)
   line(metal,polar(a,.94,Y(m+2.55)),polar(b,.94,Y(m+2.55)),.016)
   if(i%3===0)line(steel,polar(a,.58,Y(m-3)),polar(a,.94,Y(m)),.027)
  })
 }
 ring(pearl,98,2,.607,.51);ring(blue,100,5,1.38,.6)
 for(let j=0;j<5;j++)ring(steel,100.1+j,.24,.66+j*.156)
 around(40,a=>line(0x82909b,polar(a,.62,Y(100)),polar(a,1.396,Y(105)),.028))
 // Four floors in two drums. Recessed window belts behind vertical fins.
 for(let [m,h,r,count] of [[105,17,1.398,48],[122,10.8,1.105,40]]){
  ring(metal,m,h,r-.04)
  for(let i=0;i<2;i++){
   let t=m+i*h/2
   ring(pearl,t,.53,r+.012)
   ring(blue,t+.53,h*.34,r)
   ring(night?glow:i?0x295067:0x4f8597,t+.79,h*.26,r+.009)
   ring(0x798894,t+h*.39,.31,r+.012)
  }
  around(count,(a,i)=>box(i%4?pearl:steel,...polar(a,r+.018,Y(m+h/2)),i%4?.027:.05,h*.0862,.049,a))
  // Individual bays break the continuous glow behind the mullions.
  around(count,(a,i,b)=>{
   const theta=(a+b)/2
   for(let j=0;j<2;j++){
    const k=(i*17+j*7+count)%13
    if(k<5)box(night?(k<3?0x42526a:0xd2a16c):(k<3?0x365368:0x79969c),...polar(theta,r+.012,Y(m+j*h/2+.79+h*.13)),r*turn/count-.033,h*.022,.015,theta)
   }
  })
  ring(blue,m+h*.5-.65,.56,r+.047)
  ring(pearl,m+h-.63,.63,r+.07)
 }
 ring(blue,132.8,2.9,.78,1.11);ring(metal,135.3,.4,.87)
 around(12,(a,i)=>{
  cyl(pearl,...polar(a,.71,Y(136.7)),.054,.054,.22,8)
  put('orb',i%3?ivory:0xff4522,...polar(a,.71,Y(138)),.059,.063,.059)
 })
 around(24,(a,i,b)=>{
  const p=(angle,h)=>polar(angle,.84,Y(135.7+h))
  line(steel,p(a,0),p(a,2.5),.018)
  for(const h of [1.2,2.5])line(pearl,p(a,h),p(b,h),.018)
  if(i%6===1){
   const at=(r,m)=>polar(a,r,Y(m))
   line(blue,at(.59,135.7),at(.59,140),.037)
   line(metal,at(.55,140),at(.81,141),.082)
   line(ink,at(.8,141),at(.84,141.15),.092)
  }
 })
 // 101 m antenna. Tapered open lattice, then stacked cylindrical radomes.
 const radius=m=>.464-(m-135.7)*.0066
 for(let j=0;j<12;j++){
  let m=135.7+4*j,c=j<4||j>7?red:pearl,r=radius(m),q=radius(m+4)
  ring(c,m,4,r*.48,q*.58,12)
  around(6,(a,i,b)=>{
   let A=polar(a,r,Y(m)),B=polar(b,r,Y(m)),C=polar(a,q,Y(m+4)),D=polar(b,q,Y(m+4))
   line(c,A,C,.044);line(c,A,B,.031);line(c,A,D,.023);line(c,B,C,.023)
   if(j%4===0&&i%2===0)box(pearl,...polar(a,r+.039,Y(m+2)),.085,.31,.061,a)
  })
  if(j%4===0)ring(steel,m,.6,r+.075)
 }
 for(let i=0;i<7;i++){
  let r=.162-i*.019,m=183.7+i*7.5
  ring(i%2?red:pearl,m,7.5,r,r,12);ring(blue,m,.5,r+.022,r+.022,12)
 }
 put('orb',0xff4522,X,Y(236.7),Z,.078,.078,.078)
 // Palgakjeong. Chords join adjacent hip ridges, with a rising corner
 // at each end and a concave slope down from the central finial.
 const px=-7.89,pz=-10.86,P=(a,r,h)=>polar(a-step/2,r,H+h,px,pz)
 const jade=0x126457,mint=0x5aa892,cinnabar=0xaa3829,ochre=0xeab667
 const base=(c,h,r,d)=>cyl(c,px,H+h,pz,r,r,d,8)
 for(let i=0;i<4;i++)base(i===3?0xe3d8c3:0xaca496,.045+.09*i,1.66-i*.112,.09)
 base(wood,.372,1.16,.054)
 for(let j=-5;j<=5;j++)box(0x593626,px+j*.166,H+.401,pz,.012,.006,2*Math.sqrt(1.046-(j*.166)**2))
 around(8,(a,i,b)=>{
  for(let k=1;k<6;k++){
   const u=(k/6),A=P(a,1.082,1.55),B=P(b,1.082,1.55)
   put('orb',k%2?ochre:mint,A[0]*(1-u)+B[0]*u,H+1.552,A[2]*(1-u)+B[2]*u,.047,.052,.047)
  }
 })
 function roof(u,v){
  const k=Math.floor(8*u),t=8*u-k,a=k*step,r=.053+1.571*v
  const y=2.62-.86*v+.295*v*v+.166*(2*t-1)**2*v**3
  let l=P(a,r,y),b=P(a+step,r,y)
  return l.map((x,i)=>x+(b[i]-x)*t)
 }
 surface('tilePalgak',80,10,roof,snow?0xe5ebed:0x263849)
 around(8,(a,i,b)=>{
  const column=(c,y,r,h)=>cyl(c,...P(a,1.086,y),r,r,h,12)
  column(stone,.445,.119,.132);column(cinnabar,1.01,.076,1.06)
  for(const [c,y,r,h] of [[jade,.555,.081,.071],[ochre,1.32,.082,.037],[mint,1.374,.085,.06],[jade,1.46,.101,.126]])column(c,y,r,h)
  for(let [c,h,w] of [[cinnabar,1.5,.118],[ochre,1.57,.037],[jade,1.65,.138],[mint,1.745,.057],[cinnabar,1.817,.099]]){
   line(c,P(a,1.086,h),P(b,1.086,h),w)
  }
  for(let j=0;j<4;j++){
   box(j%2?jade:cinnabar,...P(a,1.12+j*.065,1.539+.097*j),.24+j*.057,.089,.35,a-step/2)
   box(j%2?ochre:mint,...P(a,1.302+j*.065,1.545+.097*j),.175,.051,.026,a-step/2)
  }
  for(let j=0;j<10;j++){
   const u=(i+j/10)/8,next=u+1/80,offset=(u,h,v=1)=>{let p=roof(u,v);p[1]+=h;return p}
   for(let [h,c,w] of [[-.069,jade,.092],[-.122,cinnabar,.036],[-.018,steel,.041]])line(c,offset(u,h),offset(next,h),w)
   line(mint,offset(u,-.18,.64),offset(u,-.13),.044)
   put('orb',ivory,...offset(u,-.132,1.012),.024,.024,.024)
   for(let l=0;l<6;l++)line(j?snow?ivory:0x475765:0x9ca8b0,offset(u,j?.008:.031,l/6),offset(u,j?.008:.031,(l+1)/6),j?.025:.072)
  }
  put('orb',slate,...P(a,1.612,2.293),.053,.092,.053)
  put('orb',night?glow:ochre,...P(a,1.04,1.628),.053,.053,.053)
 })
 base(jade,1.857,1.165,.118)
 for(let j=0;j<5;j++)base(j%2?ink:slate,2.649+j*.083,.158-j*.025,.09)
 // Viewing rail with clusters of locks, benches and paving joints
 around(80,(a,i,b)=>{
  if(i>=10&&i<23||i>=34&&i<49||i>=50&&i<69)return
  const Q=(t,h)=>polar(t,3.805,H+h)
  line(ink,Q(a,0),Q(a,.396),.036)
  for(let h of [.09,.227,.39])line(h===.39?wood:ink,Q(a,h),Q(b,h),.033)
  if(i<11||i>=70)for(let k=0;k<6;k++)box([0xb52631,0xdb6358,ochre,0xe38a91,0x44aaa6][(i*7+k*3)%5],...Q(a+.013*k,.14+.049*((k+i*2)%4)),.052,.077,.063,a)
  if(i%6===0)put('orb',glow,...Q(a,.44),.053,.053,.053)
  if(i%2===0)line(0x9d9489,polar(a,2.17,H+.002),Q(a,.002),.016)
 })
 for(let a of [-.93,.64,2.21,-2.18]){
  for(let h of [.14,.29])box(wood,...polar(a,h>.2?3.465:3.38,H+h),.84,.059,h>.2?.054:.206,a)
  for(let s of [-1,1])box(ink,...polar(a+.089*s,3.45,H+.15),.046,.3,.085,a)
 }

 // Western stone terrace with a break for the steps to the hillside.
 const gap=Math.asin(.65/2.36)
 const R=(t,h)=>polar(t,2.36,H+h,terrace.x,terrace.z)
 for(const [start,end,n] of [[0,terrace.angle+gap,3],[terrace.angle-gap,-20*turn/32,15]]){
  for(let i=0;i<=n;i++){
   const a=start+(end-start)*i/n,b=a+(end-start)/n
   line(blue,R(a,0),R(a,.43),.04)
   if(i<n)for(let h of [.22,.43])line(h>.3?wood:steel,R(a,h),R(b,h),.04)
  }
 }
}
