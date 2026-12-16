// Local origin at the front glass of each display bay. Leave the middle door clear.
export function display(i,j,x,z,{box,cyl,put}){
 const oak=0x875538,cream=0xf6e0b5,ink=0x233238,red=0xb63f30,teal=0x226255,gold=0xe0aa40
 const colors=[teal,red,gold,0x507093,cream,0xad6142]
 const b=(c,u,y,w,h,d=.09,v=.09,a=0)=>box(c,x+u,y,z+v,w,h,d,0,0,a)
 const pot=(c,u,y,r,h,v=.09,base=r)=>cyl(c,x+u,y,z+v,r,base,h,9)
 const disc=(c,u,y,r,v=.16)=>put('tyre',c,x+u,y,z+v,r,r,.013)
 const ball=(c,u,y,r,v=.1)=>put('orb',c,x+u,y,z+v,r,r,r)
 const shelf=(y)=>b(oak,0,y,i<5?.543:.689,.045,.228,.109)
 if(i===0){
  shelf(.42)
  b(colors[j],-.065,.688,.315,.426,.078,.083,-.106)
  b(cream,-.073,.77,.203,.066,.009,.128,-.106)
  b(red,-.006,.47,.024,.127,.012,.13)
  b(cream,-.11,.51,.141,.079,.015,.211)
  b(ink,-.11,.515,.092,.01,.01,.224)
  pot(cream,.179,.52,.061,.141)
  b(ink,.179,.592,.097,.006,.083)
  b(cream,.245,.548,.055,.051,.035)
  shelf(.97)
  for(let n=0;n<4;n++)b(colors[(n+j)%6],-.178+n*.115,1.121,.096,.24-.027*(n%3),.154)
 }else if(i===1){
  shelf(.44)
  for(let n=0;n<5;n++){
   b(colors[(n+j)%6],-.11,.499+n*.062,.245,.055,.15)
   b(cream,-.11,.499+n*.062,.174,.031,.01,.169)
   const u=.087+n*.031,h=.235+(n+j)%3*.056
   b(colors[n],u,.61+h/2,.024,h,.024)
   pot(cream,u,.623+h,.001,.04,.09,.012)
  }
  pot(j%2?red:teal,.151,.555,.091,.192)
  shelf(1.018)
  for(let n=0;n<6;n++)b(colors[n],-.19+n*.076,1.129,.064,.176,.14)
 }else if(i===2){
  b(ink,0,1.276,.544,.027,.04)
  b(cream,0,1.201,.019,.139,.023)
  for(const s of [-1,1]){
   b(oak,s*.098,1.075,.238,.021,.034,.089,-s*.46)
   b(j===1?cream:0x658dab,s*.174,.857,.096,.36,.082,.09,s*.23)
  }
  b(j===1?cream:0x658dab,0,.809,.292,.503,.112)
  b(ink,0,.819,.012,.464,.015,.156)
  for(const s of [-1,1])b(0xe4dfcb,s*.045,1.035,.064,.127,.021,.165,-s*.64)
 }else if(i===3){
  for(const s of [-1,1])b(ink,s*.112,.566,.027,.676,.035,.107,s*.34)
  b(ink,0,.567,.022,.652)
  b(ink,0,.944,.389,.235,.19)
  b(cream,0,1.056,.398,.04,.194)
  b(ink,-.094,1.137,.156,.119)
  b(cream,-.094,1.14,.125,.076,.019,.147)
  disc(0x969594,.04,.941,.118,.203);disc(ink,.04,.941,.095,.227);disc(0x497687,.04,.941,.055,.253)
  disc(cream,.016,.974,.013,.27)
 }else if(i===4){
  shelf(.423)
  pot(j%2?teal:0xad6e46,0,.597,.14,.321,.136,.093)
  pot(cream,0,.78,.192,.239,.136,.093)
  for(let n=-2;n<=2;n++){
   const u=n*.088,h=1.18-.056*Math.abs(n)
   b(teal,u*.5,.907,.015,.43,.023,.137,-n*.199)
   ball(0x547347,u,.982,.048,.14)
   for(let k=0;k<5;k++)ball([0xdd6356,0xe99e35,cream,0xbd5475,0xf0c572][j],u+.045*Math.cos(k*1.257),h+.045*Math.sin(k*1.257),.038,.158)
   ball(gold,u,h,.028,.19)
  }
 }else if(i===5){
  shelf(.42)
  b(teal,0,.69,.53,.48,.2)
  b(ink,0,.746,.401,.12,.04,.2)
  for(let n=0;n<4;n++){
   b(cream,.012*n,.51+n*.045,.359,.041,.102,.235)
   b([0x2386a9,0xcf4277,gold,ink][n],-.182+n*.121,1.027,.099,.193,.145)
  }
  b(cream,0,.722,.33,.018,.183,.262)
 }else if(i===6){
  for(const y of [.38,.795]){
   shelf(y)
   for(let n=0;n<3;n++)b(oak,0,y+.057+n*.054,.634,.042,.024,.222)
   for(const a of [-1,1])b(oak,a*.296,y+.123,.044,.231,.227)
   for(let n=-1;n<=1;n++){
    ball([0xde5731,0x92ab4c,0xec9e24][(j+n+2)%3],n*.168,y+.221,.089)
    b(teal,n*.168,y+.313,.061,.029,.033,.093,.45)
   }
   b(cream,.103,y+.119,.146,.089,.009,.24)
   b(ink,.103,y+.129,.094,.012,.008,.249)
  }
 }else if(i===7){
  shelf(.405)
  b(ink,0,.578,.561,.301,.179)
  b(0xbdab89,0,.626,.546,.071,.019,.184)
  for(let n=-2;n<=2;n++)disc(cream,n*.097,.53,.029,.208)
  b(colors[j],0,1.012,.536,.535,.076)
  disc(ink,0,1.016,.245);disc(red,0,1.016,.078,.18);disc(cream,0,1.016,.016,.2)
 }else{
  b(cream,0,.487,.425,.463,.206)
  b(ink,0,.729,.459,.046,.23)
  // Moving sculptures are drawn by activities.
 }
}
