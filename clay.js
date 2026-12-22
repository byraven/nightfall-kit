// Nightfall / breakdown: the film's own scene with its materials taken off. ?pass=clay is one grey surface under the
// film's light, ?pass=wire is the mesh itself. Nothing is rebuilt: same geometry, same wreckage, same clock.
import * as T from 'three'
import {funnel,weather,pose,CUE} from './film-script.js'
export const PASS=new URLSearchParams(location.search).get('pass'),WIRE=PASS==='wire',CLAY=PASS==='clay'
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,k)=>a+(b-a)*k
const BIG=130000 // triangles; denser fields (the snow) are drawn as a half-metre grid instead of solid white
export function patch(){ // before the first material compiles
 const C=T.ShaderChunk,L=T.ShaderLib
 if(CLAY){
  C.lights_physical_fragment=`#ifndef TINT
 #define TINT vec3(.46,.46,.465)
 #endif
 diffuseColor.rgb=TINT;metalnessFactor=0.;roughnessFactor=.74;normal=normalize(mix(nonPerturbedNormal,normal,.30));
 {float hot=max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b));if(hot<1.1)totalEmissiveRadiance=vec3(min(hot,.02));}
`+C.lights_physical_fragment
  L.basic.fragmentShader=L.basic.fragmentShader.replace('#include <opaque_fragment>','if(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))<1.1)outgoingLight=vec3(mix(dot(outgoingLight,vec3(.2126,.7152,.0722)),.13,.55));\n#include <opaque_fragment>')
 }
 if(WIRE){
  C.fog_pars_vertex+='\nattribute vec3 bary;varying vec3 vB,vW3;\n'
  C.fog_vertex+='\nvB=bary;vW3=(inverse(viewMatrix)*mvPosition).xyz;\n'
  C.fog_pars_fragment+=`\nvarying vec3 vB,vW3;
 #ifndef TINT
 #define TINT vec3(.86,.90,.94)
 #endif
 float grid(vec2 p){float l=0.;for(int i=0;i<3;i++){vec2 g=p/(i==0?.5:i==1?2.:8.),d=fwidth(g),a=abs(fract(g-.5)-.5)/max(d,vec2(1e-5));l=max(l,(1.-clamp(min(a.x,a.y)*.9,0.,1.))*(1.-smoothstep(.10,.40,max(d.x,d.y))));}return l;}\n`
  C.dithering_fragment+=`\n
#ifdef SLEEVE
vec3 NQ=normalize(ln);
#endif
{vec3 e=fwidth(vB);float w=max(e.x,max(e.y,e.z)),ln;
  
  #ifdef SLEEVE
  ln=0.;for(int i=0;i<3;i++){float g=lp[i]/.011,d=max(fwidth(g),1e-5);ln=max(ln,(1.-clamp(abs(fract(g-.5)-.5)/d*.85,0.,1.))*smoothstep(.93,.70,abs(NQ[i]))*(1.-smoothstep(.25,.6,d)));}
  #else
  if(vB.x+vB.y+vB.z>.001){vec3 a=clamp(vB/max(e*1.15,vec3(1e-5)),0.,1.);ln=1.-min(a.x,min(a.y,a.z));ln=mix(ln,.20,smoothstep(.22,.75,w));}else ln=grid(vW3.xz)*.75;
  #endif
  vec3 tone=TINT;
  #ifndef STANDARD
  if(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))>1.1)tone=vec3(1.,.50,.10)*1.15;
  #endif
  gl_FragColor=vec4(tone*ln*mix(.16,1.,exp(-length(vW3-cameraPosition)/34.)),1.);}\n`
 }
}
// Three corners per triangle, each knowing its place; an edge that only splits a quad is left out.
function corners(g){
 const q=g.index?g.toNonIndexed():g,p=q.attributes.position,n=p.count,b=new Uint8Array(n*3),a=V(0,0,0),c=V(0,0,0),d=V(0,0,0)
 for(let i=0;i+2<n;i+=3){
  a.fromBufferAttribute(p,i);c.fromBufferAttribute(p,i+1);d.fromBufferAttribute(p,i+2);const e=[c.distanceToSquared(d),d.distanceToSquared(a),a.distanceToSquared(c)],k=e.indexOf(Math.max(...e)),u=e[(k+1)%3],v=e[(k+2)%3]
  const quad=Math.abs(u+v-e[k])<.84*Math.sqrt(u*v);for(let j=0;j<3;j++){b[(i+j)*3+j]=1;if(quad)b[(i+j)*3+k]=1}
 }
 q.setAttribute('bary',new T.BufferAttribute(b,3));q.boundingSphere=g.boundingSphere;q.boundingBox=g.boundingBox;if(g.drawRange.count!==Infinity)q.setDrawRange(g.drawRange.start,g.drawRange.count);return q
}
const FW=44,FH=30
function twister(){ // the funnel of vortex.js, as the surface its density is wrapped around
 const n=FW*FH*6,g=new T.BufferGeometry(),P=new Float32Array(n*3),b=new Uint8Array(n*3),U=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]
 for(let i=0;i<n;i++){const j=i%3,k=i%6<3?1:2;b[i*3+j]=1;b[i*3+(i%6<3?1:2)]=1}
 g.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('bary',new T.BufferAttribute(b,3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:1}},
  vertexShader:'attribute vec3 bary;varying vec3 vB;varying float h;void main(){vB=bary;h=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vB;varying float h;uniform float k;void main(){vec3 a=clamp(vB/max(fwidth(vB)*1.1,vec3(1e-5)),0.,1.);float l=1.-min(a.x,min(a.y,a.z));gl_FragColor=vec4(vec3(1.,.50,.10)*l*k*(gl_FrontFacing?.75:.28)*smoothstep(96.,40.,h),1.);}'})
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=50
 o.tick=(t,spin)=>{const [x,z,s,w]=funnel(t);m.uniforms.k.value=s;o.visible=s>.01;if(!o.visible)return;let i=0
  const at=(a,v)=>{const h=96*Math.pow(v/FH,1.5),q=(.5+h*.062),R=w*(.60+.60*Math.exp(-h/6)+Math.pow(h/50,2.1)*2.1)*(1+.05*Math.sin(a/FW*6.283*3+h*.2-t*3)),A=a/FW*6.2832-spin+h*.055*9/w
   P[i++]=x+(Math.sin(h*.043+t*.52)+.4*Math.sin(h*.11-t*.9))*q-.16*h+Math.cos(A)*R;P[i++]=h;P[i++]=z+Math.cos(h*.036-t*.41)*q-.10*h+Math.sin(A)*R}
  for(let r=0;r<FH;r++)for(let c=0;c<FW;c++)for(const [u,v] of U)at(c+u,r+v)
  g.attributes.position.needsUpdate=true}
 return o
}
// ---- the person behind the eyes (blender/walker.py)
const TINTS=[CLAY?'vec3(.52,.51,.50)':'vec3(.86,.90,.94)',CLAY?'vec3(.05,.165,.56)':'vec3(.16,.50,1.)*1.5',CLAY?'vec3(.17,.175,.185)':'vec3(.62,.66,.70)']
async function person(probes){
 const b=await (await fetch(new URL('./build/film/walker.bin',import.meta.url))).arrayBuffer(),G=new T.Group();let o=4
 for(let i=new Uint32Array(b,0,1)[0];i--;){
  const [nv,nq,tint]=new Uint32Array(b.slice(o,o+12));o+=12;const p=new Float32Array(b.slice(o,o+nv*12));o+=nv*12;const q=new Uint32Array(b.slice(o,o+nq*16));o+=nq*16
  const ix=new Uint32Array(nq*6);for(let k=0;k<nq;k++)ix.set([q[k*4],q[k*4+2],q[k*4+1],q[k*4],q[k*4+3],q[k*4+2]],k*6)
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals()
  if(WIRE){g=g.toNonIndexed();const c=new Uint8Array(ix.length*3);for(let k=0;k<ix.length;k++){c[k*3+k%3]=1;c[k*3+(k%6<3?2:1)]=1}g.setAttribute('bary',new T.BufferAttribute(c,3))}
  const m=new T.MeshStandardMaterial({color:0x888888,roughness:.7});m.defines={...m.defines,TINT:TINTS[tint]};m.userData.noSnow=true;m.customProgramCacheKey=()=>'walker'+tint
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step}})
   s.vertexShader='varying vec3 wq;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwq=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader=`varying vec3 wq;uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;
   vec3 bounce(vec3 p,vec3 n){vec3 g=(p+n*probeStep*.5-probeMin)/probeStep,uvw=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=uvw.z*D;
    return n2.x*texture(probeTex,vec3(uvw.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb+n2.y*texture(probeTex,vec3(uvw.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb+n2.z*texture(probeTex,vec3(uvw.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;}\n`+
    s.fragmentShader.replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n#if defined(RE_IndirectDiffuse)\nirradiance+=bounce(wq,normalize((vec4(geometryNormal,0.)*viewMatrix).xyz));\n#endif'+(CLAY?`
{vec3 L=normalize(vec3(-.55,.70,.55));float wrap=max(dot(normal,L)*.8+.2,0.),shine=pow(max(dot(normalize(L+geometryViewDir),normal),0.),36.);reflectedLight.directDiffuse+=diffuseColor.rgb*(.06+.62*wrap*wrap);reflectedLight.directSpecular+=vec3(.16*shine);}
`:''))}
  const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;x.userData.airy=true;x.frustumCulled=false;G.add(x)}
 G.visible=false;return G
}
// ---- the reveal: the film runs, time thickens, and the camera slips out past the left ear and backs away; the head it left comes in from the right.
export const HOLD=1314/60,PULL={ // seconds after HOLD -> [right, up, back] of the eye in the walker's frame, extra yaw, extra pitch, fov
 K:[[0,0,0,0,0,0,63],[.30,0,0,0,0,0,63],[.52,-.31,.02,-.05,0,0,63],[.90,-.50,.10,.58,1,-1,62],[1.5,-.72,.22,1.52,3.5,-3,59],[2.7,-1.58,.36,2.30,12,-7,55],[4.2,-1.98,.40,2.52,15.5,-8,54],[7,-2.16,.42,2.64,16.5,-8.2,53.5]]}
export const slow=k=>HOLD+(k<0?k:k<.4?k-k*k*1.1875:.4-.19+.05*(k-.4)) // full speed, then a twentieth of it
const along=k=>{const K=PULL.K;let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const a=K[i],b=K[i+1],p=K[Math.max(0,i-1)],n=K[Math.min(K.length-1,i+2)],h=b[0]-a[0],u=cl((k-a[0])/h)
 return a.slice(1).map((v,j)=>{j++;const m0=i?(b[j]-p[j])/(b[0]-p[0]):0,m1=i<K.length-2?(n[j]-a[j])/(n[0]-a[0]):0,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*v+(u3-2*u2+u)*h*m0+(-2*u3+3*u2)*b[j]+(u3-u2)*h*m1})}
export function outside(k,ground){ // camera of the reveal
 const p=pose(slow(k),ground);if(k<=0)return p;const [r,u,b,dy,dp,fov]=along(k),q=p.yaw*Math.PI/180,w=ss(.3,1.6,k)
 return {x:p.x+r*Math.cos(q)-b*Math.sin(q),y:p.y+u,z:p.z+r*Math.sin(q)+b*Math.cos(q),yaw:p.yaw+dy,pitch:p.pitch*(1-w*.75)+dp,roll:(p.roll??0)*(1-w),fov}
}
export async function clay({world,probes,storm,LOOK,renderer,sky,ground}){
 const man=await person(probes);world.add(man);let funnelMesh=null,film=null
 if(WIRE){
  const seen=new Map();funnelMesh=twister();world.add(funnelMesh)
  world.traverse(o=>{const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||o===funnelMesh||o.parent===man)return
   if(m.isShaderMaterial||o.isSprite||o.isPoints){o.layers.set(9);return}
   if(!o.isMesh)return;if(m.transparent){m.blending=T.AdditiveBlending;m.depthWrite=false}
   if(o.bones){m.defines={...m.defines,SLEEVE:1};m.needsUpdate=true;return}const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;if(n>BIG)return;if(!seen.has(g))seen.set(g,g.attributes.bary?g:corners(g));o.geometry=seen.get(g)})
 }
 // the picture the walker sees, hung in front of the eye it belongs to
 const D=.62,wide=T.MathUtils.degToRad(63),h=2*D*Math.tan(wide/2),w=h*16/9,over=new T.Scene(),hole=new T.ShaderMaterial({colorWrite:false,uniforms:{zc:{value:-1}},vertexShader:'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float z;uniform float zc;void main(){if(z<zc)discard;gl_FragColor=vec4(0.);}'}),mask=man.clone();mask.children.forEach(c=>c.material=hole);mask.visible=true;over.add(mask)
 const tex=new T.Texture();tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=8;tex.colorSpace=T.NoColorSpace
 const flat=(c,o={})=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:tex}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform sampler2D map;void main(){gl_FragColor=vec4('+c+',1.);}',...o})
 const rig=new T.Group(),card=new T.Mesh(new T.PlaneGeometry(w,h),flat('texture2D(map,q).rgb'));card.position.z=-D;rig.add(card)
 const line=flat('vec3(1.,.56,.14)'),bar=(a,b,r)=>{const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),line);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());rig.add(o);return o}
 const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>V(x*w/2,y*h/2,-D)),rays=c.map(p=>bar(V(0,0,-.10),p,.0021));c.forEach((p,i)=>bar(p,c[(i+1)%4],.0036));over.add(rig)
 const plate=new T.WebGLRenderTarget(2,2,{samples:4}),paste=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{s:{value:plate.texture}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 q;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,q);}',blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}))
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);stage.add(paste);let k_=-1
 return {man,
  // called right after the film's own weather: thin the storm so the set can be read
  grade(t){const f=weather(t),room=f.white??1
   if(CLAY){LOOK.haze*=.22;LOOK.snow=0;LOOK.airGlow*=.6;LOOK.exposure*=.98;LOOK.grain=.0015;LOOK.fringe=0;storm.day.value*=1.25}
   if(WIRE){LOOK.snow=0;funnelMesh.tick(t,storm.spin.value)}},
  // the walker stands where the film's eye was
  stand(k,sleeve){k_=k;man.visible=k>.54;hole.uniforms.zc.value=-.13-.6*ss(.80,1.25,k);for(const s of sleeve)s.visible&&=k<=.3;if(k<0)return
   const p=pose(slow(k),ground);man.position.set(p.x,Math.max(p.y-.03,ground(p.x,p.z)+1.56),p.z);man.rotation.set(0,-p.yaw*Math.PI/180,0);man.updateMatrixWorld(true);mask.position.copy(man.position);mask.rotation.copy(man.rotation)
   rig.position.set(p.x,p.y,p.z);rig.rotation.set(p.pitch*Math.PI/180,-p.yaw*Math.PI/180,(p.roll??0)*Math.PI/180,'YXZ')},
  async picture(url){const i=new Image();i.src=url;await i.decode();tex.image=i;tex.needsUpdate=true;film=url},
  hang(cam,W,H){if(k_<=0||!film)return;plate.setSize(W,H);for(const r of rays)r.visible=k_>.95;mask.visible=k_>.54;const a=renderer.getClearAlpha(),q=new T.Color();renderer.getClearColor(q)
   renderer.setRenderTarget(plate);renderer.setClearColor(0,0);renderer.clear();renderer.render(over,cam);renderer.setRenderTarget(null);const auto=renderer.autoClear;renderer.autoClear=false;renderer.render(stage,eye);renderer.autoClear=auto;renderer.setClearColor(q,a)}
 }
}
