import * as T from './three.mjs'
// A single arc-length parametrisation controls grading, clearances, stairs
// and the adjacent Hanyangdoseong wall. Positions run downhill.
const {sin,cos,min,max,PI}=Math
// The rim, landing, handrails and first tread use the same local frame.
export const terrace={x:-7.67,z:-10.75,r:2.46,y:10.21,angle:-PI/4}
const axis=terrace.angle,apron=3.04
export function deckPoint(r,s=0,h=0){
 return [terrace.x+sin(axis)*r+cos(axis)*s,terrace.y+h,terrace.z+cos(axis)*r-sin(axis)*s]
}
const [tx,,tz]=deckPoint(apron)
const curve=new T.CatmullRomCurve3([[tx,tz],[tx-.64,tz+.64],[-11.23,-6.55],[-12.3,-5.15],[-14.45,-4.05],[-14.88,-3.31],[-14.83,-2.52]].map(([x,z])=>new T.Vector3(x,0,z)))
const N=72,run=curve.getLength()/N
export const path=Array.from({length:N+1},(_,i)=>{
 const t=i/N,p=curve.getPointAt(t),d=curve.getTangentAt(t)
 const steps=Math.floor(i/12)*10+min(10,i%12)
 return {x:p.x,z:p.z,y:terrace.y-steps*.168,angle:Math.atan2(d.x,d.z)}
})
export function trailAt(x,z){
 if(x< -18.3||x> -6.25||z< -12.5||z>2.3)return [10,0]
 let best=100,y=0
 for(let i=0;i<=N;i+=2){
  const p=path[i],d=(x-p.x)**2+(z-p.z)**2
  if(d<best){best=d;y=p.y}
 }
 return [Math.sqrt(best),y]
}
export function walk({tree,box,cyl,put,line,ink,wood,stone,glow,snow,season,height,nearest}){
 let seed=36
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 const point=(i,s,h)=>{const p=path[i];return [p.x+cos(p.angle)*s,p.y+h,p.z-sin(p.angle)*s]}
 const granite=[0x8d8881,0xaca293,0xb8b2a7,0x998f81,0xbab4aa,0x928e83]
 const leaf=season==='spring'?0xffd5d2:0xe1a53d
 // A level stone landing bridges the circular foundation before the descent.
 box(0x928678,...deckPoint(2.72,0,-.56),1.48,1.075,.79,axis)
 box(snow?0xf5f6f6:0xd0c5b5,...deckPoint(2.53,0,-.06),1.48,.12,.95,axis)
 for(let r of [2.49,2.74,2.98])box(0xa79c88,...deckPoint(r,0,.001),1.45,.005,.014,axis)
 const lip=Math.sqrt(2.36**2-.65**2)
 for(const sign of [-1,1]){
  const side=.65*sign
  for(const h of [.22,.43])line(h>.3?wood:ink,deckPoint(lip,side,h),point(0,side,h),h>.3?.049:.025)
 }
 for(const h of [.22,.43])for(let i=0;i<4;i++)line(h>.3?wood:ink,point(i,.65,h),point(i+1,.65,h),.041)
 for(let i of [0,2,4])line(ink,point(i,.65,-.04),point(i,.65,.43),.045)
 for(let i=0;i<=N;i++){
  const {angle:a}=path[i],landing=i%12>=10||i%12===0
  const tread=snow?0xe0e7eb:landing?0xb9aa94:i%2?0xc7bdae:0xcfc7b8
  box(tread,...point(i,0,-.168),1.48,.336,run+.093,a)
  box(0x938c80,...point(i,0,.003),1.38,.009,.014,a)
  box(0x9d958a,...point(i,(i%3-1)*.24,.003),.013,.009,run,a)
  if(!snow&&(season==='fall'||season==='spring'))for(let j=0;j<3;j++){
   const [x,y,z]=point(i,(r()>.5?1:-1)*(.27+r()*.36),.014)
   box(j===0&&season==='fall'?0xa3461c:leaf,x,y,z+r()*.082,.047,.008,.027,r()*PI)
  }
  if(i%2===0){
   const k=min(i+2,N)
   line(ink,point(i,-.65,-.08),point(i,-.65,.43),.045)
   if(i<N)for(let h of [.22,.43])line(h>.3?wood:ink,point(i,-.65,h),point(k,-.65,h),h>.3?.049:.025)
   if(i>=4&&i<=68){
    // Widen the outside of each turn to cover the chord between stones.
    const span=Math.max(...[-2,2].map(d=>{
     const p=point(i,.955,0),q=point(i+d,.955,0)
     return Math.hypot(p[0]-q[0],p[2]-q[2])+.28*Math.abs(path[i+d].angle-a)
    }))
    box(0x625e57,...point(i,.955,-.18),.377,1.81,span+.06,a)
    for(let j=0;j<7;j++){
     box(granite[Math.floor(r()*6)],...point(i,.944,.628-j*.182),.414+r()*.026,.169,span+.012,a)
    }
    box(snow?0xe7ecf2:0x777369,...point(i,.955,.764),.488,.105,span+.049,a)
    if(i%4===0){
     box(0x8f887b,...point(i,.955,.942),.38,.28,.405,a)
     box(snow?0xf3f3f1:0x514f4b,...point(i,.955,1.104),.47,.073,.478,a)
    }
   }
  }
  if(i%12===0&&i>0){
   const [x,y,z]=point(i,-.72,0)
   cyl(ink,x,y+.54,z,.026,.044,1.1,6)
   box(glow,x,y+1.135,z,.136,.209,.136,a)
   box(ink,x,y+1.265,z,.2,.053,.2,a)
   if(i===24||i===60){
    box(0x345445,x,y+.79,z,.54,.135,.061,a)
    for(let s of [-1,1])line(0xf4dfaf,point(i,-.53,.79),point(i,-.61,.79+s*.043),.021)
   }
  }
 }
 // Broken granite shelves aligned with the ridge and pockets of undergrowth.
 for(let i=0;i<155;i++){
  const x=-16+27*r(),z=-19+18*r(),y=height(x,z)
  if(y<.52||y>8.9||trailAt(x,z)[0]<2||nearest(x,z)[0]<1.81)continue
  const a=.42+.58*sin(z),size=.36+.51*r()
  for(let j=0;j<3;j++){
   const l=size*(1-j*.18)
   put('rock',snow&&j===2?0xdce3eb:granite[i%6],x+j*.11,y-.5+j*.24,z-j*.16,l,.35,l*.69,a,.13,.11)
  }
 }
 // Taller trees frame the stairs. Leave openings at landings.
 for(let i=7;i<67;i+=4){
  const s=i%3===0?1:-1
  const [x,,z]=point(i,s*(1.95+r()*.41),0)
  const y=height(x,z)
  if(y>.4&&y<9.3)tree(x,z,y-.14,2.36+r()*.84)
 }
 for(let i=4;i<72;i++){
  for(let s of [-1,1]){
   const [x,,z]=point(i,s*(s>0?1.47:1.03)+.18*r(),0),y=height(x,z)
   if(y<.14)continue
   const h=.14+.21*r()
   put('leaf',snow?0xe6ebf1:season==='fall'&&i%3===0?0xab5625:0x586837,x,y+.09,z,h*1.39,h,h,r()*6)
   for(let j=0;j<3;j++)line(snow?0xe0eceb:0x909149,[x,y,z],[x+r()*.32-.16,y+h+.14,z+r()*.39-.19],.023)
  }
 }
}
