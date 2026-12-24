// Nightfall engine: what a break gives off. Powder of whatever has settled here, sparks from parted steel or cable, splinters
// of wood. All flight is closed form in the vertex shader, so any film time can be asked for in any order.
//  powder: [t, x,y,z, spread xyz, puffs, strength] · spark: [t, x,y,z, dir xyz, count, speed] · chips: [t, x,y,z, dir xyz, count, speed]
import * as T from 'three'
import {rng} from './time.mjs'
import {F} from './shelter.js'
export function bursts({world,air,color=[.8,.86,.93]}){
 const rows={powder:[],spark:[],chips:[]},U={time:{value:0},light:{value:new T.Color(.3,.36,.44)}},made=[]
 const inst=(list,g)=>{const n=list.length;for(const [k,f] of [['p0',0],['v0',4],['w0',8]]){const a=new Float32Array(n*4);list.forEach((r,i)=>{for(let c=0;c<4;c++)a[i*4+c]=r[f+c]});g.setAttribute(k,new T.InstancedBufferAttribute(a,4))}g.instanceCount=n;return g}
 const card=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);return g}
 function build(){const R=rng(616),N=()=>{let s=0;for(let i=0;i<4;i++)s+=R();return s-2},puffs=[],sparks=[],chips=[]
  for(const [t,x,y,z,a,b,c,n,k] of rows.powder){const w=air.wind(t+.4,x,z);for(let i=0;i<n;i++)puffs.push([x+a*N(),y+b*N(),z+c*N(),t+.18*R()*k,1.6*N()*k+.3,1.9*k*(.4+R()),1.6*N()*k,R(),w[0]*.62,w[1]*.4+.6,w[2]*.62,k])}
  for(const [t,x,y,z,a,b,c,n,v] of rows.spark){const w=air.wind(t+.3,x,z);for(let i=0;i<n;i++){const s=v*(.4+1.1*R()*R());sparks.push([x+.05*N(),y+.05*N(),z+.05*N(),t+.10*R(),(a+.75*N())*s,(b+.65*N())*s,(c+.75*N())*s,R(),w[0]*.55,w[1]*.3,w[2]*.55,.45+1.1*R()])}}
  for(const [t,x,y,z,a,b,c,n,v] of rows.chips){const w=air.wind(t+.3,x,z);for(let i=0;i<n;i++){const s=v*(.25+1.2*R()*R());chips.push([x+.08*N(),y+.12*N(),z+.08*N(),t+.03*R(),(a+.6*N())*s,(b+.7*N()+.35)*s,(c+.6*N())*s,R(),w[0]*.7,w[1]*.3,w[2]*.7,.35+1.5*Math.pow(R(),3)])}}
  const put=(list,g,m,o,life)=>{if(!list.length)return;const x=new T.Mesh(inst(list,g),m);x.frustumCulled=false;x.userData.airy=true;x.renderOrder=o;world.add(x);made.push([x,Math.min(...list.map(r=>r[3])),Math.max(...list.map(r=>r[3]))+life])}
  put(puffs,card(),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 p0,v0,w0;uniform float time;varying vec2 q;varying float a,sd,age,up;
   void main(){float u=time-p0.w,life=1.5+1.3*v0.w;q=position.xy;sd=v0.w*91.;age=u;if(u<0.||u>life){gl_Position=vec4(2.,2.,2.,1.);return;}float k=1.9,e=(1.-exp(-k*u))/k;vec3 c=p0.xyz+w0.xyz*u+(v0.xyz-w0.xyz)*e-vec3(0.,.17*u*u,0.);c.y=max(c.y,.12);
    float s=(.30+1.35*(1.-exp(-1.5*u))+.45*u)*(.65+.7*v0.w)*w0.w,r=v0.w*6.28+u*(v0.w-.5)*1.6;vec4 m=viewMatrix*vec4(c,1.);m.xy+=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy*s*vec2(1.15,.9);up=position.y*cos(r)+position.x*sin(r);a=smoothstep(0.,.07,u)*pow(1.-u/life,1.6)*smoothstep(.8,2.6,-m.z);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying vec2 q;varying float a,sd,age,up;uniform vec3 light;float h(vec2 p){p=fract(p*vec2(.1031,.1030)+sd*.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float r=length(q),f=.5*n(q*2.3+sd)+.3*n(q*5.1+sd+age*.6)+.2*n(q*11.+sd),d=smoothstep(1.,.12,r+.75*(.5-f))*smoothstep(.12,.55,f+.35*(1.-r)),o=d*a*.62;if(o<.004)discard;gl_FragColor=vec4(light*(.78+.42*up*.6+.5*(f-.5)),o);}`}),40,2.9)
  put(sparks,card(),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 p0,v0,w0;uniform float time;varying vec2 q;varying float heat;
   vec3 at(float u){float k=1.35,e=(1.-exp(-k*u))/k;vec3 c=p0.xyz+w0.xyz*(u-e)+v0.xyz*e-vec3(0.,3.92*u*u,0.);if(c.y<.12)c.y=.12+.18*abs(sin((.12-c.y)*5.))*exp((c.y-.12)*.9);return c;}
   void main(){float u=time-p0.w,life=w0.w;q=position.xy;if(u<0.||u>life){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 A=viewMatrix*vec4(at(u),1.),B=viewMatrix*vec4(at(max(0.,u-.016)),1.);vec2 d=A.xy-B.xy;float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);vec2 s=vec2(-d.y,d.x);float w=max(.0014,-A.z*.00042);
    vec4 m=mix(B,A,position.x*.5+.5);m.xy+=s*position.y*w+d*position.x*w;heat=pow(1.-u/life,1.3)*(.55+.45*sin(u*70.+v0.w*50.));gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec2 q;varying float heat;void main(){float e=smoothstep(1.,.15,abs(q.y))*smoothstep(1.,.35,abs(q.x));gl_FragColor=vec4(mix(vec3(3.2,.55,.05),vec3(16.,9.,3.4),heat*heat)*heat*e*2.4,1.);}`}),41,1.6)
  const slim=new T.InstancedBufferGeometry(),b=new T.CylinderGeometry(.25,1,1,4,1);slim.setAttribute('position',b.attributes.position);slim.setAttribute('normal',b.attributes.normal);slim.setIndex(b.index)
  put(chips,slim,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`attribute vec4 p0,v0,w0;uniform float time;varying vec3 n;varying float r;
   void main(){float u=time-p0.w;r=v0.w;if(u<0.||u>6.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=.9+2.2*(1.-min(1.,w0.w)),e=(1.-exp(-k*u))/k;vec3 c=p0.xyz+w0.xyz*(u-e)+v0.xyz*e-vec3(0.,9.81*(u-e)/k,0.);float down=smoothstep(.22,.05,c.y);c.y=max(c.y,.06);
    vec3 ax=normalize(vec3(sin(r*40.),cos(r*71.),sin(r*113.)));float a=(r*9.+u*(9.+22.*fract(r*7.)))*(1.-down)+r*20.*down,L=.10*w0.w,w=.0065*(.5+w0.w);vec3 p=position*vec3(w,L,w*.5);p=p*cos(a)+cross(ax,p)*sin(a)+ax*dot(ax,p)*(1.-cos(a));n=normal*cos(a)+cross(ax,normal)*sin(a)+ax*dot(ax,normal)*(1.-cos(a));gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);}`,
   fragmentShader:`varying vec3 n;varying float r;uniform vec3 light;void main(){gl_FragColor=vec4(light*mix(vec3(.62,.44,.26),vec3(.30,.24,.18),step(.6,fract(r*13.)))*(.55+.6*abs(normalize(n).y)),1.);}`}),6,6)
 }
 return {...rows,build,update(t,light){U.time.value=t;U.light.value.setRGB(...light.map((v,i)=>v*color[i]*3.6));for(const [x,a,b] of made)x.visible=t>=a&&t<=b}}
}
