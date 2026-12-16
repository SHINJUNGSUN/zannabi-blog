export function moon(ctx,phase,hour){
 const x=1000-((hour+6)%24)*46,y=125+Math.abs(hour>12?hour-24:hour)*13
 let glow=ctx.createRadialGradient(x,y,12,x,y,75)
 glow.addColorStop(0,'#fff3d435');glow.addColorStop(1,'#fff3d400')
 ctx.fillStyle=glow;ctx.fillRect(x-75,y-75,150,150)
 ctx.save();ctx.translate(x,y);ctx.rotate(-.36)
 ctx.fillStyle='#303962';ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='#fff6d8'
 for(let j=-18;j<18;j++){
  const r=Math.sqrt(324-j*j),c=Math.cos(phase*2*Math.PI)
  ctx.fillRect(phase<.5?c*r:-r,j,(1-c)*r,1.16)
 }
 ctx.restore()
}
export function precipitation(canvas,t,dt,weather,wind,yaw,paused){
 const w=canvas.width,h=canvas.height,snow=weather==='snow',storm=weather==='storm'
 const ctx=canvas.getContext('2d')
 if(!snow&&!wind.wet){
  if(canvas.dirty)ctx.clearRect(0,0,w,h)
  canvas.dirty=false;return
 }
 canvas.dirty=true;ctx.clearRect(0,0,w,h)
 const wrap=(x,n)=>x-n*Math.floor(x/n)
 const count=Math.min(860,w*h/1700)*(snow?.83:.43+.6*wind.wet)
 ctx.lineCap='round'
 if(storm&&!paused){
  let flash=Math.max(0,1-Math.abs(t%16-5)*2.8)
  ctx.fillStyle='rgba(216,225,255,'+flash*.23+')';ctx.fillRect(0,0,w,h)
 }
 for(let j=0;j<3;j++){
  const v=.67+.26*j
  ctx.beginPath()
  for(let i=j;i<count;i+=3){
   const x=wrap(i*371.29+57*Math.sin(i*9.11)+(snow?14*Math.sin(t+i):0),w+20)-10
   const y=wrap(i*97.7+187*Math.cos(i*5.72)+t*v*(snow?32:492),h+20)-10
   ctx.moveTo(x,y)
   if(snow)ctx.arc(x,y,1.7*v,0,Math.PI*2)
   else ctx.lineTo(x,y+12*v)
  }
  if(snow){ctx.fillStyle='rgba(255,255,255,'+.69*v+')';ctx.fill()}
  else{ctx.strokeStyle='rgba(215,233,255,'+.61*v+')';ctx.lineWidth=v;ctx.stroke()}
 }
}
