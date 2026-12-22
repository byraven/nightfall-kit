// Nightfall / whiteout sky. The range is a real ray-marched heightfield, shaded once into a panorama at
// load; each frame only drags two cloud decks and the squall veil across it with a handful of fetches.
import * as T from 'three'
import {NOISE,storm} from './winter.js'

const LOW=-.03,HIGH=.56
const RANGE=NOISE+`
varying vec2 vUv; uniform vec3 moon; uniform vec2 slice;
// Value noise with analytic gradient: steep ground sheds the finer octaves, so ridges stay crisp and
// the gullies between them run clean, the way frost-shattered rock erodes.
vec3 nd(vec2 p){
 vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
 float a=wh(i),b=wh(i+vec2(1,0)),c=wh(i+vec2(0,1)),d=wh(i+1.);
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));
}
float land(vec2 p,int oct){
 float r=length(p);
 float rise=smoothstep(1.5,5.4,r);
 vec2 q=p*.62+vec2(4.7,1.9),d=vec2(0.);float h=0.,a=1.;
 for(int i=0;i<oct;i++){vec3 n=nd(q);float v=1.-abs(2.*n.x-1.);d+=n.yz*sign(.5-n.x);h+=a*v*v/(1.+.42*dot(d,d));q=mat2(1.6,-1.2,1.2,1.6)*q;a*=.47;}
 // Three named summits hold the composition: one over the GAS sign, one behind the shop, one down the road.
 float s=0.;
 s=max(s,1.25-length((p-vec2(4.3,-3.9))*vec2(1.,.8))*.62);
 s=max(s,1.05-length((p-vec2(-1.5,-5.6))*vec2(.9,.8))*.60);
 s=max(s,.95-length((p-vec2(6.2,1.6))*.7));
 s=max(s,.90-length((p-vec2(-6.2,1.4))*.62));
 return rise*(.20+.80*h*(.38+.9*max(0.,s)))*1.06;
}
void main(){
 float a=(slice.x+vUv.x*slice.y-.5)*6.2831853, y=mix(${LOW.toFixed(3)},${HIGH.toFixed(3)},vUv.y);
 vec3 d=normalize(vec3(sin(a),y/sqrt(max(.02,1.-y*y)),-cos(a)));
 vec3 o=vec3(0.,.035,0.);
 float t=1.3,hit=-1.,last=t;
 for(int i=0;i<190;i++){
  vec3 p=o+d*t; float h=p.y-land(p.xz,7);
  if(h<.0006*t){hit=t;break;}
  last=t; t+=max(.0032*t,h*.42);
  if(t>13.||p.y>2.6)break;
 }
 if(hit<0.){gl_FragColor=vec4(0.);return;}
 for(int i=0;i<6;i++){float m=.5*(last+hit);vec3 p=o+d*m;if(p.y<land(p.xz,9))hit=m;else last=m;}
 vec3 p=o+d*hit; float e=.0011*hit;
 float c=land(p.xz,11);
 vec3 n=normalize(vec3(c-land(p.xz+vec2(e,0.),11),e,c-land(p.xz+vec2(0.,e),11)));
 vec3 N=normalize(vec3(c-land(p.xz+vec2(.05,0.),6),.05,c-land(p.xz+vec2(0.,.05),6)));
 float fine=wfb(p.xz*31.),strata=wn(vec2(p.y*46.+3.*fine,p.x*3.));
 float snow=smoothstep(.50,.72,n.y+.13*(fine-.5)+.09*N.y)*smoothstep(.02,.30,p.y+.12*fine);
 snow=max(snow,.75*smoothstep(.72,.9,n.y));
 vec3 rock=vec3(.030,.034,.040)*(.55+.75*strata+.5*fine);
 vec3 alb=mix(rock,vec3(.74,.80,.88),snow);
 // Broken moonlight through cloud, plus a broad blue sky. Shadow ray is short and soft.
 vec3 L=normalize(vec3(moon.x,.42,moon.z));
 float sh=1.; for(int i=1;i<14;i++){vec3 q=p+L*(.04*float(i*i)*.18+.01);sh=min(sh,.5+14.*(q.y-land(q.xz,6))/(.2+float(i)*.12));}
 sh=clamp(sh,0.,1.);
 float dif=max(0.,dot(n,L))*sh, amb=.5+.5*n.y, back=max(0.,dot(n,normalize(vec3(-L.x,.3,-L.z))));
 float cav=clamp(.35+2.4*(c-land(p.xz+N.xz*.12,6)+.12),.35,1.);
 vec3 col=alb*(vec3(1.,.86,.68)*dif*.72+vec3(.235,.300,.385)*amb*cav+vec3(.05,.06,.075)*back);
 float far=1.-exp(-max(0.,hit-1.2)*.135-.10*exp(-p.y*9.));
 col=mix(col,vec3(.235,.285,.345),far);
 gl_FragColor=vec4(sqrt(col),1.);
}`

const VERT=`varying vec3 vB;void main(){vB=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`
const FRAG=`
varying vec3 vB; uniform vec3 sunDir; uniform sampler2D range,mist; uniform float time,gust,flash; uniform vec3 glow; uniform float clear;
vec3 fog3(vec2 p){return texture2D(mist,p).rgb;}
void main(){
 vec3 d=normalize(vB); float y=d.y;
 float m=max(0.,dot(d,sunDir));
 vec2 q=d.xz/(max(y,0.)+.16);
 vec2 wind=vec2(.0125,-.0052)*time;
 // High deck: long torn bands. Low deck: fast scud, warped by the high one so nothing tiles.
 vec3 w=fog3(q*.050+wind*.22);
 vec2 k=vec2(q.x*.86+q.y*.5,-q.x*.5+q.y*.86);
 float high=dot(fog3(vec2(k.x*.046,k.y*.120)+.10*w.rg+wind*.45),vec3(.62,.25,.13));
 float lowA=dot(fog3(vec2(k.x*.074,k.y*.150)-.13*w.gb+wind*1.25),vec3(.55,.29,.16));
 float lowB=dot(fog3(vec2(k.x*.074,k.y*.150)-.13*w.gb+wind*1.25+normalize(sunDir.xz)*.022),vec3(.55,.29,.16));
 float thick=smoothstep(.41,.62,high), scud=smoothstep(.45,.585,lowA+.055*(fog3(vec2(k.x*.31,k.y*.52)+wind*1.9).g-.5));
 float lit=clamp(.5+(lowA-lowB)*6.5,0.,1.);
 float halo=(pow(m,5.)*.55+pow(m,34.)*.85)*(.45+.55*clear);
 vec3 base=mix(vec3(.150,.188,.236),vec3(.040,.058,.088),smoothstep(-.02,.50,y));
 vec3 c=base*(1.75-1.12*thick);
 c+=vec3(.86,.70,.50)*halo*(1.-.72*thick)*(.55+.9*w.b);
 // The sun itself: a pale coin, there only when the scud thins.
 {float s=dot(d,sunDir);c+=(vec3(3.4,2.9,2.2)*smoothstep(.99988,.99997,s)+vec3(.95,.76,.52)*pow(max(s,0.),900.))*(1.-.62*thick)*clear;}
 c=mix(c,base*(.30+.95*lit*lit)+vec3(.62,.50,.36)*halo*lit,scud*.78);
 c+=vec3(.34,.27,.19)*smoothstep(.02,.0,abs(high-.49))*halo;
 c+=glow*exp(-max(y,0.)*7.);
 c+=flash*vec3(.55,.68,1.)*(.25+.75*lit)*(.35+.65*scud);
 // The range, with torn cloud snagging on it and squalls wiping it out.
 float a=atan(d.x,-d.z)/6.2831853+.5;
 if(y<${HIGH.toFixed(3)}&&y>${LOW.toFixed(3)}){
  vec2 uv=vec2(a,(y-(${LOW.toFixed(3)}))/${(HIGH-LOW).toFixed(3)});
  vec2 gx=vec2(dFdx(uv.x),dFdy(uv.x));gx-=step(.5,abs(gx))*sign(gx);
  vec4 r=textureGrad(range,uv,vec2(gx.x,dFdx(uv.y)),vec2(gx.y,dFdy(uv.y)));
  vec3 rc=r.rgb*r.rgb/max(r.a,.001);
  float bank=fog3(vec2(a*2.-time*.0026,y*1.15+.1*w.r)).r*.62+fog3(vec2(a*6.-time*.0071,y*2.9)).g*.38;
  float veil=smoothstep(.36,.70,bank+.20*(gust-1.)-.30*(y-.16));
  rc*=1.+flash*2.6;
  rc=mix(rc,mix(vec3(.140,.176,.222),c,.45),clamp(.20+.50*veil+.26*exp(-max(y,0.)*13.),0.,.90));
  c=mix(c,rc,r.a);
 }
 c=mix(vec3(.140,.174,.220)+glow,c,smoothstep(-.035,.07,y));
 gl_FragColor=vec4(c,1.);
}`
export function stormsky({renderer,sky,scene,GRIME}){
 const W=8192,H=1024,tiles=16
 const rt=new T.WebGLRenderTarget(W,H,{type:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false})
 rt.texture.wrapS=T.RepeatWrapping;rt.texture.anisotropy=4
 const dir=new T.Vector3(...(scene.sun.skyDir||scene.sun.dir)).normalize()
 const U={moon:{value:dir},slice:{value:new T.Vector2()}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:RANGE}))
 quad.frustumCulled=false
 const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1);s.add(quad)
 const ac=renderer.autoClear;renderer.autoClear=false
 for(let i=0;i<tiles;i++){
  U.slice.value.set(i/tiles,1/tiles);rt.viewport.set(i*W/tiles,0,W/tiles,H)
  if(i===tiles-1)rt.texture.generateMipmaps=true
  renderer.setRenderTarget(rt);renderer.render(s,c)
 }
 renderer.setRenderTarget(null);renderer.autoClear=ac;quad.material.dispose()
 sky.renderOrder=10000
 const m=sky.material,G=new T.Vector3(.0,.0,.0)
 m.uniforms={sunDir:{value:dir},range:{value:rt.texture},mist:{value:GRIME},time:storm.time,gust:storm.gust,flash:storm.flash,clear:storm.clear,glow:{value:G}}
 m.vertexShader=VERT;m.fragmentShader=FRAG;m.needsUpdate=true
 return {update(){},range:rt}
}
