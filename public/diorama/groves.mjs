// Secondary canopies and exposed granite. Independent seed preserves the town.
export function groves({put,line,height,season,snow,blocked,trailAt,nearest,tint,colors,trackZ,wire}){
 let seed=908,r=()=> (seed=seed*16807%2147483647)/2147483647
 const {sin,cos,abs}=Math
 function pine(x,y,z,h,a){
  const p=t=>[x+h*.155*sin(4*t+a)*t*cos(a),y+h*t,z+h*.14*sin(4*t+a)*t*sin(a)]
  const c=[0x244530,0x374c32,0x526035,0x344d40][Math.floor(4*r())]
  for(let j=0;j<4;j++)line(0x5c3823,p(j*.24),p((j+1)*.24),(.044-j*.008)*h)
  for(let j=0;j<7;j++){
   const t=.45+.085*j,b=a+j*2.39,d=h*(.302-.036*j),base=p(t),u=base[0]+d*cos(b),w=base[2]+d*sin(b),v=base[1]+h*(.09+r()*.036)
   line(0x5a3925,base,[u,v,w],h*.017)
   for(let k of [-1,1]){
    let q=b+k*1.28
    put('pine',snow&&j>1?0xd4dfe2:tint(c,.83+j*.083+r()*.21),u+cos(q)*h*.075,v+h*.029*k,w+sin(q)*h*.075,h*(.151+.042*r()),h*.073,h*.145,q,.09,.07)
   }
  }
 }
 function maple(x,y,z,h,c){
  const fork=[x+h*.044,y+h*.4,z+h*.02]
  line(0x63402d,[x,y,z],fork,h*.046)
  for(let j=0;j<6;j++){
   let a=2.4*j+x,u=x+h*(.24-.022*j)*cos(a),w=z+h*(.24-.022*j)*sin(a),v=y+h*(.61+.067*j),elbow=[u,v-h*.105,w]
   line(0x573a27,fork,elbow,h*.022)
   for(let s of [-1,1]){
    let q=a+s*1.16,X=u+cos(q)*h*.114,Z=w+sin(q)*h*.114
    line(0x523220,elbow,[X,v,Z],h*.012)
    if(season==='winter'){
     if(snow){r();if(j%3===1)line(0xfbf4e6,[u,elbow[1]+.02,w],[X,v+.02,Z],.02)}
     continue
    }
    let radius=h*(.133+r()*.074)
    put('leaf',snow?0xe0e4eb:tint(c,.71+j*.089+.25*r()),X,v,Z,radius*1.15,radius*.84,radius,a,.18,s*.1)
   }
  }
 }
 for(let i=0;i<195;i++){
  let x=-16+29*r(),z=-19+18.2*r(),y=height(x,z),h=1.67+1.59*r()
  if(y<.55||y>9.47||Math.hypot(x+3,z+11)<4.66||Math.hypot(x+7.67,z+10.75)<3.59||trailAt(x,z)[0]<2.18||nearest(x,z)[0]<2.3||blocked(x,y,z,h*.46,h*1.24))continue
  if(i%3!==1&&(season!=='winter'||i%5===0))pine(x,y-.18,z,h,i)
  else maple(x,y-.12,z,h,colors[i%colors.length])
 }
 for(let j=0;j<62;j++){
  const a=j*.101,x=-3+4.49*cos(a),z=-11+4.21*sin(a),y=height(x,z)
  if(y<6.7||x< -6.2||nearest(x,z)[0]<1.93||trailAt(x,z)[0]<1.97||blocked(x,y,z,.8,1.42))continue
  for(let k=0;k<3;k++){
   let u=x+.26*k*cos(a),v=z+.26*k*sin(a)
   put('rock',snow&&k===0?0xdadadd:[0x937965,0x806c61,0x786158][k],u,Math.min(9.36,y-.25*k),v,.52+r()*.31,.81+r()*.48,.44+r()*.28,-a,.09,-.26)
  }
 }
 const plots=[[-30.2,4.98,3.2],[-25.4,5.36,2.55],[-21.9,5.3,2.26],[-18.5,5.72,2.93],[-15.18,5.68,2.18],[-13.12,5.5,2.31],[-8.15,5.48,3.03],[-7.53,2.62,3.78],[-6.89,14.56,2.32],[7.27,15.41,3.46],[8.75,9.44,2.21],[10.22,9.39,2.95],[20.42,9.34,2.82],[23.21,9.51,3.14],[26.61,9.6,2.75],[30.44,9.35,3.58],[-31.35,-4.89,3.26],[-17.08,-4.18,2.63]]
 for(let [i,[x,z,h]] of plots.entries()){
  if(abs(trackZ(x)-z)<h*.48+1.02||blocked(x,.08,z,.14,h))continue
  maple(x,.06,z,h,colors[(i*3+2)%colors.length])
 }
 // Low scrub keeps a continuous sight line to the cabins.
 for(let i=0;i<285;i++){
  const x=1.55+13.7*r(),[,cy,cz]=wire(x),z=cz-1.33+4.9*r(),y=height(x,z)
  const h=Math.min(.12+.285*r(),cy-y-1.95)
  if(h<.09||y<.34||nearest(x,z)[0]<1.03+h||Math.abs(x-7.6)<.49)continue
  put('leaf',snow?0xced8dc:tint([0x5c642e,0x43522d,0x646632,0x7a7135][i%4],.73+r()*.5),x,y+h*.26,z,h*1.18,h*.71,h,i*.65,.03,.26)
 }
}
