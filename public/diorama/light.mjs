import * as T from './three.mjs'
export function atmosphere(root,batches,night,snow,dusk){
 const lamps=[],foliage=[],tints=[],sizes=[]
 let seed=623,dice=()=> (seed=seed*16807%2147483647)/2147483647
 let pt=new T.Vector3(),col=new T.Color()
 for(let [key,list] of batches){
 if(key!=='pine'&&key!=='leaf'&&key!=='orb')continue
 for(let [m,c] of list){
 let e=m.elements
 if(key==='orb'){
 if(c===0xffc06a&&e[13]>.9&&e[13]<4.1)lamps.push([e[12],e[13],e[14]])
 continue
 }
 let pine=key==='pine'
 for(let j=0;j<(pine?10:16);j++){
 let a=2.399*j,v=dice()*1.62-.65,l=(.87+dice()*.32)*Math.sqrt(1-v*v)
 pt.set(l*Math.cos(a),v,l*Math.sin(a)).applyMatrix4(m)
 foliage.push(...pt.toArray())
 col.set(c).multiplyScalar((.59+dice()*.72)*(1.11+v*.65))
 if(snow&&v>.39)col.lerp(new T.Color(0xefe7d8),.65)
 tints.push(...col.toArray());sizes.push(Math.hypot(e[0],e[1],e[2])*(.41+.47*dice()))
 }
 }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(foliage,3))
 geometry.setAttribute('tint',new T.Float32BufferAttribute(tints,3))
 geometry.setAttribute('diameter',new T.Float32BufferAttribute(sizes,1))
 let px={value:20}
 const foliageMaterial=new T.ShaderMaterial({
 uniforms:{px,dusk},
 vertexShader:`attribute vec3 tint;attribute float diameter;uniform float px;varying vec3 hue;
 void main(){hue=tint; vec3 pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);gl_PointSize=clamp(diameter*px,1.,42.);}`,
 fragmentShader:`varying vec3 hue;uniform float dusk;
 void main(){
 vec2 p=gl_PointCoord-.5;
 float a=atan(p.y,p.x);
 float r=length(p)+.04*cos(9.*a)+.052*sin(6.*a);
 if(r>.416||fract(sin(dot(floor(p*12.),vec2(12.931,78.21)))*4315.)<.15)discard;
 gl_FragColor=vec4(hue*mix(vec3(.91,.82,.69),vec3(.148,.191,.262),dusk)*(.94-p.y),1.);
 #include <colorspace_fragment>
 }`
 })
 let sprays=new T.Points(geometry,foliageMaterial)
 root.add(sprays)
 let spots=[]
 for(let [x,y,z] of lamps){
 if(Math.abs(z-13.47)<.1||Math.abs(z-22.1)<.1)spots.push([x,.183,z-.38,2.87,1.72])
 if(Math.abs(y-1.68)<.05)spots.push([x,.102,z,1.74,1.74])
 if(Math.abs(y-1.38)<9.8&&z<3&&Math.abs(x)<8&&y<10)spots.push([x,y-1.328,z,1.82,1.83])
 }
 for(let x of [-29.7,-25.65,-21.37,-14.65,-10.44])spots.push([x,.101,22.22,3.33,1.56])
 for(let x of [11,16,21,28.8])spots.push([x,.195,18.23,3.8,2.26])
 for(let i=-4;i<=4;i++)spots.push([-24+i,.546,-5.86,2.6,1.2])
 let pool=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{dusk},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float dusk;void main(){float f=max(0.,1.-2.*length(v-.5));gl_FragColor=vec4(1.,.47,.117,f*f*(.018+.74*dusk));}`
 }),spots.length)
 spots.forEach(([x,y,z,w,d],i)=>pool.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,y,z)))
 root.add(pool)
 return scale=>{px.value=scale}
}
export function lighting(scene,hemi,sun,renderer){
 let rim=new T.DirectionalLight(0xffcf9b,.48)
 rim.position.set(13,23,-40);scene.add(rim)
 if(renderer){
 const high=innerWidth>1000&&renderer.capabilities.maxTextureSize>=4096
 sun.shadow.mapSize.setScalar(high?3072:innerWidth<700?1024:2048)
 sun.shadow.normalBias=.027;sun.shadow.bias=-.000084
 renderer.shadowMap.type=T.PCFSoftShadowMap
 }
 return (t,weather,world,solar)=>{
 let elev=solar.elevation
 let sunUp=T.MathUtils.smoothstep(elev,-.2,.16)
 let dusk=1-T.MathUtils.smoothstep(elev,-.12,.36)
 let overcast=weather!=='clear',warm=(1-T.MathUtils.smoothstep(elev,.03,.66))*sunUp
 sun.position.set(-57*Math.sin((t-solar.noon)*Math.PI/12),26+55*Math.max(0,elev),27)
 sun.color.set(0x91bfff).lerp(new T.Color(0xfff3dc),sunUp).lerp(new T.Color(0xffb06d),warm)
 hemi.color.set(0x98abe0).lerp(new T.Color(0xfffaf4),sunUp)
 hemi.groundColor.set(0x755578).lerp(new T.Color(0xc1af9b),sunUp).lerp(new T.Color(0xd39783),warm*.67)
 sun.intensity=(.96+sunUp*2.12+warm*.49)*(overcast?.42:1)
 hemi.intensity=1.02+sunUp*.59+warm*.22+(overcast?.28:0)
 rim.color.set(0xaecaff).lerp(new T.Color(0xffb875),sunUp)
 rim.intensity=(.51+warm*1.14)*(overcast?.56:1)
 world.light(dusk)
 }
}
