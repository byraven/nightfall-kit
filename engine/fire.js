// Nightfall engine: fire that knows the wind. A small volume marched in the lee of its source: the tongue leans and tears
// with the gust, carries smoke, throws embers downwind. Lamp level for the same flame: flicker(t) in time.mjs.
import * as T from 'three'
import {rng} from './time.mjs'
/* p: where it burns (middle of the opening), height of the flame in still air, radius of the opening, embers per second-ish */
export function fire({world,air,puff,p,height=1.1,radius=.24,embers=170,smoke=1}){
 const U={puff:{value:puff},time:{value:0},at:{value:new T.Vector3(...p)},lean:{value:new T.Vector3()},shape:{value:new T.Vector2(height,radius)},level:{value:1},run:{value:0},smoke:{value:smoke},air:{value:new T.Vector3(.1,.1,.1)}}
 const reach=height*2.6,part=core=>new T.ShaderMaterial({uniforms:U,transparent:true,premultipliedAlpha:true,depthWrite:core,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`uniform vec3 at,lean;uniform vec2 shape;varying vec3 w;void main(){float R=${reach.toFixed(3)};vec3 c=at+vec3(lean.x,1.,lean.z)*shape.x*.55,f=normalize(cameraPosition-c),s=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,s);w=c+(s*position.x+u*position.y)*R;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`precision highp sampler3D;uniform sampler3D puff;uniform vec3 at,lean,air;uniform vec2 shape;uniform float time,level,run,smoke;varying vec3 w;
  // h: height above the mouth in flame lengths; the axis bends over as the slow gas meets the fast wind
  vec4 burn(vec3 p){vec3 q=p-at;float h=q.y/shape.x;if(h<-.06||h>2.4)return vec4(0.);vec2 ax=lean.xz*shape.x*(.18*h+.95*h*h/(.55+h));vec2 d=q.xz-ax;float curl=.10*shape.x*h;d+=curl*vec2(sin(h*7.-run*5.1),cos(h*6.1-run*4.3));
   float r=length(d)/(shape.y*(1.05+.35*h)*(1.-.42*smoothstep(.15,1.,h)));vec3 u=vec3(d*.55/shape.y,q.y*.62/shape.x-run*1.05)*.42;float n=texture(puff,u).r*.62+texture(puff,u*2.3+.3).g*.38,f2=texture(puff,u*4.7+.1).r;
   float cut=n*1.15+f2*.30-.12-.62*h,flame=smoothstep(.12,.42,cut*(1.4-r))*smoothstep(1.25,.45,r)*smoothstep(-.05,.03,h);
   float sm=smoothstep(.55,1.2,h)*smoothstep(2.35,1.4,h)*smoothstep(1.9,.4,length(d)/(shape.y*(1.+1.3*h)))*smoothstep(.42,.62,n)*smoke;float T_=clamp(cut*1.6*(1.25-r),0.,1.);return vec4(flame,T_,sm,h);}
  void main(){vec3 rd=normalize(w-cameraPosition),V=vec3(0.);float A=1.,body=0.,R=${(reach*.8).toFixed(3)},j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);const int N=34;
   for(int i=0;i<N;i++){float t=(float(i)+j)/float(N)*2.-1.;vec4 b=burn(w+rd*t*R);float dt=2.*R/float(N);if(b.x+b.z<.003)continue;
    body+=b.x*dt;vec3 hot=mix(vec3(1.5,.17,.012),mix(vec3(4.2,1.05,.12),vec3(8.,3.5,.85),smoothstep(.45,.95,b.y)),smoothstep(.08,.5,b.y));V+=A*hot*b.x*dt*5.2*level;V+=A*b.z*dt*1.5*(air*.55+vec3(.9,.28,.06)*level*exp(-b.w*2.2));A*=exp(-(b.x*1.6+b.z*1.5)*dt);}
   if(${core?'body<.035':'body>=.035||1.-A+dot(V,vec3(.33))<.004'})discard;gl_FragColor=vec4(V,1.-A);}`})
 // The flame keeps its own depth so the storm behind it does not veil it; smoke must not, or it would cut a hole in the air.
 for(const core of [true,false]){const o=new T.Mesh(new T.PlaneGeometry(2,2),part(core));o.frustumCulled=false;o.renderOrder=core?38:37;o.userData.airy=true;world.add(o)}
 const R=rng(Math.round(p[0]*97+p[2]*31)+5),g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);const s=new Float32Array(embers*4);for(let i=0;i<s.length;i++)s[i]=R();g.setAttribute('seed',new T.InstancedBufferAttribute(s,4));g.instanceCount=embers
 const e=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,wind:{value:new T.Vector3()}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 seed;uniform vec3 at,wind;uniform vec2 shape;uniform float time,level;varying vec2 q;varying float heat;
  vec3 path(float u){float k=2.4+2.*seed.y;vec3 v=vec3((seed.x-.5)*1.4,1.6+2.6*seed.z,(seed.w-.5)*1.4);float e=(1.-exp(-k*u))/k;return at+vec3((seed.x-.5)*shape.y,shape.x*.25*seed.y,(seed.z-.5)*shape.y)+v*e+(wind*.72+vec3(0.,.55-.9*seed.w,0.))*(u-e)+vec3(sin(u*7.+seed.x*40.),.7*sin(u*9.+seed.y*30.),cos(u*6.+seed.z*50.))*.10*u;}
  void main(){float P=1.1+1.6*seed.y,u=mod(time+seed.x*7.+seed.w*3.,P);q=position.xy;heat=pow(1.-u/P,1.1)*step(.25,fract(seed.z*17.+floor((time+seed.x*7.+seed.w*3.)/P)*.37))*level;vec4 A=viewMatrix*vec4(path(u),1.),B=viewMatrix*vec4(path(max(0.,u-.014)),1.);vec2 d=A.xy-B.xy;float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);float w=max(.0016+.0026*seed.w*seed.w,-A.z*.0005);vec4 m=mix(B,A,position.x*.5+.5);m.xy+=vec2(-d.y,d.x)*position.y*w+d*position.x*w;gl_Position=heat<.02?vec4(2.,2.,2.,1.):projectionMatrix*m;}`,
  fragmentShader:'varying vec2 q;varying float heat;void main(){float e=smoothstep(1.,.2,length(q));gl_FragColor=vec4(mix(vec3(2.4,.32,.03),vec3(13.,5.,1.2),heat)*heat*e*1.8,1.);}'}));e.frustumCulled=false;e.renderOrder=42;e.userData.airy=true;world.add(e)
 return {p,update(t,level=1,light=[.1,.1,.1]){const w=air.wind(t,p[0],p[2]),v=Math.hypot(w[0],w[2]),k=Math.min(1.5,v/7.5)*(.82+.18*Math.sin(t*5.3)+.12*Math.sin(t*11.7));U.time.value=t;U.run.value=t*1.9;U.lean.value.set(w[0]/v*k,0,w[2]/v*k);U.level.value=level;U.air.value.set(...light);U.shape.value.set(height*(1-.22*Math.min(1,v/16)),radius);e.material.uniforms.wind.value.set(w[0],0,w[2])}}
}
