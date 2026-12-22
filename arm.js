// Nightfall / film: the walker's own arm. Sculpted by blender/arm.py; lit by the same probes and lamps as the set.
import * as T from 'three'
import {pose,gust,CUE} from './film-script.js'
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t
async function load(name){
 const b=await (await fetch(new URL('./build/film/'+name,import.meta.url))).arrayBuffer(),h=new Uint32Array(b,0,2),n=h[0],g=new T.BufferGeometry();let o=8
 const put=(k,A,s,norm)=>{const a=new A(b,o,n*s);o+=a.byteLength;g.setAttribute(k,new T.BufferAttribute(a,s,!!norm))}
 put('position',Float32Array,3);put('normal',Int8Array,4,1);put('ink',Uint8Array,4,1);put('seam',Float32Array,2);put('bone',Uint8Array,4);put('hold',Uint8Array,4,1)
 g.setIndex(new T.BufferAttribute(new Uint32Array(b,o,h[1]*3),1));return g
}
const SKIN=`attribute vec4 ink,bone,hold;attribute vec2 seam;uniform mat4 bones[17];varying vec4 vInk;varying vec2 vSeam;varying vec3 lp,wp,ln;
 mat4 pose(){return bones[int(bone.x+.5)]*hold.x+bones[int(bone.y+.5)]*hold.y+bones[int(bone.z+.5)]*hold.z+bones[int(bone.w+.5)]*hold.w;}
`
function cloth(probes,snow,bones,end={value:9}){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.7});m.userData.worn=m.userData.noSnow=true;m.customProgramCacheKey=()=>'walker-arm2'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step},caked:snow,bones,armEnd:end})
  s.vertexShader=SKIN+s.vertexShader.replace('#include <beginnormal_vertex>','mat4 sk=pose();vec3 objectNormal=normalize(mat3(sk)*normal);').replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;\nvInk=ink;vSeam=seam;lp=position;ln=normal;wp=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=`varying vec4 vInk;varying vec2 vSeam;varying vec3 lp,wp,ln;uniform float caked,armEnd;uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;
   vec3 probeIrradiance(vec3 p,vec3 n){vec3 g=(p+n*probeStep*.5-probeMin)/probeStep,uvw=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=uvw.z*D;
    return n2.x*texture(probeTex,vec3(uvw.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb+n2.y*texture(probeTex,vec3(uvw.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb+n2.z*texture(probeTex,vec3(uvw.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;}
   float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float fb(vec3 p){return .55*vn(p)+.29*vn(p*2.13+7.)+.16*vn(p*4.4+3.);}
   // pebble grain: cells with soft walls
   float grain(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=vec3(h3(i+g),h3(i+g+17.),h3(i+g+41.));float d=dot(g+o-f,g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return smoothstep(.0,.42,sqrt(b)-sqrt(a));}
   float stitch(vec2 s,float pitch){float u=fract(s.y/pitch),l=smoothstep(.10,.22,u)*smoothstep(.90,.78,u);return l*smoothstep(.00075,.00035,abs(s.x));}
   float relief(vec3 p,float kind,float st,float far){ // skin of each material, metres
    float r=st*.00045;
    if(kind<.2){vec3 q=p*620.;float w=sin(q.x+q.z)*sin(q.y*1.1-q.z*.6);return r+.00005*w*far+.00030*vn(p*95.);}
    if(kind<.35)return 0.;
    if(kind<.62)return .0004*vn(p*vec3(900.,300.,900.));
    return r+.00016*grain(p*640.)*far+.00022*vn(p*300.)+.00035*vn(p*110.);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(lp.x<-.15&&lp.y>armEnd)discard; // past the elbow, when the upper arm would graze the eye
   float kind=vInk.b,occ=vInk.r,wear=vInk.g,fold=vInk.a,far=smoothstep(.0011,.0004,fwidth(lp.x)+fwidth(lp.y)+fwidth(lp.z));
   float st=kind>.65||kind<.2?stitch(vSeam,kind>.65?.0031:.0036):0.,trench=kind>.65||kind<.2?smoothstep(.0021,.0006,abs(vSeam.x)):0.;
   vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
   float broad=fb(lp*17.+3.),mid=fb(lp*48.+9.),fine=fb(lp*130.);
   // waxed canvas: faded where it rubs, dark where it folds, greasy at the cuff
   vec3 canvas=mix(vec3(.034,.066,.076),vec3(.060,.104,.113),broad);canvas=mix(canvas,vec3(.150,.172,.165),.60*smoothstep(.56,.88,wear+.22*(fine-.5)));
   canvas*=1.-.50*fold;canvas=mix(canvas,vec3(.030,.030,.028),.45*smoothstep(.55,.75,mid)*smoothstep(-.16,-.07,lp.x));if(kind>.05&&kind<.2)canvas*=.62;
   vec3 leather=mix(vec3(.112,.060,.030),vec3(.205,.118,.062),.25+.75*broad);
   leather=mix(leather,vec3(.36,.245,.150),.55*smoothstep(.54,.86,wear+.30*(fine-.5)));       // rubbed pale on every ridge
   leather*=mix(1.,.40,smoothstep(.15,.9,fold));leather*=1.-.55*smoothstep(.50,.70,fb(lp*27.+11.));  // old oil
   if(kind<.85&&kind>.65)leather=mix(leather*.55,vec3(.05,.036,.026),.5);
   vec3 knit=vec3(.047,.044,.041)*(.6+.8*fine);
   diffuseColor.rgb=kind<.2?canvas:kind<.35?vec3(.42,.38,.31):kind<.62?knit:leather;
   diffuseColor.rgb*=1.-.55*trench*(1.-st);diffuseColor.rgb=mix(diffuseColor.rgb,kind>.65?vec3(.42,.35,.24):vec3(.11,.13,.13),st*.85);
   // snow: driven into the folds and on whatever faces up, crystal by crystal
   float up=wn.y*.5+.5,lodge=fold*.9+trench*.35,cl=fb(lp*62.+5.);
   float rime=smoothstep(.60,.86,.42*cl+.30*vn(lp*420.)+.34*lodge+.30*up-.02+.10*(broad-.5));
   rime=max(rime,smoothstep(.74,.84,vn(lp*820.))*smoothstep(.62,.86,up*.6+.5*cl)*.8);rime*=caked*(kind<.62&&kind>.35?.6:1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.75,.80),rime*.92);diffuseColor.rgb*=.45+.55*occ;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(kind<.2?.62+.2*(fine-.5):kind<.35?.32:kind<.62?.97:.50+.30*(fine-.5)+.16*wear+.10*(1.-broad),.95,rime);roughnessFactor=mix(roughnessFactor,.9,st);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   if(kind>.2&&kind<.35)metalnessFactor=.9*(1.-rime);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {float r0=relief(lp,kind,st,far)*(1.-rime)+rime*(.0011+.0011*vn(lp*700.));vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(r0),hy=dFdy(r0);
    vec3 R1=cross(py,normal),R2=cross(normal,px);float det=dot(px,R1);vec3 G=sign(det)*(hx*R1+hy*R2);normal=normalize(abs(det)*normal-clamp(G/max(abs(det),1e-12),-1.,1.)*abs(det));}`)
   .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
   #if defined(RE_IndirectDiffuse)
    irradiance+=probeIrradiance(wp,normalize((vec4(geometryNormal,0.)*viewMatrix).xyz))*mix(.22,1.,occ);
   #endif`)}
 return m
}
// ---- blocking. Camera space: x right, y up, -z ahead. World holds are given in metres on the set.
// Raised against the weather, palm out, so we see the back of the glove. t: in, up, down, out. w: wrist, f: forearm
// (elbow to wrist), d: back of the forearm, bend: [wrist back, wrist sideways, curl], side: which arm.
const RAISE=[
 {t:[-2,-1,2.3,3.5],w:[.140,.155,-.430],f:[-.86,.36,-.30],d:[.02,.62,.78],bend:[.26,.10,.0],side:1},
 {t:[CUE.blast+.10,CUE.blast+.36,CUE.blast+1.25,CUE.blast+2.1],w:[.120,.138,-.415],f:[-.84,.40,-.28],d:[.05,.55,.83],bend:[.34,.05,.10],side:1},
 {t:[20.34,20.60,21.95,22.50],w:[.225,.125,-.44],f:[-.74,.55,-.30],d:[.10,.60,.78],bend:[.36,.0,.12],side:1},
 {t:[25.80,26.10,26.75,27.5],w:[-.150,.165,-.425],f:[.84,.40,-.30],d:[-.04,.58,.81],bend:[.30,.05,.06],side:-1},
 {t:[36.75,37.05,39,40],w:[.085,.090,-.385],f:[-.82,.46,-.28],d:[.05,.52,.85],bend:[.38,.0,.14],side:1}]
// A hand on the frame: on the way in, and holding on at the end. f: where the fingers lie, d: away from the wood.
const HOLD=[
 {t:[31.25,31.62,32.12,32.42],w:[3.255,1.47,-3.80],f:[.02,1,-.22],d:[1,0,.10],elbow:[-.26,-.50,-.12],end:.10},
 {t:[34.05,34.42,36.98,37.22],w:[4.212,1.74,-4.02],f:[.0,.93,.36],d:[-1,0,-.06],elbow:[-.24,-.46,-.10],end:.12}]
export async function arm({scene,probes}){
 const [shield,brace,rig]=await Promise.all([load('arm-shield.bin'),load('arm-brace.bin'),fetch(new URL('./build/film/arm.json',import.meta.url)).then(r=>r.json())]),snow={value:1}
 const mk=(g,k)=>{const bones={value:Array.from({length:17},()=>new T.Matrix4())},end={value:9},o=new T.Mesh(g,cloth(probes,snow,bones,end));o.end=end;o.frustumCulled=false;o.matrixAutoUpdate=false;o.castShadow=false;o.receiveShadow=true;o.visible=false;o.userData.airy=true;o.bones=bones.value;o.rig=rig[k].map(([p,a,q])=>({p:V(...p),a:V(...a),q}));scene.add(o);return o}
 const right=mk(shield,'shield'),left=mk(shield,'shield'),hold=mk(brace,'brace'),X=V(0,0,0),Y=V(0,0,0),Z=V(0,0,0),P=V(0,0,0),B=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),R=new T.Matrix4(),A=new T.Matrix4()
 const ez=V(0,0,1),ey=V(0,1,0),one=V(1,1,1),zero=V(0,0,0)
 const set=(o,p,f,d,mirror)=>{X.copy(f).normalize();Y.copy(d).addScaledVector(X,-d.dot(X)).normalize();Z.crossVectors(X,Y);if(mirror)Z.negate();B.makeBasis(X,Y,Z);B.setPosition(p);o.matrix.copy(B);o.matrixWorldNeedsUpdate=true;o.visible=true}
 // turn(i): angle of joint i on top of the sculpted pose. Bone 1 is the wrist: back about z, sideways about y.
 const flex=(o,back,side,turn)=>{o.rig.forEach((b,i)=>{if(i===0){o.bones[0].identity();return}
   if(i===1)q.setFromAxisAngle(ez,back).multiply(q2.setFromAxisAngle(ey,side));else q.setFromAxisAngle(b.a,turn(i))
   R.compose(b.p,q,one).multiply(A.makeTranslation(-b.p.x,-b.p.y,-b.p.z));o.bones[i].multiplyMatrices(o.bones[b.q],R)})}
 const live=(t,g,curl)=>i=>{const k=Math.floor((i-2)/3),j=(i-2)%3;return curl*(j?1:.8)*(k===4?.4:1+.10*k)+(.020*Math.sin(t*(4.3+k*.7)+k*1.9)+.012*Math.sin(t*(21+3*k)+j+k*2.3)*g)*(j?1.1:.8)}
 return {update(t,cam,ground){
  right.visible=left.visible=hold.visible=false
  const a=pose(t,ground),b=pose(Math.max(0,t-.09),ground),lagX=cl((b.yaw-a.yaw)*.0042,-.05,.05),lagY=cl((a.pitch-b.pitch)*.0042,-.05,.05),g=gust(t)
  const jig=(f,p)=>(.0022*Math.sin(t*f+p)+.0014*Math.sin(t*f*1.9+p*2))*g
  for(const r of RAISE){const [t0,t1,t2,t3]=r.t;if(t<t0||t>t3)continue
   const k=ss(t0,t1,t)*(1-ss(t2,t3,t)),o=1-k,e=o*o*.35+o*.65
   P.set(r.w[0]+r.side*.20*e-lagX+jig(19,1),r.w[1]-.62*e-lagY+jig(23,2),r.w[2]+.06*e).applyMatrix4(cam.matrixWorld)
   q.setFromRotationMatrix(cam.matrixWorld);const f=V(...r.f).add(V(-r.side*.1*o+jig(17,3)*6,.55*o+jig(29,0)*6,-.35*o)).applyQuaternion(q),d=V(...r.d).add(V(jig(31,5)*8,0,0)).applyQuaternion(q),m=r.side>0?right:left
   set(m,P,f,d,r.side>0)
   // the hand arrives a beat after the arm: loose on the way up, braced once it is there
   const late=ss(t0+.06,t1+.10,t)*(1-ss(t2-.05,t3-.2,t));flex(m,mix(-.25,r.bend[0],late)+.03*Math.sin(t*7.1)*g*.6+jig(26,4)*7,r.bend[1]+.02*Math.sin(t*5.3),live(t,g,mix(.42,r.bend[2],late)))}
  for(const h of HOLD){const [t0,t1,t2,t3]=h.t;if(t<t0||t>t3)continue
   const k=ss(t0,t1,t)*(1-ss(t2,t3,t));q.setFromRotationMatrix(cam.matrixWorld);const el=V(...h.elbow).applyMatrix4(cam.matrixWorld);P.set(...h.w).lerp(el,1-k)
   // the forearm comes from the body; the wrist makes up the difference so that the hand lies on the wood
   const hf=V(...h.f).normalize(),hd=V(...h.d).normalize(),f=P.clone().sub(el);if(f.length()<.02)f.copy(hf);f.normalize().lerp(hf,mix(1,.42,k)).normalize();const lift=Math.asin(cl(hf.dot(V(0,0,0).copy(hd).addScaledVector(f,-hd.dot(f)).normalize()),-.9,.9)),ht=V(0,0,0).crossVectors(f,hd),dev=Math.asin(cl(-hf.dot(ht.normalize()),-.9,.9))
   hold.end.value=h.end??9;set(hold,P,f.add(V(jig(27,1)*1.2,0,jig(33,2)*1.2)),hd,false);flex(hold,cl(lift,-.9,.9)*k,cl(dev,-.45,.45)*k,live(t,g*.5,mix(.35,.02,k)))}
 },snow}
}
