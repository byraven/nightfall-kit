import {annealedPane} from './glasscut.js'
import { storefront } from './storefront.js'
import * as T from 'three'
function roomSpecular(mat, origin, low, high, strip=0){
 if(mat.userData.roomSpecular)return;
 mat.userData.roomSpecular=true;
 const prior=mat.onBeforeCompile.bind(mat), prog=mat.customProgramCacheKey.bind(mat);
 const previousKey=prog(), hasTube=strip>.01;
 mat.customProgramCacheKey=()=>previousKey+(hasTube?'|box-probe+tube':'|box-probe');
 mat.onBeforeCompile=(s,renderer)=>{
  prior(s,renderer);
  const names={nfBoxOrigin:origin.clone(),nfBoxLow:new T.Vector3(...low),nfBoxHigh:new T.Vector3(...high)};
  for(const [k,v] of Object.entries(names))s.uniforms[k]={value:v};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 nfBoxWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nnfBoxWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  const tube=hasTube?`
 uniform float nfTubeStrength;
 vec3 fixtureStrip(vec3 dir,float roughness){
  if(dir.y<.035 || roughness>.48 || nfBoxWorld.y>3.391)return vec3(0.);
  float t=(3.419-nfBoxWorld.y)/dir.y;
  if(t>8.)return vec3(0.);
  vec3 hit=nfBoxWorld+dir*t;
  float side=min(abs(hit.x+6.0),min(abs(hit.x+2.8),abs(hit.x-3.3)));
  float dx=max(0.,side-.777);
  float dz=min(abs(hit.z-.89),abs(hit.z-1.11));
  float spread=.037+.20*t*roughness*roughness;
  float fall=1.0-smoothstep(5.9,8.0,t);
  float body=exp(-.72*dx*dx/(spread*spread)-1.28*dz*dz/(spread*spread));
  return vec3(5.,2.82,1.27)*body*fall*nfTubeStrength/(1.+roughness*roughness*7.5);
 }`:'';
  if(hasTube)s.uniforms.nfTubeStrength={value:strip};
  const patch=`
 varying vec3 nfBoxWorld;
 uniform vec3 nfBoxOrigin,nfBoxLow,nfBoxHigh;
 vec3 boxCorrect(vec3 d){
  vec3 extent=min(nfBoxWorld-nfBoxLow,nfBoxHigh-nfBoxWorld);
  float edge=min(min(extent.x,extent.y),extent.z);
  if(edge<=0.)return d;
  vec3 side=step(vec3(0.),d), safeD=mix(vec3(-1.),vec3(1.),side)*max(abs(d),vec3(.0001));
  vec3 t=(mix(nfBoxLow,nfBoxHigh,side)-nfBoxWorld)/safeD;
  vec3 corrected=normalize(nfBoxWorld+d*min(min(t.x,t.y),t.z)-nfBoxOrigin);
  return normalize(mix(d,corrected,smoothstep(0.,.42,edge)));
 }`+tube;
  let env=T.ShaderChunk.envmap_physical_pars_fragment
   .replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
    'vec3 physicalDir = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); reflectVec = boxCorrect(physicalDir);');
  // The finite actual luminaires supplement undersampled cubemap texels, not the diffuse rig.
  if(hasTube)env=env.replace(
   'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );',
   'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) ); envMapColor.rgb = max(envMapColor.rgb,fixtureStrip(physicalDir,roughness));'
  );
  s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',patch+'\n'+env);
 };
 mat.needsUpdate=true;
}
export function glints(scene,renderer,wear,options={}){
 // All displacement/detail is static: render the real shadow maps once, not once per cube face.
 const shadows=renderer.shadowMap, autoShadows=shadows.autoUpdate, previousDirty=shadows.needsUpdate;
 shadows.autoUpdate=false;shadows.needsUpdate=true;
 function capture(res,p,far,hide){
  const target=new T.WebGLCubeRenderTarget(res,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const cam=new T.CubeCamera(.12,far,target)
  cam.position.set(...p);
  const held=[];
  if(hide)scene.traverse(o=>{if(o.visible&&o.isMesh&&hide(o.material)){held.push(o);o.visible=false;}});
  try{cam.update(renderer,scene);}
  finally{for(const o of held)o.visible=true;}
  return {target,cam};
 }
 const {target,cam:camera}=capture(512,[3.91,1.56,1.57],270);
 const mats=new Set();
 scene.traverse(o=>{if(o.material?.isMeshStandardMaterial)mats.add(o.material);});
 const pumps=new Map();
 let fascia=null;
 for(const [name,x] of [['diesel',-3.35],['unleaded',2.35]]){
  if([...mats].some(m=>m.userData.pumpProbe===name))pumps.set(name,capture(256,[x+.24,1.22,1.06],70,m=>m?.userData?.pumpProbe===name&&m.userData.probeSkip));
 }
 if([...mats].some(m=>m.userData.fasciaProbe)){
  fascia=capture(256,[.22,3.03,5.42],110,m=>m?.userData?.fasciaProbe);
 }
 // Preserve the previous outside field for everything not belonging to the station detail.
 for(const m of mats){
  if(m.metalness>.1&&!m.userData.nfShopMetal&&!m.userData.glass&&!m.userData.pumpProbe&&!m.userData.fasciaProbe){
   m.envMap=target.texture;m.envMapIntensity=.68;
   if(m.roughness<.34){m.roughness=Math.max(.105,m.roughness*.87);m.envMapIntensity=.92;}
   m.needsUpdate=true;
  }
 }
 const {target:inside,cam:shop}=capture(256,[-2.2,1.62,-5.6],40);
 shadows.autoUpdate=autoShadows;shadows.needsUpdate=previousDirty;
 for(const m of mats){
  const pump=pumps.get(m.userData.pumpProbe);
  if(pump&&(m.metalness>.08||m.userData.glass||m.userData.finish==='enamel'||m.isMeshPhysicalMaterial)){
   m.envMap=pump.target.texture;
   m.envMapIntensity=m.userData.pumpEnvIntensity??(m.userData.glass?.97:.94);
   roomSpecular(m,pump.cam.position,[-7.33,.01,-3.44],[7.40,4.51,4.06],m.userData.glass?.73:.94);
  }else if(m.userData.fasciaProbe&&fascia){
   m.envMap=fascia.target.texture;m.envMapIntensity=m.userData.fasciaEnvIntensity??.86;
   roomSpecular(m,fascia.cam.position,[-8.10,.025,-3.48],[8.0,5.65,8.05],0);
  }else if((m.userData.nfShopMetal||m.userData.glass||m.userData.tile)&&!m.envMap){
   m.envMap=inside.texture;m.envMapIntensity=m.userData.nfShopEnv??(m.userData.tile?.36:m.userData.nfShopMetal?.91:1.5);
   roomSpecular(m,shop.position,[-8.42,.18,-9.81],[4.42,3.56,-3.82]);
  }else if(m.envMap===target.texture){
   roomSpecular(m,camera.position,[-7.33,.03,-3.42],[7.36,4.36,3.75]);
  }
 }
 const pOuter=camera.position.clone(), pInner=shop.position.clone();
 const glassVertex=`
 attribute float shEdge; varying float lip;
 varying vec2 paneUV;
 varying vec3 posW;
 void main(){
  lip=shEdge;paneUV=uv;posW=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
 const glassFragment=`
 varying float lip;
 varying vec2 paneUV;
 varying vec3 posW;
 uniform samplerCube outsideCube, insideCube;
 uniform sampler2D displayMirror;
 uniform vec4 displayRect;
 uniform float displayBlend;
 uniform vec3 outsideOrigin, insideOrigin;
 uniform float paneID, broken;
 float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
 float stress(vec2 s,vec2 a,vec2 b,float pix){
  vec2 e=b-a;float u=clamp(dot(s-a,e)/dot(e,e),0.,1.);
  return 1.-smoothstep(.00027,.00046+pix*.88,length((s-a)-u*e));
 }
 vec3 reproject(vec3 d,vec3 b0,vec3 b1,vec3 o){
  vec3 s=step(vec3(0.),d), q=mix(b0,b1,s);
  vec3 td=(q-posW)/(mix(vec3(-1.),vec3(1.),s)*max(abs(d),vec3(.00008)));
  return normalize(posW+d*max(.04,min(td.x,min(td.y,td.z)))-o);
 }
 void main(){
  vec2 uv=paneUV;
  float k=paneID+1.;
  vec2 margin=min(uv,1.-uv);
  float grimeEdge=1.-smoothstep(.01,.092,min(margin.x*1.54,margin.y)+.028*n(uv*vec2(12.,29.)+k));
  float coarse=.54*n(uv*vec2(7.,3.)+k*.83)+.46*n(uv*vec2(18.,30.)+k*8.);
  float track=smoothstep(.57,.80,n(vec2(uv.x*81.+k*13.,uv.y*2.2+1.8)));
  track*=smoothstep(.23,.73,n(vec2(uv.x*24.,uv.y*3.+k*15.)));
  float low=smoothstep(.17,.64,coarse)*(1.-smoothstep(.01,.36,uv.y));
  float spots=smoothstep(.72,.86,n(uv*vec2(102.,122.)+k*4.));
  float deposit=clamp(.008+.075*grimeEdge+.052*low+.040*track+.024*spots,.006,.23);
  // Fern frost: grows in from the putty, heaviest along the sill, feathered at three scales.
  float shore=min(margin.x*1.7,min(1.-uv.y,uv.y*.62+.01)*1.25);
  float fern=shore-.19*n(uv*vec2(7.,11.)+k*3.1)-.085*abs(n(uv*vec2(26.,38.)+k*1.7)*2.-1.)-.040*abs(n(uv*vec2(90.,120.)+k)*2.-1.);
  float frost=(1.-smoothstep(-.10,.055,fern))*(.70+.42*n(uv*vec2(230.,300.)));
  frost=clamp(frost,0.,1.);
  // Grazing glints trace a chipped 3mm rim and a few stress rays, below
  // the broken silhouette. Screen derivatives fade them into distant pixels.
  float ragged=0.,fracture=0.,split=0.;
  if(broken>.5){
   float dx=max(length(vec2(dFdx(lip),dFdy(lip))),.00001);
   float dv=max(length(vec2(dFdx(uv.y),dFdy(uv.y))),.00001);
   float px=max(length(fwidth(uv)),.00001);
   float edgePx=.00142/dv;
   ragged=(1.-smoothstep(.24,1.+edgePx,lip/dx))*min(1.,edgePx);
   split=.5+.5*cos(48.*dx/dv+k);
   vec2 src=paneID<2.?vec2(.487,.442):paneID<4.?vec2(.502,.394):vec2(.495,.433);
   vec2 a=(uv-src)*vec2(paneID<2.?-.62:.62,1.);
   vec2 q=vec2(.014,-.043),r=vec2(.047,-.068),t=vec2(.067,-.135);
   fracture=max(stress(a,vec2(0.),q,px),stress(a,q,r,px));
   fracture=max(fracture,.75*stress(a,r,t,px));
   fracture=max(fracture,.43*stress(a,t,vec2(.14,-.219),px));
   fracture=max(fracture,.67*stress(a,q,vec2(-.052,-.126),px));
   fracture*=min(1.,.00125/px);
  }
  float distort=(n(uv*vec2(17.,3.7)+k)-.5)*(.004+.017*track);
  vec3 N=normalize(vec3(distort,(n(uv*vec2(7.,19.)+k*8.)-.5)*.010,1.));
  vec3 V=normalize(cameraPosition-posW);
  vec3 R=reflect(-V,N);
  bool front=cameraPosition.z>posW.z;
  vec3 sampleDir=front?reproject(R,vec3(-12.,-.2,-4.07),vec3(15.,6.8,17.5),outsideOrigin)
                      :reproject(R,vec3(-8.48,.095,-10.),vec3(4.48,3.63,-3.67),insideOrigin);
  float mip=.95+4.1*deposit+1.9*ragged;
  vec3 f=front?textureLod(outsideCube,sampleDir,mip).rgb:textureLod(insideCube,sampleDir,mip).rgb;
  // Project through the shared facade aperture. Outside its support or in a
  // secondary bounce, use the baked box field rather than an edge-clamped streak.
  if(displayBlend>0.){
    vec2 g=(posW.xy-displayRect.xy)*displayRect.zw;
    vec2 uv2=g+N.xy*displayRect.zw*mix(.54,1.63,clamp(.30*distance(cameraPosition,posW),0.,1.));
    vec2 edge=min(uv2,1.-uv2);
    float w=displayBlend*smoothstep(.004,.031,min(edge.x,edge.y));
    // Select a camera-stable lower bound on the footprint; prefiltered roughness
    // softens the traces left by dried water without blurring the clean pane.
    vec2 px=vec2(textureSize(displayMirror,0));
    float lodAA=log2(max(1.,max(length(dFdx(g)*px),length(dFdy(g)*px))));
    float oblique=1.-clamp(abs(dot(V,N)),0.,1.);
    float lod=max(lodAA,.39+5.6*deposit+.80*low+ragged+.57*oblique);
    vec2 aa=vec2(.56+.52*oblique,.29)/px;
    vec3 rf=.56*textureLod(displayMirror,uv2,lod).rgb+
      .22*(textureLod(displayMirror,uv2+aa,lod).rgb+textureLod(displayMirror,uv2-aa,lod).rgb);
    f=mix(f,min(rf,vec3(26.)),w);
  }
  float grazing=1.-abs(dot(V,N));
  float F=.037+.86*grazing*grazing*grazing*grazing*grazing;
  F=clamp(F+(.15+.18*split)*ragged+.045*fracture,.035,.88);
  vec3 dust=(front?vec3(.095,.13,.134):vec3(.111,.113,.092))*(.63+.48*coarse);
  float film=deposit*(1.-F);
  vec3 reflected=f*F*vec3(.93,.985,1.);
  gl_FragColor=vec4(reflected+dust*film+(ragged*(.23+.81*split)+.34*fracture)*vec3(.044,.064,.065),F+film);
  {float a=.90*frost;gl_FragColor=mix(gl_FragColor,vec4((front?vec3(.150,.182,.220):vec3(.205,.245,.290))*(.80+.35*coarse),1.)*.93,a);}
 }`;
 const isCapture=(new URLSearchParams(location.search).has("capture")&&!new URLSearchParams(location.search).has("match"));
 const display=storefront(scene,renderer,isCapture?9:8,options);
 for(let k=0;k<(isCapture?9:8);k++){
  const mat=new T.ShaderMaterial({
   vertexShader:glassVertex,fragmentShader:glassFragment,transparent:true,depthWrite:false,
   premultipliedAlpha:true,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{...display.uniforms,outsideCube:{value:target.texture},insideCube:{value:inside.texture},outsideOrigin:{value:pOuter},
    insideOrigin:{value:pInner},paneID:{value:k},broken:{value:[1,3,7].includes(k)?1:0}}
  });
  const pane=new T.Mesh(annealedPane(k),mat);
  pane.position.set(-7.6+1.4*k,1.812,-3.874);
  display.panes.push(pane);scene.add(pane);
 }
 display.outside=target.texture
 return display
}
