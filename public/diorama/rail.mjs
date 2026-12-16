// Horizontal railway alignment. The last five units are tangent to the
// tunnel mouths so the car bodies can be clipped in the portal planes.
const lobe=(x,r)=>Math.abs(x)>=r?0:.5+.5*Math.cos(Math.PI*x/r)
export const trackZ=x=>7+2.67*lobe(x+6,16)-.49*lobe(x-11,11)
const angle=x=>-Math.atan((trackZ(x+.02)-trackZ(x-.02))/.04)
export const piers=[-26,-20.8,-13.45,-7.1,0,6.57,12.83,17.64,23.7]
// Parameterise movement by distance, not world X. Each carriage is
// supported on its two bogies, which sample the curve independently.
const xs=[-28],lengths=[0]
for(let i=1;i<=560;i++){
 const x=-28+i*.1
 xs.push(x);lengths.push(lengths[i-1]+Math.hypot(.1,trackZ(x)-trackZ(x-.1)))
}
export const length=lengths.at(-1)
function at(s){
 if(s<0)return s-28
 if(s>=length)return 28+s-length
 let i=0,j=560
 while(j-i>1){let m=(i+j)>>1;if(lengths[m]>s)j=m;else i=m}
 return xs[i]+.1*(s-lengths[i])/(lengths[j]-lengths[i])
}
export function carriage(s){
 const a=at(s-1.38),b=at(s+1.38),u=trackZ(a),v=trackZ(b)
 return [(a+b)*.5,(u+v)*.5,-Math.atan2(v-u,b-a)]
}
export function viaduct({box,line,cyl,put,ink,glow}){
 const deck=0xa79681,trim=0x665748
 const point=(x,y,k=0)=>[x+Math.sin(angle(x))*k,y,trackZ(x)+Math.cos(angle(x))*k]
 for(let x of piers){
  let z=trackZ(x),a=angle(x)
  cyl(0x9d8975,x,1.32,z,.194,.274,2.61,8)
  box(deck,x,2.622,z,.58,.26,1.45,a)
  box(trim,x,2.79,z,.61,.095,1.54,a)
  for(let d of [-1,1])line(deck,[x,2,z],point(x,2.63,d*.6),.16)
 }
 for(let i=0;i<112;i++){
  const x=-28+i*.5,u=x+.25,a=angle(u),z=trackZ(u)
  box(deck,u,2.981,z,.534/Math.cos(a),.296,1.68,a)
  put('carving',trim,u,3.143,z,.132,.052,1.39,a)
  for(let side of [-1,1]){
   for(let [y,k,w,c] of [[3.185,.446,.069,ink],[3.49,.837,.039,trim],[3.085,.836,.056,0xdbc39b]])
    line(c,point(x,y,side*k),point(x+.5,y,side*k),w)
   box(trim,...point(x,3.295,side*.837),.035,.404,.033,a)
   if(i%6===3)box(glow,...point(x,3.021,side*.851),.228,.061,.046,a)
  }
 }
 // The third rail occupies the back maintenance ledge.
 for(let i=-28;i<28;i++)line(ink,point(i,3.224,-.683),point(i+1,3.224,-.683),.049)
}
