import {level,river} from './water.mjs'
const {sin,cos,PI,max,min,abs,atan2,hypot}=Math
const tau=2*PI,ink=0x242535,cream=0xffeaca,bill=0xe99632
function ease(a){a=min(1,max(0,a));return a*a*(3-2*a)}
export const inFlight=(distance,range)=>ease(1-(distance-.36)/(range-.36))
export function duckAt(t,i){
 // Follow the same wake at a delay, varying the route between laps.
 const v=t-i*2.68,u=v*tau/21+.12*sin(v*.19),du=tau/21+.0228*cos(v*.19)
 const z=21.16+.865*sin(u)+.112*sin(v*.083)
 const w=1.45+.12*cos(v*.097),x=1.074+w*cos(u)+.111*sin(v*.107)
 const dx=-w*sin(u)*du-.01164*sin(v*.097)*cos(u)+.011877*cos(v*.107)
 const dz=.865*cos(u)*du+.009296*cos(v*.083)
 return [x,level(z,x-river(z)),z,atan2(-dz,dx)]
}
export function insects(season,h,rain,snow){
 if(rain||snow)return ''
 if(season==='spring'&&h>=8&&h<18)return 'butterfly'
 if(season==='summer')return h>=19.75&&h<23?'fireflies':h>=8&&h<18.5?'dragonfly':''
 return ''
}
export function nature({at,b,dot,oval,segment,light},t,h,season,air,snow,people,bus,near){
 const rain=(air?.z||0)>.1,day=h>=6&&h<19.5
 function bird(x,y,z,yaw,f,k,sparrow){
  at(x,y,z,yaw,k)
  const wing=sin(27*t+3*k),flap=min(1,6*f)
  const tone=sparrow?0x995731:0x7e929d
  const head=.035*cos(4*t+x)*(.5-.5*f)
  oval(tone,0,.151,0,.182,.114,.1)
  oval(cream,.076,.139,0,.109,.092,.093)
  oval(sparrow?0x874629:0x306c6b,.096,.217,0,.081,.083,.081)
  oval(sparrow?0x6c432e:0x384d67,.136+head,.302+head,0,.096,.094,.086)
  b(bill,.234+head,.289+head,0,.086,.033,.042,.08)
  b(ink,-.194,.174,0,.174,.046,.105,-.189)
  for(const s of [-1,1]){
   dot(ink,.171+head,.321+head,.076*s,.018)
   if(sparrow)b(cream,.14+head,.278+head,.074*s,.085,.023,.022)
   b(bill,-.015,.048,s*.045,.019,.092,.015,.35*flap)
   b(bill,.009,.012,s*.045,.078,.015,.019)
   if(!flap){
    oval(sparrow?0x663b29:0x455673,-.048,.176,s*.079,.14,.069,.043)
    b(cream,-.072,.196,s*.119,.023,.076,.009,.67)
   }else{
    const angle=wing*.96*flap
    const w=.104+.317*flap*cos(angle)
    for(let j=0;j<5;j++){
     const dx=j*.041-.104
     segment(j<2?ink:tone,dx,.184,s*.073,dx-.104*(1-flap)-.027*j,.2+.353*flap*sin(angle)-.012*j,s*(w-.008*j),.052)
    }
   }
  }
 }
 if(day&&!rain){
  for(let i=0;i<4;i++){
   const u=.259+i*.137+.137*sin(.193*t+i*.12),p=((t+18-i*.64)%18)/18
   const f=ease((p-.194)/.166)*(1-ease((p-.599)/.241))
   const n=Math.floor(8*u),a=u*8-n
   const y=4.77-.35*((1-a)*sin(PI*n/8)+a*sin(PI*(n+1)/8))
   bird(-23.51-4.17*u+1.72*f*cos(t*.87),y+.013+f*(1.089+.153*sin(t*3+i)),22.63-.915*f,PI*(i%2)+f*.63,f,.766,true)
  }
  for(let j=0;j<3;j++){
   const x=-25.917+j*.424+.79*sin((t-2)*.394+j*.07),z=22.689+.073*(j%2)+.067*sin(t+j)
   let d=6
   for(const p of people)if(p.z>22.6)d=min(d,hypot(p.x-x,p.z-z))
   const f=inFlight(d,1.293+.091*j)
   bird(x+.541*f,.043+.033*abs(sin(t*6+j))+f*(1.245+.238*j),z-.053*f,PI*ease(.5-3*cos((t-2)*.394+j*.07)),f,.793+.079*j,false)
  }
  if(bus){
   const perch=12.157+.57*sin(.57*(t-2))
   const d=hypot(bus.position.x-perch,bus.position.z-10.513)
   const f=inFlight(d,3.275)
   bird(perch+.851*f,.187+f*1.54,10.513+.323*f,-2.61,f,.897,false)
  }
 }
 if(h>=6&&h<21&&!snow){
  for(let j=0;j<3;j++){
   const [x,y,z,a]=duckAt(t,j),size=j?.577:1
   at(x,y+.018+.009*sin(5*t+j),z,a,size)
   const nod=.052*sin(t*3.4+j),dip=j?0:.153*max(0,cos(t*.885))**18
   oval(j?0xffd055:0x97694a,0,.105,0,.296,.174,.178)
   oval(j?0xffeb9b:cream,.087,.095,0,.207,.143,.162)
   oval(j?0xffd163:0x196351,.198+dip*.35,.327+nod-dip,0,.141,.135,.132)
   b(bill,.349+dip*.35,.298+nod-dip,0,.157,.044,.108,-dip*2)
   b(j?0xdf9332:ink,-.272,.155,0,.174,.06,.127,-.36)
   for(const s of [-1,1]){
    dot(ink,.259+dip*.35,.356+nod-dip,.112*s,.024)
    oval(j?0xffad34:0x4d5b70,-.084,.121,.135*s,.171,.092,.056)
    if(!j)b(0x548baf,-.118,.134,.182*s,.134,.049,.017,.18)
   }
   if(near)for(let k=0;k<3;k++){
    const age=(t*1.26+k/3)%1
    const [u,v,w,dir]=duckAt(t-age*1.4,j)
    at(u,v+.022,w,dir,size)
    const r=.206+.273*age
    for(const s of [-1,1])for(let n=0;n<6;n++){
     const q=1.17+n*.221
     segment(0xa9dcce,r*cos(q),0,s*r*sin(q),r*cos(q+.216),0,s*r*sin(q+.216),.022-.017*age)
    }
   }
  }
 }
 if(h>=6&&h<23&&!rain){
  // The old gate alley lies on the same paving courses as the village.
  const p=(t+.87*sin(t*.184))%20/20,f=ease((p-.026)/.389)*(1-ease((p-.526)/.394))
  const turn=ease((p-.426)/.083)*(1-ease((p-.922)/.078))
  const step=sin(f*46*PI),sniff=max(0,cos((p-.471)*tau))**48
  at(-18.64+4.691*f+.39*sin(.212*t)*sin(f*PI),.128,4.21+.177*sin(f*tau),PI*turn-.11*cos(f*tau))
  oval(cream,0,.182,0,.238,.129,.128)
  oval(0xb66533,-.093,.216,0,.123,.096,.129)
  oval(ink,.051,.239,.056,.072,.079,.072)
  for(const k of [-1,1])for(const s of [-1,1]){
   const lift=max(0,step*k*s)*.049,forward=.141*k+.067*step*k*s
   segment(cream,k*.123,.189,s*.062,forward,.036+lift,s*.062,.052)
   oval(k<0?ink:cream,forward,.032+lift,s*.062,.048,.033,.034)
  }
  const y=.296-.166*sniff
  oval(cream,.196,y,0,.126,.121,.123)
  for(const s of [-1,1]){
   const c=s<0?ink:0xc17436
   b(c,.173,y+.103,s*.074,.059,.106,.063,-.172)
   oval(c,.194,y+.053,s*.065,.084,.073,.066)
   dot(ink,.284,y+.017,s*.076,.018)
   segment(0xf7eacf,.299,y-.021,s*.056,.321,y-.021,s*.161,.009)
  }
  dot(0xa84e47,.321,y-.009,0,.023)
  let x=-.164,v=.174,z=0
  for(let j=0;j<6;j++){
   const a=.36+j*.424+.256*cos(4*t+j*.59),u=x-.079*cos(a),w=v+.081*sin(a),d=z+.022*sin(2*t)
   segment(j===5?cream:j<2?0xb66533:ink,x,v,z,u,w,d,.044)
   x=u;v=w;z=d
  }
 }
 const kind=insects(season,h,rain,snow)
 if(kind==='butterfly'){
  for(let i=0;i<3;i++){
   const p=((t+i*4.2)%12)/12
   const f=ease((p-.093)/.293)*(1-ease((p-.64)/.302))
   const x=11.141+i*.291+.892*f*sin(t*1.37+i)+.345*f*sin(.27*t)
   at(x,.428+f*(.69+.147*cos(t*3.5)),6.238+.227*f*sin(2*t+i),i+sin(t*.91))
   b(ink,0,0,0,.133,.026,.025)
   for(const s of [-1,1]){
    const a=.698+.646*sin(t*(4+8*f)+i)
    for(let n=0;n<3;n++){
     const len=n===2?.099:.148
     segment(n===1?0xffd059:[0xeb7426,0xffeda3,0x50bda3][i],.045-n*.037,0,0,.073-n*.063,len*sin(a),s*len*cos(a),.049)
     dot(ink,.073-n*.063,len*sin(a),s*len*cos(a),.018)
    }
   }
  }
 }
 if(kind==='dragonfly')for(let i=0;i<3;i++){
  const u=t*.91+i*2.1,v=u+.42*sin(2*u)
  at(.88+1.31*cos(v)+.34*sin(t*.32),.728+.13*sin(2*u)+.029*sin(11*u),20.97+.875*sin(v),atan2(-cos(v),-sin(v)))
  b(i===1?0xb84020:0x207d8a,-.071,0,0,.439,.047,.046)
  for(let j=0;j<5;j++)b(ink,-.266+j*.051,0,0,.012,.052,.049)
  for(const s of [-1,1]){
   dot(0x234252,.163,0,.031*s,.043)
   for(const k of [-1,1])segment(0xbbece9,.068,0,0,.049+k*.108,.078*sin(t*28+i+k),.237*s,.036)
  }
 }
 if(kind==='fireflies')for(let i=0;i<28;i++){
  const x=-.85+1.473*sin(i*2.44+.403*t),y=.607+.032*i+.22*sin(t*1.61+i),z=21.11+.76*sin(i*2.1+.606*t)
  const g=.08+.92*(.5+.5*sin(t*(1.81+.047*i)+1.46*i))**3
  light(x,y,z,g)
 }
}
