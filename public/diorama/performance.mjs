// Feed only presented animation intervals, not the RAF callbacks skipped
// by the frame limiter. Use sustained pressure and a separate recovery band.
export function governor(){
 let elapsed=0,frames=0,slow=0,fast=0,wait=0
 return (dt,scale,compact)=>{
  if(dt<=0||dt>.75)return scale
  if(wait>0){wait-=dt;return scale}
  elapsed+=dt;frames++
  if(elapsed<1.25||frames<6)return scale
  const fps=frames/elapsed
  elapsed=frames=0
  slow=fps<(compact?23:29)?slow+1:0
  fast=fps>(compact?28:52)?fast+1:0
  if(slow<2&&fast<4)return scale
  const next=Math.max(.65,Math.min(1,Math.round((scale+(slow>=2?-.1:.05))*100)/100))
  slow=fast=0
  if(next!==scale)wait=2.25
  return next
 }
}
export function stats(times){
 const sorted=[...times].sort((a,b)=>a-b)
 if(!sorted.length)return null
 const p=r=>+sorted[Math.ceil(r*sorted.length)-1].toFixed(1)
 return {fps:+(1000*times.length/times.reduce((a,b)=>a+b,0)).toFixed(1),p50:p(.5),p95:p(.95),stalls:times.filter(x=>x>50.5).length,frames:times.length}
}
