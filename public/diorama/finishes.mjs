import * as T from './three.mjs'
const common=`
varying vec3 vSite;
varying vec3 vUnit;
float fleck(vec2 p){
 vec3 f=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);
}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(fleck(a),fleck(a+vec2(1,0)),f.x),mix(fleck(a+vec2(0,1)),fleck(a+1.),f.x),f.y);
}
`
const finish={
 towerShaft:`
 float height=clamp(vUnit.y+.5,0.,1.);
 float wash=.23+.56*pow(1.-height,3.)+.23*pow(height,6.);
 float fins=.84+.16*cos(12.*atan(vUnit.x,vUnit.z));
 vec3 beam=mix(vec3(1.,.48,.18),vec3(.16,.49,.91),smoothstep(.52,.96,uDusk));
 totalEmissiveRadiance+=uDusk*beam*wash*fins;
 `,
 towerGlass:`
 float bay=floor(atan(vUnit.z,vUnit.x)*7.64);
 float lamp=.68+.44*fleck(vec2(bay,floor(vSite.y*2.)));
 totalEmissiveRadiance+=vec3(1.,.53,.19)*uDusk*lamp;
 `,
 brick:`
 vec2 brickUV=vec2(vSite.x+vSite.z,vSite.y)*vec2(3.8,9.6);
 brickUV.x+=.5*mod(floor(brickUV.y),2.);
 vec2 brickEdge=abs(fract(brickUV)-.5);
 float mortar=max(smoothstep(.451,.493,brickEdge.x),smoothstep(.395,.48,brickEdge.y));
 float wallFade=1.-smoothstep(.52,1.84,length(fwidth(brickUV)));
 float brickTint=fleck(floor(brickUV));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.62+.74*brickTint,.72+.49*brickTint,.77+.42*brickTint),wallFade);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.284,.213,.163),mortar*wallFade*.73);
 diffuseColor.rgb*=.73+.34*grain(sUV*7.)+.23*grain(sUV*39.);
 diffuseColor.rgb*=.59+.41*smoothstep(0.,.64,vSite.y);
 `,
 pane:`
 vec2 uvWindow=vec2(abs(vUnit.x)>.499? vUnit.z:vUnit.x,vUnit.y)+.5;
 float blind=.5+.5*sin(vSite.y*46.);
 float roomLight=step(.44,fleck(floor(vSite.xz*1.9)+floor(vSite.y)*12.));
 float interior=smoothstep(.0,.19,uvWindow.y)*(1.-smoothstep(.79,1.,uvWindow.y));
 float silhouette=smoothstep(.35,.41,uvWindow.x)*(1.-smoothstep(.58,.62,uvWindow.x));
 vec3 reflected=mix(vec3(.065,.094,.1),vec3(.49,.63,.76),smoothstep(.0,.95,uvWindow.y+.15*uvWindow.x));
 diffuseColor.rgb=mix(diffuseColor.rgb,reflected,.24+.34*uvWindow.y);
 float shade=smoothstep(.13,.97,uvWindow.y);
 float glancing=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),3.);
 vec3 sunset=mix(vec3(.18,.28,.46),vec3(.94,.47,.22),shade);
 diffuseColor.rgb*=.88+.16*blind;
 totalEmissiveRadiance+=sunset*(.06+.42*glancing)*(1.-.69*uDusk);

 totalEmissiveRadiance+=vec3(1.,.46,.125)*uDusk*interior*(.097+.98*roomLight+step(17.5,vSite.z)*.19)*(.84+.24*blind)*(1.-silhouette*.26);
 `,
 metal:`
 vec2 panel=vPanel*vec2(72.,14.);
 vec2 footprint=fwidth(panel);
 panel.x+=.5*mod(floor(panel.y),2.);
 vec2 distToEdge=abs(fract(panel-.5)-.5)/max(footprint,vec2(.0001));
 float seam=(1.-smoothstep(.0,.81,min(distToEdge.x,distToEdge.y)))*(1.-smoothstep(.45,1.15,length(footprint)));
 vec3 reflectedRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
 float skyHeight=reflectedRay.y;
 float skyline=exp(-5.8*abs(skyHeight-.13));
 vec3 skyTint=mix(vec3(.13,.16,.27),vec3(.53,.67,.92),smoothstep(-.4,.7,skyHeight));
 vec3 ribbon=mix(vec3(1.,.74,.45),vec3(.96,.43,.19),uDusk);
 totalEmissiveRadiance+=(skyTint*.16*(1.-.79*uDusk)+ribbon*skyline*(.095+.14*uDusk))*(1.-.4*seam);
 diffuseColor.rgb*=1.-.48*seam+.115*(fleck(floor(panel))-.5)*(1.-smoothstep(.28,.82,length(footprint)));
 float brushed=grain(sUV*vec2(8.,153.));
 diffuseColor.rgb*=.854+.15*brushed+.12*grain(sUV*1.6);
 totalEmissiveRadiance+=vec3(.67,.82,1.)*(.028+.13*abs(sin(vSite.y*.85+.4*vSite.x)))*(1.-uDusk*.61);
 `,
 gallery:`
 float mullion=abs(fract(1.9*vSite.x+.82*vSite.z)-.5);
 float lamp=pow(max(0.,cos(vSite.x*2.35+vSite.z*1.2)),6.);
 float edge=smoothstep(.0,.42,vSite.y);
 diffuseColor.rgb*=.48+.44*edge;
 totalEmissiveRadiance+=vec3(1.,.49,.142)*(.09+.81*uDusk)*edge*(.55+.28*lamp+.32*mullion);
 `,
 rock:`
 float strata=sin(17.*vSite.y+1.63*vSite.x+1.1*vSite.z+grain(sUV*2.4)*3.);
 diffuseColor.rgb*=1.+.08*strata*(1.-smoothstep(.2,1.3,length(fwidth(sUV))));
 float veins=grain(sUV*2.3+grain(sUV*1.1)*2.);
 diffuseColor.rgb*=.51+.57*veins+.21*grain(sUV*17.)+.25*grain(sUV*49.);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.99,.51),smoothstep(.57,.8,veins));
 `,
 wood:`
 float rings=grain(sUV*vec2(13.,82.));
 diffuseColor.rgb*=.71+.51*rings+.12*grain(sUV*5.);
 `,
 tile:`
 float tileTone=grain(sUV*3.);
 diffuseColor.rgb*=.70+.26*grain(sUV*22.)+.26*tileTone;
 totalEmissiveRadiance+=vec3(.041,.054,.074)*smoothstep(.1,.97,abs(vNormal.z))*(1.-.78*uDusk);
 `,
 foliage:`
 float clump=grain(sUV*10.3);
 float tips=grain(sUV*32.6);
 float leafLight=smoothstep(-.87,.75,vUnit.y);
 diffuseColor.rgb*=.31+.71*clump+.38*tips+.31*leafLight;
 float fringe=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(.38,.24,.09)*fringe*fringe*leafLight*(1.-uDusk);
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(.17,.15,.055)*leafLight*(1.-.87*uDusk);
 `,
 stone:`
 diffuseColor.rgb*=.74+.20*grain(sUV*1.36)+.21*grain(sUV*26.)+.11*grain(sUV*104.);
 `
}
export function material(key,g,dusk){
 let kind=key==='leaf'||key==='pine'?'foliage':key==='ddp'?'metal':key.startsWith('tile')?'tile':key==='clay'||key==='rock'||key==='hill'?'rock':key==='winding'||key==='box'?'stone':key
 let m=new T.MeshStandardMaterial({vertexColors:!!g.attributes.color,roughness:({pane:.2,metal:.245,wood:.68,tile:.52,foliage:.94})[kind]??.85,metalness:kind==='metal'?.38:0,side:T.DoubleSide,flatShading:key==='clay'})
 if(!finish[kind])return m
 m.customProgramCacheKey=()=> 'seoul-'+kind
 m.onBeforeCompile=shader=>{
 shader.uniforms.uDusk=dusk
 shader.vertexShader='varying vec3 vUnit; varying vec3 vSite;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 vUnit=position;
 vSite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #include <project_vertex>`)
 shader.fragmentShader='uniform float uDusk;\n'+common+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 sUV=vec2(vSite.x+.76*vSite.z,vSite.y+.47*vSite.z-.28*vSite.x);
 ${finish[kind]}`)
 if(kind==='metal'){
  shader.vertexShader='varying vec2 vPanel;\n'+shader.vertexShader.replace('vUnit=position;', 'vPanel=uv; vUnit=position;')
  shader.fragmentShader='varying vec2 vPanel;\n'+shader.fragmentShader
 }
 }
 return m
}
