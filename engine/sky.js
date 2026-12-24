// Nightfall engine: the sky. A real ray-marched range is shaded once into a panorama at load; each frame drags two
// cloud decks and the weather's veil across it. All colours come from the weather, so it can be ice, dust or smoke.
import * as T from 'three'
import {NOISE} from './shelter.js'
const LOW=-.03,HIGH=.56,V=a=>new T.Vector3(...a)
const RANGE=NOISE+`
varying vec2 vUv; uniform vec3 sunAt,rock,cap,veil,halo; uniform vec2 slice; uniform float relief,seed;
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);float a=wh(i),b=wh(i+vec2(1,0)),c=wh(i+vec2(0,1)),d=wh(i+1.);
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
float land(vec2 p,int oct){float r=length(p),rise=smoothstep(1.5,5.4,r);vec2 q=p*.62+vec2(4.7,1.9)+seed,d=vec2(0.);float h=0.,a=1.;
 for(int i=0;i<oct;i++){vec3 n=nd(q);float v=1.-abs(2.*n.x-1.);d+=n.yz*sign(.5-n.x);h+=a*v*v/(1.+.42*dot(d,d));q=mat2(1.6,-1.2,1.2,1.6)*q;a*=.47;}
 float s=.35+.95*smoothstep(.35,.75,wn(p*.33+seed*3.));return rise*(.16+.80*h*(.30+.75*s))*relief;}
void main(){float a=(slice.x+vUv.x*slice.y-.5)*6.2831853,y=mix(${LOW.toFixed(3)},${HIGH.toFixed(3)},vUv.y);vec3 d=normalize(vec3(sin(a),y/sqrt(max(.02,1.-y*y)),-cos(a))),o=vec3(0.,.035,0.);
 float t=1.3,hit=-1.,last=t;for(int i=0;i<190;i++){vec3 p=o+d*t;float h=p.y-land(p.xz,7);if(h<.0006*t){hit=t;break;}last=t;t+=max(.0032*t,h*.42);if(t>13.||p.y>2.6)break;}
 if(hit<0.){gl_FragColor=vec4(0.);return;}
 for(int i=0;i<6;i++){float m=.5*(last+hit);vec3 p=o+d*m;if(p.y<land(p.xz,9))hit=m;else last=m;}
 vec3 p=o+d*hit;float e=.0011*hit,c=land(p.xz,11);vec3 n=normalize(vec3(c-land(p.xz+vec2(e,0.),11),e,c-land(p.xz+vec2(0.,e),11))),N=normalize(vec3(c-land(p.xz+vec2(.05,0.),6),.05,c-land(p.xz+vec2(0.,.05),6)));
 float fine=wfb(p.xz*31.),strata=wn(vec2(p.y*46.+3.*fine,p.x*3.)),lay=max(smoothstep(.50,.72,n.y+.13*(fine-.5)+.09*N.y)*smoothstep(.02,.30,p.y+.12*fine),.75*smoothstep(.72,.9,n.y));
 vec3 alb=mix(rock*(.55+.75*strata+.5*fine),cap,lay),L=normalize(vec3(sunAt.x,.42,sunAt.z));
 float sh=1.;for(int i=1;i<14;i++){vec3 q=p+L*(.04*float(i*i)*.18+.01);sh=min(sh,.5+14.*(q.y-land(q.xz,6))/(.2+float(i)*.12));}sh=clamp(sh,0.,1.);
 float dif=max(0.,dot(n,L))*sh,amb=.5+.5*n.y,back=max(0.,dot(n,normalize(vec3(-L.x,.3,-L.z)))),cav=clamp(.35+2.4*(c-land(p.xz+N.xz*.12,6)+.12),.35,1.);
 vec3 col=alb*(halo*dif*.84+veil*1.70*amb*cav+veil*.35*back);col=mix(col,veil*1.64,1.-exp(-max(0.,hit-1.2)*.135-.10*exp(-p.y*9.)));gl_FragColor=vec4(sqrt(col),1.);}`
const FRAG=`varying vec3 vB;uniform vec3 sunAt,glow,low,high,halo,veil;uniform sampler2D range,mist;uniform float time,gust,flash,clear,day;uniform vec2 drift;
vec3 f3(vec2 p){return texture2D(mist,p).rgb;}
void main(){vec3 d=normalize(vB);float y=d.y,m=max(0.,dot(d,sunAt));vec2 q=d.xz/(max(y,0.)+.16),wind=drift*time;
 vec3 w=f3(q*.050+wind*.22);vec2 k=vec2(q.x*.86+q.y*.5,-q.x*.5+q.y*.86);vec3 W=vec3(.55,.29,.16);
 float hi=dot(f3(vec2(k.x*.046,k.y*.120)+.10*w.rg+wind*.45),vec3(.62,.25,.13)),A=dot(f3(vec2(k.x*.074,k.y*.150)-.13*w.gb+wind*1.25),W),B=dot(f3(vec2(k.x*.074,k.y*.150)-.13*w.gb+wind*1.25+normalize(sunAt.xz)*.022),W);
 float thick=smoothstep(.41,.62,hi),scud=smoothstep(.45,.585,A+.055*(f3(vec2(k.x*.31,k.y*.52)+wind*1.9).g-.5)),lit=clamp(.5+(A-B)*6.5,0.,1.),H=(pow(m,5.)*.55+pow(m,34.)*.85)*(.45+.55*clear);
 vec3 base=mix(low,high,smoothstep(-.02,.50,y)),c=base*(1.75-1.12*thick);c+=halo*H*(1.-.72*thick)*(.55+.9*w.b);
 {float s=dot(d,sunAt);c+=(halo*4.*smoothstep(.99988,.99997,s)+halo*1.1*pow(max(s,0.),900.))*(1.-.62*thick)*clear;}
 c=mix(c,base*(.30+.95*lit*lit)+halo*.72*H*lit,scud*.78);c+=halo*.39*smoothstep(.02,.0,abs(hi-.49))*H;c+=glow*exp(-max(y,0.)*7.);c+=flash*vec3(.55,.68,1.)*(.25+.75*lit)*(.35+.65*scud);
 float a=atan(d.x,-d.z)/6.2831853+.5;
 if(y<${HIGH.toFixed(3)}&&y>${LOW.toFixed(3)}){vec2 uv=vec2(a,(y-(${LOW.toFixed(3)}))/${(HIGH-LOW).toFixed(3)}),gx=vec2(dFdx(uv.x),dFdy(uv.x));gx-=step(.5,abs(gx))*sign(gx);
  vec4 r=textureGrad(range,uv,vec2(gx.x,dFdx(uv.y)),vec2(gx.y,dFdy(uv.y)));vec3 rc=r.rgb*r.rgb/max(r.a,.001);
  float bank=f3(vec2(a*2.-time*.0026,y*1.15+.1*w.r)).r*.62+f3(vec2(a*6.-time*.0071,y*2.9)).g*.38,vl=smoothstep(.36,.70,bank+.20*(gust-1.)-.30*(y-.16));
  rc*=1.+flash*2.6;rc=mix(rc,mix(veil,c,.45),clamp(.20+.50*vl+.26*exp(-max(y,0.)*13.),0.,.90));c=mix(c,rc,r.a);}
 c=mix(veil+glow,c,smoothstep(-.035,.07,y));gl_FragColor=vec4(c*day,1.);}`
export function sky({renderer,S,air,grime,U}){
 const C=S.weather.sky,W=8192,H=1024,tiles=16,at=V(S.sun.seen??S.sun.dir).normalize()
 const rt=new T.WebGLRenderTarget(W,H,{type:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false});rt.texture.wrapS=T.RepeatWrapping;rt.texture.anisotropy=4
 const R={sunAt:{value:at},rock:{value:V(C.rock)},cap:{value:V(C.cap)},veil:{value:V(C.veil)},halo:{value:V(C.halo)},slice:{value:new T.Vector2()},relief:{value:1.06*C.relief},seed:{value:S.sky?.seed??0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:R,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:RANGE}));quad.frustumCulled=false
 const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1),ac=renderer.autoClear;s.add(quad);renderer.autoClear=false
 if(C.relief>0)for(let i=0;i<tiles;i++){R.slice.value.set(i/tiles,1/tiles);rt.viewport.set(i*W/tiles,0,W/tiles,H);if(i===tiles-1)rt.texture.generateMipmaps=true;renderer.setRenderTarget(rt);renderer.render(s,c)}
 renderer.setRenderTarget(null);renderer.autoClear=ac;quad.material.dispose()
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sunAt:{value:at},glow:{value:new T.Vector3()},low:{value:V(C.low)},high:{value:V(C.high)},halo:{value:V(C.halo)},veil:{value:V(C.veil)},range:{value:rt.texture},mist:{value:grime},time:U.time,gust:U.gust,flash:U.flash,clear:U.clear,day:U.sky,drift:{value:new T.Vector2(air.dir[0]*.0135,air.dir[1]*.0135)}},
  vertexShader:'varying vec3 vB;void main(){vB=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:FRAG})
 const o=new T.Mesh(new T.SphereGeometry(300,32,16),m);o.frustumCulled=false;o.renderOrder=10000;o.userData.airy=true;return o
}
