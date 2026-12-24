// Nightfall engine: the ground. Nothing is painted on: the set is scanned from above, the wind is traced past every
// obstacle, and what it cannot carry is left in the lee. One live height map displaces the mesh, lights the crust,
// holds up the walker and takes footprints. Snow, sand, ash and dust are the same physics with other numbers; rain leaves water.
import * as T from 'three'
import {F} from './shelter.js'
import {PROBE} from './surface.js'
const N=2048,VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function scan(world,renderer,{x,z,w,d,W,H,top,bottom}){
 const cam=new T.OrthographicCamera(-w/2,w/2,d/2,-d/2,0,top-bottom);cam.position.set(x+w/2,top,z+d/2);cam.up.set(0,0,-1);cam.lookAt(x+w/2,0,z+d/2);cam.updateMatrixWorld()
 const rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true})
 const m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying float y;void main(){vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
  p=instanceMatrix*p;
 #endif
 p=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying float y;void main(){gl_FragColor=vec4(gl_FrontFacing?y:${F(top)},0.,0.,1.);}`})
 const hidden=[];world.traverse(o=>{if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.visible&&(o.userData.airy||!o.isMesh||o.material.isShaderMaterial||o.material.transparent||o.material.alphaTest>0)){o.visible=false;hidden.push(o)}})
 const sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate,cc=renderer.getClearColor(new T.Color()),ca=renderer.getClearAlpha();sm.autoUpdate=sm.needsUpdate=false
 world.overrideMaterial=m;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(world,cam);world.overrideMaterial=null;renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);hidden.forEach(o=>o.visible=true);sm.autoUpdate=au;sm.needsUpdate=nu;m.dispose();return rt
}
export function ground({S,air,shelter,world,renderer,cam,W,H,gi,grime,ambient,U:storm,prints=[]}){
 const Z=S.weather.settle,R=S.region,wet=Z.kind==='wet',shiny=wet||S.pools.length>0,WD=`const vec2 WD=vec2(${F(air.dir[0])},${F(air.dir[1])});\n`,near=S.solidTop??1.5
 const MACRO=shelter.GLSL+WD+`
 vec2 alongWind(vec2 q){return vec2(dot(q,WD),dot(q,vec2(-WD.y,WD.x)));}
 float clearAt(vec2 q,inout float keep){float k=0.;${S.clear.map(c=>`{float m=wBox(q,vec2(${F(c.lo[0])},${F(c.lo[1])}),vec2(${F(c.hi[0])},${F(c.hi[1])}),${F(c.soft??.9)});keep=mix(keep,${F(c.depth)},m);k=max(k,m);}`).join('')}return k;}
 float macro(vec2 q){vec2 w=alongWind(q);float big=wfb(q*.13+3.1),mid=wfb(w*vec2(.42,.95)+big*1.7),dune=1.-abs(2.*wn(w*vec2(.30,.78)+vec2(0.,big*2.2))-1.),D=${F(Z.depth)};
  float base=D*(1.+.52*(big-.5)),c=clearAt(q,base),k=D*2.;return max(0.,base+k*(.16*(mid-.5)+.085*dune*dune)*mix(1.,.45,c));}
 float hills(vec2 q){float r=length(q-vec2(${F(R.x+R.size/2)},${F(R.z+R.size/2)}));vec2 w=alongWind(q);float n=wfb(w*vec2(.021,.011)+5.),e=1.-abs(2.*wn(w*vec2(.034,.012)+n*1.4)-1.);return ${F(Z.hills)}*smoothstep(${F(R.size*.55)},${F(R.size*2.2)},r)*(n*.9+.75*e*e-.42);}
 `
 const at=`vec2(${F(R.x)},${F(R.z)})`,sz=F(R.size)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad)
 const pass=(f,u,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,...o}),draw=(m,t)=>{quad.material=m;const p=renderer.getRenderTarget();renderer.setRenderTarget(t);renderer.render(qs,qc);renderer.setRenderTarget(p)}
 const half=(n,o={})=>new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o})
 const raw=scan(world,renderer,{x:R.x,z:R.z,w:R.size,d:R.size,W:1024,H:1024,top:near,bottom:-.02}),solid=half(1024);draw(pass('varying vec2 vUv;uniform sampler2D s;void main(){gl_FragColor=vec4(texture2D(s,vec2(vUv.x,1.-vUv.y)).r);}',{s:{value:raw.texture}}),solid)
 const a=half(1024),b=half(1024),BU={src:{value:null},dir:{value:new T.Vector2()}},blur=pass(`varying vec2 vUv;uniform sampler2D src;uniform vec2 dir;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/20.);c+=k*texture2D(src,vUv+dir*float(i));w+=k;}gl_FragColor=c/w;}`,BU)
 draw(pass(shelter.GLSL+WD+`varying vec2 vUv;uniform sampler2D solid;float ob(vec2 q){return clamp(textureLod(solid,(q-${at})/${sz},0.).r,0.,1.5);}
 void main(){vec2 q=${at}+vUv*${sz},side=vec2(-WD.y,WD.x);float meander=.22*(wn(q*.8)-.5),lee=0.,bank=0.,contact=0.;
  for(int i=0;i<44;i++){float s=.05+float(i)*.085;for(int k=-1;k<=1;k++){float h=ob(q-WD*s+side*(meander*s+float(k)*(.05+.10*s)));if(h>.08){float reach=.35+2.1*h;lee+=h*exp(-s/reach)*(1.-exp(-s*9.))*.0115;}}}
  for(int i=0;i<16;i++){float s=float(i)*.07,h=ob(q+WD*s);if(h>.1)bank=max(bank,h*exp(-pow((s-.34)/.30,2.)));}
  for(int i=0;i<12;i++){float a=float(i)*.5236;contact+=step(.12,ob(q+vec2(cos(a),sin(a))*.22));}
  gl_FragColor=vec4(lee,bank,contact/12.,ob(q));}`,{solid:{value:solid.texture}}),a)
 for(const k of [1,1.8]){BU.src.value=a.texture;BU.dir.value.set(k/1024,0);draw(blur,b);BU.src.value=b.texture;BU.dir.value.set(0,k/1024);draw(blur,a)}
 const rv=Array.from({length:24},()=>new T.Vector4(0,0,-1,0));let ri=0;for(const line of S.ruts){let s=0;line.forEach((p,i)=>{if(i)s+=Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]);if(ri<24)rv[ri++].set(p[0],p[1],s,i<line.length-1?1:0)})}
 const pools=S.pools.map(p=>`vec4(${p.map(F)})`),live=half(N,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}),rest=half(N);live.texture.anisotropy=8
 // R height · G water or ice · B trampled · A how much ground is hidden
 draw(pass(MACRO+`varying vec2 vUv;uniform sampler2D drift;uniform vec4 ruts[24];
 float ridged(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){float r=1.-abs(2.*wn(p)-1.);v+=a*r*r;p=mat2(1.6,-1.2,1.2,1.6)*p+4.1;a*=.5;}return v;}
 void main(){vec2 q=${at}+vUv*${sz},w=alongWind(q);vec4 d=texture2D(drift,vUv);${wet?'d=vec4(0.);':''}float open=wOpenSky(vec3(q.x,0.,q.y)),D=${F(Z.depth)},A=min(1.,D*2.);
  float big=wfb(q*.31+9.),lump=wfb(q*1.9+4.),fine=wfb(q*7.3),base=macro(q),tongue=smoothstep(.42,.78,wfb(w*vec2(.36,1.25)+2.7));
  float deep=base*mix(.05+.42*tongue,1.,open);deep+=${F(Z.drift)}*A*(d.r*1.10+d.g*.34)*mix(.55,1.,open);deep=mix(deep,min(deep,.10*A),smoothstep(.25,.6,d.a));
  deep+=A*(.055*(lump-.5)*smoothstep(.02,.12,deep)+.052*ridged(w*vec2(1.0,2.7)+.4*lump)*smoothstep(.03,.14,deep));
  float pool=-9.;${pools.map(p=>`{vec4 o=${p};vec2 e=mat2(.94,-.34,.34,.94)*((q-o.xy)/o.zw);pool=max(pool,1.-length(e)-.55*(big-.5)-.50*(lump-.5)-.10*(fine-.5));}`).join('')}
  float ice=smoothstep(.0,.34,pool)*(1.-smoothstep(.02,.10,d.r));deep*=1.-.98*smoothstep(-.80,.04,pool)*(1.-smoothstep(.06,.20,d.r));deep=max(mix(deep,.004,smoothstep(0.,.22,ice)),0.);
  float rut=0.,lug=0.,berm=0.;for(int i=0;i<23;i++){vec2 a=ruts[i].xy,b=ruts[i+1].xy;if(ruts[i].w<.5||ruts[i+1].z<0.)continue;vec2 e=b-a;float k=dot(q-a,e)/dot(e,e);if(k<-.045||k>1.045)continue;vec2 v=q-a-e*k;float s=length(v)*sign(e.x*v.y-e.y*v.x),run=mix(ruts[i].z,ruts[i+1].z,k);
   for(int j=-1;j<=1;j+=2){float x=s-.76*float(j)+.03*(wn(vec2(run*.7,float(j)))-.5),in_=1.-smoothstep(.085,.17,abs(x));rut=max(rut,in_);berm=max(berm,exp(-pow((abs(x)-.20)/.055,2.)));lug=max(lug,in_*smoothstep(.25,.55,abs(fract(run*9.1+abs(x)*4.6)-.5)*2.));}}
  float keep=smoothstep(.25,.62,big+.35*(lump-.5)+.18)*(1.-smoothstep(0.,.2,ice))*smoothstep(.02,.07,deep);deep+=keep*(-.62*rut*min(deep,.115)+.034*berm+.020*lug*rut);
  deep=mix(deep,min(deep,.004),nfRoomXZ(q));float cover=smoothstep(.004,.030,deep+.012*(fine-.5)+.010*(lump-.5));cover*=1.-smoothstep(.0,.24,ice);
  gl_FragColor=vec4(deep,ice,clamp(keep*(rut*.75+.2*berm),0.,1.),cover);}`,{drift:{value:a.texture},ruts:{value:rv}}),rest)
 // Boot prints
 const SU={at:{value:new T.Vector4()},press:{value:1}},stamp=new T.ShaderMaterial({uniforms:SU,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  vertexShader:`varying vec2 p;uniform vec4 at;void main(){p=position.xy*.30;vec2 q=vec2(p.x*cos(at.z)+p.y*sin(at.z),-p.x*sin(at.z)+p.y*cos(at.z)),w=(at.xy+q-${at})/${sz};gl_Position=vec4(w*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec4 at;uniform float press;void main(){vec2 q=p;q.x*=at.w;float d=min(length((q-vec2(.006,-.055))/vec2(.050,.098)),length((q-vec2(-.004,.095))/vec2(.038,.050))),in_=1.-smoothstep(.82,1.02,d),rim=exp(-pow((d-1.24)/.20,2.)),bar=in_*smoothstep(.2,.6,abs(fract(p.y*42.)-.5)*2.);gl_FragColor=vec4((-.062*in_+.017*rim+.007*bar)*press,0.,.55*in_*press,0.);}`})
 if(Z.depth>.05)for(const [x,z,yaw,left,press=1] of prints){SU.at.value.set(x,z,yaw,left?1:-1);SU.press.value=press;const ac=renderer.autoClear;renderer.autoClear=false;draw(stamp,rest);renderer.autoClear=ac}
 draw(pass('varying vec2 vUv;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,vUv);}',{s:{value:rest.texture}}),live)
 const M=256,small=new T.WebGLRenderTarget(M,M,{type:T.FloatType,depthBuffer:false}),px=new Float32Array(M*M*4)
 draw(pass(`varying vec2 vUv;uniform sampler2D s;void main(){vec4 c=vec4(0.);for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++)c+=texture2D(s,vUv+vec2(x,y)*.0011);gl_FragColor=c/49.;}`,{s:{value:rest.texture}}),small);renderer.readRenderTargetPixels(small,0,0,M,M,px)
 const g=(i,j)=>px[(Math.max(0,Math.min(M-1,j))*M+Math.max(0,Math.min(M-1,i)))*4],height=(X,Z_)=>{const u=(X-R.x)/R.size*M-.5,v=(Z_-R.z)/R.size*M-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,h=v-j;return (g(i,j)*(1-f)+g(i+1,j)*f)*(1-h)+(g(i,j+1)*(1-f)+g(i+1,j+1)*f)*h}
 raw.dispose();b.dispose();small.dispose()
 // ---- the visible ground: dense by the camera's lot, stretched to the horizon, cut into tiles
 const n=520,cut=10,core=.62,mid=R.size*.33,inner=.82,edge=R.size*.52,s1=(edge-mid)/(inner-core),map=u=>{const a=Math.abs(u);return Math.sign(u)*(a<=core?a/core*mid:a<=inner?mid+(a-core)*s1:edge+(a-inner)*s1+((a-inner)/(1-inner))**3*320)},k=n/cut,index=[],group=new T.Group(),cx=S.eye?.[0]??R.x+R.size/2,cz=S.eye?.[1]??R.z+R.size/2
 for(let j=0;j<k;j++)for(let i=0;i<k;i++){const a=j*(k+1)+i;index.push(a,a+k+1,a+1,a+1,a+k+1,a+k+2)}
 const shared=new T.Uint16BufferAttribute(index,1),flat=new T.Float32BufferAttribute(new Float32Array((k+1)*(k+1)*3).map((_,i)=>i%3===1?1:0),3)
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0});m.userData.bare=true;m.customProgramCacheKey=()=>'nf-ground'
 const U={field:{value:live.texture},grain:{value:grime},amb:{value:ambient},time:storm.time,gust:storm.gust,gi:{value:gi.map},giO:{value:new T.Vector3(...gi.o)},giU:{value:new T.Vector3(...gi.u)},giV:{value:new T.Vector3(...gi.v)},giRect:{value:new T.Vector4(...gi.rect)},refl:{value:null},texMat:{value:new T.Matrix4()},reflSize:{value:new T.Vector2(1,1)}}
 const HEIGHT=`uniform sampler2D field;varying vec3 pw;vec2 fuv(vec2 q){return (q-${at})/${sz};}float edgeW(vec2 u){vec2 e=min(u,1.-u);return smoothstep(.004,.05,min(e.x,e.y));}\n`
 const bare=S.bareGround??[.10,.098,.092],snowy=Z.kind==='snow'
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U)
  s.vertexShader=MACRO+HEIGHT+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec2 q=transformed.xz,u=fuv(q);float w=edgeW(u),far=macro(q)+hills(q);transformed.y=w>0.?mix(far,textureLod(field,u,2.).r,w):far;pw=transformed;}`)
  s.fragmentShader=`uniform float time,gust;uniform vec3 amb;uniform sampler2D gi,grain,refl;uniform mat4 texMat;uniform vec2 reflSize;uniform vec3 giO,giU,giV;uniform vec4 giRect;float gIce,gCover,gRough,gAO,gDrift,gK3;vec2 gTilt,gWave;\n`+MACRO+HEIGHT+s.fragmentShader
  .replace('#include <map_fragment>',`
  vec2 q=pw.xz,uv=fuv(q);float dist=length(cameraPosition-pw),W=edgeW(uv),px=max(max(length(dFdx(q)),length(dFdy(q))),.0008);vec4 Fd=vec4(pw.y,0.,0.,1.);vec2 slope=vec2(0.);float hollow=0.;
  if(W>.001){Fd=texture2D(field,uv);float o=max(1./${N}.,px/${sz}*.75);vec4 a=texture2D(field,uv+vec2(o,0.)),b=texture2D(field,uv-vec2(o,0.)),c=texture2D(field,uv+vec2(0.,o)),d=texture2D(field,uv-vec2(0.,o));slope=vec2(a.r-b.r,c.r-d.r)/(2.*o*${sz});
   float L=7./${N}.;hollow=.25*(textureLod(field,uv+vec2(L,L),2.).r+textureLod(field,uv+vec2(-L,L),2.).r+textureLod(field,uv+vec2(L,-L),2.).r+textureLod(field,uv-vec2(L,L),2.).r)-Fd.r;}
  if(W<.999){float e=.12+.02*dist,h0=macro(q)+hills(q);vec2 far=vec2(macro(q+vec2(e,0.))+hills(q+vec2(e,0.))-h0,macro(q+vec2(0.,e))+hills(q+vec2(0.,e))-h0)/e;slope=mix(far,slope,W);Fd.gb*=W;Fd.a=mix(${Z.depth>.05?'1.':'0.'},Fd.a,W);}
  float shelf=1.-smoothstep(.12,.95,Fd.g);gIce=smoothstep(.02,.24,Fd.g);gCover=Fd.a;
  vec3 g1=texture2D(grain,q*.61).rgb,g2=texture2D(grain,q*2.3+.37).rgb,g3=texture2D(grain,q*7.9).rgb;float k2=1.-smoothstep(.006,.030,px),k3=1.-smoothstep(.0018,.009,px),eps=.013,h1=g1.b,h2=g2.b,h3=g3.g;gK3=k3;
  vec2 crust=vec2(texture2D(grain,(q+vec2(eps*2.,0.))*.61).b-h1,texture2D(grain,(q+vec2(0.,eps*2.))*.61).b-h1)*.80;
  if(k2>.01)crust+=k2*vec2(texture2D(grain,(q+vec2(eps,0.))*2.3+.37).b-h2,texture2D(grain,(q+vec2(0.,eps))*2.3+.37).b-h2)*.52;
  if(k3>.01)crust+=k3*vec2(texture2D(grain,(q+vec2(eps*.4,0.))*7.9).g-h3,texture2D(grain,(q+vec2(0.,eps*.4))*7.9).g-h3)*.42;
  crust*=mix(.16,.95,smoothstep(.36,.66,g1.r*.35+.65*wfb(q*vec2(.55,.8)+7.)));float packed=Fd.b;vec2 w=alongWind(q);
  ${Z.ripple>0?`{ // wind ripples: long crests across the wind that fork and join, steep on the lee side
   float bend=1.9*wfb(q*.55)+.7*wfb(q*2.1+3.),ph=(w.x+.55*bend)*52.+4.*wn(vec2(w.x*.7,w.y*1.9)),f_=ph+.55*sin(ph),k_=(1.-smoothstep(.012,.045,px))*smoothstep(.02,.10,Fd.r+W*0.)*(.35+.65*smoothstep(.35,.6,wfb(q*.7+11.)));
   crust=crust*.55+WD*cos(f_)*(1.+.55*cos(ph))*.24*k_*${F(Z.ripple)};hollow+=.010*k_*(.5-.5*sin(f_));}`:''}
  vec3 cover=vec3(${Z.color.map(F)})*(.93+.16*(g1.g-.5)+.10*(h2-.5));${snowy?'cover=mix(cover,vec3(.60,.64,.68),.45*packed);':'cover*=1.+.34*(wfb(q*.33+2.)-.5)+.16*(g3.b-.5)*k3;cover*=1.-.30*packed;'}
  vec3 dirt=vec3(${bare.map(F)})*(.55+.55*g2.g+.45*g1.b);dirt=mix(dirt,dirt*1.7,smoothstep(.55,.72,g3.r*.5+g2.r*.5)*k2*.5);
  ${wet?`float damp=smoothstep(.30,.62,wfb(q*.6)+.3*(g1.g-.5));dirt*=mix(.72,.42,damp);`:''}
  // Still water or ice
  ${wet?`vec3 water=mix(vec3(.020,.024,.026),dirt*.45,shelf*.7);vec2 rip=vec2(0.);for(int i=0;i<3;i++){float fi=float(i);vec2 c=q*(3.1+fi*1.7)+fi*7.3,ci=floor(c);float ph=fract(time*(1.1+.3*fi)+wh(ci+fi*3.)),r=length(fract(c)-.5-.3*(vec2(wh(ci+3.7),wh(ci+9.1))-.5));vec2 dir=normalize(fract(c)-.5+1e-4);rip+=dir*sin((r-ph*.5)*46.)*exp(-abs(r-ph*.5)*17.)*(1.-ph)*step(r,.5);}gWave=rip*.055*(1.-smoothstep(.02,.09,px));float skin=0.,crack=0.;`:
  `vec2 cq=q*.55+.35*(g1.rg-.5),ci=floor(cq),cf=fract(cq);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=o+vec2(wh(ci+o),wh(ci+o+31.7))-cf;float e=dot(r,r);if(e<d1){d2=d1;d1=e;}else d2=min(d2,e);}
   float vein=sqrt(d2)-sqrt(d1),crack=((1.-smoothstep(.004,.016+px*1.2,vein))+.28*(1.-smoothstep(.0,.16,vein))*g2.g)*(.35+.65*smoothstep(.4,.6,g1.g))*(1.-smoothstep(.03,.12,px));
   vec3 water=mix(vec3(.036,.062,.078),vec3(.150,.205,.235),smoothstep(.40,.68,g1.b*.7+g2.r*.3))+vec3(.17,.23,.27)*crack;float skin=max(smoothstep(.50,.74,texture2D(grain,w*vec2(.11,.46)).g+.22*(g2.r-.5)),shelf*.75);water=mix(water,cover*.8,skin*.55);gWave=vec2(g1.g-.5,g1.b-.5)*.012+crust*.010;`}
  vec3 alb=mix(mix(dirt,cover,gCover),water,gIce);gRough=mix(mix(${wet?'mix(.52,.20,damp)':'.86'},${F(Z.rough)}-.10*packed,gCover),mix(${wet?'.035':'.085+.10*g2.b+.10*crack'},.60,skin*.72),gIce);
  gAO=clamp(1.-5.2*max(0.,hollow)+1.6*min(0.,hollow),.42,1.);slope=mix(slope,slope*.12,gIce);gTilt=slope+crust*mix(${wet?'1.2':'.8'},1.,gCover)*(1.-.955*gIce);
  // Ropes of loose stuff snaking downwind, thicker in a gust.
  float run=time*4.6,snake=.55*sin(w.x*.55-run*.42+3.*g1.r)+.35*sin(w.x*.21-run*.2),rope=texture2D(grain,vec2(w.x*.055-run*.055,(w.y+.34*snake)*.42)).g*.62+texture2D(grain,vec2(w.x*.13-run*.17,(w.y+.18*snake)*.95)).b*.38;
  gDrift=${wet?'0.':`smoothstep(.52-.055*gust,.80,rope)*mix(.35,1.,wOpenSky(vec3(q.x,.3,q.y)))*(.35+.55*gust)*(1.-smoothstep(30.,90.,dist))*${F(Math.min(1,Z.drift))}`};
  diffuseColor.rgb=mix(alb,vec3(${Z.color.map(v=>F(Math.min(1,v*1.03)))}),.55*gDrift);gIce*=1.-.75*gDrift;gRough=mix(gRough,.9,.7*gDrift);`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize((viewMatrix*vec4(normalize(vec3(-gTilt.x,1.,-gTilt.y)*vec3(1.-.4*gDrift,1.,1.-.4*gDrift)),0.)).xyz);')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(gRough,.045,1.);')
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.specularColor=material.specularColorBlended=vec3(mix(.028,.020,gIce));')
  .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
  #if defined(RE_IndirectDiffuse)
  {vec3 rel=pw-giO;vec2 st=clamp(vec2(dot(rel,giU)/dot(giU,giU),dot(rel,giV)/dot(giV,giV)),.003,.997);float onMap=1.-smoothstep(.40,.5,max(abs(st.x-.5),abs(st.y-.5)));vec3 E=mix(amb,texture2D(gi,giRect.xy+st*giRect.zw).rgb,onMap);
   float sky=.80+.20*normalize((vec4(normal,0.)*viewMatrix).xyz).y;irradiance+=E*gAO*clamp(sky,.35,1.25);}
  #endif
  #if defined(RE_IndirectSpecular)
  {float gloss=${shiny?`max(gIce,${wet?'.34':'.0'}*(1.-gCover))`:'0.'};radiance*=${shiny?'0.':'.15'};
   ${shiny?`if(gloss>.02){vec4 pr=texMat*vec4(pw.x,0.,pw.z,1.);vec2 u=pr.xy/pr.w+gWave*vec2(1.,2.2)*clamp(5./dist,.15,1.);float ok=step(0.,min(min(u.x,1.-u.x),min(u.y,1.-u.y))),r2=gRough*gRough,sp=clamp(.42*r2+.0006,.0006,.10);vec3 c=vec3(0.);float ws=0.,lod=clamp(log2(1.+sp*reflSize.y*.35),0.,4.8);
    for(int i=-3;i<=3;i++){float k_=exp(-float(i*i)*.22);c+=k_*min(textureLod(refl,clamp(u+vec2(0.,float(i)*sp),.002,.998),lod).rgb,vec3(14.));ws+=k_;}radiance+=c/ws*gloss*gAO*ok;}`:''}}
  #endif`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  vec3 lit=reflectedLight.directDiffuse;float soft=gCover*(1.-gIce);reflectedLight.directSpecular*=mix(.75,.22,soft);
  ${snowy?`reflectedLight.indirectDiffuse+=soft*lit*vec3(.035,.055,.085);`:''}
  ${snowy||Z.kind==='sand'?`if(gK3>.02&&soft>.4){vec2 c=floor(q*190.),f=fract(q*190.)-.5;float r=wh(c),r2=wh(c+17.3);vec3 v=normalize(cameraPosition-pw);float face=fract(r*7.+dot(v,vec3(9.1*r2,5.7,8.3*r)));reflectedLight.directSpecular+=${snowy?'1.':'.35'}*step(.955,r)*smoothstep(.90,1.,face)*smoothstep(.45,.1,length(f))*gK3*(lit*9.+reflectedLight.indirectDiffuse*1.6);}`:''}`)}
 for(let v=0;v<cut;v++)for(let u=0;u<cut;u++){const pos=[];for(let j=0;j<=k;j++)for(let i=0;i<=k;i++)pos.push(cx+map((u*k+i)/n*2-1),0,cz+map((v*k+j)/n*2-1));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',flat);g.setIndex(shared);g.computeBoundingSphere();g.boundingSphere.radius+=4;const o=new T.Mesh(g,m);o.receiveShadow=true;o.renderOrder=5;o.userData.airy=true;group.add(o)}
 group.userData.airy=true;world.add(group)
 // ---- what the water shows: the set, mirrored in the plane y=0, with everything below it clipped away
 let mirror=null
 if(shiny){const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true}),eye=cam.clone(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();U.refl.value=rt.texture;U.reflSize.value.set(W,H)
  mirror=()=>{eye.position.setFromMatrixPosition(cam.matrixWorld);eye.position.y*=-1;eye.quaternion.setFromRotationMatrix(cam.matrixWorld);eye.quaternion.x*=-1;eye.quaternion.z*=-1;eye.updateMatrixWorld();eye.projectionMatrix.copy(cam.projectionMatrix);const p=eye.projectionMatrix.elements;p[0]/=1.16;p[5]/=1.16;p[8]/=1.16;p[9]/=-1.16
   plane.set(new T.Vector3(0,1,0),.002).applyMatrix4(eye.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);corner.set(Math.sign(clip.x)||1,Math.sign(clip.y)||1,1,1).applyMatrix4(eye.projectionMatrix.clone().invert());const f=corner.dot(clip);if(f<=1e-4)return;clip.multiplyScalar(2/f);p[2]=clip.x;p[6]=clip.y;p[10]=1+clip.z;p[14]=clip.w;eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();U.texMat.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
   const sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate;group.visible=false;sm.autoUpdate=sm.needsUpdate=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(world,eye);renderer.setRenderTarget(null);group.visible=true;sm.autoUpdate=au;sm.needsUpdate=nu}}
 return {group,material:m,height,mirror,uniforms:U}
}
