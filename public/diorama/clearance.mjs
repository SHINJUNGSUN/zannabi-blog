import {trackZ,piers} from './rail.mjs'
import {plots} from './village.mjs'
// World coordinates shared by scenery builders and vehicle animation.
export const terminalZ=-8.79
// One grade from dock to dock. The two hangers stay vertical.
export const upperDock=.21,lowerDock=18.85
export const grade=(12.37-3.78)/(lowerDock-upperDock)
export function wire(x,side=0){
 return [x,12.37-(x-upperDock)*grade,-10+(terminalZ+10)*x/19+side*.63]
}
export const support=wire(7.6)
export const travel=19,dwell=2.4
// Equal haul-rope distances in opposite directions, with smooth station stops.
export function cabinAt(time,side){
 const leg=travel+dwell,t=(time+travel*.5)%(leg*2)
 const u=Math.min(1,(t%leg)/travel),edge=.17
 const ease=q=>edge*.5*(q-Math.sin(Math.PI*q)/Math.PI)
 const s=(u<edge?ease(u/edge):u>1-edge?1-edge-ease((1-u)/edge):u-edge*.5)/(1-edge)
 const f=(t<leg)===(side>0)?s:1-s
 return wire(upperDock+(lowerDock-upperDock)*f,side)
}
export const buildings=[
 [-24,-10,7.34,4.98],...plots,
 [19,terminalZ,2,1.87],[22.3,-16.12,7.6,4.17],
 ...[-29.7,-25.65,-21.37,-14.65,-10.44].flatMap(x=>[[x,15.7,2.03,1.99],[x,20.08,1.98,1.76]]),
 ...[11,16,21,28.8].map(x=>[x,15.77,2.26,1.94])
]
const fixtures=[[-24,-4.95,3.34,.68],[-18,18,1.06,4.36],[-20.7,-3.83,9.7,.46],
 [11.9,21.93,2.06,.58],[22,21.91,5.52,.51],[-23,4.25,8,.37],
 [25.8,5.75,3,.62],[13.12,4.92,3.25,.67],[7.6,-9.52,.38,1.6],
 ...[-1,1].flatMap(s=>[[s*15,9.57,2.32,.85],[s*18.42,10,.92,.63],[s*18.42,13.68,.98,.46]])]
export function plan(nearest,trailAt){
 const abs=Math.abs,inside=(rect,x,z,r)=>abs(x-rect[0])<rect[2]+r&&abs(z-rect[1])<rect[3]+r
 return function blocked(x,y,z,r,h){
  if(x> -13.3-r&&x< -9.51+r&&z>3.51-r&&z<5.47+r)return true
  if(x< -12.5+r&&z> -4.08-r&&z<4.75+r)return true
  if(x>-1.4&&x<20){
   const [,cy,cz]=wire(x)
   if(abs(z-cz)<1.74+1.36*r&&y+h>cy-2.17-r*.94)return true
   if(x>0&&z>cz&&z-cz<5.35+r&&y+h>cy-1.95+(z-cz)*.24)return true
  }
  if(x>6&&x<10&&z>6.9&&z<10&&abs(x-8)<1.24+r)return true
  if(z<11&&x>-9&&x<11&&nearest(x,z)[0]<.95+r)return true
  if(z<0&&trailAt(x,z)[0]<1.25+r)return true
  if(abs(z-trackZ(x))<.93+r&&abs(x)<28.15&&y+h>2.81&&y<4.55)return true
  if(abs(z-trackZ(x))<.53+r&&piers.some(p=>abs(x-p)<r+.4))return true
  if(y<1.6){
   if(x>9.95-r&&x<26.39+r&&abs(z-7.45)<1.02+r)return true
   if(x< -9&&z>21.96-r)return true
   if(abs(z-12)<1.44+r&&abs(x)>6.75-r)return true
   if(x>7.95-r&&abs(z-19.7)<1.48+r)return true
   if(abs(x-25)<1.42+r&&z>13&&z<19)return true
   if(z>0&&abs(x)<8.4){
    const d=abs(x-1.4*Math.sin(z*.34))
    if(abs(z-17)<.62+r&&d<5.2+r||abs(d-4.19)<.31+r)return true
    if(d>3.8-r&&d<6.33+r&&[5.33,12.76,20.5].some(k=>abs(z-k+.22)<.85+r))return true
   }
   if(fixtures.some(f=>inside(f,x,z,r)))return true
  }
  if(y<5.8&&buildings.some(b=>inside(b,x,z,r)))return true
  return x>10&&z<6&&((x-21)/(9.34+r))**2+((z+.88)/(5.38+r))**2<1
 }
}

// Small suspension response during braking, then a decaying residual at rest.
export function cabinSwing(time,side){
 const cycle=travel+dwell,phase=(time+travel*.5)%(2*cycle)
 const dir=phase<cycle?side:-side,t=phase%cycle
 const wave=x=>x>0&&x<3.23?Math.sin(Math.PI*x/3.23)**2:0
 const q=t-travel
 const settle=q>0?.009*Math.exp(-1.64*q)*Math.sin(5.1*q)*Math.sin(Math.PI*q/dwell):0
 return dir*(.031*(wave(travel-t)-wave(t))+settle)
}
