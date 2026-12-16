import * as T from './three.mjs'
// One scene render, quarter-size warm highlights, then a depth-aware finish.
// Keep the transparent skyline intact for the live sky behind the canvas.
export const vertex=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const isolate=`
uniform sampler2D source;
uniform vec2 px;
varying vec2 st;
vec3 bright(vec2 uv){
 vec4 c=texture2D(source,uv);
 float weight=smoothstep(.48,.96,c.r)*smoothstep(.12,.56,c.r-c.b)*smoothstep(.08,.31,c.g);
 return c.rgb*c.a*weight;
}
void main(){
 vec2 s=px*1.06;
 gl_FragColor=vec4((bright(st+s)+bright(st-s)+bright(st+vec2(s.x,-s.y))+bright(st+vec2(-s.x,s.y)))*.25,1.);
}`
export const finish=`
uniform sampler2D source,depthMap,highlights;
uniform vec2 px,clipRange;
uniform float dusk,softness;
varying vec2 st;
float depthAt(vec2 p){
 float d=texture2D(depthMap,p).r;
 return clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
}
void main(){
 vec4 base=texture2D(source,st);
 if(base.a<.001){gl_FragColor=vec4(0.);return;}
 float z=depthAt(st);
 vec2 slope=vec2(dFdx(z),dFdy(z));
 slope=clamp(slope,vec2(-.09),vec2(.09));
 vec3 spread=texture2D(highlights,st).rgb*.18;
 float occ=0.;
 vec2 axis=vec2(1.,0.);
 vec4 col=base;
 float total=1.;
 float tilt=smoothstep(.245,.51,abs(st.y-.49))*softness;
 for(int i=0;i<8;++i){
  float r=float(i)+1.;
  vec2 delta=axis*(1.7+.84*r);
  float dz=z+dot(slope,delta)-depthAt(st+px*delta);
  occ+=smoothstep(.052,.25,dz)*(1.-smoothstep(.42,1.65,dz));
  spread+=texture2D(highlights,st+px*axis*(2.2+r*1.54)).rgb*(.166-.014*r);
  if(tilt>.03&&i<4){
   vec4 nearColor=texture2D(source,st+px*axis*tilt*1.85);
   float w=nearColor.a*tilt*.48;
   col+=nearColor*w;total+=w;
  }
  axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 }
 vec3 c=col.rgb/total/max(.01,base.a);
 c*=1.-.047*occ;
 float l=dot(c,vec3(.2126,.7152,.0722));
 c+=vec3(.006,.009,.018)*(1.-smoothstep(.05,.42,l))*(.4+.6*dusk);
 c=mix(vec3(l),c,1.045);
 c+=spread*vec3(1.,.82,.53)*(.075+.50*dusk);
 c*=1.-.09*dot(st-.5,st-.5);
 gl_FragColor=vec4(max(c,vec3(0.)),base.a);
 #include <colorspace_fragment>
 gl_FragColor.rgb*=base.a;
}`
export function lens(renderer){
 const gl=renderer.getContext(),dim=new T.Vector2()
 const quad=new T.PlaneGeometry(2,2),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={source:{value:null},depthMap:{value:null},highlights:{value:null},px:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},dusk:{value:0},softness:{value:0}}
 const pass=fragmentShader=>new T.Mesh(quad,new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthTest:false,depthWrite:false}))
 const halo=pass(isolate),resolve=pass(finish)
 let target,blur,disabled=false
 function release(){
  target?.dispose();blur?.dispose();target=blur=null
 }
 return (scene,camera,light,scale,zoom)=>{
  renderer.getDrawingBufferSize(dim)
  const w=dim.x,h=dim.y
  if(disabled||innerWidth<760||scale<.8||w*h>4100000||renderer.capabilities.maxSamples<2){
   if(target)release()
   renderer.render(scene,camera);return
  }
  if(!target||target.width!==w||target.height!==h){
   release()
   target=new T.WebGLRenderTarget(w,h,{samples:Math.min(4,renderer.capabilities.maxSamples),depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
   blur=new T.WebGLRenderTarget(Math.ceil(w/4),Math.ceil(h/4),{depthBuffer:false})
   renderer.setRenderTarget(target)
   const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   renderer.setRenderTarget(null)
   if(!complete){disabled=true;release();renderer.render(scene,camera);return}
   uniforms.source.value=target.texture;uniforms.depthMap.value=target.depthTexture
   uniforms.highlights.value=blur.texture;uniforms.px.value.set(1/w,1/h)
  }
  uniforms.dusk.value=light
  uniforms.softness.value=Math.min(1,h/950)*Math.max(0,Math.min(1,2.2-zoom))
  uniforms.clipRange.value.set(camera.near,camera.far)
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.setRenderTarget(blur);renderer.render(halo,cam)
  renderer.setRenderTarget(null);renderer.render(resolve,cam)
 }
}
