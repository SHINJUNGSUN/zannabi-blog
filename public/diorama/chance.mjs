import {buses} from './transit.mjs'
const bus=buses[1]
export const chances={
 dash:[14,.45,7,22,'rain'],
 together:[16,.55,7,22,'rain'],
 mitten:[16,.40,7,22,'dry'],
 lastsecond:[bus.period,.35,6,23,'any'],
 nose:[14,.40,6,23,'walk'],
 snapshot:[12,.45,8,21,'any'],
 snackline:[12,.50,10,22,'winter']
}
const keys=Object.keys(chances)
export function draw(seed,index,cycle){
 let n=seed^Math.imul(index+1,0x9e3779b1)^Math.imul(cycle,0x85ebca6b)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function events(out,t,h,season,rain,seed,preview){
 for(let i=0;i<keys.length;i++){
  const key=keys[i],[period,odds,open,close,kind]=chances[key]
  out[key]=false
  if(h<open||h>=close)continue
  if(kind==='rain'&&!rain||kind==='dry'&&rain||kind==='walk'&&(rain||!['spring','fall'].includes(season))||kind==='winter'&&season!=='winter')continue
  // Cut the bus cycle halfway between stops, never during boarding.
  const c=key==='lastsecond'?Math.floor((t+17-bus.arrival)/period+.5):Math.floor(t/period)
  out[key]=preview===key||(!preview&&draw(seed,i,c)<odds&&draw(seed,i,c-1)>=odds)
 }
 return out
}
