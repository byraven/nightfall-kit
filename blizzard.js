// Nightfall / whiteout: the air. Every flake is a pure function of time: seeded in a box that follows the
// visitor, carried by the shared wind, lit by the real lamp rig, drawn as the streak a 1/48 s shutter sees.
// Drawn after the display transform at native resolution, soft-tested against scene depth.
import * as T from 'three'
import {NOISE,SHELTER,WIND,storm} from './winter.js'

const LIGHT=(n)=>`
#define NL ${n}
uniform vec4 lpos[NL],lcol[NL],ldir[NL]; uniform vec3 airCol,sunCol,sunDir; uniform float flash;
vec3 lampsAt(vec3 p){vec3 c=vec3(0.);
 for(int k=0;k<NL;k++){vec3 v=p-lpos[k].xyz;float d2=dot(v,v)+.05,d=sqrt(d2);float w=lcol[k].w>0.?pow(clamp(1.-pow(d/lcol[k].w,4.),0.,1.),2.):1.;
  if(ldir[k].w>-1.5)w*=smoothstep(ldir[k].w,lpos[k].w,dot(v/d,ldir[k].xyz));c+=lcol[k].rgb*w/d2;}
 return c;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
`
// Gust is folded into the clock, so speeding up never teleports a flake.
export const clock=t=>t+.62*Math.sin(t*.47)+.35*Math.sin(t*.171+.6)
export function blizzard({fogMat,finalMat,sunRad,thick=1,shutter=1/150,stray=0,dense=1.7}){
 const F=fogMat.uniforms,n=F.lpos.value.length
 const U={time:storm.time,gust:storm.gust,flash:storm.flash,lpos:F.lpos,lcol:F.lcol,ldir:F.ldir,airCol:F.airCol,sunDir:F.sunDir,sunCol:{value:sunRad},
  exposure:finalMat.uniforms.exposure,depthTex:{value:null},res:{value:new T.Vector2()},eye:{value:new T.Vector3()},vel:{value:new T.Vector3()},wind:{value:WIND},blow:storm.blow,blowWas:storm.blowWas,
  haze:F.haze,shutter:{value:shutter},stray:{value:stray},dense:{value:dense},aperture:{value:.42}}
 const scene=new T.Scene(),R=(()=>{let s=77123;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)})()
 const card=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g}
 const VS=NOISE+SHELTER+LIGHT(n)+`
 attribute vec4 seed; uniform vec3 eye,vel,wind,box; uniform vec2 res,grain; uniform float time,gust,shutter,exposure,haze,aperture; uniform vec3 blow,blowWas; uniform float dense;
 varying vec2 p2; varying vec4 tint; varying float depth,soft;
 // No two flakes share a heading: each keeps its own few degrees and its own fall speed.
 uniform float stray;
 vec3 path(float t,vec3 off){float w=seed.w*6.2832,q_=(fract(seed.w*17.31)-.5)*stray,c_=cos(q_),s_=sin(q_);
  vec3 s=seed.xyz*box+vec3(off.x*c_-off.z*s_,off.y*mix(1.,.2+1.7*fract(seed.w*5.71),step(.01,stray)),off.x*s_+off.z*c_)*(.72+.5*fract(seed.w*7.13));
  s+=vec3(sin(t*1.9+w),.6*sin(t*2.7+w*3.),cos(t*1.6+w*2.))*.16+vec3(sin(t*.7+w*5.),.35*cos(t*.9+w),sin(t*.6+w*4.))*.42;return s;}
 void main(){
  vec3 a=path(time,blow),b=path(time-shutter,blowWas);
  vec3 q=mod(a-eye+.5*box,box)-.5*box+eye, was=q-(a-b)+vel*shutter;
  float open=wOpenSky(q);
  float inside=step(-8.34,q.x)*step(q.x,4.34)*step(-9.9,q.z)*step(q.z,-3.98)*step(q.y,3.7);
  // A few flakes ride the draught through the door and the broken panes.
  float leak=inside*step(stray>.01?.985:.93,seed.w)*exp(-max(0.,-4.-q.z)*.9);
  float keep=mix(step(seed.w*.9,mix(.42,1.,open)),leak,inside)*step(.02,q.y)*step(fract(seed.w*3.7),.62+.38*gust);
  // Snow arrives in sheets with thin air between them.
  if(stray>.01){float m=wn3((q-blow*.93)*vec3(.17,.30,.17));keep*=step(fract(seed.w*29.7),.16+1.5*smoothstep(.36,.68,m));}
  // Most of the box is behind or beside the lens: leave before the lamp rig is evaluated.
  vec4 A=projectionMatrix*viewMatrix*vec4(q,1.);
  if(keep<=0.||A.w<.12||abs(A.x)>A.w*1.15+.3||abs(A.y)>A.w*1.15+.3){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 B=projectionMatrix*viewMatrix*vec4(was,1.);
  depth=A.w; float near=smoothstep(.16,.42,A.w)*step(.05,B.w);
  float edge=1.-smoothstep(.40,.5,max(max(abs(q.x-eye.x)/box.x,abs(q.y-eye.y)/box.y),abs(q.z-eye.z)/box.z));
  if(keep*near*edge<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 sa=A.xy/A.w*res*.5,sb=B.xy/B.w*res*.5,dir=sa-sb;float len=length(dir);dir=len>.01?dir/len:vec2(1.,0.);
  float focal=projectionMatrix[1][1]*res.y*.5;
  float size=mix(grain.x,grain.y,pow(fract(seed.w*11.7),2.2))*focal/A.w;             // flake radius, px
  float blur=aperture*max(0.,1./A.w-.38)*res.y*.0052;                                  // out of focus close to the lens
  float r=max(size+blur,res.y*.00062), L=.5*len*(1.-smoothstep(2.,14.,blur));
  float area=(size*size*3.14+size*len)/(r*r*3.14+r*2.*L);
  soft=smoothstep(.55,.75,blur/r);if(blur>r*.6)L*=.25;
  vec2 h=vec2(r+L,r);p2=position.xy*vec2((r+L)/r,1.);
  vec2 off=dir*position.x*h.x+vec2(-dir.y,dir.x)*position.y*h.y;
  // Anamorphic squeeze: defocused discs stand as tall ovals.
  off=mix(off,position.xy*r*vec2(.74,1.38),soft);p2=mix(p2,position.xy,step(.5,soft));
  gl_Position=vec4(A.xy/A.w+off*2./res,0.,1.);
  vec3 v=normalize(q-eye);float mu=dot(v,sunDir),forward=.35+1.9*pow(max(0.,mu),6.);
  vec3 c=airCol*1.55+sunCol*.105*forward*open+lampsAt(q)*.074*(1.-.0*inside)+flash*vec3(.5,.6,.8);
  // Snow between you and a flake hides it; it does not make it darker.
  float hidden=exp(-haze*max(0.,depth-.6)*.5);
  tint=vec4(srgb(aces(c*exposure*1.12)),clamp(area*dense,0.,.95)*edge*near*mix(1.,.42,soft)*hidden);
 }`
 const FS=`varying vec2 p2;varying vec4 tint;varying float depth,soft;uniform sampler2D depthTex;uniform vec2 res;
 void main(){
  float d=20./(400.-texture2D(depthTex,gl_FragCoord.xy/res).r*399.95);
  float k=max(0.,abs(p2.x)-max(0.,abs(p2.x)<1.?0.:0.));
  float r=length(p2);
  float body=soft>.5?smoothstep(1.,.62,r)*(.70+.30*smoothstep(.45,.80,r)):0.;
  if(soft<=.5){float m=max(abs(p2.x)-1.,0.);r=length(vec2(max(0.,abs(p2.x)-(LEN)),p2.y));body=exp(-2.4*r*r)*smoothstep(1.,.5,r)*mix(1.,smoothstep(1.,.25,abs(p2.x)/(1.+LEN)),min(1.,LEN*.6));}
  float a=body*tint.a*smoothstep(0.,.05+.03*depth,d-depth);
  if(a<.004)discard; gl_FragColor=vec4(tint.rgb*a,a);
 }`
 const mats=[]
 function layer(count,box,grain,order){
  const g=card(),s=new Float32Array(count*4);for(let i=0;i<count*4;i++)s[i]=R();g.setAttribute('seed',new T.InstancedBufferAttribute(s,4));g.instanceCount=count
  const m=new T.ShaderMaterial({uniforms:{...U,box:{value:new T.Vector3(...box)},grain:{value:new T.Vector2(...grain)}},vertexShader:VS.replace('varying vec2 p2;','varying vec2 p2;varying float half_;').replace('p2=position.xy*vec2((r+L)/r,1.);','p2=position.xy*vec2((r+L)/r,1.);half_=L/r;'),
   fragmentShader:FS.replace('varying vec2 p2;','varying vec2 p2;varying float half_;').replaceAll('LEN','half_'),transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);mats.push(m);o.userData.full=count;return o
 }
 const layers=[layer(34000*thick,[58,18,58],[.0065,.018],0),layer(26000*thick,[20,10,20],[.0024,.0078],1),layer(2600*thick,[7,5,7],[.0013,.0040],2)]

 // Spindrift: sheets torn off every edge that holds snow, and ropes running low across the lot.
 const veil=[],S=(x0,z0,x1,z1,y,count,w,h,rise)=>{for(let i=0;i<count;i++){const t=(i+R())/count;veil.push([x0+(x1-x0)*t,y,z0+(z1-z0)*t,R(),w*(.6+.8*R()),h*(.55+.9*R()),rise,R()])}}
 S(-7.2,3.40,7.3,3.40,4.18,22,2.1,.34,.10);S(7.25,-3.4,7.25,3.5,4.22,12,2.5,.46,.10);S(-8.6,-3.9,4.8,-3.9,4.12,16,2.3,.5,.22);S(4.8,-10.2,4.8,-3.9,4.12,10,2.4,.5,.12)
 for(let i=0;i<46;i++)veil.push([-12+R()*30,.10,-6+R()*24,R(),2.6+2.4*R(),.22+.26*R(),0,R()])
 const g=card();g.setAttribute('a0',new T.InstancedBufferAttribute(new Float32Array(veil.flatMap(v=>v.slice(0,4))),4));g.setAttribute('a1',new T.InstancedBufferAttribute(new Float32Array(veil.flatMap(v=>v.slice(4))),4));g.instanceCount=veil.length
 const wisp=new T.ShaderMaterial({uniforms:{...U,mist:{value:null}},transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:NOISE+SHELTER+LIGHT(n)+`attribute vec4 a0,a1;uniform vec3 eye,wind;uniform float time,gust,exposure,haze;varying vec2 p2;varying vec4 tint;varying float depth,id;
  void main(){float life=fract(time*(.42+.25*a1.w)/ (a1.x*.42)+a0.w),n=floor(time*(.42+.25*a1.w)/(a1.x*.42)+a0.w);id=a0.w*37.+n*3.1;
   vec3 W=normalize(vec3(wind.x,0.,wind.z));vec3 c=a0.xyz+W*(life*a1.x*(a1.z>0.?1.35:2.6)-.2);c.y+=a1.z*sin(life*2.6)*a1.x*.35-life*life*.35*step(.001,a1.z)+a1.y*.30;
   c+=vec3(-W.z,0.,W.x)*(wh(vec2(id,2.))-.5)*(a1.z>0.?.3:1.6);
   vec3 side=normalize(cross(W,normalize(c-eye)));if(side.y<0.)side=-side;side=normalize(side+vec3(0.,a1.z>0.?.6:1.4,0.));
   float grow=.55+.75*life;vec3 q=c+W*position.x*a1.x*.5*grow+side*position.y*a1.y*grow;
   vec4 A=projectionMatrix*viewMatrix*vec4(q,1.);depth=A.w;gl_Position=vec4(A.xy,0.,A.w);p2=position.xy;
   float mu=dot(normalize(q-eye),sunDir);vec3 col=airCol*1.9+sunCol*.11*(.4+1.6*pow(max(0.,mu),5.))+lampsAt(c)*.030+flash*vec3(.4,.5,.7);
   tint=vec4(srgb(aces(col*exposure)),smoothstep(0.,.18,life)*smoothstep(1.,.45,life)*min(1.,.34+.62*gust)*smoothstep(.5,1.6,depth)*exp(-haze*depth*.55));}`,
  fragmentShader:`varying vec2 p2;varying vec4 tint;varying float depth,id;uniform sampler2D depthTex,mist;uniform vec2 res;uniform float time;
  void main(){float d=20./(400.-texture2D(depthTex,gl_FragCoord.xy/res).r*399.95);
   vec2 u=vec2(p2.x*.13-time*.21+id*.17,p2.y*.11+id*.31);float warp=texture2D(mist,u*.7).g-.5;
   float f=texture2D(mist,u+vec2(0.,warp*.10)).r*.55+texture2D(mist,vec2(u.x*1.6,u.y*3.4)+warp*.2).b*.45;
   float e=smoothstep(1.,.15,abs(p2.y+warp*.9))*smoothstep(1.,.35,abs(p2.x));
   float a=e*smoothstep(.44,.72,f)*tint.a*smoothstep(0.,.45,d-depth);if(a<.004)discard;gl_FragColor=vec4(tint.rgb*a,a);}`})
 const sheets=new T.Mesh(g,wisp);sheets.frustumCulled=false;sheets.renderOrder=-1;scene.add(sheets)
 // Your own breath: one slow cloud per exhale, torn off to the lee.
 const puff=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,mist:{value:null},rate:{value:.24},amount:{value:0}},transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:LIGHT(n)+`uniform vec3 eye;uniform float time,rate,amount,exposure;uniform vec2 res;varying vec2 p;varying vec3 tone;varying float life,id;
  void main(){float c=time*rate;id=floor(c);life=fract(c)/.62;p=position.xy;float s=1.-pow(1.-min(life,1.),2.2);
   vec2 at=vec2(-.04+.42*s*s+.05*sin(id*2.4),-1.02+.62*s),size=vec2(.26+.62*s,.30+.60*s);size.x*=res.y/res.x*1.35;
   tone=srgb(aces((airCol*2.3+lampsAt(eye)*.05)*exposure));gl_Position=amount<.01||life>=1.?vec4(2.,2.,2.,1.):vec4(at+p*size,0.,1.);}`,
  fragmentShader:`varying vec2 p;varying vec3 tone;varying float life,id;uniform float amount;uniform sampler2D mist;
  void main(){vec2 u=p*.055+vec2(id*.31,id*.17-life*.05);float w=texture2D(mist,u*.8).g-.5;float f=texture2D(mist,u+w*.10).r*.6+texture2D(mist,u*2.7-w*.12).b*.4;
   float r=length(p+w*.7);float a=amount*.66*smoothstep(1.,.05,r)*smoothstep(.34,.68,f+.22*(1.-r))*smoothstep(0.,.10,life)*pow(max(0.,1.-life),1.5);if(a<.004)discard;gl_FragColor=vec4(tone*a,a);}`}))
 puff.frustumCulled=false;puff.renderOrder=9;scene.add(puff)
 const last=new T.Vector3(),now=new T.Vector3();let lt=-1
 return {scene,layers,sheets,uniforms:U,mist(t){wisp.uniforms.mist.value=puff.material.uniforms.mist.value=t},
  draw(renderer,cam,t,depthTex,W,H,{share=1,breath=0,rate=.24}={}){
   puff.material.uniforms.amount.value=breath;puff.material.uniforms.rate.value=rate
   now.setFromMatrixPosition(cam.matrixWorld);const dt=t-lt
   if(dt>0&&dt<.2)U.vel.value.copy(now).sub(last).divideScalar(dt).clampLength(0,6);else U.vel.value.set(0,0,0)
   last.copy(now);lt=t
   U.eye.value.copy(now);U.depthTex.value=depthTex;U.res.value.set(W,H)
   layers.forEach(l=>l.geometry.instanceCount=Math.round(l.userData.full*share))
   const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(null);renderer.render(scene,cam);renderer.autoClear=ac
  }}
}
