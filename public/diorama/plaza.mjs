// The plaza lies between the bench row and the reserved pedestrian lane at z=7.35.
const {sin,cos,PI}=Math
export const square={x:13.86,z:5.94,y:.042}
export const treeX=14.96,treeZ=5.88
const branch=(i)=>{
 const a=i*2.4
 return [treeX+.63*cos(a),1.46+.124*(i%5),treeZ+.46*sin(a)]
}
export function leafStart(i){
 const [x,y,z]=branch(i%11)
 return [x+.27*sin(i*1.8),y+.175*cos(i*1.54),z+.15*sin(i*4.15)]
}
export function plaza({season,snow,night,box,cyl,put,line,ink,ivory,glow,steel}){
 const winter=season==='winter',wood=0x814028,cream=0xffdf9a
 const {x:X,y:Y,z:Z}=square
 function B(c,x,y,z,w,h,d,a=0){box(c,X+x,Y+y,Z+z,w,h,d,0,0,a)}
 function L(c,x,y,u,v,z,w){line(c,[X+x,Y+y,Z+z],[X+u,Y+v,Z+z],w)}
 // Low stone coping and the insect garden beside the bench.
 for(let i=0;i<4;i++){
  const u=15.306+i*.218
  for(let k=0;k<3;k++)box((i+k)%2?0x947b67:0xab9178,u,.115+.128*k,5.891,.212,.124,.31)
  box(snow?0xf0f3eb:0x625649,u,.468,5.891,.219,.123,.382)
 }
 box(0x98674a,11.44,.151,6.235,1.411,.217,.44)
 box(snow?0xeaf2f0:0x4b392c,11.44,.261,6.235,1.332,.021,.377)
 if(!winter)for(let i=0;i<21;i++){
  const x=10.842+i*.059,z=6.232+.115*sin(i*2.38),h=.38+.073*cos(i*3.14)
  line(0x416347,[x,.268,z],[x,h,z],.024)
  box(i%2?0x557742:0x8d9b43,x,.326,z,.059,.118,.078,0,.42)
  put('orb',[0xfbb346,0xe78370,0xffedca][i%3],x,h,z,.05,.046,.05)
 }
 // Branch anchors are shared with the tumbling leaves.
 cyl(0x70503a,treeX,.649,treeZ,.06,.103,1.27,9)
 for(let i=0;i<11;i++){
  const [x,y,z]=branch(i)
  const p=[treeX,.786+.041*i,treeZ],q=[x,y,z]
  line(0x70462d,p,q,.047)
  for(const side of [-1,1])line(0x774a31,q,[x+side*.167,y+.216,z+.072],.023)
  if(winter){if(snow&&i%2)put('leaf',0xf1f3ed,x,y+.052,z,.212,.074,.143);continue}
  const palette=season==='fall'?[0xb7381d,0xe28423,0xedb93a,0x994024]:season==='spring'?[0xf8c1ca,0xf5dad9,0xffe5d9,0xeeb3bd]:[0x4b813e,0x2e5b32,0x778e36,0x598135]
  put('leaf',palette[i%4],x,y,z,.51,.419,.467,i*.7)
  for(let j=0;j<5;j++)put('leaf',palette[(i+j)%4],x+.33*cos(j*1.257),y+.21*sin(j*3.42),z+.24*sin(j*1.257),.211,.219,.232,j)
 }
 if(!winter){
  if(season==='summer'){
   cyl(steel,X,.879,Z,.032,.04,1.682,8)
   for(let i=0;i<12;i++){
    const a=i*PI/6
    box(i%2?0x278c88:ivory,X+.368*sin(a),1.527,Z+.368*cos(a),.263,.056,.81,a,.29)
   }
   cyl(0x39837d,X,1.751,Z,.049,.36,.167,12)
   cyl(wood,X,.491,Z,.303,.312,.05,16)
   for(let i=0;i<2;i++){
    cyl(0xffba51,X-.119+i*.229,.614,Z+.141,.063,.05,.189,9)
    B(cream,-.119+i*.229,.699,.141,.017,.132,.016,.13)
   }
  }
  return
 }
 // Winter cart. Counter, wheels, folding orange canvas and brass griddle.
 const rust=0xb84525
 for(const s of [-1,1]){
  put('tyre',ink,X+s*.63,.194,Z+.218,.145,.145,.081)
  put('tyre',steel,X+s*.63,.194,Z+.272,.069,.069,.024)
  B(wood,s*.788,.973,0,.064,1.713,.063)
  B(ink,s*.636,.331,0,.067,.531,.085)
  B(cream,s*.855,.993,.083,.156,.299,.152)
  for(const y of [.839,1.149])B(ink,s*.855,y,.084,.139,.031,.147)
 }
 B(wood,0,.377,.012,1.562,.344,.487)
 B(rust,0,.394,.269,1.478,.281,.041)
 B(steel,0,.576,.023,1.724,.059,.65)
 B(ink,-.209,.627,.106,.833,.068,.342)
 for(let i=0;i<9;i++){
  const x=(i-4)*.201
  B(i%2?cream:rust,x,1.82,0,.202,.086,.971)
  B(i%2?cream:rust,x,1.722,.472,.201,.179,.052)
  if(snow&&i%3!==1)B(0xf6f6f1,x,1.879,-.143,.202,.048,.608)
 }
 B(0x8f301a,0,1.549,.485,1.298,.38,.065)
 // Stroke lettering for 붕어빵. The shop remains readable without web fonts.
 function H(x,y,u,v){L(cream,x,y+.27,u,v+.27,.525,.022)}
 function O(x,y,r){
  for(let j=0;j<12;j++){
   const a=j*PI/6,b=a+PI/6
   H(x+r*cos(a),y+r*sin(a),x+r*cos(b),y+r*sin(b))
  }
 }
 function consonant(x,w,y){
  for(const s of [-1,1])H(x+s*w,y,x+s*w,y+.102)
  H(x-w,y,x+w,y);H(x-w,y+.052,x+w,y+.052)
 }
 consonant(-.396,.099,1.326)
 H(-.543,1.291,-.249,1.291);H(-.396,1.291,-.396,1.252);O(-.396,1.186,.051)
 O(-.052,1.282,.085);H(.094,1.134,.094,1.426);H(.036,1.291,.094,1.291)
 consonant(.284,.036,1.302);consonant(.386,.036,1.302)
 H(.477,1.263,.477,1.43);H(.477,1.354,.545,1.354);O(.374,1.198,.058)
 for(let j=0;j<3;j++){
  B(0xc9955b,.48,.659+j*.045,.093,.265,.037,.217)
  B(cream,.5,.672+j*.045,.114,.226,.013,.226)
 }
 if(night)B(glow,0,1.363,.459,1.16,.027,.029)
}
