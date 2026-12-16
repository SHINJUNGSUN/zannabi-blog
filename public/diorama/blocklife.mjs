import {buses} from './transit.mjs'
const {min,max,sin,cos,PI}=Math
const unit=v=>min(1,max(0,v))
const ease=v=>{v=unit(v);return v*v*(3-2*v)}
export function station(side,t,rain=false){
 const line=buses[side<0?0:1],u=(t+(side<0?7:17)-line.arrival+line.period*10)%line.period
 // The westbound lane passes the western crossing after stopping, the eastern one before.
 const start=side<0?7.55:5.25,p=u-start
 const walk=p>=0&&p<4.95,red=p>=-.61&&p<5.43,amber=p>=-1.52&&p<-.61
 const curb=side*18.42,door=side*15+.15625,stop=side<0?-17.74:16
 const exit=ease((u-.42)/1.03),along=ease((u-1.36)/(rain?3.7:3.36))
 const cross=unit((p-.24)/(rain?4.21:3.94)),go=cross-.06*sin(2*PI*cross)
 const after=ease((p-4.65)/(side<0?.74:2.96))
 let x=door+(curb-door)*along+(stop-curb)*after
 let z=11.12-.54*exit+2.97*go
 let y=.175+.146*(1-exit),yaw=PI-side*PI*.5*ease((u-1.13)/.53)-side*PI*.5*ease((u-4.35)/.63)
 let stride=exit*4+along*14+cross*14
 let visible=u>=.42
 if(side<0){
  const stairs=unit((p-5.12)/10.48)*23
  z+=.39*after+stairs*.357
  y+=(.105+.113*min(stairs,23-stairs)-.175)*after
  stride+=stairs+after*2
  const join=ease((p-15.6)/.72),home=ease((p-16.32)/3.28)
  z+=.412*join-.652*ease((p-19.55)/.79)
  x+=3.09*home
  y-=.061*join
  yaw=PI*.5*(join+ease((p-19.3)/.5))
  stride+=join+home*12
  visible&&=p<20.18
 }else{
  yaw=-PI*.5*ease((p-4.58)/.46)-PI*.5*ease((p-7.26)/.48)
  z+=.095*after
  z+=.375*ease((p-7.36)/.88)
  stride+=10*after
  visible&&=p<8.09
 }
 return {u,p,walk,red,amber,x,y,z,yaw,visible,stride,umbrella:rain?ease((u-1.66)/.53)*(1-ease((p-4.17)/.54)):0}
}
export function commute({at,b,dot,oval,person,gait},t,rain){
 for(const s of [-1,1]){
  const r=station(s,t,rain)
  for(const k of [-1,1]){
   at(s*19.37,2.562,12,k*PI/2)
   for(let j=0;j<3;j++){
    const active=j===(r.red?0:r.amber?1:2)
    dot(active?[0xff3826,0xffac27,0x2cdf88][j]:0x263433,k*(j-1)*.328,0,.104,active?.118:.073)
   }
   at(s*19.37,1.26,12+k*1.69,k>0?PI:0)
   b(0x1e3138,0,0,0,.265,.416,.116)
   const c=r.walk?(r.p<3.6||Math.floor(t*6)%2?0x57edab:0x265049):0xff6148
   dot(c,0,.101,.071,.045);b(c,0,.004,.07,.045,.114,.03)
   for(const l of [-1,1])b(c,l*.037,-.094,.07,.032,.128,.023,l*(r.walk?.53:.17))
  }
  if(!r.visible)continue
  at(r.x,r.y,r.z,r.yaw,.755)
  gait(sin(PI*r.stride))
  person(48,s>0?0xb74539:0x287679,-.14,.421,.163,.383+.25*r.umbrella,.53*sin(t*2.1),.17,true)
  gait(0)
  b(0x584332,0,.473,-.125,.21,.27,.105)
  if(r.umbrella>.01){
   const f=r.umbrella
   b(0x394951,.156,.822,.159,.017,.41,.017)
   oval(0xecaf40,.04,1.032,.046,.48*f,.146,.47*f)
   dot(0x4d402e,.04,1.18,.046,.031)
  }
 }
}

// Bookshop, stationery, laundry, photo, florist, printer, grocer, record store, gallery.
export const hours=[[9,21],[8,21],[7,22],[9,20],[8,20],[8,19],[7,22],[10,22],[10,20]]
export function opening(i,h){
 const [a,b]=hours[i]
 return ease(min(h-a+.08,b+.08-h)/.08)
}
export function trade({at,b,person,gait,dot},t,hour){
 if(hour<8||hour>=18)return
 // The parcel stays in one world-space frame throughout the handoff.
 const p=t%18,approach=ease((p-1)/4)-ease((p-10)/4)
 const accept=ease((p-6.1)/1.23),store=ease((p-8)/1.81),reset=ease((p-13)/2)
 const turn=ease((p-9.11)/.87)-ease((p-15.5)/.84)
 const greet=ease((p-4.55)/.49)-ease((p-5.4)/.52)
 const x=12.48-1.115*approach,z=13.641
 at(x,.052,z,-PI/2+PI*turn,.81)
 gait(sin(approach*PI*6))
 person(51,0x326181,-.152,.458,.143,.452+.179*greet,.52*greet,.61*greet,true)
 gait(0)
 b(0x27394b,0,.526,-.149,.274,.372,.16)
 b(0xf5c45c,0,.517,-.235,.265,.059,.014)
 const angle=PI*.5*(1-store+reset)
 at(10.954,.052,z+.029+.136*(store-reset),angle,.79)
 person(52,0x386a58,-.139,.415+.067*accept,.139,.42+.053*accept,-.35*greet,.59*greet+.53*(store-reset))
 if(p<10||p>=16){
  const load=p>=16?ease((p-16)/1.89):1-store
  const hand=x-.169-.073*accept
  at(hand,.415+.047*sin(PI*accept)-.052*store,z+.288*store,0,max(.001,load))
  b(0xbb7942,0,0,0,.219,.168,.213)
  b(0xeac281,0,.088,0,.047,.008,.213)
  b(0xffefd2,0,0,-.108,.127,.073,.01)
  for(let i=0;i<4;i++)b(0x4a3732,-.039+i*.022,0,-.116,.009,.042,.006)
 }
 // Resident carries a basket from the laundry, pauses to greet a neighbour.
 const q=(t+3)%25
 const trip=ease((q-1.1)/7)-ease((q-14)/7)
 const wave=ease((q-8.6)/.65)-ease((q-10.77)/.66)
 const pivot=ease((q-12)/1.4)-ease((q-22)/1.4)
 const yaw=PI*(.5-pivot)-.81*wave
 at(-20.53+1.91*trip,.04,22.155,yaw,.75)
 gait(sin(PI*trip*10))
 person(53,0x925755,-.151,.396,.156+.047*wave*sin(7*t),.409+.328*wave,-wave,.14,true)
 gait(0)
 b(0xc39554,-.166,.249,.166,.191,.193,.176)
 b(0xe6d9be,-.166,.356,.166,.179,.054,.15)
 at(-18.125,.046,22.296,-PI*.49,.76)
 const reply=ease((q-9.2)/.61)-ease((q-11.7)/.51)
 person(54,0x65734b,-.19,.383+.35*reply,.166,.374,.27*sin(t),.33*reply)
}
