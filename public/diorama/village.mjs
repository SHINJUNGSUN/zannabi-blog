// Local coordinates in each bay: u along the facade, v towards the street.
// The clear strips are shared with the layout regression test.
export const lanes=[
 [-14.83,-2.441,-14.83,-2.045],[-14.83,-2.045,-15.92,-2.045],[-15.92,-2.045,-20.15,-2.51],[-20.15,-2.51,-30.67,-2.51],
 [-24,-4.22,-24,-2.51],[-20.15,-2.51,-20.15,4.35],
 [-26.55,-2.51,-26.55,4.35],[-28.67,1.38,-20.15,1.38],
 [-20.15,4.22,-12.27,4.22],[-12.27,4.22,-11.97,5.02],[-11.97,5.02,-10.28,5.02],[-16.1,4.22,-16.1,1.48],
 [-27.41,4.22,-20.15,4.22]
]
export const houses=[
 // x,z,width,depth,beam height,rotation,front
 [-29.3,-.42,3.74,1.65,1.56,0,'tea'],
 [-23.46,-.37,4.18,1.71,1.77,0,'book'],
 [-16.12,-.15,4.67,1.88,1.96,0,'home'],
 [-29.99,2.67,1.86,1.16,1.27,Math.PI/2,'bakery'],
 [-21.76,2.8,1.68,1.05,1.31,-Math.PI/2,'studio']
]
export const plots=houses.map(([x,z,w,d,,,type])=>[x,z,...(['studio','bakery'].includes(type)?[d/2+.21,w/2+.21]:[w/2+.21,d/2+.21])])
export function village({box,put,line,cyl,surface,wood,ink,glow,night,snow,season,glass,slate}){
 const {cos,sin,abs,PI}=Math,side=[-1,1],timber=0x905231,dark=0x492a21,cream=0xf3dbb1,brass=0xcc944c
 const tile=snow?0xe3e7e9:0x283342,rib=snow?0xf2f5f8:0x506073
 const fine=(c,...p)=>put('carving',c,...p)
 let seed=432
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const frame=(x,z,a)=>(u,y,v)=>[x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a)]
 let id=0
 function roof(x,z,a,W,D,y,rise,gable=false){
  const P=frame(x,z,a),L=gable?W:Math.max(.17,W-D+.18)
  const corners=gable?2:4
  for(let f=0;f<corners;f++){
   const s=f%2?1:-1,n=Math.ceil((f<2?W:D)*12)
   function p(t,v,dy=0){
    const q=2*t-1
    const u=f<2?q*(L+(W-L)*v):s*(L+(W-L)*v)
    const depth=f<2?s*D*v:q*D*v
    const drop=1-Math.abs(depth/D)
    const h=f<2?rise*drop**2+.135*q*q*v*v+.063*q*q:rise*(1-v)**2+.135*q*q*v*v+.063
    return P(u,y+h+dy,depth)
   }
   surface('tileVillage'+id++,Math.max(6,Math.ceil(n/2)),6,p,tile)
   for(let i=0;i<=n;i++){
    const t=i/n
    for(let j=0;j<5;j++)line(i===0||i===n?0x697786:rib,p(t,j/5,.012),p(t,(j+1)/5,.012),i===0||i===n?.069:.031)
    if(i===n)continue
    const b=(i+1)/n
    line(dark,p(t,1,-.071),p(b,1,-.071),.106)
    line(rib,p(t,1),p(b,1),.048)
    // Exposed round rafter ends under the tile edge
    line(timber,p(t,.61,-.19),p(t,1,-.125),.058)
    fine(cream,...p(t,1.022,-.122),.047,.046,.045,a)
    fine(0x84919c,...p(t,1.019,.006),.041,.035,.043,a)
   }
  }
  for(let i=-10;i<10;i++){
   const crest=(t,h)=>P(L*t,y+rise+.063*t*t+h,0)
   line(slate,crest(i/10,.054),crest((i+1)/10,.054),.116)
   line(rib,crest(i/10,.122),crest((i+1)/10,.122),.065)
  }
  for(const k of side){
   box(ink,...P(k*L,y+rise+.17,0),.113,.162,.137,a,0,k*.15)
   if(gable)for(let j=-6;j<=6;j++){
    const v=j/6,h=rise*(1-abs(v))**2+.135*v*v+.08
    box(wood,...P(k*(W-.18),y+h/2-.081,D*v*.93),.066,h+.18,D*.164,a)
   }
  }
 }
 function lantern(x,y,z){
  box(ink,x,y+.15,z,.023,.19,.023)
  cyl(night?glow:0xffce83,x,y,z,.098,.098,.227,8)
  for(let s of side)cyl(dark,x,y+s*.119,z,.072,.072,.038,8)
 }
 function pot(x,z,h=.31,flower=false){
  cyl(0x995033,x,.09+h*.45,z,h*.42,h*.29,h*.89,8)
  cyl(0x633c2b,x,.09+h*.88,z,h*.47,h*.47,.053,8)
  for(let j=0;j<4;j++){
   const dx=cos(j*2.4)*h*.27,dz=sin(j*2.4)*h*.27
   put('orb',snow?0xd1ded5:j%2?0x486334:0x668241,x+dx,.11+h*(1+j*.083),z+dz,h*.37,h*.41,h*.39,j)
   if(flower&&!snow)put('orb',j%2?0xe28378:0xffdeb2,x+dx*1.6,.11+h*1.5,z+dz*1.6,.058,.064,.062)
  }
 }
 function home(x,z,w,d,h,a,type){
  const P=frame(x,z,a),front=d/2,privateHouse=type==='home',bays=Math.round(w/.97)
  const B=(c,u,y,v,l,b,t)=>box(c,...P(u,y,v),l,b,t,a)
  const F=(c,u,y,v,l,b,t)=>put("lattice",c,...P(u,y,v+Math.sign(v)*t/2),l,b,1,a)
  B(0x94877a,0,.18,0,w+.35,.24,d+.38)
  B(0xd8c7ac,0,.319,0,w+.37,.067,d+.39)
  B(cream,0,.34+h*.5,0,w,h,d)
  for(let s of side){
   const v=s*front
   B(wood,0,.391,v,w+.1,.135,.18)
   B(timber,0,h+.225,v,w+.17,.197,.212)
   B(dark,0,h+.366,v,w+.39,.109,.264)
   B(wood,s*w*.5,h/2+.36,0,.091,h,d*.104)
   for(let j=0;j<=bays;j++){
    const u=-w/2+w*j/bays
    B(wood,u,h*.5+.32,v,.115,h+.07,.148)
    B(dark,u,h+.174,v,.259,.078,.281)
    B(timber,u,h+.085,v,.171,.095,.225)
    B(0xbab1a3,u,.418,v,.164,.147,.205)
    if(j===bays)continue
    const l=w/bays-.115,m=u+w/bays*.5,isEntry=j===Math.floor(bays/2)&&s>0
    const pane=s<0||privateHouse?night?glow:0xffdda1:night?glow:0x526060
    const height=h-.39
    B(dark,m,.44+height/2,v+.026*s,l,height,.066)
    B(pane,m,.455+height/2,v+.064*s,l-.072,height-.087,.027)
    B(wood,m,.45+height/2,v+.093*s,.041,height,.044)
    for(let k of [.18,.81])B(timber,m,.445+height*k,v+.09*s,l,.043,.042)
    B(wood,m,.524,v+.084*s,l,.14,.059)
    for(let k=1;k<8;k++)if(k!==4&&(!isEntry||privateHouse||s<0))F(timber,m+(k/8-.5)*(l-.06),.456+height/2,v+.091*s,.018,height-.082,.023)
    for(let k of [.23,.28,.72,.77,.91])F(timber,m,.44+height*k,v+.093*s,l,.017,.025)
    if(isEntry){
     for(let k of side)F(brass,m+k*.069,.86,v+.125,.028,.158,.029)
     for(let k=0;k<2;k++)B(0xb6a38c,m,.244-.099*k,v+.253+.143*k,l+.156,.12,.16)
    }
   }
  }
  const u=w<3?-.46:-.91
  const shelf=(c,du,y,dx,dy,dz)=>B(c,u+du,y,front+.226,dx,dy,dz)
  const vessel=(c,du,y,r,b,h)=>cyl(c,...P(u+du,y,front+.227),r,b,h,10)
  if(type==='home'){
   for(const t of [-1,1]){
    for(const offset of [-.066,.066])B(t<0?dark:cream,t*.554+offset,.434,front+.23,.093,.058,.204)
    const at=(y,r,b,h)=>cyl(0x54362b,...P(t*1.64,y,front+.23),r,b,h,10)
    at(.531,.173,.116,.247);at(.716,.121,.173,.122);at(.794,.144,.154,.043)
   }
  }else{
   shelf(timber,0,.702,w<3?.58:.807,.058,.218)
   for(const t of [-1,1])shelf(wood,t*(w<3?.217:.32),.511,.043,.352,.151)
   if(type==='tea'){
    vessel(0x627b62,0,.809,.093,.114,.146)
    vessel(brass,0,.892,.056,.093,.038)
    shelf(0x627b62,.111,.856,.092,.048,.041)
    for(const t of [-1,1])vessel(cream,t*.256,.781,.06,.04,.092)
   }else if(type==='book'){
    for(const t of [-1,1])B(cream,u+t*.135,.784,front+.226,.268,.081,.21)
    B(0xbb3e2a,u,.829,front+.266,.027,.015,.277)
    B(0xbb3e2a,u,.769,front+.402,.027,.129,.015)
   }else if(type==='bakery'){
    for(const t of [-1,0,1]){
     put('orb',0xc58138,...P(u+t*.177,.792,front+.223),.084,.066,.09)
     shelf(cream,t*.177,.854,.021,.01,.083)
    }
   }else{
    for(const t of [-1,0,1]){
     vessel(t?cream:0x507468,t*.177,.828,.062,.074,.184)
     vessel(t?cream:0x507468,t*.177,.961,.031,.06,.082)
    }
   }
  }
  if(privateHouse){
   B(timber,0,.352,front+.22,w+.06,.094,.48)
   for(let i=0;i<24;i++)F(dark,(i-11.5)*w/24,.401,front+.22,.012,.008,.46)
  }else{
   for(const s of side)lantern(...P(s*(w/2-.19),h-.039,front+.279))
   if(w>3){
    B(0x473629,0,h-.043,front+.317,1.71,.375,.099)
    for(let s of side){const [px,,pz]=P(s*(w/2-.09),0,front+.39);pot(px,pz,.35,true)}
   }
  }
  roof(x,z,a,w/2+.427,d/2+.44,h+.531,privateHouse?.81:w>3?.702:.47,w<3)
 }
 // Paving stays flush with the last Namsan step and the library forecourt.
 box(snow?0xe7eaee:0xc7b49b,-22.04,.013,.23,19.48,.148,8.96)
 // Disjoint paving bays share a single grade. Borders end at the junctions.
 function pave(a,b,c,d,vertical=false,edges=''){
  const w=b-a,h=d-c,x=(a+b)/2,z=(c+d)/2
  box(0x827b71,x,-.04,z,w,.29,h)
  const n=Math.max(1,Math.round((vertical?h:w)/.49)),step=(vertical?h:w)/n
  const insetL=edges.includes('l')?.08:0,insetR=edges.includes('r')?.08:0
  const span=(vertical?w:h)-insetL-insetR,offset=(insetL-insetR)/2
  for(let j=0;j<n;j++){
   const u=(j+.5)*step
   function slab(color,v,width,top){
    box(color,vertical?x+v:a+u,top-.016,vertical?c+u:z+v,(vertical?width:step)-.012,.032,(vertical?step:width)-.012)
   }
   slab(snow?0xe5e5ea:[0xaea598,0xb7afa2,0xaaa297,0xb4aa9c,0xb0a99f][j%5],offset,span,.128)
   if(insetL)slab(0xd3c5ac,.04-(vertical?w:h)/2,.08,.136)
   if(insetR)slab(0xd3c5ac,(vertical?w:h)/2-.04,.08,.136)
  }
 }
 function row(z,ends,openings){
  for(let i=1;i<ends.length;i++)pave(ends[i-1],ends[i],z-.56,z+.56,false,openings[i-1])
 }
 row(-2.51,[-30.67,-27.11,-25.99,-24.56,-23.44,-20.71,-19.59,-16.48],['lr','l','lr','r','lr','l','lr'])
 pave(-16.48,-14.27,-3.07,-1.485,false,'lr')
 row(1.38,[-28.67,-27.11,-25.99,-20.71,-19.59],['lr','','lr',''])
 row(4.22,[-27.41,-27.11,-25.99,-20.71,-19.59,-16.66,-15.54,-12.83],['lr','r','lr','r','lr','r','lr'])
 for(const x of [-26.55,-20.15])for(const [a,b] of [[-1.95,.82],[1.94,3.66]])pave(x-.56,x+.56,a,b,true,'lr')
 pave(-24.56,-23.44,-4.22,-3.07,true,'lr')
 pave(-16.66,-15.54,1.48,3.66,true,'lr')
 pave(-12.83,-11.41,3.66,5.58,false,'lr')
 pave(-11.41,-10.78,4.46,5.58,false,'lr')
 pave(-10.78,-9.78,4.728,5.58,false,'r')
 houses.forEach(v=>home(...v))
 // Seoul brick-and-granite walls with lime joints, timber posts and coping.
 function wall(x,z,w,a=0){
  const P=frame(x,z,a),B=(c,u,y,v,l,h,d)=>box(c,...P(u,y,v),l,h,d,a)
  B(0xb8a895,0,.533,0,w,.901,.203)
  for(let i=0;i<6;i++){
   const n=Math.ceil(w/(i<3?.44:.276))
   for(let j=0;j<n;j++){
    const u=(j+.5)*w/n-w/2
    B((i<3?[0x88837a,0x797672,0x928d87]:[0x984b35,0xb75b3a,0xa26046])[(i+j)%3],u,.186+i*.138,0,w/n-.018,.12,.233)
   }
  }
  for(const s of side){
   B(wood,s*(w/2-.054),.563,0,.104,.93,.26)
   box(tile,...P(0,1.033,s*.11),w,.078,.31,a,s*.33)
  }
  for(let j=0;j<w;j+=.133)fine(rib,...P(j-w/2,1.082,0),.043,.052,.46,a)
  B(slate,0,1.139,0,w+.05,.087,.081)
 }
 wall(-18.23,3.06,2.23);wall(-14.02,3.06,2.17)
 wall(-19.26,.97,4.03,PI/2);wall(-13.03,.94,4.14,PI/2)
 // Open gate with double plank doors swung inward and studded iron straps.
 for(let s of side){
  const x=-16.1+s*.887
  box(wood,x,.954,3.06,.164,1.73,.174)
  box(0xb3a695,x,.212,3.06,.241,.265,.237)
  for(let i=0;i<6;i++)box(i%2?timber:wood,x,.886,2.88-i*.12,.101,1.46,.116)
  for(let y of [.36,1.31]){
   box(ink,x-s*.057,y,2.583,.029,.064,.737)
   for(let j=0;j<4;j++)fine(brass,x-s*.077,y,2.33+j*.16,.026,.03,.031)
  }
  lantern(x,1.391,3.264)
 }
 box(dark,-16.1,1.739,3.176,2.11,.238,.611)
 box(0x33251f,-16.1,1.648,3.488,1.19,.282,.052)
 roof(-16.1,3.06,0,1.28,.548,1.991,.421,true)
 for(let i=0;i<6;i++){
  const x=-18.81+i%3*.356,z=2.21+Math.floor(i/3)*.35,h=.24+random()*.21
  cyl(0x50332a,x,.08+h*.48,z,.133,.11,h,10)
  cyl(0x754532,x,.08+h*.54,z,.16,.151,h*.49,10)
  cyl(0x36231e,x,.098+h,z,.152,.152,.052,10)
 }
 for(let [x,z] of [[-18.97,1.4],[-13.55,2.48],[-14.6,1.64],[-22.8,3.24],[-30.55,3.6],[-21.04,.7],[-27.65,2.13]])pot(x,z,.38,true)
 // Ikseon tea court: parasol, stools, cups, a low table and festoon lights.
 for(let x of [-28.2,-24.18]){
  const z=2.82
  cyl(wood,x,.91,z,.029,.033,1.64,8)
  cyl(x<-26?0xba4936:0xe0ab58,x,1.746,z,.127,.773,.312,12)
  cyl(wood,x,.536,z,.41,.41,.079,12)
  for(let s of side){
   cyl(dark,x+s*.527,.263,z,.15,.125,.339,8)
   cyl(cream,x+s*.191,.618,z,.044,.039,.091,8)
  }
 }
 for(let [x,u] of [[-28.32,-27.15],[-25.46,-22.62]]){
  const p=t=>[x+(u-x)*t,2.12-.146*sin(PI*t),.811+1.86*t]
  for(let i=0;i<8;i++){
   line(ink,p(i/8),p((i+1)/8),.018)
   put('orb',glow,...p(i/8),.047,.058,.047)
  }
  box(wood,u,1.098,2.671,.051,2.07,.051)
 }
 // Street furniture sits in the bays between paths, outside the walking strip.
 function maple(x,z,h){
  const trunk=[x+.11,.09+h*.55,z-.06]
  line(dark,[x,.08,z],trunk,.116)
  const tones={spring:[0xffcabf,0xffe4ce,0xcf878a],summer:[0x427447,0x649439,0x8eb04d],fall:[0xb43d1e,0xeb6b21,0xe7ac23],winter:[0x727758,0x495740,0x6d6752]}[season]
  for(let i=0;i<7;i++){
   const a=i*2.4,p=[x+cos(a)*.39,h*(.69+i*.054),z+sin(a)*.34]
   line(wood,trunk,p,.05)
   if(season==='winter'){
    for(let s of side)line(wood,p,[p[0]+.19*cos(a+s),p[1]+.24,p[2]+.19*sin(a+s)],.022)
    continue
   }
   put('leaf',snow?0xe1e5e9:tones[i%3],...p,.47,.37,.48,a)
  }
 }
 maple(-18.51,1.76,2.24);maple(-13.87,2.09,2.08);maple(-25.54,2.67,1.95)
 maple(-30.94,3.67,2.31)
 // Side slats, fabric sunshades and a freestanding book display.
 for(const [x,z,w,d,h,a,type] of houses){
  const P=frame(x,z,a)
  for(const s of side){
   box(wood,...P(s*w/2,.51,0),.124,.25,d,a)
   box(wood,...P(s*w/2,h+.241,0),.132,.155,d,a)
   for(let k=-2;k<=2;k++)fine(timber,...P(s*(w/2+.024),h*.48+.427,d*.164*k),.055,h-.364,.049,a)
  }
  if(type==='tea'||type==='book'){
   const col=type==='tea'?0xa4482e:0x2f584b
   for(let j=0;j<3;j++)box(col,...P(w*.279+.213*(j-1),h-.319,d/2+.217),.202,.387,.032,a,.041)
   box(ink,...P(w*.279,h-.1,d/2+.205),.756,.039,.049,a)
   for(let j=0;j<3;j++)fine(cream,...P(w*.279+.213*(j-1),h-.449,d/2+.24),.171,.033,.022,a)
  }
 }
 box(dark,-24.7,.441,.711,.99,.692,.332)
 for(let j=0;j<2;j++){
  box(timber,-24.7,.244+.25*j,.811,.96,.042,.239)
  for(let i=0;i<12;i++){
   const h=.129+random()*.083
   fine([0xe5ca8c,0xa94426,0x537467,0xead6bb,0x1e384a][(i+j)%5],-25.1+i*.073,.27+j*.25+h/2,.886,.065,h,.093)
  }
 }
 for(let x of [-28.3,-24.21]){
  for(let j=0;j<3;j++)box(wood,x-.48,.375+j*.049,2.078,.42,.052,.247)
  box(ink,x-.48,.259,2.078,.167,.32,.129)
 }
 for(const [x,z,c] of [[-28.89,2.26,0x304339],[-23.65,2.11,0xca6b35],[-23.31,2.2,0xf4d099],[-17.25,1.91,0x7a4135],[-16.91,1.87,0x415369],[-27.54,.85,0x384657],[-21.64,-1.78,0x945a47]]){
  for(const s of side)box(ink,x+s*.047,.191,z,.054,.203,.058,0,.133*s)
  cyl(c,x,.388,z,.095,.087,.224,6)
  put('orb',0xf3b382,x,.569,z,.088,.099,.089)
  put('orb',ink,x,.623,z-.021,.09,.065,.097)
 }
 // Narrow stone gutters and decorative brickwork on the back street.
 for(let j=0;j<8;j++){
  const x=-30.25+j*2.19
  box(0x887d70,x,.116,-1.836,2.17,.052,.101)
  for(let k=0;k<5;k++)fine(ink,x+k*.057,.144,-1.836,.027,.009,.083)
 }
 for(const [x,z] of [[-27.29,-1.54],[-25.24,-1.63],[-21.44,-1.54],[-18.59,-1.516],[-13.42,-1.51]])pot(x,z,.39,true)
 // Patterned chimneys, flower ledges and planted corners facing the library.
 for(const [x,z,h] of [[-30.81,-1.48,2.67],[-21.84,-1.49,2.86],[-18.18,-1.444,3.07]]){
  box(0x907966,x,h*.5,z,.356,h,.336)
  for(let i=0;i<9;i++){
   box(i%2?0xb86b50:0xceb99e,x,h-.107-i*.211,z,.373,.176,.348)
   for(const s of side)fine(i%2?cream:wood,x+s*.086,h-.107-i*.211,z+.179,.048,.136,.024,0,0,s*.51)
  }
  box(0x493731,x,h+.09,z,.225,.26,.236)
  for(let s of side)box(timber,x+s*.168,h+.102,z,.06,.23,.294)
  box(tile,x,h+.22,z,.519,.081,.474)
  box(rib,x,h+.282,z,.365,.058,.32)
 }
 for(let x of [-29.27,-22.05,-18.14]){
  box(0x84776d,x,.23,-3.61,2.07,.291,.519)
  box(0x654934,x,.382,-3.61,1.968,.055,.441)
  for(let j=0;j<9;j++){
   const u=x-.867+j*.217
   put('orb',snow?0xe3e9ef:j%2?0x405e2c:0x607d3d,u,.49,-3.61,.201,.204,.196,j)
   if(!snow&&season!=='winter')for(let n=0;n<3;n++)put('orb',n%2?0xffdfa9:0xd67954,u+.083*cos(j+n*2),.647,-3.61+.131*sin(j+n*2),.056,.048,.051)
  }
  box(ink,x-1.086,.836,-3.61,.052,1.516,.052)
  lantern(x-1.086,1.528,-3.61)
  box(slate,x-1.086,1.681,-3.61,.256,.057,.244)
 }
 for(const s of side){
  // Stone plinths and iron door pulls on the inner faces.
  for(let j=0;j<8;j++){
   const p=t=>[-16.1+s*.798,.963+.068*cos(t),2.42+.068*sin(t)]
   line(ink,p(j*PI/4),p((j+1)*PI/4),.019)
  }
  fine(brass,-16.1+s*.793,1.034,2.42,.061,.057,.05)
 }
}
