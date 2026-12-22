// Nightfall / whiteout ground. Snow is not painted on: the set is scanned from above, the wind is
// traced past every obstacle, and what it cannot carry is left in the lee. The result is one live
// height map. It displaces the mesh, lights the crust, holds up the walker and takes footprints.
import * as T from 'three'
import {NOISE,SHELTER,storm,WIND} from './winter.js'

export const REGION={x:-18,z:-18,size:44}
const N=2048
const FS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
// Large forms, valid everywhere: open ground beyond the scanned lot continues the same dunes.
export const MACRO=NOISE+`
const vec2 WD=normalize(vec2(${WIND.x.toFixed(2)},${WIND.z.toFixed(2)}));
vec2 alongWind(vec2 q){return vec2(dot(q,WD),dot(q,vec2(-WD.y,WD.x)));}
float roadAt(float x){return smoothstep(10.5,11.5,x)*(1.-smoothstep(18.5,19.5,x));}
float lotAt(vec2 q){vec2 a=smoothstep(vec2(-8.9,-5.2),vec2(-7.4,-3.7),q)*(1.-smoothstep(vec2(9.6,16.8),vec2(11.2,19.4),q));return a.x*a.y;}
float macro(vec2 q){
 vec2 w=alongWind(q);
 float big=wfb(q*.13+3.1),mid=wfb(w*vec2(.42,.95)+big*1.7);
 float dune=1.-abs(2.*wn(w*vec2(.30,.78)+vec2(0.,big*2.2))-1.);
 float base=mix(.50+.26*(big-.5),.145,max(lotAt(q),0.));
 base=mix(base,.20,roadAt(q.x));
 return base+.16*(mid-.5)+.085*dune*dune;
}
`
const DRIFT=NOISE+SHELTER+`
varying vec2 vUv; uniform sampler2D solid; const vec2 WD=normalize(vec2(${WIND.x.toFixed(2)},${WIND.z.toFixed(2)}));
float ob(vec2 q){vec2 u=(q-vec2(${REGION.x}.,${REGION.z}.))/${REGION.size}.;return clamp(textureLod(solid,u,0.).r,0.,1.5);}
void main(){
 vec2 q=vec2(${REGION.x}.,${REGION.z}.)+vUv*${REGION.size}.,side=vec2(-WD.y,WD.x);
 float meander=.22*(wn(q*.8)-.5);
 float lee=0.,bank=0.,contact=0.;
 // Upwind trace: a wall leaves a long tapering tail, a post only a short one.
 for(int i=0;i<44;i++){
  float s=.05+float(i)*.085;
  for(int k=-1;k<=1;k++){
   float h=ob(q-WD*s+side*(meander*s+float(k)*(.05+.10*s)));
   if(h>.08){float reach=.35+2.1*h;lee+=h*exp(-s/reach)*(1.-exp(-s*9.))*.0115;}
  }
 }
 // Downwind: scour at the foot of the face, then the ramp the reversed flow builds in front of it.
 for(int i=0;i<16;i++){float s=float(i)*.07;float h=ob(q+WD*s);if(h>.1)bank=max(bank,h*exp(-pow((s-.34)/.30,2.)));}
 for(int i=0;i<12;i++){float a=float(i)*.5236;contact+=step(.12,ob(q+vec2(cos(a),sin(a))*.22));}
 gl_FragColor=vec4(lee,bank,contact/12.,ob(q)); // a: something stands over this spot
}`
const BLUR=`varying vec2 vUv;uniform sampler2D src;uniform vec2 dir;
void main(){vec4 c=vec4(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/20.);c+=k*texture2D(src,vUv+dir*float(i));w+=k;}gl_FragColor=c/w;}`
// R height · G ice · B trampled · A how much ground the snow hides
const FIELD=MACRO+SHELTER+`
varying vec2 vUv; uniform sampler2D drift; uniform vec4 ruts[24]; uniform vec4 pools[9];
float ridged(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){float r=1.-abs(2.*wn(p)-1.);v+=a*r*r;p=mat2(1.6,-1.2,1.2,1.6)*p+4.1;a*=.5;}return v;}
void main(){
 vec2 q=vec2(${REGION.x}.,${REGION.z}.)+vUv*${REGION.size}.,w=alongWind(q);
 vec4 d=texture2D(drift,vUv);
 float open=wOpenSky(vec3(q.x,0.,q.y)),lot=lotAt(q);
 float indoors=smoothstep(-8.6,-8.35,q.x)*(1.-smoothstep(4.35,4.6,q.x))*smoothstep(-10.,-9.8,q.y)*(1.-smoothstep(-4.02,-3.9,q.y));
 float big=wfb(q*.31+9.),lump=wfb(q*1.9+4.),fine=wfb(q*7.3);
 float base=macro(q);
 // Tongues of blown snow reach in under the roof, ribbed across the wind.
 float tongue=smoothstep(.42,.78,wfb(w*vec2(.36,1.25)+2.7)+.30*smoothstep(-1.,3.6,q.y)-.12*smoothstep(0.,6.,q.x));
 float deep=base*mix(.05+.42*tongue,1.,open);
 deep+=(d.r*1.10+d.g*.34)*mix(.55,1.,open)*mix(1.,.55,smoothstep(10.,12.,q.x));
 deep=mix(deep,min(deep,.10),smoothstep(.25,.6,d.a));
 deep+=.055*(lump-.5)*smoothstep(.02,.12,deep)+.052*ridged(w*vec2(1.0,2.7)+.4*lump)*smoothstep(.03,.14,deep);
 // Frozen standing water. The wind keeps the hero sheets swept; loose snow skins their rims.
 float pool=-9.;for(int i=0;i<9;i++){vec2 e=(q-pools[i].xy)/pools[i].zw;e=mat2(.94,-.34,.34,.94)*e;pool=max(pool,1.-length(e)-.55*(big-.5)-.50*(lump-.5)-.10*(fine-.5));}
 float ice=smoothstep(.0,.34,pool)*(1.-smoothstep(.02,.10,d.r)); // also how deep: rim to clear middle
 deep*=1.-.98*smoothstep(-.80,.04,pool)*(1.-smoothstep(.06,.20,d.r));
 deep=mix(deep,.004,smoothstep(0.,.22,ice));
 deep=max(deep,0.);
 // Old wheel ruts, half filled again. Tread bars survive where the snow was packed.
 float rut=0.,lug=0.,berm=0.;
 for(int i=0;i<23;i++){
  vec2 a=ruts[i].xy,b=ruts[i+1].xy; if(ruts[i].w<.5||ruts[i+1].z<0.)continue;
  vec2 e=b-a;float k=dot(q-a,e)/dot(e,e);if(k<-.045||k>1.045)continue;vec2 v=q-a-e*k;float s=length(v)*sign(e.x*v.y-e.y*v.x);
  float run=mix(ruts[i].z,ruts[i+1].z,k);
  for(int j=-1;j<=1;j+=2){float x=s-.76*float(j)+.03*(wn(vec2(run*.7,float(j)))-.5);
   float in_=1.-smoothstep(.085,.17,abs(x));rut=max(rut,in_);
   berm=max(berm,exp(-pow((abs(x)-.20)/.055,2.)));
   float bar=smoothstep(.25,.55,abs(fract(run*9.1+abs(x)*4.6)-.5)*2.);lug=max(lug,in_*bar);}
 }
 float keep=smoothstep(.25,.62,big+.35*(lump-.5)+.18)*(1.-smoothstep(0.,.2,ice))*smoothstep(.02,.07,deep);
 deep+=keep*(-.62*rut*min(deep,.115)+.034*berm+.020*lug*rut);
 deep=mix(deep,min(deep,.035),indoors);
 // The open door and three broken panes let a fan of snow onto the shop floor.
 float door=exp(-pow((q.x-3.72)/.52,2.))*exp(-max(0.,-3.9-q.y)*1.55)*smoothstep(-6.6,-5.2,q.y)*(.62+.80*lump)*(.85+.3*fine);
 float inside=smoothstep(-3.62,-3.95,q.y)*smoothstep(-8.4,-8.2,q.x)*(1.-smoothstep(4.2,4.35,q.x));
 deep=mix(deep,.13+door*(.27+.10*(lump-.5)),inside);
 float cover=smoothstep(.004,.030,deep+.012*(fine-.5)+.010*(lump-.5));
 cover=max(cover,smoothstep(-.62,-.22,pool)*(1.-smoothstep(.06,.20,d.r)))*(1.-smoothstep(.0,.24,ice)); // frosted shore, no bare ring
 gl_FragColor=vec4(deep,ice,clamp(keep*(rut*.75+.2*berm),0.,1.),cover);
}`

function scan(world,renderer,{x,z,w,d,W,H,top,bottom}){
 // Orthographic height scan. A cut solid shows its back faces: treat those as filled to the top.
 const cam=new T.OrthographicCamera(-w/2,w/2,d/2,-d/2,0,top-bottom)
 cam.position.set(x+w/2,top,z+d/2);cam.up.set(0,0,-1);cam.lookAt(x+w/2,0,z+d/2);cam.updateMatrixWorld()
 const rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true})
 const m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying float y;void main(){vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
  p=instanceMatrix*p;
 #endif
 p=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying float y;void main(){gl_FragColor=vec4(gl_FrontFacing?y:${top.toFixed(3)},0.,0.,1.);}`})
 const hidden=[]
 world.traverse(o=>{if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.visible&&(o.userData.airy||!o.isMesh||o.material.isShaderMaterial||o.material.transparent||o.material.alphaTest>0||o.material.userData.finish==='reed'||o.material.userData.glass)){o.visible=false;hidden.push(o)}})
 const sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate;sm.autoUpdate=sm.needsUpdate=false
 const cc=renderer.getClearColor(new T.Color()),ca=renderer.getClearAlpha()
 world.overrideMaterial=m;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(world,cam)
 world.overrideMaterial=null;renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);hidden.forEach(o=>o.visible=true)
 sm.autoUpdate=au;sm.needsUpdate=nu;m.dispose()
 return rt
}
export {scan}

export function snowfield({world,renderer,ruts=[],prints=[]}){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad)
 const pass=(f,u,o={})=>new T.ShaderMaterial({vertexShader:FS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,...o})
 const draw=(m,t)=>{quad.material=m;const p=renderer.getRenderTarget();renderer.setRenderTarget(t);renderer.render(qs,qc);renderer.setRenderTarget(p)}
 const half=(n,o={})=>new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o})
 const {x,z,size}=REGION
 // The scan's image runs north-up; flip V so texture v grows with world z.
 const raw=scan(world,renderer,{x,z,w:size,d:size,W:1024,H:1024,top:1.5,bottom:-.02})
 const solid=half(1024);draw(pass('varying vec2 vUv;uniform sampler2D s;void main(){gl_FragColor=vec4(texture2D(s,vec2(vUv.x,1.-vUv.y)).r);}',{s:{value:raw.texture}}),solid)
 const a=half(1024),b=half(1024),BU={src:{value:null},dir:{value:new T.Vector2()}},blur=pass(BLUR,BU)
 draw(pass(DRIFT,{solid:{value:solid.texture}}),a)
 for(const k of [1,1.8]){BU.src.value=a.texture;BU.dir.value.set(k/1024,0);draw(blur,b);BU.src.value=b.texture;BU.dir.value.set(0,k/1024);draw(blur,a)}
 // Ruts arrive as polylines; z carries distance, w marks a joined segment.
 const rv=Array.from({length:24},()=>new T.Vector4(0,0,-1,0));let ri=0
 for(const line of ruts){let s=0;line.forEach((p,i)=>{if(i)s+=Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]);if(ri<24)rv[ri++].set(p[0],p[1],s,i<line.length-1?1:0)})}
 const pools=[[5.3,13.6,2.7,1.45],[.6,7.1,2.5,.95],[7.6,7.4,1.5,1.0],[-3.2,5.2,1.35,.62],[13.1,8.6,.95,3.1],[16.7,2.4,.9,2.7],[2.6,2.1,1.7,.62],[-1.6,-1.9,1.9,.55],[13.4,-6.8,.8,2.6]].map(p=>new T.Vector4(...p))
 const live=half(N,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}),rest=half(N)
 live.texture.anisotropy=8
 const field=pass(FIELD,{drift:{value:a.texture},ruts:{value:rv},pools:{value:pools}})
 draw(field,rest)

 // Boot prints: heel and sole pressed in, a rim pushed up around them.
 const SU={at:{value:new T.Vector4()},press:{value:1}}
 const stampMat=new T.ShaderMaterial({uniforms:SU,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  vertexShader:`varying vec2 p;uniform vec4 at;void main(){p=position.xy*.30;vec2 q=vec2(p.x*cos(at.z)+p.y*sin(at.z),-p.x*sin(at.z)+p.y*cos(at.z));
   vec2 w=(at.xy+q-vec2(${x}.,${z}.))/${size}.;gl_Position=vec4(w*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec4 at;uniform float press;
   float boot(vec2 q){q.x*=at.w;float sole=length((q-vec2(.006,-.055))/vec2(.050,.098)),heel=length((q-vec2(-.004,.095))/vec2(.038,.050));return min(sole,heel);}
   void main(){float d=boot(p);float in_=1.-smoothstep(.82,1.02,d),rim=exp(-pow((d-1.24)/.20,2.));
    float bar=in_*smoothstep(.2,.6,abs(fract(p.y*42.)-.5)*2.);
    gl_FragColor=vec4((-.062*in_+.017*rim+.007*bar)*press,0.,(.55*in_)*press,0.);}`})
 function print(target,px,pz,yaw,left,press=1){SU.at.value.set(px,pz,yaw,left?1:-1);SU.press.value=press;const ac=renderer.autoClear;renderer.autoClear=false;const g=target.texture.generateMipmaps;target.texture.generateMipmaps=false;draw(stampMat,target);target.texture.generateMipmaps=g;renderer.autoClear=ac}
 for(const [px,pz,yaw,left,press] of prints)print(rest,px,pz,yaw,left,press)
 const copy=pass('varying vec2 vUv;uniform sampler2D s;uniform float k;void main(){vec4 c=texture2D(s,vUv);gl_FragColor=vec4(c.rgb,k<1.?k:c.a);}',{s:{value:rest.texture},k:{value:1}})
 draw(copy,live)
 // Refill keeps alpha (cover) untouched and eases the other three channels back to rest.
 const heal=new T.ShaderMaterial({vertexShader:FS,uniforms:{s:{value:rest.texture},k:{value:.012}},depthTest:false,depthWrite:false,transparent:true,
  fragmentShader:'varying vec2 vUv;uniform sampler2D s;uniform float k;void main(){gl_FragColor=vec4(texture2D(s,vUv).rgb,k);}',
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})

 // Small readback for the walker: eye height rides the pack, not every ripple.
 const M=256,small=new T.WebGLRenderTarget(M,M,{type:T.FloatType,depthBuffer:false}),px=new Float32Array(M*M*4)
 draw(pass(`varying vec2 vUv;uniform sampler2D s;void main(){vec4 c=vec4(0.);for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++)c+=texture2D(s,vUv+vec2(x,y)*.0011);gl_FragColor=c/49.;}`,{s:{value:rest.texture}}),small)
 renderer.readRenderTargetPixels(small,0,0,M,M,px)
 const at=(i,j,c)=>px[(Math.max(0,Math.min(M-1,j))*M+Math.max(0,Math.min(M-1,i)))*4+c]
 function height(X,Z,c=0){const u=(X-x)/size*M-.5,v=(Z-z)/size*M-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;return (at(i,j,c)*(1-f)+at(i+1,j,c)*f)*(1-g)+(at(i,j+1,c)*(1-f)+at(i+1,j+1,c)*f)*g}
 raw.dispose();b.dispose();small.dispose()

 let lastHeal=-1
 function mips(){renderer.setRenderTarget(live);const gl=renderer.getContext();const p=renderer.properties.get(live.texture).__webglTexture;gl.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,p);gl.generateMipmap(gl.TEXTURE_2D);renderer.state.unbindTexture();renderer.setRenderTarget(null)}
 return {live,solid,height,ice:(X,Z)=>height(X,Z,1),region:REGION,
  step(X,Z,yaw,left){if(X<x+1||X>x+size-1||Z<z+1||Z>z+size-1)return;const h=height(X,Z);if(h<.012||height(X,Z,1)>.5)return;print(live,X,Z,yaw,left,Math.min(1,h/.07));mips()},
  tick(t){if(t<lastHeal)lastHeal=t;if(t-lastHeal>1.5){lastHeal=t;const ac=renderer.autoClear;renderer.autoClear=false;draw(heal,live);renderer.autoClear=ac;return true}return false},
  reset(){draw(copy,live)}}
}

// The visible ground: one stretched grid, dense on the lot, running to the horizon. Cut into tiles so
// whatever is behind the camera costs nothing.
export function groundMesh({field,gi,U,GRIME,ambient}){
 const n=520,cut=10,core=.62,mid=14.5,inner=.82,half=23
 // 9 cm cells where wheels and boots cut the snow, 16 cm to the edge of the lot, then stretched to the horizon.
 const s1=(half-mid)/(inner-core)
 const map=u=>{const a=Math.abs(u);return Math.sign(u)*(a<=core?a/core*mid:a<=inner?mid+(a-core)*s1:half+(a-inner)*s1+((a-inner)/(1-inner))**3*165)}
 const k=n/cut,index=[],tiles=[]
 for(let j=0;j<k;j++)for(let i=0;i<k;i++){const a=j*(k+1)+i;index.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2)}
 const shared=new T.Uint16BufferAttribute(index,1),flat=new T.Float32BufferAttribute(new Float32Array((k+1)*(k+1)*3).map((_,i)=>i%3===1?1:0),3)
 for(let v=0;v<cut;v++)for(let u=0;u<cut;u++){const pos=[];for(let j=0;j<=k;j++)for(let i=0;i<=k;i++)pos.push(4+map((u*k+i)/n*2-1),0,4+map((v*k+j)/n*2-1))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',flat);g.setIndex(shared);g.computeBoundingSphere();g.boundingSphere.radius+=1.2;tiles.push(g)}
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0})
 m.userData.worn=m.userData.noSnow=true;m.userData.noPrepass=true
 m.customProgramCacheKey=()=>'nightfall-snowfield'
 const R=REGION
 Object.assign(U,{field:{value:field.live.texture},grain:{value:GRIME},amb:{value:ambient},time:storm.time,gust:storm.gust})
 const HEIGHT=`uniform sampler2D field; varying vec3 pw;
 vec2 fuv(vec2 q){return (q-vec2(${R.x}.,${R.z}.))/${R.size}.;}
 float edgeW(vec2 u){vec2 e=min(u,1.-u);return smoothstep(.004,.05,min(e.x,e.y));}
`
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U)
  s.vertexShader=MACRO+HEIGHT+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec2 q=transformed.xz,u=fuv(q);float w=edgeW(u);float far=macro(q)-.10*smoothstep(26.,60.,length(q));
   transformed.y=w>0.?mix(far,textureLod(field,u,2.).r,w):far;pw=transformed;}`)
  s.fragmentShader=`uniform float time,gust,nfMirrorOn; uniform vec3 amb;
 uniform sampler2D refl,gi,nfReflDepth,grain; uniform mat4 texMat; uniform vec4 nfInvDepth; uniform vec2 nfReflSize;
 uniform vec3 giO,giU,giV;uniform vec4 giRect;
 float gIce,gCover,gRough,gAO,gDrift;vec2 gTilt,gWave;
 `+MACRO+SHELTER+HEIGHT+`
 vec3 wetField(vec2 uv,vec2 axis,float lod){
  vec2 safe=min(uv,1.-uv)-.58*exp2(lod)/nfReflSize,usable=max(safe,vec2(0.))/(abs(axis)+vec2(.000001));
  axis*=min(1.,min(usable.x,usable.y));
  vec3 c=.38*textureLod(refl,uv,lod).rgb;
  c+=.241*(textureLod(refl,uv+axis*.46,lod).rgb+textureLod(refl,uv-axis*.46,lod).rgb);
  c+=.069*(textureLod(refl,uv+axis,lod).rgb+textureLod(refl,uv-axis,lod).rgb);
  return max(c,vec3(0.));}
 `+s.fragmentShader
  .replace('#include <map_fragment>',`
  vec2 q=pw.xz,uv=fuv(q);float dist=length(cameraPosition-pw),W=edgeW(uv);
  float px=max(max(length(dFdx(q)),length(dFdy(q))),.0008);
  vec4 F=vec4(pw.y,0.,0.,1.);vec2 slope;float hollow=0.;
  if(W>.001){
   F=texture2D(field,uv);
   float o=max(1./${N}.,px/${R.size}.*.75);
   vec4 a=texture2D(field,uv+vec2(o,0.)),b=texture2D(field,uv-vec2(o,0.)),c=texture2D(field,uv+vec2(0.,o)),d=texture2D(field,uv-vec2(0.,o));
   slope=vec2(a.r-b.r,c.r-d.r)/(2.*o*${R.size}.);
   // Wide taps for the shade that gathers in hollows, prints and ruts.
   float L=7./${N}.;float wide=.25*(textureLod(field,uv+vec2(L,L),2.).r+textureLod(field,uv+vec2(-L,L),2.).r+textureLod(field,uv+vec2(L,-L),2.).r+textureLod(field,uv-vec2(L,L),2.).r);
   hollow=wide-F.r;
  }
  if(W<.999){float e=.12+.02*dist;float h0=macro(q);vec2 far=vec2(macro(q+vec2(e,0.))-h0,macro(q+vec2(0.,e))-h0)/e;slope=mix(far,slope,W);F.gb*=W;F.a=mix(1.,F.a,W);}
  float shelf=1.-smoothstep(.12,.95,F.g);gIce=smoothstep(.02,.24,F.g);gCover=F.a;
  // Crust: three octaves of the shared noise, retired before they alias.
  vec3 g1=texture2D(grain,q*.61).rgb,g2=texture2D(grain,q*2.3+.37).rgb,g3=texture2D(grain,q*7.9).rgb;
  float k2=1.-smoothstep(.006,.030,px),k3=1.-smoothstep(.0018,.009,px);
  float eps=.013;
  float h1=g1.b,h2=g2.b,h3=g3.g;
  vec2 crust=vec2(texture2D(grain,(q+vec2(eps*2.,0.))*.61).b-h1,texture2D(grain,(q+vec2(0.,eps*2.))*.61).b-h1)*.80;
  if(k2>.01)crust+=k2*vec2(texture2D(grain,(q+vec2(eps,0.))*2.3+.37).b-h2,texture2D(grain,(q+vec2(0.,eps))*2.3+.37).b-h2)*.52;
  if(k3>.01)crust+=k3*vec2(texture2D(grain,(q+vec2(eps*.4,0.))*7.9).g-h3,texture2D(grain,(q+vec2(0.,eps*.4))*7.9).g-h3)*.42;
  // Wind-packed plates lie smooth between rougher, broken crust.
  crust*=mix(.16,.95,smoothstep(.36,.66,g1.r*.35+.65*wfb(q*vec2(.55,.8)+7.)));
  float packed=F.b;
  // Snow
  vec3 snow=vec3(.815,.868,.925)*(.93+.16*(g1.g-.5)+.10*(h2-.5));
  snow=mix(snow,vec3(.60,.64,.68),.45*packed);
  // Frozen water: near black, with white cracks, trapped bubbles and a dusting that drifts across.
  vec2 cq=q*.55+.35*(g1.rg-.5);vec2 ci=floor(cq),cf=fract(cq);float d1=9.,d2=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=o+vec2(wh(ci+o),wh(ci+o+31.7))-cf;float e=dot(r,r);if(e<d1){d2=d1;d1=e;}else d2=min(d2,e);}
  float vein=sqrt(d2)-sqrt(d1);
  float crack=((1.-smoothstep(.004,.016+px*1.2,vein))+.28*(1.-smoothstep(.0,.16,vein))*g2.g)*(.35+.65*smoothstep(.4,.6,g1.g))*(1.-smoothstep(.03,.12,px));
  float bubble=smoothstep(.70,.80,g3.r)*k3;
  vec3 ice=mix(vec3(.036,.062,.078),vec3(.150,.205,.235),smoothstep(.40,.68,g1.b*.7+g2.r*.3))+vec3(.17,.23,.27)*crack+vec3(.10,.14,.16)*bubble*.6;
  float skin=smoothstep(.50,.74,texture2D(grain,alongWind(q)*vec2(.11,.46)).g+.22*(g2.r-.5));
  // Thin at the shore: milky, full of air, frosted over. Clear and dark only over the middle.
  ice=mix(ice,vec3(.33,.41,.47)*(.75+.5*g2.g),shelf*(.62+.38*g1.r));
  skin=max(skin,shelf*.75);
  ice=mix(ice,snow*.8,skin*.55);
  // Bare ground under the canopy: salt-stained, frozen concrete and old asphalt.
  float apron=(1.-smoothstep(9.45,9.55,q.x))*(1.-smoothstep(8.96,9.04,q.y));
  vec3 bare=mix(vec3(.050,.053,.057),vec3(.150,.150,.146),apron)*(.55+.55*g2.g+.45*g1.b);
  vec2 jq=abs(fract(q*.25)-.5)*4.;bare*=1.-.6*apron*(1.-smoothstep(.006,.014+px,min(jq.x,jq.y)));
  float hoar=smoothstep(.38,.66,g2.r*.6+g3.b*.4);bare=mix(bare,vec3(.40,.46,.51),.42*hoar);
  vec3 alb=mix(bare,snow,gCover);alb=mix(alb,ice,gIce);
  gRough=mix(mix(.46+.30*hoar,.74-.16*packed,gCover),mix(.085+.10*g2.b+.10*crack,.60,skin*.72),gIce);
  gAO=clamp(1.-5.2*max(0.,hollow)+1.6*min(0.,hollow),.42,1.);
  slope=mix(slope,slope*.12,gIce);
  gTilt=slope+crust*mix(.42,1.,gCover)*(1.-.955*gIce);
  gWave=vec2(g1.g-.5,g1.b-.5)*.012+crust*.010;
  // Ground blizzard: ropes of loose snow snaking downwind, thicker in a gust.
  vec2 w=alongWind(q);float run=time*4.6;
  float snake=.55*sin(w.x*.55-run*.42+3.*g1.r)+.35*sin(w.x*.21-run*.2);
  vec2 s1=vec2(w.x*.055-run*.055,(w.y+.34*snake)*.42),s2=vec2(w.x*.13-run*.17,(w.y+.18*snake)*.95);
  float rope=texture2D(grain,s1).g*.62+texture2D(grain,s2).b*.38;
  gDrift=smoothstep(.52-.055*gust,.80,rope)*mix(.35,1.,wOpenSky(vec3(q.x,.3,q.y)))*(.35+.55*gust);
  gDrift*=1.-smoothstep(30.,90.,dist);
  diffuseColor.rgb=mix(alb,vec3(.83,.88,.94),.55*gDrift);
  gIce*=1.-.75*gDrift;
  gRough=mix(gRough,.9,.7*gDrift);
  `)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize((viewMatrix*vec4(normalize(vec3(-gTilt.x,1.,-gTilt.y)*vec3(1.-.4*gDrift,1.,1.-.4*gDrift)),0.)).xyz);')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(gRough,.045,1.);')
  .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
  material.specularColor=material.specularColorBlended=vec3(mix(.028,.018,gIce));`)
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  #if defined(RE_IndirectDiffuse)
  {vec3 rel=pw-giO;vec2 st=clamp(vec2(dot(rel,giU)/dot(giU,giU),dot(rel,giV)/dot(giV,giV)),.003,.997);
  float onMap=1.-smoothstep(.36,.5,max(abs(st.x-.5),abs(st.y-.5)));
  vec3 E=mix(amb,texture2D(gi,giRect.xy+st*giRect.zw).rgb,onMap);
  // The map holds a flat floor's light. Crests still see the sky, flanks turned from it lose some.
  float sky=.80+.20*normalize((vec4(normal,0.)*viewMatrix).xyz).y+.10*dot(gTilt,vec2(-.30,.55));
  irradiance+=E*gAO*clamp(sky,.35,1.25);}
  #endif
  #if defined(RE_IndirectSpecular)
  float gloss=max(gIce,.30*(1.-gCover));
  if(nfMirrorOn>.5&&gloss>.02){
   vec3 at=vec3(pw.x,0.,pw.z);vec4 pr=texMat*vec4(at,1.);vec2 anchor=pr.xy/pr.w;
   float z=textureLod(nfReflDepth,anchor,0.).r;
   float reach=clamp(1.-pr.w*dot(nfInvDepth,vec4(anchor,z,1.)),0.,1.);
   vec3 eyeRay=at-cameraPosition,flatRay=eyeRay*vec3(1.,-1.,1.);
   vec3 bent=reflect(eyeRay,normalize(vec3(-gWave.x,1.,-gWave.y)));
   vec4 ray=pr+(texMat*vec4(bent-flatRay,0.))*reach;vec2 ruv=ray.xy/max(.001,ray.w),inside=min(ruv,1.-ruv);
   ruv=mix(anchor,ruv,smoothstep(.009,.045,min(inside.x,inside.y)));
   vec4 up=texMat[1];vec2 axis=(up.xy-anchor*up.w)*(dist/pr.w);
   float rho=gRough*gRough,ds=mix(.21,1.,reach),spread=min(.089,.59*rho*ds+.0006),minor=.185*rho*ds*(.59+abs(eyeRay.y)/dist);
   float lod=clamp(log2(1.+minor*nfReflSize.y),.23,4.8);
   radiance+=min(wetField(ruv,axis*spread,lod),vec3(14.))*gloss*gAO;
  }
  #endif`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  // Snow is a volume: light that enters a lit face leaks a little past the terminator, bluer as it goes.
  vec3 lit=reflectedLight.directDiffuse;float soft=gCover*(1.-gIce);
  reflectedLight.directSpecular*=mix(.75,.22,soft);
  reflectedLight.indirectDiffuse+=soft*lit*vec3(.035,.055,.085);
  if(k3>.02&&soft>.4){
   // Individual flat crystals that happen to face the eye. Tied to the ground, so they wink as you pass.
   vec2 c=floor(q*190.),f=fract(q*190.)-.5;float r=wh(c),r2=wh(c+17.3);
   vec3 v=normalize(cameraPosition-pw);float face=fract(r*7.+dot(v,vec3(9.1*r2,5.7,8.3*r)));
   reflectedLight.directSpecular+=step(.955,r)*smoothstep(.90,1.,face)*smoothstep(.45,.1,length(f))*k3*(lit*9.+reflectedLight.indirectDiffuse*1.6);
  }`)
 }
 const ground=new T.Group();ground.userData.airy=true
 for(const g of tiles){const o=new T.Mesh(g,m);o.receiveShadow=true;o.renderOrder=5;o.userData.airy=true;ground.add(o)}
 return ground
}
