import * as T from './three.mjs'
const {PI,sin,cos,max,min}=Math,rad=PI/180
export function solar(hour,date=new Date()){
 const k=new Date(+date+32400000),day=(+k-Date.UTC(k.getUTCFullYear(),0,1))/86400000
 const b=2*PI*(day-80)/365.242
 const decl=23.44*rad*sin(b),lat=37.5665*rad
 const noon=12+(4*(135-126.978)-9.87*sin(2*b)+7.53*cos(b)+1.5*sin(b))/60
 const h=(hour-noon)*PI/12
 const elevation=sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(h)
 const half=12/PI*Math.acos((sin(-.833*rad)-sin(lat)*sin(decl))/(cos(lat)*cos(decl)))
 return {elevation,noon,rise:noon-half,set:noon+half,phase:((+date-Date.UTC(2000,0,6,18,14))/86400000/29.53059)%1}
}
export function decode(d){
 if(!d||![d.weather_code,d.temperature_2m].every(Number.isFinite)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d.time))throw Error('invalid weather')
 const w=d.weather_code
 return {temp:Math.round(d.temperature_2m),code:w<=1?'clear':w<=3?'cloud':w<=48?'fog':w>=95?'storm':w>=71&&w<=77||w===85||w===86?'snow':'rain',rain:d.precipitation||0,rh:d.relative_humidity_2m||0,stamp:d.time.slice(5).replace('T',' ')}
}
// Keep the precipitation channel and simulation clock for rain and window lights.
export function precipitationState(){
 const air={value:new T.Vector4(0,0,0,0)},clock={value:0}
 let last=null
 function step(t,{wet=0},snap=false){
  const k=snap||last===null?1:1-Math.exp(-Math.max(0,t-last)*1.5)
  last=t
  air.value.z+=(wet-air.value.z)*k
  clock.value=t
 }
 return {air,clock,step}
}
export function bind(m,key,u){
 const original=m.onBeforeCompile,cache=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>cache+'-weather-'+key
 m.onBeforeCompile=function(s,...args){
  original.call(this,s,...args)
  Object.assign(s.uniforms,{air:u.air,sceneClock:u.clock})
  {
   s.fragmentShader='uniform vec4 air; uniform float sceneClock;\n'+s.fragmentShader
   if(key==='water')s.fragmentShader=s.fragmentShader.replace('float ripple=',`
    vec2 cell=p.xz*2.3;
    float age=fract(.97*tide+fract(sin(dot(floor(cell),vec2(31.7,79.1)))*397.2));
    float ring=1.-smoothstep(.012,.053,abs(length(fract(cell)-.5)-age*.48));
    totalEmissiveRadiance+=vec3(.38,.56,.66)*ring*(1.-age)*air.z;
    float ripple=`)
   if(key==='pane')s.fragmentShader=s.fragmentShader.replace('float interior=',`
    float roomSeed=fleck(floor(vSite.xz*.82)+floor(vSite.y)*3.);
    roomLight*=.18+.82*smoothstep(-.82,-.68,sin(6.28*roomSeed+sceneClock*(.025+.031*roomSeed)));
    float interior=`)
   if(key==='winding'||key==='box')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float wetRoad=air.z*${key==='box'?'(1.-smoothstep(.03,.13,abs(vSite.y-.14)))*smoothstep(.35,.49,vUnit.y)':'1.'};
    roughnessFactor=mix(roughnessFactor,.18,wetRoad);
    diffuseColor.rgb*=1.-.38*wetRoad;
    totalEmissiveRadiance+=vec3(1.,.52,.18)*wetRoad*uDusk*.14*pow(max(0.,cos(vSite.x*1.25+sin(vSite.z*21.)*.1)),12.);`)
  }
 }
}
export function litter(root,season,batches,u,dusk){
 if(!['fall','spring'].includes(season))return
 const leaves=batches.get('leaf')?.filter(([m])=>m.elements[13]>1.4)
 if(!leaves?.length)return
 const points=[],n=174
 for(let i=0;i<n;i++)points.push(...leaves[(i*997)%leaves.length][0].elements.slice(12,15),i*.618)
 const g=new T.BufferGeometry()
 g.setAttribute('origin',new T.Float32BufferAttribute(points,4))
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3))
 const m=new T.ShaderMaterial({uniforms:{sceneClock:u.clock,dusk},transparent:true,depthWrite:false,
 vertexShader:`
 uniform float sceneClock; attribute vec4 origin; varying float fade; varying float flutter;
 void main(){
 float f=fract(origin.w+sceneClock*.217);
 vec3 p=origin.xyz;
 flutter=origin.w*13.+sceneClock*4.;
 p.xz+=vec2(cos(flutter*.47),sin(flutter*.62))*.25;
 p.y-=min(2.65,p.y)*f+.13*sin(flutter);
 fade=sin(f*3.14159)*.44;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp(1.7*projectionMatrix[1][1],2.,15.);
 }`,fragmentShader:`varying float fade; varying float flutter;uniform float dusk;
 void main(){
 vec2 p=gl_PointCoord-.5;
 p=mat2(cos(flutter),sin(flutter),-sin(flutter),cos(flutter))*p;
 if(length(p*vec2(1.,1.6+.48*sin(flutter)))>.48)discard;
 gl_FragColor=vec4(vec3(${season==='fall'?'1.,.59,.125':'1.,.83,.88'})*(1.-.48*dusk),fade);
 }`})
 const obj=new T.Points(g,m);obj.frustumCulled=false;obj.name='petals';root.add(obj)
}
// Pole fixed at the west edge of the summit forecourt. Analytic fabric
// pattern avoids an additional texture request at maximum zoom.
