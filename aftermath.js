// Nightfall / whiteout: what is left of the last day. A pickup against the struck pole with one lamp still
// alive, a fire kept going in an oil drum, a board that says the station never closed, a shut road.
import * as T from 'three'
import {TRUCK as DATA} from './truck.js'
import {POLE,TRUCK,FIRE,BOARD,BARRIER,ARC} from './aftermath-layout.js'
import {NOISE,storm,WIND} from './winter.js'
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
export function decode([p,n,a,i]){
 const g=new T.BufferGeometry(),P=Float32Array.from(new Int16Array(bytes(p)),v=>v/5000),A=new Uint8Array(bytes(a)),C=new Float32Array(A.length*3)
 A.forEach((v,k)=>C.fill(.18+.82*(v/255)**1.1,k*3,k*3+3))
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(n)),3,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i)),1));return g
}
export function board(w,h,paint,res=768){const c=document.createElement('canvas');c.width=res;c.height=Math.round(res*h/w);const a=c.getContext('2d');a.scale(res/w,res/w);paint(a,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

export function panel(w,h,d,core,face,both){const g=new T.Group();g.add(new T.Mesh(new T.BoxGeometry(w,h,d),core));for(const k of both?[1,-1]:[1]){const f=new T.Mesh(new T.PlaneGeometry(w,h),face);f.position.z=k*(d/2+.0015);if(k<0)f.rotation.y=Math.PI;g.add(f)}return g}

const st=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},hs=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)}
// The arc: one stuttering burst every eight seconds or so. Pure function of time.
export function arcAt(t){const P=8.2,n=Math.floor(t/P),age=t-n*P-(.6+4.2*hs(n)),on=.35+.75*hs(n+.5);return {n,age:age<3.2?age:-1,k:age<0||age>on?0:(.25+.75*hs(Math.floor(t*31)+n))*(hs(Math.floor(t*23)+7)>.28?1:.06)}}
export function aftermath(world){
 const M=(color,roughness,metalness=0,finish='props',o={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true,...o});m.userData.finish=finish;return m}
 const mats={paint:M(0x94641f,.46,.10,'facadeEnamel'),paint2:M(0xbdb294,.48,.08,'facadeEnamel'),dark:M(0x1c1d1d,.78,.1,'rubber'),chrome:M(0x9a9c98,.24,.72),glass:M(0x0d1417,.10,.0,'ceramic'),rubber:M(0x161616,.86,0,'rubber'),
  wood:M(0x6d5236,.8,0,'timber'),red:M(0x8e2417,.5,.1),cloth:M(0x46503f,.9,0,'paper'),plate:M(0xc9bf98,.6,0,'paper'),rust:M(0x3a2b21,.88,.22),drum:M(0x23303a,.62,.25,'facadeEnamel'),tarp:M(0x46503f,.9,0,'paper'),amber:M(0x9a4a0c,.3,0,'ceramic'),tail:M(0x6b0c08,.25,0,'ceramic'),lampL:M(0x7d8584,.12,.2,'ceramic'),
  lampR:new T.MeshBasicMaterial({color:new T.Color(9.5,6.6,3.4)})}
 // Two-tone: the panel under the chrome strip matches the roof, salt-greyed toward the sills.
 {const m=mats.paint;m.userData.finish='pickup';m.onBeforeCompile=s=>{s.vertexShader='varying float tone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntone=position.y;')
   s.fragmentShader='varying float tone;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.40,.31)*vColor.rgb,1.-smoothstep(.722,.732,tone));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.34,.34)*vColor.rgb,.55*(1.-smoothstep(.46,.70,tone)));`)}}
 const truck=new T.Group()
 for(const [k,v] of Object.entries(DATA)){const m=new T.Mesh(decode(v),mats[k]);m.name=k;m.castShadow=m.receiveShadow=true;truck.add(m)}
 truck.position.set(TRUCK.x,TRUCK.y,TRUCK.z);truck.rotation.set(-.055,TRUCK.angle,.030,'YXZ');world.add(truck);truck.updateMatrixWorld(true)

 // Loose geometry shares the station's wear shader; colours are per vertex so it stays a handful of draws.
 const add=(g,m,x,y,z,ry=0,rx=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.castShadow=o.receiveShadow=true;world.add(o);return o}
 const S=(color,roughness,metalness=0,finish='props')=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});m.userData.finish=finish;return m}
 const ply=S(0x8a6f4d,.82,0,'timber'),iron=S(0x2a2421,.72,.35),char=S(0x17110d,.95,0),dark=S(0x111111,.6,0,'rubber')

 // The pole it hit. Two lines still hang on, slack; the third snapped and works in the wind.
 const pole=new T.Group();{const tall=new T.Mesh(new T.CylinderGeometry(.10,.125,7.9,16,8),ply);tall.position.y=3.82;pole.add(tall)
  const arm=new T.Mesh(new T.BoxGeometry(2.45,.12,.13),iron);arm.position.y=7.33;arm.rotation.z=.10;pole.add(arm)
  for(const k of [-1,0,1]){const c=new T.Mesh(new T.CylinderGeometry(.05,.06,.26,12),dark);c.position.set(k,7.48+k*.10,0);pole.add(c)}
  const R=rng(3);for(let i=0;i<15;i++){const a=R()*6.28,h=.35+.5*R(),c=new T.Mesh(new T.ConeGeometry(.012+.016*R(),h,4),ply);c.position.set(Math.cos(a)*.13,.62+.3*R(),Math.sin(a)*.13);c.rotation.set(Math.sin(a)*.42,0,-Math.cos(a)*.42);pole.add(c)}
  // Transformer can. Its bushing arcs to the dead line now and then.
  {const c=new T.Group(),grey=S(0x6d7472,.55,.35,'facadeEnamel');const b=new T.Mesh(new T.CylinderGeometry(.24,.24,.78,28),grey);c.add(b)
   for(const y of [-.36,.36]){const r=new T.Mesh(new T.CylinderGeometry(.262,.262,.05,28),grey);r.position.y=y;c.add(r)}
   for(const x of [-.10,.10])for(let i=0;i<4;i++){const d=new T.Mesh(new T.CylinderGeometry(.046-.006*i,.05-.006*i,.032,12),dark);d.position.set(x,.42+.045*i,0);c.add(d)}
   c.position.set(-.40,5.05,.0);pole.add(c)}
  const up=new T.Vector3(POLE.lean[0],7.6,POLE.lean[1]).normalize();pole.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),up);pole.position.set(POLE.x,0,POLE.z);pole.updateMatrixWorld(true)
  pole.traverse(o=>{o.castShadow=o.receiveShadow=true});world.add(pole)
  const head=k=>pole.localToWorld(new T.Vector3(k,7.6+k*.10,0)),far=k=>new T.Vector3(POLE.x+k,7.6,POLE.z-12)
  const cable=(pts,r,hang,amp)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,r,6),m=S(0x20211f,.5,.2,'cable'+hang);m.userData.noPrepass=true
   m.onBeforeCompile=s=>{s.uniforms.wt=storm.time;s.uniforms.wg=storm.gust;s.vertexShader='uniform float wt,wg;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);{float k=uv.x,e=${hang?'k*k':'sin(3.1416*k)'};
    transformed+=vec3(.86,.12,-.34)*e*${amp.toFixed(3)}*(wg*.8+.55*sin(wt*2.1+k*2.)+.22*sin(wt*5.3+k*7.));}`)}
   const o=new T.Mesh(g,m);o.castShadow=!hang;o.userData.airy=true;world.add(o)}
  const sag=(a,b,d,n=6)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return a.clone().lerp(b,t).add(new T.Vector3(0,-4*d*t*(1-t),0))})
  cable(sag(head(-1),far(-1),2.6),.016,0,.32);cable(sag(head(0),far(0),1.7),.016,0,.26)
  const h=head(1);cable([h,h.clone().add(new T.Vector3(.10,-1.3,.02)),h.clone().add(new T.Vector3(.06,-2.9,.06)),h.clone().add(new T.Vector3(.18,-4.3,.02))],.015,1,.62)
  const f=far(1);cable([f,f.clone().add(new T.Vector3(.1,-2.6,1.5)),f.clone().add(new T.Vector3(.5,-5.6,2.6)),f.clone().add(new T.Vector3(1.1,-7.42,3.9)),f.clone().add(new T.Vector3(2.3,-7.45,5.6))],.015,0,.05)}

 // Fire drum: open top, punched draught holes, glow inside.
 {const pts=[[.27,0],[.285,.02],[.285,.27],[.297,.285],[.285,.30],[.285,.56],[.297,.575],[.285,.59],[.285,.85],[.298,.865],[.285,.875],[.262,.862],[.262,.30],[0,.28]].map(p=>new T.Vector2(...p))
  const d=add(new T.LatheGeometry(pts,44),iron,FIRE.x,.02,FIRE.z);d.material.side=T.DoubleSide
  const hole=new T.MeshBasicMaterial({color:new T.Color(5.2,1.35,.16)});for(let i=0;i<11;i++){const a=i/11*6.283+.2,h=new T.Mesh(new T.CircleGeometry(.021+.006*(i%3),12),hole);h.position.set(FIRE.x+Math.sin(a)*.2875,.17+.05*(i%2),FIRE.z+Math.cos(a)*.2875);h.rotation.y=a;world.add(h)}
  const R=rng(5);for(let i=0;i<7;i++){const a=R()*6.28,l=.42+.3*R();add(new T.CylinderGeometry(.018,.026,l,7),char,FIRE.x+Math.cos(a)*.10,.72+.14*R(),FIRE.z+Math.sin(a)*.10,a,.5*(R()-.2),.55*(R()-.5))}
  for(let i=0;i<9;i++)add(new T.CylinderGeometry(.035+.02*R(),.04+.02*R(),.42,9),ply,FIRE.x+.62+.13*(i%3)+.03*R(),.09+.085*Math.floor(i/3),FIRE.z+.10+.02*R(),0,1.571,0)}
 const flame=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:storm.time,gust:storm.gust},
  vertexShader:`varying vec2 p;uniform float time,gust;void main(){p=uv;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,v=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z)),s=vec3(v.z,0.,-v.x);
   float h=uv.y;vec3 w=vec3(${(WIND.x/9).toFixed(3)},0.,${(WIND.z/9).toFixed(3)});vec3 q=c+s*position.x+vec3(0.,1.,0.)*(position.y+.5)*(1.-.16*gust)+w*h*h*(.30*gust+.08*sin(time*7.+h*4.));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  fragmentShader:NOISE+`varying vec2 p;uniform float time;void main(){float x=(p.x-.5)*2.,y=p.y;float n=wn(vec2(x*2.6,y*2.4-time*3.4))*.6+wn(vec2(x*6.,y*5.-time*6.2))*.4;
   float w=.52*(1.-y*.78)*(.35+.65*smoothstep(.0,.12,y));float b=smoothstep(w,w*.10,abs(x+(n-.5)*.85*y))*smoothstep(1.,.25,y+.95*(n-.42));
   vec3 c=mix(vec3(4.4,.62,.05),vec3(7.5,4.1,1.25),smoothstep(.25,.95,b*(1.15-y)));gl_FragColor=vec4(c*b*b*1.2,1.);}`})
 const f=new T.Mesh(new T.PlaneGeometry(.86,1),flame);f.position.set(FIRE.x,.74,FIRE.z);f.frustumCulled=false;f.userData.airy=true;f.renderOrder=20;world.add(f)

 // The board. Plywood off a crate, barn paint, one careful hand.
 {const g=new T.Group(),t=board(.92,.62,(a,w,h)=>{a.fillStyle='#c9c2ae';a.fillRect(0,0,w,h);const R=rng(9)
   for(let i=0;i<150;i++){a.fillStyle=`rgba(${95+50*R()|0},${78+34*R()|0},${54+24*R()|0},${.05+.22*R()})`;a.fillRect(0,R()*h,w,.0008+.004*R())}
   a.textAlign='center';a.lineJoin=a.lineCap='round'
   const say=(s,y,z,c)=>{a.font=`900 ${z}px "Arial Black","Helvetica Neue",Arial`;a.fillStyle=c;a.fillText(s,w/2,y,w*.88);a.save();a.globalCompositeOperation='destination-over';a.restore()
    for(let i=0;i<9;i++){a.fillRect(w*(.12+.76*R()),y-.01,.004+.005*R(),.02+.07*R())}}
   say('STILL',.275,.25,'#8e1510');say('OPEN',.535,.27,'#8e1510')
   for(let i=0;i<420;i++){a.fillStyle='rgba(120,98,70,.5)';a.fillRect(R()*w,R()*h,.004+.013*R(),.0015+.002*R())}})
  const face=new T.MeshStandardMaterial({map:t,roughness:.85});face.userData.finish='paper'
  const p=panel(.92,.62,.018,ply,face);p.position.set(0,1.02,.045);p.rotation.z=-.045;g.add(p)
  for(const x of [-.30,.30]){const s=new T.Mesh(new T.BoxGeometry(.055,1.24,.045),ply);s.position.set(x,.60,0);g.add(s)}
  g.position.set(BOARD.x,0,BOARD.z);g.rotation.set(-.07,BOARD.yaw,.03,'YXZ');g.traverse(o=>{o.castShadow=o.receiveShadow=true});world.add(g)}

 // County barrier across the pass road.
 {const g=new T.Group(),t=board(3.4,.26,(a,w,h)=>{a.fillStyle='#d9d5c8';a.fillRect(0,0,w,h);a.fillStyle='#b4531a';for(let i=-1;i<12;i++){a.beginPath();a.moveTo(i*.34,h);a.lineTo(i*.34+.17,h);a.lineTo(i*.34+.43,0);a.lineTo(i*.34+.26,0);a.fill()}},1024)
  const face=new T.MeshStandardMaterial({map:t,roughness:.6});face.userData.finish='paper'
  const sign=board(1.25,.75,(a,w,h)=>{a.fillStyle='#c9791c';a.fillRect(0,0,w,h);a.strokeStyle='#161310';a.lineWidth=.022;a.strokeRect(.03,.03,w-.06,h-.06);a.fillStyle='#161310';a.textAlign='center';a.font='bold .25px "Helvetica Neue",Arial';a.fillText('PASS',w/2,.33,w*.8);a.fillText('CLOSED',w/2,.61,w*.84)})
  const sf=new T.MeshStandardMaterial({map:sign,roughness:.55});sf.userData.finish='paper'
  for(const y of [.62,1.0]){const b=panel(3.4,.26,.04,ply,face,true);b.position.set(0,y,0);g.add(b)}
  for(const x of [-1.45,1.45])for(const z of [-1,1]){const l=new T.Mesh(new T.BoxGeometry(.06,1.35,.05),iron);l.position.set(x,.60,z*.20);l.rotation.x=-z*.33;g.add(l)}
  const s=panel(1.25,.75,.02,iron,sf);s.position.set(.2,1.55,.03);s.rotation.z=.05;g.add(s)
  g.position.set(BARRIER.x,.10,BARRIER.z);g.rotation.set(.04,.13,-.035,'YXZ');g.traverse(o=>{o.castShadow=o.receiveShadow=true});world.add(g)}

 // Torn tarpaulin snagged where three canopy decks went. It never settles.
 {const g=new T.PlaneGeometry(1.45,1.9,26,34);g.translate(0,-.95,0);const m=new T.MeshStandardMaterial({color:0x6f9cb8,roughness:.58,side:T.DoubleSide,transparent:false});m.userData.finish='tarp';m.userData.noPrepass=true;m.userData.flap=true
  m.onBeforeCompile=s=>{s.uniforms.wt=storm.time;s.uniforms.wg=storm.gust;s.vertexShader='uniform float wt,wg;varying vec2 tarp;varying float fold;\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>',`tarp=uv;float d_=1.-uv.y,ph=wt*(7.4+1.6*wg);float w1=sin(position.x*3.1+d_*6.3-ph),w2=sin(position.x*7.3-d_*11.+ph*1.7);fold=.5+.32*cos(position.x*3.1+d_*6.3-ph)+.18*cos(position.x*7.3-d_*11.+ph*1.7);
    vec3 objectNormal=normalize(vec3(-.55*cos(position.x*3.1+d_*6.3-ph)*d_,.35,1.));
    #ifdef USE_TANGENT
     vec3 objectTangent=vec3(tangent.xyz);
    #endif`)
   .replace('#include <begin_vertex>',`vec3 transformed=vec3(position);{float a=d_*(1.02+.14*wg+.10*sin(wt*2.3));transformed.y=-sin(1.5708-min(a,1.45))*d_*1.9*.92-.02;transformed.z-=sin(min(a,1.45))*d_*1.75;transformed.z+=(.17*w1+.055*w2)*d_*d_;transformed.y+=(.10*w2+.12*w1)*d_*d_;transformed.x+=(.20*sin(d_*2.6+wt*1.9)-.34*position.x*d_)*d_;}`)
   s.fragmentShader='varying vec2 tarp;varying float fold;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float rag=pow(wn(vec2(tarp.x*8.,2.)),2.)*.52+wn(vec2(tarp.x*41.,7.))*.05;if(tarp.y<rag||(tarp.x<.05*wn(vec2(tarp.y*17.,1.))))discard;
    if(length((tarp-vec2(.63,.36))*vec2(1.,1.6))<.05+.05*wn(tarp*19.))discard;
    // Weave, creases from years of folding, a pale welded hem with its row of eyelets, salt bloom.
    {vec2 g_=abs(fract(tarp*vec2(4.,5.))-.5);float crease=smoothstep(.485,.5,max(g_.x,g_.y)),hem=step(.955,tarp.y)+step(tarp.x,.035);
     diffuseColor.rgb*=(.74+.52*fold)*(.90+.20*wn(tarp*vec2(9.,13.)))*(1.+.30*crease);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.58,.62),.45*min(hem,1.)+.35*smoothstep(.5,.8,wn(tarp*6.+3.)));}`)
   // Thin sheet: the bright sky behind it comes through, folded double where it creases.
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.52,.62,.72)*(.22+.48*fold);')}
  m.userData.noSnow=true
  const o=add(g,m,5.12,3.60,3.36,-1.18);o.castShadow=false;o.userData.airy=true;o.userData.flap=true}
 // Sparks: each one is a closed-form fall, dragged by the shared wind, drawn as the streak of a 1/60 s frame.
 const N=130,sg=new T.InstancedBufferGeometry(),R=rng(41),seeds=new Float32Array(N*4).map(R),SU={age:{value:-1},burst:{value:0},wind:{value:WIND}}
 sg.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));sg.setIndex([0,1,2,0,2,3]);sg.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));sg.instanceCount=N
 const sparks=new T.Mesh(sg,new T.ShaderMaterial({uniforms:SU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 seed;uniform float age,burst;uniform vec3 wind;varying vec3 heat;varying vec2 p;
  vec3 at(float s,vec3 v){float d=1.-exp(-1.5*s);return vec3(${ARC.x.toFixed(2)},${ARC.y.toFixed(2)},${ARC.z.toFixed(2)})+v*d/1.5+wind*.55*(s-d/1.5)+vec3(0.,-6.6,0.)*(s-d/1.5)/1.5*1.4;}
  void main(){vec4 r=fract(seed+burst*vec4(.37,.61,.83,.19));float s=age-r.w*.55,life=.55+1.1*r.z;p=position.xy;
   if(age<0.||s<0.||s>life){gl_Position=vec4(2.,2.,2.,1.);return;}
   float a=r.x*6.2832,u=r.y*1.7-.8;vec3 v=vec3(cos(a)*sqrt(max(0.,1.-u*u)),u+.25,sin(a)*sqrt(max(0.,1.-u*u)))*(1.3+4.6*r.z*r.x);
   vec3 A=at(s,v),B=at(max(0.,s-.018),v);A.y=max(A.y,.18);B.y=max(B.y,.18);
   vec3 va=(viewMatrix*vec4(A,1.)).xyz,vb=(viewMatrix*vec4(B,1.)).xyz,c=mix(vb,va,position.x),d=va-vb;vec3 side=normalize(cross(d+vec3(1e-4),c));
   c+=side*position.y*max(.0042,-c.z*.00075);gl_Position=projectionMatrix*vec4(c,1.);
   float k=1.-s/life;heat=mix(vec3(5.,.7,.06),vec3(30.,19.,9.),k*k)*smoothstep(0.,.25,k);}`,
  fragmentShader:'varying vec3 heat;varying vec2 p;void main(){gl_FragColor=vec4(heat*exp(-2.5*p.y*p.y),1.);}'}))
 sparks.frustumCulled=false;sparks.userData.airy=true;sparks.renderOrder=21;world.add(sparks)
 const core=new T.Mesh(new T.SphereGeometry(.045,10,8),new T.MeshBasicMaterial({color:0}));core.position.set(ARC.x,ARC.y,ARC.z);core.userData.airy=true;world.add(core)
 mats.amber.emissive=new T.Color(1,.34,.02)
 let lamp=null,cell=null,arcLamp=null,arcCell=null
 return {truck,pole,flames:f,
  // Mirror-like parts take the captured surroundings once they exist.
  reflect(env){for(const [k,v] of [['glass',1],['chrome',1],['lampL',.9],['tail',.6],['paint',.42],['paint2',.42]]){mats[k].envMap=env;mats[k].envMapIntensity=v;mats[k].needsUpdate=true}},
  // The baked rig owns the fire's light; this only makes it breathe.
  link(light,air,l2,a2){lamp=light;cell=air;arcLamp=l2;arcCell=a2;lamp.userData.full=lamp.intensity;l2.userData.full=l2.intensity;cell.full=cell.clone();a2.full=a2.clone()},
  update(t,cue){const k=.80+.13*Math.sin(t*9.1+Math.sin(t*3.7)*2.)+.09*Math.sin(t*17.3+1.)+.07*Math.sin(t*5.1);if(lamp)lamp.intensity=lamp.userData.full*k;if(cell){cell.x=cell.full.x*k;cell.y=cell.full.y*k;cell.z=cell.full.z*k}
   mats.amber.emissiveIntensity=7*st(.44,.50,.5+.5*Math.sin(t*7.9))
   const a=cue??arcAt(t);SU.age.value=a.age;SU.burst.value=a.n;arcLamp.intensity=arcLamp.userData.full*a.k;for(const c of 'xyz')arcCell[c]=arcCell.full[c]*a.k;core.material.color.setRGB(34*a.k,42*a.k,60*a.k);core.visible=a.k>.01}}
}
