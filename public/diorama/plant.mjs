export function plant(box,line,glow){
 const graphite=0x182535,metal=0x77878d,teal=0x2db9b8,amber=0xf19748
 const B=(c,x,y,w,h,d=.048,z=23.728)=>box(c,x,y,z,w,h,d)
 // Raised floor with inspection tiles and suspended ladder tray.
 B(graphite,0,-4.37,27.91,.08,.74,23.65)
 for(let i=-13;i<=13;i++){
  B(metal,i,-4.305,.97,.041,.65,23.646)
  B(metal,i,-.94,.044,.267,.228,23.56)
 }
 for(let i=0;i<3;i++)B([teal,graphite,amber][i],-.82,-.865-i*.087,25.96,.059,.068)
 for(let i=-12;i<=11;i+=1.35){
  if(Math.abs(i)>10||Math.abs(i)<1.3||Math.abs(i-6)<.6)continue
  for(const s of [-1,1])B(metal,i+s*.526,-2.745,.025,2.71,.026,23.601)
  B(0xc6d3cb,i+.389,-2.76,.042,.38,.054,23.633)
  for(let j=0;j<13;j++){
   const y=-4+j*.207
   B(graphite,i+.007,y,.373,.062,.026,23.598)
   for(let k=0;k<3;k++)B(k===0?teal:metal,i-.102+k*.1,y,.052,.029,.023,23.617)
  }
  for(let j=0;j<3;j++){
   const x=i-.31+j*.114
   line([amber,teal,0x638fce][j],[x,-1.06,23.73],[x,-1.28,23.79],.026)
   line([amber,teal,0x638fce][j],[x,-1.28,23.79],[x+.142,-1.51,23.654],.024)
  }
 }
 // Intake grille, return pipes and service handles.
 B(graphite,-12.04,-2.703,3.54,3.096,.318,23.5)
 for(let i=0;i<12;i++)B(metal,-13.51,-3.903+.219*i,.449,.061)
 for(let i=0;i<2;i++){
  const x=-10.388-i*.18,c=i?amber:teal
  B(c,x,-2.656,.092,3.194,.086)
  for(let k=0;k<6;k++)B(metal,x,-1.324-k*.522,.137,.075,.126)
 }
 for(let j=0;j<2;j++){
  B(metal,-11.985,-1.919-j*1.479,2.289,1.373,.056,23.682)
  for(const x of [-12.518,-11.444]){
   const y=-1.924-j*1.479
   B(graphite,x,y,1.033,1.254,.067,23.738)
   for(let k=0;k<9;k++)B(0x384c59,x,y-.49+k*.122,.99,.016,.018,23.921)
  }
 }
 // Console in the gap alongside rack row B.
 B(graphite,5.988,-2.735,1.395,3.084,.215,23.494)
 for(let j=0;j<2;j++){
  B(metal,5.99,-1.905-j*.792,1.238,.718,.085)
  B(0x102834,5.99,-1.905-j*.792,1.18,.65,.026,23.792)
 }
 B(metal,6,-3.87,1.371,.857,.357,23.583)
 B(graphite,6,-3.379,1.483,.089,.434,23.696)
 B(0x9cadac,5.845,-3.312,.623,.039,.117,23.808)
 for(let k=0;k<7;k++)B(graphite,5.584+k*.087,-3.281,.065,.025,.077,23.8)
 B(glow,6,-1.296,1.13,.045,.097)
}
