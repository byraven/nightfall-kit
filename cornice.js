// Nightfall / whiteout: snow with a body. Caps grow on every scanned surface that can hold them, thicker
// toward the middle and rolled at the rim; long eaves carry wind-built cornices; meltwater hangs as ice.
import * as T from 'three'
import {scan} from './snowfield.js'
import {NOISE,SHELTER} from './winter.js'

const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
const fb=(x,y)=>.55*vn(x,y)+.28*vn(x*2.1+5,y*2.1)+.17*vn(x*4.3,y*4.3+9)

// Same falling-snow shelter as the shaders, on the CPU.
const st=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const inBox=(x,z,x0,z0,x1,z1,s)=>st(x0-s,x0+s,x)*(1-st(x1-s,x1+s,x))*st(z0-s,z0+s,z)*(1-st(z1-s,z1+s,z))
export function openSky(x,y,z){
 const up=3.98-y;if(up<=0)return 1
 const X=x-.62*up,Z=z+.25*up,s=.05+.13*up,g=.04+.05*up
 const deck=inBox(X,Z,-7.24,-3.5,7.24,3.56,s),gap=inBox(X,Z,-7.2,-3.3,-6,3.3,g)+inBox(X,Z,-4.2,-2.4,-3.6,3.3,g)+inBox(X,Z,4.2,-3.3,6,3.3,g)
 return 1-Math.max(deck*(1-.86*Math.min(1,gap)),inBox(X,Z,-8.78,-10.35,4.78,-3.62,.03+.08*up))
}

// Chamfer distance, in cells, to the nearest cell where src is (or is not) set.
function chamfer(src,W,H,set){
 const d=new Float32Array(W*H);for(let k=0;k<d.length;k++)d[k]=(src[k]>0)===set?0:1e3
 for(let j=1;j<H-1;j++)for(let i=1,k=j*W+1;i<W-1;i++,k++)d[k]=Math.min(d[k],d[k-1]+1,d[k-W]+1,d[k-W-1]+1.414,d[k-W+1]+1.414)
 for(let j=H-2;j>0;j--)for(let i=W-2,k=j*W+i;i>0;i--,k--)d[k]=Math.min(d[k],d[k+1]+1,d[k+W]+1,d[k+W+1]+1.414,d[k+W-1]+1.414)
 return d
}
// ---- caps: distance to the rim of each level patch sets the depth, so a rail gets a bead and a roof a slab
function caps(world,renderer,out,{x,z,w,d,top,bottom,res,min,max,accept,depth,sheet}){
 const W=Math.round(w/res),H=Math.round(d/res)
 const rt=scan(world,renderer,{x,z,w,d,W,H,top,bottom}),px=new Float32Array(W*H*4)
 renderer.readRenderTargetPixels(rt,0,0,W,H,px);rt.dispose()
 const h=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)h[j*W+i]=px[((H-1-j)*W+i)*4]
 const D=new Float32Array(W*H),same=.6*res+.006,big=1e3
 for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){const v=h[k];const e=res*1.15+.004,flat=i>0&&j>0&&i<W-1&&j<H-1&&Math.min(Math.abs(h[k-1]-v),Math.abs(h[k+1]-v))<e&&Math.min(Math.abs(h[k-W]-v),Math.abs(h[k+W]-v))<e;D[k]=flat&&v>min&&v<max&&accept(x+(i+.5)*res,v,z+(j+.5)*res)?big:0}
 // Pressed sheet metal rolls over at its edge: judge its slope across six cells, so the rim comes out as one clean line.
 if(sheet)for(let j=3;j<H-3;j++)for(let i=3;i<W-3;i++){const k=j*W+i;if(D[k]&&sheet(x+(i+.5)*res,z+(j+.5)*res)){const v=h[k],m=res*3.75;if(Math.max(Math.abs(h[k-3]-v),Math.abs(h[k+3]-v),Math.abs(h[k-3*W]-v),Math.abs(h[k+3*W]-v))>m)D[k]=0}}
 // Drop slivers and single-pixel teeth: a cap needs a real shelf under it.
 for(let pass=0;pass<2;pass++){const keep=D.slice();for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(!D[k])continue;let n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&D[k+b*W+a])n++;if(n<5)keep[k]=0}D.set(keep)}
 // A rolled edge scans as a comb. Open the mask by three cells next to any broad cap; slender rails keep theirs.
 {const inside=chamfer(D,W,H,false),core=new Float32Array(W*H);for(let k=0;k<core.length;k++)core[k]=inside[k]>3.2?1:0
  const out_=chamfer(core,W,H,true);for(let k=0;k<D.length;k++)if(D[k]&&out_[k]>3.3&&out_[k]<14)D[k]=0}
 // Vehicles stand askew to the scan grid, which leaves saw teeth along their caps: keep only cells most of whose neighbourhood is capped.
 if(sheet)for(let pass=0;pass<2;pass++){const R=8,run=new Float32Array(W*H),col=new Float32Array(W*H);for(let j=0;j<H;j++){let s=0;for(let i=0;i<W;i++){s+=D[j*W+i]?1:0;if(i>2*R)s-=D[j*W+i-2*R-1]?1:0;if(i>=R)run[j*W+i-R]=s}}for(let i=0;i<W;i++){let s=0;for(let j=0;j<H;j++){s+=run[j*W+i];if(j>2*R)s-=run[(j-2*R-1)*W+i];if(j>=R)col[(j-R)*W+i]=s}}const all=(2*R+1)**2;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(D[k]&&sheet(x+(i+.5)*res,z+(j+.5)*res)&&col[k]<all*.56)D[k]=0}}
 const rel=(k,o,c)=>{if(!D[k])return;const n=k+o;const q=Math.abs(h[n]-h[k])<same*1.6?D[n]+c:c*.5;if(q<D[k])D[k]=q}
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;rel(k,-1,1);rel(k,-W,1);rel(k,-W-1,1.414);rel(k,-W+1,1.414)}
 for(let j=H-2;j>0;j--)for(let i=W-2;i>0;i--){const k=j*W+i;rel(k,1,1);rel(k,W,1);rel(k,W+1,1.414);rel(k,W-1,1.414)}
 const at=(i,j)=>{
  // node height: mean of touching cells of the locally highest level, thickness from the rim distance
  let m=-1;for(let a=-1;a<=0;a++)for(let b=-1;b<=0;b++){const k=(j+a)*W+i+b;if(D[k]>0&&h[k]>m)m=h[k]}
  if(m<0)return null
  let y=0,r=0,n=0,e=1e9;for(let a=-1;a<=0;a++)for(let b=-1;b<=0;b++){const k=(j+a)*W+i+b;if(D[k]>0&&m-h[k]<.05){y+=h[k];r+=D[k];n++;e=Math.min(e,D[k])}else e=0}
  const X=x+i*res,Z=z+j*res,rim=(e===0?0:r/n)*res,t=depth(X,m,Z)
  const lump=.55+.95*fb(X*2.3+3,Z*2.3)+.18*(vn(X*11,Z*11)-.5),R=t*1.15,q=Math.min(1,rim/R)
  return [X,y/n+t*lump*Math.sqrt(1-(1-q)*(1-q))-(e===0?.004:0),Z,rim]
 }
 const from=out.pos.length/3,first=out.idx.length,rims=[]
 const map=new Map(),node=(i,j)=>{const k=j*(W+1)+i;let v=map.get(k);if(v===undefined){const p=at(i,j);v=p?out.pos.length/3:-1;if(p){out.pos.push(p[0],p[1],p[2]);rims.push(p[3])}map.set(k,v)}return v}
 const block=(i,j,s)=>{
  let any=false,rim=1e9,lo=1e9,hi=-1e9
  for(let b=0;b<s;b++)for(let a=0;a<s;a++){const k=(j+b)*W+i+a;if(D[k]>0){any=true;rim=Math.min(rim,D[k]);lo=Math.min(lo,h[k]);hi=Math.max(hi,h[k])}else rim=0}
  if(!any)return
  // A two-cell block on a slanted rim has corners with no snow under them and loses every other triangle.
  if(s===2&&rim===0){block(i,j,1);block(i+1,j,1);block(i,j+1,1);block(i+1,j+1,1);return}
  if(s>2&&(rim*res<(s>=8?.42:.24)||hi-lo>.03)){const q=s/2;block(i,j,q);block(i+q,j,q);block(i,j+q,q);block(i+q,j+q,q);return}
  const a=node(i,j),b=node(i+s,j),c=node(i,j+s),d=node(i+s,j+s)
  if(hi-lo>.09)return
  // Two shelves at different heights are two caps, never one sheet hung between them.
  const Y=n=>out.pos[n*3+1],ok=(p,q,r)=>p>=0&&q>=0&&r>=0&&Math.max(Y(p),Y(q),Y(r))-Math.min(Y(p),Y(q),Y(r))<.15
  if(ok(a,b,c))out.idx.push(a,c,b);if(ok(b,c,d))out.idx.push(b,c,d)
 }
 for(let j=0;j+16<H;j+=16)for(let i=0;i+16<W;i+=16)block(i,j,16)
 // The scan is a pixel staircase. Relax the thin outer band (always the finest cells) into drift edges.
 const n=out.pos.length/3-from,sum=new Float32Array(n*3),cnt=new Uint16Array(n)
 for(let pass=0;pass<7;pass++){
  sum.fill(0);cnt.fill(0)
  for(let k=first;k<out.idx.length;k+=3)for(let e=0;e<3;e++){const a=out.idx[k+e]-from,b=out.idx[k+(e+1)%3]-from;// a rim only relaxes along itself, or it would lift off the surface
   if(rims[a]>0||rims[b]===0){for(let c=0;c<3;c++)sum[a*3+c]+=out.pos[(b+from)*3+c];cnt[a]++}if(rims[b]>0||rims[a]===0){for(let c=0;c<3;c++)sum[b*3+c]+=out.pos[(a+from)*3+c];cnt[b]++}}
  for(let i=0;i<n;i++)if(cnt[i]&&rims[i]<.075){const w=.62*(1-rims[i]/.075*.5);for(let c=0;c<3;c++){const k=(i+from)*3+c;out.pos[k]+=(sum[i*3+c]/cnt[i]-out.pos[k])*w}}
 }
 for(let i=0;i<n;i++)if(rims[i]===0)out.pos[(i+from)*3+1]-=.012
}

// ---- cornices: a swept, lumpy roll that overhangs the eave it was blown across
function cornice(out,a,b,{thick=.24,hang=.13,back=.5,seed=1,gaps=.12}){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),len=A.distanceTo(B),dir=B.clone().sub(A).normalize(),o=new T.Vector3(dir.z,0,-dir.x),n=Math.ceil(len/.035),M=15,base=out.pos.length/3
 for(let i=0;i<=n;i++){
  const s=i/n*len,e=Math.min(1,s/.18,(len-s)/.18),c=A.clone().addScaledVector(dir,s)
  // Slabs calve off now and then and leave a thinner lip.
  const slab=fb(s*.55+seed*7,seed),calved=st(gaps,gaps+.10,vn(s*.9+seed*3,seed*5)),k=(.35+.65*calved)*Math.sqrt(Math.max(0,e))
  const t=thick*k*(.55+.95*slab),u=hang*k*(.35+1.25*fb(s*1.9+seed,seed*2)),droop=.05*k*fb(s*3.1,seed+4)
  for(let j=0;j<M;j++){
   const f=j/(M-1);let p,q
   if(f<.45){const g=f/.45;p=-back*(1-g);q=t*(.96+.10*Math.sin(g*2.2))*st(-.02,.35,g+.25)}        // back slope
   else{const g=(f-.45)/.55,w=g*Math.PI*.93;p=u*1.02*Math.sin(w*.62+.02)*(1-.30*g*g*g);q=t*Math.cos(w*.5)*(1-.15*g)-(.045+droop)*g*g-(g>.96?0:0)} // rolled nose
   const r=.022*k*(fb(s*7+j*.6,j*.9+seed)-.5)+.010*k*(vn(s*23,j*2.7)-.5)
   out.pos.push(c.x+o.x*(p+r),c.y+q+r,c.z+o.z*(p+r))
   if(i&&j){const v=base+i*M+j;out.idx.push(v-M-1,v-1,v,v-M-1,v,v-M)}
  }
 }
}

const SNOWMAT=(probes,grime)=>{
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,side:T.DoubleSide})
 m.userData.worn=m.userData.noSnow=true
 m.customProgramCacheKey=()=>'nightfall-cap'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step},grain:{value:grime}})
  s.vertexShader='varying vec3 cp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncp=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=`uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;uniform sampler2D grain;varying vec3 cp;
  vec3 pI(vec3 p,vec3 n){vec3 g=(p+n*probeStep*.5-probeMin)/probeStep,u=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=u.z*D;
   return n2.x*texture(probeTex,vec3(u.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb+n2.y*texture(probeTex,vec3(u.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb+n2.z*texture(probeTex,vec3(u.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;}
  `+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 ax=abs(normalize(cross(dFdx(cp),dFdy(cp))));vec2 q=ax.y>.55?cp.xz:(ax.x>ax.z?cp.zy:cp.xy);
  float px=max(length(fwidth(cp)),.0005),k1=1.-smoothstep(.010,.05,px),k2=1.-smoothstep(.003,.014,px);
  vec3 a=texture2D(grain,q*1.7).rgb,b=texture2D(grain,q*6.1).rgb;
  float ht=(a.b*.020*k1+b.g*.0055*k2);
  diffuseColor.rgb=vec3(.825,.875,.93)*(.93+.16*(a.g-.5)+.10*(b.b-.5));`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1)*faceDirection;
   vec3 g=sign(det)*(dFdx(ht)*r1+dFdy(ht)*r2);if(abs(det)>1e-9)normal=normalize(abs(det)*normal-g);}`)
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  #if defined(RE_IndirectDiffuse)
   vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);irradiance+=pI(cp,wn)*1.04;
  #endif`)
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.directSpecular*=.3;reflectedLight.indirectDiffuse+=reflectedLight.directDiffuse*vec3(.05,.07,.10);')
 }
 return m
}

// ---- ice: tapered, slightly bent, ringed where it froze in pulses. Refraction and reflection come from the
// exterior probe; it stays opaque to the renderer, so hundreds cost no blending or sorting.
function icicle(o,x,y,z,len,r,R){
 const S=7,K=Math.max(4,Math.ceil(len/.055)),b=o.pos.length/3,bx=(R()-.5)*.10*len,bz=(R()-.5)*.10*len,ph=R()*9
 for(let k=0;k<=K;k++){
  const t=k/K,ring=1+.10*Math.sin(t*len*78+ph)+.13*(vn(t*len*21,ph)-.5),rad=k===K?.0006:r*Math.pow(1-t,.72)*ring*(1+.55*Math.exp(-t*len*30))
  for(let s=0;s<S;s++){const a=s/S*6.2832+ph,c=Math.cos(a),q=Math.sin(a);o.pos.push(x+c*rad+bx*t*t,y-t*len,z+q*rad+bz*t*t);o.nor.push(c,.16,q)
   if(k){const u=b+k*S+s,v=b+k*S+(s+1)%S;o.idx.push(u-S,v-S,u,v-S,v,u)}}
 }
}
function icicles(o,a,b,{seed=3,per=11,max=.55,r=.016,keep=()=>true}){
 const R=rng(seed),L=Math.hypot(b[0]-a[0],b[2]-a[2])
 for(let s=0;s<L;){
  s+=(.35+1.3*R())/per;const t=s/L;if(t>1)break
  const group=fb(s*1.15+seed,seed*1.7);if(group<.36)continue
  const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;if(!keep(x))continue
  const l=max*Math.min(1,Math.pow(R(),2.1)*1.05+.06)*st(.34,.66,group)+.02
  icicle(o,x+(R()-.5)*.03,y,z+(R()-.5)*.03,l,r*(.45+.75*Math.sqrt(l/max)),R)
 }
}
export function iceMaterial(probes,env){
 const m=new T.MeshStandardMaterial({color:0x9fb8c6,roughness:.09,metalness:0,envMap:env||null})
 m.userData.worn=m.userData.noSnow=m.userData.ice=true;m.userData.cube={value:null}
 m.customProgramCacheKey=()=>'nightfall-ice'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step},iceCube:m.userData.cube})
  s.vertexShader='varying vec3 cp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncp=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=`uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;uniform samplerCube iceCube;varying vec3 cp;
  vec3 pI(vec3 p,vec3 n){vec3 g=(p-probeMin)/probeStep,u=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=u.z*D;
   return n2.x*texture(probeTex,vec3(u.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb+n2.y*texture(probeTex,vec3(u.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb+n2.z*texture(probeTex,vec3(u.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;}
  ${NOISE}`+s.fragmentShader.replace('#include <map_fragment>',`
  float cloudy=smoothstep(.42,.75,wn(cp.xy*vec2(31.,9.)+cp.z*17.)*.6+wn(cp.zy*vec2(74.,38.))*.4);
  diffuseColor.rgb=mix(vec3(.10,.15,.18),vec3(.62,.72,.80),cloudy*.75);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.07,.42,cloudy);')
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  #if defined(RE_IndirectDiffuse)
   vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);irradiance+=pI(cp,wn);
  #endif`)
  .replace('#include <opaque_fragment>',`
  {vec3 v=normalize(cp-cameraPosition),n=normalize((vec4(normal,0.)*viewMatrix).xyz);float c=clamp(-dot(v,n),0.,1.),F=.02+.98*pow(1.-c,5.);
   // Clear core: what is behind it, bent and flipped; the lamps glow inside it.
   vec3 back=textureLod(iceCube,refract(v,n,.763),1.5).rgb*vec3(.80,.93,1.)+pI(cp,-n)*.10;
   vec3 rim=textureLod(iceCube,reflect(v,n),.8).rgb;
   outgoingLight+=(1.-F)*mix(back,back*.35,cloudy)*.80+F*rim*.9;}
  #include <opaque_fragment>`)
 }
 return m
}

export function snowpack({world,renderer,probes,GRIME,eaves=[],ice=[],more=[]}){
 const snow={pos:[],idx:[]}
 // Roof, canopy deck, signs, poles, rails: everything the open sky can reach.
 caps(world,renderer,snow,{x:-11,z:-12,w:32,d:26,top:9,bottom:0,res:.02,min:.16,max:8.5,sheet:(X,Z)=>X>8.6&&X<16&&Z>3.6&&Z<11,
  accept:(X,Y,Z)=>!(Y>4.12&&Z>3.2&&Z<3.8&&X<3.4)&&!(Y<.60&&X>-8.4&&X<4.5&&Z<-3.9)&&openSky(X,Y+.05,Z)>.35,
  depth:(X,Y,Z)=>Y>3.4&&Z<-3.5?.30:Y>3.4&&X>-7.4&&X<7.4&&Z<3.7?.23:.13})
 // Second scan from just below the canopy: pumps, islands, freezer. Only what the wind carries in.
 caps(world,renderer,snow,{x:-7.6,z:-3.75,w:15.2,d:7.4,top:3.2,bottom:0,res:.016,min:.13,max:2.9,
  accept:(X,Y,Z)=>openSky(X,Y+.05,Z)<=.35||Y<.3,
  depth:(X,Y,Z)=>.030+.050*openSky(X,Y,Z)+.040*st(-2.5,3.2,Z)})
 for(const o of more)caps(world,renderer,snow,o)
 for(const [a,b,o] of eaves)cornice(snow,a,b,o)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(snow.pos,3));g.setIndex(snow.idx);g.computeVertexNormals()
 const mesh=new T.Mesh(g,SNOWMAT(probes,GRIME));mesh.castShadow=mesh.receiveShadow=true;mesh.userData.airy=true;world.add(mesh)
 const h={pos:[],nor:[],idx:[]};ice.forEach(([a,b,o])=>icicles(h,a,b,o))
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(h.pos,3));q.setAttribute('normal',new T.Float32BufferAttribute(h.nor,3));q.setIndex(h.idx)
 const m=new T.Mesh(q,iceMaterial(probes));m.receiveShadow=true;m.castShadow=true;m.userData.airy=true;world.add(m)
 return {snow:mesh,ice:m,triangles:(snow.idx.length+h.idx.length)/3}
}
