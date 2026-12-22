// Nightfall / film: what a break gives off. Powder thrown from the roof when a bay goes, sparks from every parted cable.
// All flight is closed form in the vertex shader, so any film time can be asked for in any order.
import * as T from 'three'
import {CUE,wind} from './film-script.js'
import {rng} from './dressing.js'
const L=CUE.lift
// [t, x,y,z, spread xyz, puffs, strength]
const POWDER=[[CUE.tear[0],2.7,4.4,3.0,1.6,.2,.5,16,1],[CUE.tear[1],4.6,4.4,2.6,1.4,.2,.6,16,1],[CUE.tear[2],.6,4.4,2.9,1.6,.2,.5,14,1],[CUE.gas,9.3,3.9,-1.8,1.1,.5,.4,14,.8],[CUE.gas+3.4,9.3,2.4,-1.8,.9,.4,.4,8,.6],
 [17.9,-4.6,4.5,3.5,.8,.3,.3,10,.7],[18.35,-3,4.5,3.5,1.6,.3,.3,16,.8],[CUE.sign,-.6,4.9,4.4,3.0,.4,1.0,24,1],[L-.2,5.9,4.1,0,.5,.2,3.6,26,1.1],[L+.75,6.6,4.2,0,1.0,.3,3.6,34,1.3],[L+2.0,4.9,4.3,0,1.2,.3,3.4,34,1.3],[L+4.6,2.8,4.3,0,1.4,.3,3.2,24,1.1],
 [CUE.truck+.35,12.2,.5,11.2,1.8,.2,1.4,30,1.3],[CUE.truck+1.4,11.6,1.0,10.0,1.6,.4,1.4,20,1.1]]
// [t, x,y,z, dir xyz, sparks, speed]
const SPARK=[[CUE.gas-.35,8.5,2.95,-1.8,.4,.6,.8,60,3.2],[CUE.gas,8.6,3.0,-1.8,.9,.7,.5,170,6],[CUE.gas+.5,8.5,2.9,-1.8,.2,.3,.9,60,3],[CUE.sign-.3,2.6,4.1,3.7,.6,.4,.8,90,4],[CUE.sign,2.6,4.1,3.7,.9,.8,.6,220,7],[CUE.sign+.6,2.5,4.0,3.7,.3,-.1,.9,80,3.4],
 [L-.35,5.9,3.7,2.4,.5,-.2,.8,120,4.4],[L+.75,5.9,3.7,1.4,.6,-.1,.9,200,6],[L+1.25,5.2,3.6,3.2,.1,-.5,1,100,3],[L+2.0,3.95,3.7,1.8,.6,-.3,.9,180,5.5],[L+4.6,1.6,3.7,2,.6,-.3,.9,90,5]]
export function bursts(world,more={powder:[],spark:[]}){
 const R=rng(616),G=()=>{let s=0;for(let i=0;i<4;i++)s+=R();return s-2}
 const make=(rows,plane)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(plane,3));g.setIndex([0,1,2,2,1,3]);const n=rows.length;for(const [k,s,f] of [['p0',4,0],['v0',4,4],['w0',4,8]]){const a=new Float32Array(n*s);rows.forEach((r,i)=>{for(let c=0;c<s;c++)a[i*s+c]=r[f+c]});g.setAttribute(k,new T.InstancedBufferAttribute(a,s))}g.instanceCount=n;return g}
 const quad=[-1,-1,0,1,-1,0,-1,1,0,1,1,0],puffs=[],sparks=[]
 for(const [t,x,y,z,a,b,c,n,k] of [...POWDER,...more.powder]){const w=wind(t+.4,x,z);for(let i=0;i<n;i++)puffs.push([x+a*G(),y+b*G(),z+c*G(),t+.18*R()*k, 1.6*G()+.8,1.9*k*(.4+R()),1.6*G()+.4,R(), w[0]*.62,w[1]*.4+.6,w[2]*.62,k])}
 for(const [t,x,y,z,a,b,c,n,v] of [...SPARK,...more.spark]){const w=wind(t+.3,x,z);for(let i=0;i<n;i++){const s=v*(.25+1.1*R()*R()+.15);sparks.push([x+.05*G(),y+.05*G(),z+.05*G(),t+.10*R(), (a+.75*G())*s,(b+.65*G())*s,(c+.75*G())*s,R(), w[0]*.55,w[1]*.3,w[2]*.55,.45+1.1*R()])}}
 const U={time:{value:0},light:{value:new T.Color(.30,.36,.44)}}
 const powder=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 p0,v0,w0;uniform float time;varying vec2 q;varying float a,sd,ageV;varying float up;
  void main(){float u=time-p0.w,life=1.5+1.3*v0.w;q=position.xy;sd=v0.w*91.;ageV=u;if(u<0.||u>life){gl_Position=vec4(2.,2.,2.,1.);return;}
   float k=1.9,e=(1.-exp(-k*u))/k;vec3 c=p0.xyz+w0.xyz*u+(v0.xyz-w0.xyz)*e+vec3(0.,-.35*u*u*.5,0.);c.y=max(c.y,.25);
   float s=(.30+1.35*(1.-exp(-1.5*u))+.45*u)*(.65+.7*v0.w)*w0.w,r=v0.w*6.28+u*(v0.w-.5)*1.6;vec4 m=viewMatrix*vec4(c,1.);m.xy+=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy*s*vec2(1.15,.9);
   up=position.y*cos(r)+position.x*sin(r);a=smoothstep(0.,.07,u)*pow(1.-u/life,1.6)*smoothstep(.8,2.6,-m.z);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 q;varying float a,sd,ageV,up;uniform vec3 light;
   float h(vec2 p){p=fract(p*vec2(.1031,.1030)+sd*.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float r=length(q),f=.5*n(q*2.3+sd)+.3*n(q*5.1+sd+ageV*.6)+.2*n(q*11.+sd);float d=smoothstep(1.,.12,r+.75*(.5-f));d*=smoothstep(.12,.55,f+.35*(1.-r));
    float o=d*a*.62;if(o<.004)discard;gl_FragColor=vec4(light*(.78+.42*up*.6+.5*(f-.5)),o);}`})
 const spark=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 p0,v0,w0;uniform float time;varying vec2 q;varying float heat;
  vec3 at(float u){float k=1.35,e=(1.-exp(-k*u))/k;vec3 c=p0.xyz+w0.xyz*(u-e)+v0.xyz*e+vec3(0.,-4.9*u*u*.8,0.);if(c.y<.22)c.y=.22+.18*abs(sin((.22-c.y)*5.))*exp((c.y-.22)*.9);return c;}
  void main(){float u=time-p0.w,life=w0.w;q=position.xy;if(u<0.||u>life){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec4 A=viewMatrix*vec4(at(u),1.),B=viewMatrix*vec4(at(max(0.,u-.016)),1.);vec2 d=A.xy-B.xy;float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);vec2 s=vec2(-d.y,d.x);float w=max(.0014,-A.z*.00042);
   vec4 m=mix(B,A,position.x*.5+.5);m.xy+=s*position.y*w+d*position.x*w;heat=pow(1.-u/life,1.3)*(.55+.45*sin(u*70.+v0.w*50.));gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 q;varying float heat;void main(){float e=smoothstep(1.,.15,abs(q.y))*smoothstep(1.,.35,abs(q.x));vec3 c=mix(vec3(3.2,.55,.05),vec3(16.,9.,3.4),heat*heat);gl_FragColor=vec4(c*heat*e*2.4,1.);}`})
 const add=(g,m,o)=>{const x=new T.Mesh(g,m);x.frustumCulled=false;x.userData.airy=true;x.renderOrder=o;world.add(x);return x}
 const a=add(make(puffs,quad),powder,40),b=add(make(sparks,quad),spark,41)
 const span=(l,k)=>[Math.min(...l.map(r=>r[3])),Math.max(...l.map(r=>r[3]))+k],sa=span(puffs,2.9),sb=span(sparks,1.6)
 return {update(t,day){U.time.value=t;U.light.value.setRGB(.44,.52,.62).multiplyScalar(day);a.visible=t>sa[0]&&t<sa[1];b.visible=t>sb[0]&&t<sb[1]},light:U.light}
}
