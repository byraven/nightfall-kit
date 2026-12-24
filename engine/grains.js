// Nightfall engine: what flies in the air. Every grain is a pure function of time: seeded in a box that follows the
// eye, carried by the shared wind, lit by the real lamps, drawn as the streak the shutter sees. Snow, sand, rain, ash and dust.
import * as T from 'three'
import {rng} from './time.mjs'
import {F} from './shelter.js'
export function grains({S,air,shelter,U:storm,fogMat,finalMat,sunCol,mist}){
 const G=S.weather.grain,P=fogMat.uniforms,n=P.lpos.value.length,R=rng(77123)
 const U={time:storm.time,gust:storm.gust,flash:storm.flash,lpos:P.lpos,lcol:P.lcol,ldir:P.ldir,airCol:P.airCol,sunDir:P.sunDir,sunCol,exposure:finalMat.uniforms.exposure,haze:P.haze,depthTex:{value:null},res:{value:new T.Vector2()},eye:{value:new T.Vector3()},vel:{value:new T.Vector3()},wind:{value:new T.Vector3(...air.vector)},blow:storm.blow,blowWas:storm.blowWas,shutter:{value:G.shutter},mist:{value:mist},amount:storm.amount,puffRate:{value:.24},puffK:{value:0}}
 const LIGHT=`#define NL ${n}
 uniform vec4 lpos[NL],lcol[NL],ldir[NL];uniform vec3 airCol,sunCol,sunDir;uniform float flash;
 vec3 lampsAt(vec3 p){vec3 c=vec3(0.);for(int k=0;k<NL;k++){vec3 v=p-lpos[k].xyz;float d2=dot(v,v)+.05,d=sqrt(d2),w=lcol[k].w>0.?pow(clamp(1.-pow(d/lcol[k].w,4.),0.,1.),2.):1.;if(ldir[k].w>-1.5)w*=smoothstep(ldir[k].w,lpos[k].w,dot(v/d,ldir[k].xyz));c+=lcol[k].rgb*w/d2;}return c;}
 vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}\n`
 const scene=new T.Scene(),over={transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
 const card=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g},add=(g,m,o)=>{const x=new T.Mesh(g,m);x.frustumCulled=false;x.renderOrder=o;scene.add(x);return x}
 const tint=`vec3(${G.tint.map(F)})`
 const VS=shelter.GLSL+LIGHT+`
 attribute vec4 seed;uniform vec3 eye,vel,wind,box,blow,blowWas;uniform vec2 res,grain;uniform float time,gust,shutter,exposure,haze,amount;varying vec2 p2;varying vec4 col;varying float depth,soft,half_;
 vec3 path(float t,vec3 off){float w=seed.w*6.2832,a_=(fract(seed.w*17.31)-.5)*${F(G.stray)},c_=cos(a_),s_=sin(a_);
  vec3 s=seed.xyz*box+vec3(off.x*c_-off.z*s_,off.y*(.2+1.7*fract(seed.w*5.71)),off.x*s_+off.z*c_)*(.72+.5*fract(seed.w*7.13));
  return s+${F(G.flutter)}*(vec3(sin(t*1.9+w),.6*sin(t*2.7+w*3.),cos(t*1.6+w*2.))*.16+vec3(sin(t*.7+w*5.),.35*cos(t*.9+w),sin(t*.6+w*4.))*.42);}
 void main(){vec3 a=path(time,blow),b=path(time-shutter,blowWas),q=mod(a-eye+.5*box,box)-.5*box+eye,was=q-(a-b)+vel*shutter;half_=0.;
  float open=wOpenSky(q),inside=nfRoom(q),keep=mix(step(seed.w*.9,mix(.42,1.,open)),step(.985,seed.w),inside)*step(.02,q.y)*step(fract(seed.w*3.7),.62+.38*gust);
  float m=wn3((q-blow*.93)*vec3(.17,.30,.17));keep*=step(fract(seed.w*29.7),mix(1.,.16+1.5*smoothstep(.36,.68,m),${F(G.patchy)})*amount);
  vec4 A=projectionMatrix*viewMatrix*vec4(q,1.);if(keep<=0.||A.w<.12||abs(A.x)>A.w*1.15+.3||abs(A.y)>A.w*1.15+.3){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 B=projectionMatrix*viewMatrix*vec4(was,1.);depth=A.w;float near=smoothstep(.16,.42,A.w)*step(.05,B.w),edge=1.-smoothstep(.40,.5,max(max(abs(q.x-eye.x)/box.x,abs(q.y-eye.y)/box.y),abs(q.z-eye.z)/box.z));if(keep*near*edge<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 sa=A.xy/A.w*res*.5,sb=B.xy/B.w*res*.5,dir=sa-sb;float len=length(dir);dir=len>.01?dir/len:vec2(1.,0.);len*=.55+.9*fract(seed.w*41.3);
  float focal=projectionMatrix[1][1]*res.y*.5,size=mix(grain.x,grain.y,pow(fract(seed.w*11.7),2.2))*focal/A.w,blur=.42*max(0.,1./A.w-.38)*res.y*.0052,r=max(size+blur,res.y*.00062),L=.5*len*(1.-smoothstep(2.,14.,blur)),area=(size*size*3.14+size*len)/(r*r*3.14+r*2.*L);
  soft=smoothstep(.55,.75,blur/r);if(blur>r*.6)L*=.25;half_=L/r;vec2 h=vec2(r+L,r);p2=position.xy*vec2((r+L)/r,1.);vec2 off=dir*position.x*h.x+vec2(-dir.y,dir.x)*position.y*h.y;off=mix(off,position.xy*r*vec2(.74,1.38),soft);p2=mix(p2,position.xy,step(.5,soft));
  gl_Position=vec4(A.xy/A.w+off*2./res,0.,1.);vec3 v=normalize(q-eye);float mu=dot(v,sunDir),forward=.35+1.9*pow(max(0.,mu),6.);
  vec3 c=(airCol*1.55+sunCol*.105*forward*open+lampsAt(q)*.074+flash*vec3(.5,.6,.8))*${tint};float hot=0.;
  ${G.ember?`hot=step(fract(seed.w*53.7),${F(G.ember)});c=mix(c,vec3(3.6,.85,.12)*(.45+.55*sin(time*(9.+9.*seed.x)+seed.w*50.)),hot);`:''}
  float hidden=exp(-haze*max(0.,depth-.6)*.5);col=vec4(srgb(aces(c*exposure*1.12)),clamp(area*${F(G.dense)}*(1.+hot),0.,.95)*edge*near*mix(1.,.42,soft)*hidden);}`
 const FS=`varying vec2 p2;varying vec4 col;varying float depth,soft,half_;uniform sampler2D depthTex;uniform vec2 res;
 void main(){float d=20./(400.-texture2D(depthTex,gl_FragCoord.xy/res).r*399.95),r=length(p2),body=soft>.5?smoothstep(1.,.62,r)*(.70+.30*smoothstep(.45,.80,r)):0.;
  if(soft<=.5){r=length(vec2(max(0.,abs(p2.x)-half_),p2.y));body=exp(-2.4*r*r)*smoothstep(1.,.5,r)*mix(1.,smoothstep(1.,.25,abs(p2.x)/(1.+half_)),min(1.,half_*.6));}
  float a=body*col.a*smoothstep(0.,.05+.03*depth,d-depth);if(a<.004)discard;gl_FragColor=vec4(col.rgb*a,a);}`
 const layers=G.layers.map(([count,box,size],i)=>{const g=card(),s=new Float32Array(count*4);for(let k=0;k<s.length;k++)s[k]=R();g.setAttribute('seed',new T.InstancedBufferAttribute(s,4));g.instanceCount=count;const o=add(g,new T.ShaderMaterial({...over,uniforms:{...U,box:{value:new T.Vector3(...box)},grain:{value:new T.Vector2(...size)}},vertexShader:VS,fragmentShader:FS}),i);o.userData.full=count;return o})
 // Sheets torn off every edge the film names, and ropes running low across the lot.
 const veil=[];for(const [a,b,rise=.12] of S.edges){const len=Math.hypot(b[0]-a[0],b[2]-a[2]),c=Math.max(3,Math.round(len*1.5));for(let i=0;i<c;i++){const t=(i+R())/c;veil.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,R(),2.3*(.6+.8*R()),.42*(.55+.9*R()),rise,R()])}}
 const g_=S.region;for(let i=0;i<Math.round(46*S.weather.veil);i++)veil.push([g_.x+g_.size*(.15+.7*R()),.10,g_.z+g_.size*(.15+.7*R()),R(),2.6+2.4*R(),.22+.26*R(),0,R()])
 const vg=card();vg.setAttribute('a0',new T.InstancedBufferAttribute(new Float32Array(veil.flatMap(v=>v.slice(0,4))),4));vg.setAttribute('a1',new T.InstancedBufferAttribute(new Float32Array(veil.flatMap(v=>v.slice(4))),4));vg.instanceCount=veil.length
 add(vg,new T.ShaderMaterial({...over,uniforms:U,vertexShader:shelter.GLSL+LIGHT+`attribute vec4 a0,a1;uniform vec3 eye,wind;uniform float time,gust,exposure,haze;varying vec2 p2;varying vec4 col;varying float depth,id;
  void main(){float rate=(.42+.25*a1.w)/(a1.x*.42),life=fract(time*rate+a0.w),n=floor(time*rate+a0.w);id=a0.w*37.+n*3.1;vec3 W=normalize(vec3(wind.x,0.,wind.z)),c=a0.xyz+W*(life*a1.x*(a1.z>0.?1.35:2.6)-.2);c.y+=a1.z*sin(life*2.6)*a1.x*.35-life*life*.35*step(.001,a1.z)+a1.y*.30;c+=vec3(-W.z,0.,W.x)*(wh(vec2(id,2.))-.5)*(a1.z>0.?.3:1.6);
   vec3 side=normalize(cross(W,normalize(c-eye)));if(side.y<0.)side=-side;side=normalize(side+vec3(0.,a1.z>0.?.6:1.4,0.));float grow=.55+.75*life;vec3 q=c+W*position.x*a1.x*.5*grow+side*position.y*a1.y*grow;vec4 A=projectionMatrix*viewMatrix*vec4(q,1.);depth=A.w;gl_Position=vec4(A.xy,0.,A.w);p2=position.xy;
   float mu=dot(normalize(q-eye),sunDir);float bright_=${F(S.weather.settle.kind==='snow'?1:1.75)};vec3 c_=(airCol*1.9*bright_+sunCol*.11*bright_*(.4+1.6*pow(max(0.,mu),5.))+lampsAt(c)*.030+flash*vec3(.4,.5,.7))*${tint};col=vec4(srgb(aces(c_*exposure)),${F(Math.min(1,S.weather.veil))}*smoothstep(0.,.18,life)*smoothstep(1.,.45,life)*min(1.,.34+.62*gust)*smoothstep(.5,1.6,depth)*exp(-haze*depth*.55));}`,
  fragmentShader:`varying vec2 p2;varying vec4 col;varying float depth,id;uniform sampler2D depthTex,mist;uniform vec2 res;uniform float time;
  void main(){float d=20./(400.-texture2D(depthTex,gl_FragCoord.xy/res).r*399.95);vec2 u=vec2(p2.x*.13-time*.21+id*.17,p2.y*.11+id*.31);float warp=texture2D(mist,u*.7).g-.5,f=texture2D(mist,u+vec2(0.,warp*.10)).r*.55+texture2D(mist,vec2(u.x*1.6,u.y*3.4)+warp*.2).b*.45;
   float a=smoothstep(1.,.15,abs(p2.y+warp*.9))*smoothstep(1.,.35,abs(p2.x))*smoothstep(.44,.72,f)*col.a*smoothstep(0.,.45,d-depth);if(a<.004)discard;gl_FragColor=vec4(col.rgb*a,a);}`}),-1)
 // Rain: crowns where drops land, a new place every beat.
 if(G.splash){const g=card(),s=new Float32Array(G.splash*4);for(let k=0;k<s.length;k++)s[k]=R();g.setAttribute('seed',new T.InstancedBufferAttribute(s,4));g.instanceCount=G.splash
  add(g,new T.ShaderMaterial({...over,uniforms:U,vertexShader:shelter.GLSL+LIGHT+`attribute vec4 seed;uniform vec3 eye;uniform vec2 res;uniform float time,exposure,haze;varying vec2 p;varying vec4 col;varying float depth,u;
   void main(){float c=time*(2.6+2.*seed.w)+seed.x*9.,k=floor(c);u=fract(c);vec2 b=vec2(20.),h=vec2(wh(seed.xy*91.+k*.37),wh(seed.zw*83.+k*.71)),q=mod(h*b-eye.xz+.5*b,b)-.5*b+eye.xz;vec3 o=vec3(q.x,.015,q.y);float s=(.010+.022*seed.z)*(.5+u);p=position.xy;vec4 v=viewMatrix*vec4(o,1.);depth=-v.z;v.xy+=vec2(p.x,p.y*1.2+1.)*s;gl_Position=projectionMatrix*v;
    col=vec4(srgb(aces((airCol*2.1+lampsAt(o)*.06)*exposure)),wOpenSky(o)*(1.-nfRoom(o+vec3(0.,.2,0.)))*(1.-u)*smoothstep(11.,3.,depth)*.75);if(col.a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
   fragmentShader:`varying vec2 p;varying vec4 col;varying float depth,u;uniform sampler2D depthTex;uniform vec2 res;void main(){float d=20./(400.-texture2D(depthTex,gl_FragCoord.xy/res).r*399.95),r=length(p*vec2(1.,.8)+vec2(0.,.4));float a=(smoothstep(.22,.0,abs(r-.35-.55*u))*step(-.55,p.y)+.6*smoothstep(.3,.0,length(p-vec2(0.,.5*sin(u*3.1)))))*col.a*smoothstep(-.12,.02,d-depth);if(a<.01)discard;gl_FragColor=vec4(col.rgb*a,a);}`}),3)}
 // Your own breath: one slow cloud per exhale, torn off to the lee. Cold weather only.
 const puff=S.weather.breath>0?add(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...over,uniforms:U,vertexShader:LIGHT+`uniform vec3 eye;uniform float time,puffRate,puffK,exposure;uniform vec2 res;varying vec2 p;varying vec3 tone;varying float life,id;
  void main(){float c=time*puffRate;id=floor(c);life=fract(c)/.62;p=position.xy;float s=1.-pow(1.-min(life,1.),2.2);vec2 at=vec2(-.04+.42*s*s+.05*sin(id*2.4),-1.02+.62*s),size=vec2(.26+.62*s,.30+.60*s);size.x*=res.y/res.x*1.35;tone=srgb(aces((airCol*2.3+lampsAt(eye)*.05)*exposure));gl_Position=puffK<.01||life>=1.?vec4(2.,2.,2.,1.):vec4(at+p*size,0.,1.);}`,
  fragmentShader:`varying vec2 p;varying vec3 tone;varying float life,id;uniform float puffK;uniform sampler2D mist;void main(){vec2 u=p*.055+vec2(id*.31,id*.17-life*.05);float w=texture2D(mist,u*.8).g-.5,f=texture2D(mist,u+w*.10).r*.6+texture2D(mist,u*2.7-w*.12).b*.4,r=length(p+w*.7),a=puffK*.66*smoothstep(1.,.05,r)*smoothstep(.34,.68,f+.22*(1.-r))*smoothstep(0.,.10,life)*pow(max(0.,1.-life),1.5);if(a<.004)discard;gl_FragColor=vec4(tone*a,a);}`}),9):null
 const last=new T.Vector3(),now=new T.Vector3();let lt=-1
 return {scene,layers,uniforms:U,draw(renderer,cam,t,depthTex,W,H,{share=1,breath=0}={}){U.puffK.value=breath*S.weather.breath;now.setFromMatrixPosition(cam.matrixWorld);const dt=t-lt;if(dt>0&&dt<.2)U.vel.value.copy(now).sub(last).divideScalar(dt).clampLength(0,6);else U.vel.value.set(0,0,0);last.copy(now);lt=t
  U.eye.value.copy(now);U.depthTex.value=depthTex;U.res.value.set(W,H);layers.forEach(l=>l.geometry.instanceCount=Math.round(l.userData.full*share));const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(null);renderer.render(scene,cam);renderer.autoClear=ac}}
}
