// Nightfall / film: everything the walk passes. Built before the wear, snow and drift passes, so each piece is
// weathered, capped and buried by the same storm as the station. Metres; the camera walks from (13,26) to the door.
import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {WAGON as BODY} from './wagon.js'
import {decode,board,panel} from './aftermath.js'
import {POLE} from './aftermath-layout.js'
import {storm} from './winter.js'
import {STREET,blink,CUE} from './film-script.js'
const V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2
export const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
export const WAGON={x:10.35,z:20.5,y:-.10,angle:-1.235}
const S=(color,roughness,metalness=0,finish='props',o={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,...o});m.userData.finish=finish;return m}

// ---- a tiny modeller: parts go into bins by material, each bin becomes one mesh
export function kit(mats){
 const bins={};let stack=[new T.Matrix4()]
 const E=new T.Euler(),Q=new T.Quaternion()
 const K={
  put(m,g,x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){
   const M=new T.Matrix4().compose(V(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')).clone(),typeof s==='number'?V(s,s,s):V(...s)).premultiply(stack.at(-1))
   g=g.clone();if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
   if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   g.applyMatrix4(M);(bins[m]??=[]).push(g);return K},
  at(x,y,z,ry,fn,rx=0,rz=0){stack.push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(1,1,1)).premultiply(stack.at(-1)));fn(K);stack.pop();return K},
  box:(m,w,h,d,x,y,z,ry,rx,rz)=>K.put(m,new T.BoxGeometry(w,h,d),x,y,z,ry,rx,rz),
  slab:(m,w,h,d,r,x,y,z,ry,rx,rz)=>K.put(m,new RoundedBoxGeometry(w,h,d,3,r),x,y,z,ry,rx,rz),
  cyl:(m,r,R,h,x,y,z,ry,rx,rz,n=18)=>K.put(m,new T.CylinderGeometry(r,R,h,n),x,y,z,ry,rx,rz),
  bar(m,a,b,r,n=7){const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length(),g=new T.CylinderGeometry(r,r,L,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const c=A.add(B).multiplyScalar(.5);return K.put(m,g,c.x,c.y,c.z)},
  tube:(m,pts,r,n=7,seg)=>K.put(m,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),seg??Math.max(8,pts.length*8),r,n)),
  into(parent){const out={};for(const [k,l] of Object.entries(bins)){const o=new T.Mesh(l.length>1?mergeGeometries(l):l[0],mats[k]);o.castShadow=o.receiveShadow=true;o.name=k;parent.add(o);out[k]=o}return out}}
 return K
}
// Rough stone, chunk ice, packed snow: a subdivided ball pushed about by a few octaves of value noise.
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const n3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-i),v=f(y-j),w=f(z-k),L=(a,b,t)=>a+(b-a)*t,h=(a,b,c)=>hash(i+a,j+b,k+c)
 return L(L(L(h(0,0,0),h(1,0,0),u),L(h(0,1,0),h(1,1,0),u),v),L(L(h(0,0,1),h(1,0,1),u),L(h(0,1,1),h(1,1,1),u),v),w)}
export function lump(seed,detail=4,rough=.55,flat=.72){
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,v=V(0,0,0)
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const x=v.x*1.3+seed*7.1,y=v.y*1.3+seed*3.3,z=v.z*1.3
  // Facets: ridged low octave snaps to planes, fine octaves chip them.
  let r=1+rough*(n3(x,y,z)-.5)*1.5+rough*.5*(Math.abs(n3(x*2.1,y*2.1,z*2.1)-.5)*2-.5)+rough*.22*(n3(x*5,y*5,z*5)-.5)+rough*.10*(n3(x*12,y*12,z*12)-.5)
  v.multiplyScalar(r);v.y*=flat;p.setXYZ(i,v.x,v.y,v.z)}
 // flat facets for stone: icosahedron is already unindexed
 g.computeVertexNormals();return g
}
// A boulder: planes of fracture, worn round at the edges. Convex, so snow lies on its shoulders and nowhere else.
export function rock(seed,detail=11,flat=.74){
 const R=rng(seed*7919+5),F=Array.from({length:17},()=>{const y=R()*2-1,a=R()*TAU,s=Math.sqrt(1-y*y);return [s*Math.cos(a),y,s*Math.sin(a),.66+.40*R()]})
 let g=new T.IcosahedronGeometry(1,detail);g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g,1e-4);const p=g.attributes.position
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let e=0;for(const [a,b,c,d] of F){const k=(a*x+b*y+c*z)/d;if(k>0)e+=k**14}
  const o=seed*5.3,r=Math.min(1.35,e**(-1/14))*(1+.10*(n3(x*2.3+o,y*2.3,z*2.3)-.5)+.055*(n3(x*6+o,y*9,z*6)-.5)+.022*(n3(x*17+o,y*17,z*17)-.5));p.setXYZ(i,x*r,y*r*flat,z*r)}
 g.computeVertexNormals();g=g.toNonIndexed();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g
}
// Bare wood: recursive, tapering, thrown downwind.
function twigs(K,m,R,x,y,z,dir,len,r,depth){
 const a=V(x,y,z);let d=dir.clone(),pts=[[x,y,z]],q=a.clone();const n=3
 for(let i=0;i<n;i++){d.add(V((R()-.5)*.42+.05,(R()-.35)*.22,(R()-.5)*.42)).normalize();q=q.clone().addScaledVector(d,len/n);pts.push(q.toArray())}
 const seg=[];for(let i=0;i<n;i++){const k=1-.24*(i+.5);seg.push([pts[i],pts[i+1],r*(1-.22*i),r*(1-.22*(i+1))])}
 for(const [A,B,ra,rb] of seg){const P=V(...A),D=V(...B).sub(P),L=D.length(),g=new T.CylinderGeometry(rb,ra,L*1.04,depth>2?6:depth>0?5:3,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()));const c=P.addScaledVector(D,L/2);K.put(m,g,c.x,c.y,c.z)}
 if(depth<=0)return
 const kids=depth>2?4:3
 for(let i=0;i<kids;i++){const t=.35+.65*(i+R()*.6)/kids,u=Math.min(n-1,Math.floor(t*n)),o=V(...pts[u]).lerp(V(...pts[u+1]),t*n-u),e=d.clone().add(V((R()-.5)*1.7,(R()-.30)*.9,(R()-.5)*1.7)).normalize();twigs(K,m,R,o.x,o.y,o.z,e,len*(.50+.28*R()),r*.56,depth-1)}
}

export function dress(world){
 const mats={rust:S(0x4a3327,.86,.25),iron:S(0x2b2a29,.66,.45),galv:S(0x868a88,.42,.62,'trimMetal'),wood:S(0x6f5b44,.86,0,'timber'),slat:S(0x7b3a26,.84,0,'timber'),rubber:S(0x141414,.88,0,'rubber'),
  stone:S(0x6b6e72,.95,0),bark:S(0x2c211a,.95,0),conc:S(0x77756f,.93,0),red:S(0x8d2318,.52,.12,'facadeEnamel'),petrol:S(0x1f4650,.5,.15,'facadeEnamel'),cream:S(0xb8b196,.55,.1,'facadeEnamel'),sack:S(0x6d6350,.97,0),
  white:S(0xc9ccca,.6,0),orange:S(0xc4501a,.6,0),amberG:S(0x9a4a0c,.3,0,'ceramic'),olive:S(0x434a34,.7,.1),clod:S(0xdde6ee,.8,0),ice:S(0x9fc0cc,.18,0,'ceramic'),black:S(0x101112,.6,.1,'rubber'),blanket:S(0x6a2f24,.95,0,'paper'),
  bulbOn:new T.MeshBasicMaterial({color:new T.Color(9.5,5.2,1.7)}),bulbOff:S(0x3a3027,.25,0,'ceramic'),lampHead:new T.MeshBasicMaterial({color:new T.Color(16,14,10.5)}),beacon:new T.MeshBasicMaterial({color:new T.Color(14,.5,.3)}),booth:new T.MeshBasicMaterial({color:new T.Color(1.5,2.0,2.05)})}
 mats.clod.userData.noSnow=true
 const K=kit(mats),R=rng(2026),live=[],group=(x,y,z,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);return g}
 const parts={}

 // ---- the car we left. Four-way flashers, nothing else.
 const wagon=group(WAGON.x,WAGON.y,WAGON.z);wagon.rotation.set(-.045,WAGON.angle,.035,'YXZ')
 const M=(c,r,m=0,f='props',o={})=>{const x=S(c,r,m,f,{vertexColors:true,...o});return x}
 const wm={paint:M(0x274b52,.42,.12,'facadeEnamel'),paint2:M(0xb4b3a4,.46,.08,'facadeEnamel'),dark:M(0x1b1c1c,.78,.1,'rubber'),chrome:M(0x8d9294,.42,.30),glass:M(0x0b1114,.10,0,'ceramic'),rubber:M(0x151515,.86,0,'rubber'),wood:M(0x6d5236,.8,0,'timber'),red:M(0x8e2417,.5,.1),cloth:M(0x6b5a3c,.9,0,'paper'),plate:M(0xc9bf98,.6,0,'paper'),rust:M(0x3a2b21,.88,.22),amber:M(0x9a4a0c,.3,0,'ceramic'),tail:M(0x6b0c08,.25,0,'ceramic'),lampL:M(0x7d8584,.12,.2,'ceramic')}
 for(const [k,v] of Object.entries(BODY)){const o=new T.Mesh(decode(v),wm[k]);o.castShadow=o.receiveShadow=true;wagon.add(o)}
 wm.amber.emissive=new T.Color(1,.36,.03)

 // ---- the road: posts, plough stakes, the sign that says how far it is to anything else
 for(let i=0;i<9;i++){const z=28-i*3.6,l=(R()-.5)*.34;for(const [x,k] of [[17.9,1],[i<4?14.9+.25*i:99,0]]){if(x>90)continue
  K.at(x+(R()-.5)*.2,0,z+(k?0:1.7),R()*.5,K=>{K.slab('white',.105,1.45,.045,.02,0,.72,0);K.box('black',.108,.20,.048,0,1.20,0);K.box('amberG',.05,.12,.052,0,1.20,0)},l*.8,l)}}
 for(let i=0;i<5;i++)K.at(13.9+(R()-.5)*.3+(i>2?1.4:0),0,26-i*4.4,0,K=>{K.cyl('wood',.012,.018,2.7,0,1.35,0);K.cyl('orange',.0135,.0135,.42,0,2.45,0)},.05+.1*R(),-.10-.12*R())
 // Road sign: two posts, one bent. Its face works loose in the wind.
 {const g=group(14.75,0,18.7,.20),k=kit(mats);for(const x of [-.72,.72]){k.box('galv',.055,2.95,.035,x,1.40,-.05);k.box('galv',.018,2.95,.07,x,1.40,-.05)}k.into(g)
  const t=board(2.0,1.16,(a,w,h)=>{a.fillStyle='#d8d6c8';a.fillRect(0,0,w,h);a.fillStyle='#17414b';a.beginPath();a.roundRect(.03,.03,w-.06,h-.06,.07);a.fill();a.fillStyle='#e8e5d6';a.textAlign='left';a.font='bold .19px "Helvetica Neue",Arial'
   const row=(s,n,y)=>{a.textAlign='left';a.fillText(s,.16,y,1.35);a.textAlign='right';a.fillText(n,w-.16,y)};row('Nightfall','0',.36);row('Elk Pass','31',.64);row('Last services','71',.92)
   const Q=rng(5);a.globalAlpha=.8;for(let i=0;i<260;i++){a.fillStyle=Q()<.3?'#6b3a20':'#0f2a30';const s=.003+.012*Q()*Q();a.fillRect(Q()*w,Q()*h,s,s*1.4)}
   a.globalAlpha=1;for(const [x,y] of [[.55,.22],[1.32,.83],[1.5,.46]]){a.fillStyle='#5a3420';a.beginPath();a.arc(x,y,.030,0,7);a.fill();a.fillStyle='#0a0a0a';a.beginPath();a.arc(x,y,.014,0,7);a.fill()}},1024)
  const f=new T.MeshStandardMaterial({map:t,roughness:.5});f.userData.finish='paper';const p=panel(2.0,1.16,.012,mats.galv,f);p.position.set(0,2.28,0);p.traverse(o=>{o.castShadow=o.receiveShadow=true});g.add(p);parts.sign=[g,p]}

 // ---- snow fence, wind-broken, on the left of the walk
 {const run=[[8.9,20.4],[7.9,17.9],[6.4,15.5],[4.6,13.7]]
  for(let s=0;s<run.length-1;s++){const [ax,az]=run[s],[bx,bz]=run[s+1],L=Math.hypot(bx-ax,bz-az),ry=-Math.atan2(bz-az,bx-ax),lean=[.12,.42,.20][s]
   K.at(ax,.12,az,ry,K=>{K.box('rust',.045,1.75,.045,0,.70,.03);for(const y of [.28,.72,1.14]){K.bar('iron',[0,y,.012],[L,y+.02*Math.sin(s),.012],.0035,4);K.bar('iron',[0,y+.012,-.012],[L,y+.012,-.012],.0035,4)}
    for(let i=0;i*.092<L;i++){if(R()<.10)continue;const h=1.16+.10*R(),d=R()<.07?.5*(R()-.5):.05*(R()-.5);K.box('slat',.036,h*(R()<.08?.55:1),.009,i*.092,.12+h/2,0,0,0,d)}},lean)}}
 // Pine brought down across the edge of the lot: broken butt toward us, crown toward the pumps.
 {const Q=rng(77);K.at(8.55,.42,14.9,2.42,K=>{const T0=[];for(let i=0;i<=14;i++)T0.push([i*.56,.10*Math.sin(i*.5)+.012*i,.10*Math.sin(i*.9)])
   for(let i=0;i<14;i++){const A=V(...T0[i]),B=V(...T0[i+1]),D=B.clone().sub(A),L=D.length(),g=new T.CylinderGeometry(.165-.0105*(i+1),.165-.0105*i,L*1.02,14,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()));const c=A.add(B).multiplyScalar(.5);K.put('bark',g,c.x,c.y,c.z)}
   for(let i=0;i<16;i++){const a=Q()*TAU,h=.25+.35*Q();K.put('wood',new T.ConeGeometry(.012+.018*Q(),h,4),-.08-h*.3,Math.cos(a)*.11,Math.sin(a)*.11,0,0,1.571+.3*(Q()-.5))}
   for(let i=0;i<36;i++){const t=1.4+6.2*Math.pow(Q(),.8),a=(Q()-.5)*3.0,l=(1.25-.10*t)*(.6+.7*Q());twigs(K,'bark',Q,t,.10,0,V(.55,Math.cos(a),Math.sin(a)*1.1).normalize(),l,.022-.0015*t,2)}},0,.02)}
 // Winter scrub.
 for(const [x,z,s,d] of [[13.1,21.6,.62,3],[14.3,24.9,.75,3],[9.6,16.0,.70,3],[7.0,18.9,.9,3],[10.35,11.2,.62,3],[11.9,17.6,.42,2],[15.9,15.9,.8,3],[8.6,-3.3,.7,3],[10.2,-.4,.62,3],[6.6,-6.8,.8,3],[11.0,-4.6,.9,3],[12.7,1.2,.7,3],[3.1,13.9,.6,2]]){
  const Q=rng((x*97+z*31)|0);for(let i=0;i<5;i++)twigs(K,'bark',Q,x+(Q()-.5)*.2,.10,z+(Q()-.5)*.2,V((Q()-.4)*1.0,1,(Q()-.6)*1.0).normalize(),s*(.7+.5*Q()),.011+.004*Q(),d)}
 // Rock and ploughed-up chunk ice along every edge the plough cut.
 {const G=[1,2,3,4,5].map(i=>rock(i)),C=[6,7,8].map(i=>lump(i,2,.75,.8)),Q=rng(303)
  for(const [x,z,s] of [[12.35,18.4,.46],[11.75,18.9,.27],[9.35,13.1,.62],[10.0,12.35,.40],[8.75,12.5,.30],[7.0,20.2,.75],[5.2,17.7,.55],[15.6,21.4,.55],[16.4,20.6,.34],[13.2,12.3,.36],[9.9,-3.1,.55],[10.7,-2.4,.36],[8.0,-7.2,.7],[12.6,-1.6,.62],[13.6,-2.4,.4],[2.2,18.6,.7],[17.0,11.8,.6],[16.2,6.2,.55],[11.6,2.8,.34]])K.put('stone',G[(Q()*5)|0],x,.10+s*.25,z,Q()*6,(Q()-.5)*.5,(Q()-.5)*.5,[s*(1+.4*Q()),s*(.8+.5*Q()),s])
  for(let i=0;i<210;i++){const u=Q(),along=u<.42,x=along?13.2-6.6*(u/.42)+(Q()-.5)*4.5:2+Q()*8.5,z=along?25-17*(u/.42)+(Q()-.5)*3.5:-2.6+Q()*9.5,s=.035+.13*Math.pow(Q(),2.6);if(Math.hypot(x-6.35,z-1.95)<.7)continue
   K.put(Q()<.16?'ice':'clod',C[(Q()*3)|0],x,.09+s*.35,z,Q()*6,Q()*2,Q()*2,s)}}
 // Concrete barriers dragged across half the road. Somebody sprayed the way.
 {const sh=new T.Shape([[-.30,0],[.30,0],[.30,.08],[.13,.33],[.085,.82],[-.085,.82],[-.13,.33],[-.30,.08]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(sh,{depth:2.6,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});g.translate(0,0,-1.3)
  K.put('conc',g,12.75,.02,15.3,1.32,0,0);K.put('conc',g,14.9,.05,13.5,1.75,0,.10);for(const x of [-.7,.7])K.at(12.75,.02,15.3,1.32,K=>K.tube('iron',[[0,.80,x-.12],[0,.92,x-.10],[0,.92,x+.10],[0,.80,x+.12]],.012,6))
  const t=board(2.3,.62,(a,w,h)=>{a.clearRect(0,0,w,h);a.strokeStyle='#c22a16';a.lineCap='round';a.lineJoin='round';a.lineWidth=.062;a.beginPath();a.moveTo(1.36,.30);a.lineTo(.30,.32);a.moveTo(.52,.13);a.lineTo(.28,.32);a.lineTo(.54,.50);a.stroke();a.font='900 .30px "Arial Black",Arial';a.fillStyle='#c22a16';a.fillText('HEAT',1.44,.42,.8)
   const Q=rng(8);for(let i=0;i<18;i++){const x=.3+1.8*Q();a.globalAlpha=.7;a.fillRect(x,.40,.008,.05+.16*Q())}a.globalAlpha=1;a.globalCompositeOperation='destination-out';for(let i=0;i<500;i++){a.fillStyle=`rgba(0,0,0,${.5*Q()})`;a.fillRect(Q()*w,Q()*h,.004+.02*Q(),.004+.012*Q())}},1024)
  const f=new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.9});f.userData.decal=true;const p=new T.Mesh(new T.PlaneGeometry(2.3,.44),f);const e=new T.Group();e.position.set(12.75,.02,15.3);e.rotation.y=1.32;p.position.set(.113,.575,0);p.rotation.set(-.092,Math.PI/2,0,'YXZ');e.add(p);const b=p.clone();b.position.x=-.113;b.rotation.set(-.092,-Math.PI/2,0,'YXZ');e.add(b);world.add(e)}

 // ---- the next pole down the line, with the only street lamp for thirty miles
 const P2=V(8.75,0,17.5)
 {K.at(P2.x,0,P2.z,0,K=>{K.cyl('wood',.105,.145,8.6,0,4.1,0,0,0,0,16);K.box('wood',2.3,.12,.10,0,7.75,.10,.5);K.box('wood',1.6,.10,.10,0,7.1,.10,.5)
   for(const k of [-1,-.45,.45,1])K.at(0,0,0,.5,K=>{K.cyl('iron',.012,.012,.2,k,7.9,.10);K.cyl('galv',.045,.055,.10,k,8.0,.10);K.cyl('galv',.035,.045,.05,k,8.08,.10)})
   for(let i=0;i<9;i++)K.bar('iron',[(i%2?.11:-.11),1.9+i*.42,0],[(i%2?.27:-.27),1.9+i*.42,.0],.011,6)
   K.slab('galv',.26,.42,.16,.02,0,1.55,.19);K.cyl('galv',.018,.018,5.2,.05,3.9,.15);K.slab('cream',.30,.20,.02,.01,0,2.35,.145)},-.02,.025)
  const a=P2.toArray(),L=STREET;K.tube('galv',[[a[0]+.1,5.75,a[2]],[a[0]+.7,6.18,a[2]-.15],[L[0]-.35,6.24,L[2]+.10],[L[0]-.12,6.20,L[2]+.02]],.028,8);K.bar('galv',[a[0]+.1,5.2,a[2]],[a[0]+.75,6.10,a[2]-.15],.012)
  K.cyl('galv',.045,.17,.17,L[0],6.18,L[2]);K.cyl('galv',.17,.215,.05,L[0],6.08,L[2]);const b=new T.Mesh(new T.SphereGeometry(.105,18,12),mats.lampHead);b.position.set(L[0],6.03,L[2]);b.scale.y=.75;b.userData.airy=true;world.add(b)}
 // Lines: from behind us, through this pole, to the one the pickup broke. They gallop.
 const wire=(pts,r,amp,mat=0x1b1a19)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,r,6),m=S(mat,.5,.2,'wire'+amp.toFixed(2));m.userData.noPrepass=true;m.userData.noSnow=true
  m.onBeforeCompile=s=>{s.uniforms.wt=storm.time;s.uniforms.wg=storm.gust;s.vertexShader='uniform float wt,wg;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);transformed+=${SWAY(amp)};`)}
  const o=new T.Mesh(g,m);o.userData.airy=true;o.castShadow=false;world.add(o);return o}
 const SWAY=a=>`vec3(.86,.30,-.34)*sin(3.1416*uv.x)*${a.toFixed(3)}*(wg*.7+.60*sin(wt*2.7+uv.x*3.)+.30*sin(wt*6.1+uv.x*8.))`
 const sway=(a,k,t,g)=>V(.86,.30,-.34).multiplyScalar(Math.sin(Math.PI*k)*a*(g*.7+.60*Math.sin(t*2.7+k*3)+.30*Math.sin(t*6.1+k*8)))
 const sag=(a,b,d,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return a.clone().lerp(b,t).add(V(0,-4*d*t*(1-t),0))})
 const head=k=>V(POLE.x+POLE.lean[0]*.985+k,7.42+k*.1,POLE.z+POLE.lean[1]*.985)
 for(const k of [-1,-.45,.45,1]){const o=V(P2.x+k*.88+.05,8.1,P2.z-k*.48+.1);wire(sag(o,head(k<0?k*.9:k*.9),.75+.35*Math.abs(k)),.013,.34);wire(sag(o,V(15.2+k,8.2,31),1.1),.013,.30)}
 // Festoon lamps: the canopy to the pole, the canopy to the sign, and along the front.
 const bulbs=[],on=new T.SphereGeometry(.042,12,9),strand=(a,b,d,n,amp,seed,id)=>{const o=wire(sag(a,b,d),.0075,amp),Q=rng(seed),c=new T.CatmullRomCurve3(sag(a,b,d)),list=[]
  for(let i=1;i<n;i++){const k=i/n,g=new T.Group(),dead=Q()<.22,s=new T.Mesh(new T.CylinderGeometry(.018,.021,.055,9),mats.black),q=new T.Mesh(on,dead?mats.bulbOff:mats.bulbOn);s.position.y=-.03;q.position.y=-.092;q.scale.y=1.18;g.add(s,q);g.userData.airy=q.userData.airy=true;world.add(g);const u=c.getUtoTmapping(k);list.push({g,k,p:c.getPoint(k),amp,id,ph:Q()*9});bulbs.push(list.at(-1))}
  return {o,list}}
 parts.strands=[strand(V(7.22,3.62,3.52),V(10.02,4.55,5.58),.42,12,.34,1,'pole'),strand(V(7.22,3.60,3.30),V(9.12,4.28,-1.42),.55,17,.36,2,'gas'),strand(V(-7.1,3.56,3.44),V(-1.2,3.56,3.44),.34,16,.20,3,'front'),strand(V(-1.2,3.56,3.44),V(7.1,3.56,3.44),.40,22,.22,4,'front')]

 // ---- the yard by the door: what it takes to sit a winter out
 const bag=new T.SphereGeometry(1,16,10);{const p=bag.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=v=>Math.sign(v)*Math.pow(Math.abs(v),.62);p.setXYZ(i,q(x)*.30,q(y)*.078*(1-.25*x*x),q(z)*.165)}bag.computeVertexNormals()}
 {const Q=rng(12);for(let r=0;r<5;r++)for(let i=0;i<5-(r>2?1:0);i++)K.put('sack',bag,4.98+i*.55+(r%2)*.26,.10+r*.142,-3.42+.05*(Q()-.5),(Q()-.5)*.16,(Q()-.5)*.06,(Q()-.5)*.07,[1,1+.1*Q(),1])
  for(let r=0;r<4;r++)for(let i=0;i<3;i++)K.put('sack',bag,7.32+.05*(Q()-.5),.10+r*.142,-3.05+i*.53+(r%2)*.24,1.571+(Q()-.5)*.16,0,(Q()-.5)*.07)}
 const drum=(K,m,x,y,z,ry=0,rx=0,rz=0)=>K.at(x,y,z,ry,K=>{K.cyl(m,.285,.285,.86,0,.43,0,0,0,0,36);for(const h of [.02,.29,.575,.85])K.put(m,new T.TorusGeometry(.288,.012,7,40),0,h,0,0,1.571);K.cyl('iron',.262,.262,.01,0,.865,0,0,0,0,30);K.cyl('galv',.03,.03,.03,.15,.88,.08)},rx,rz)
 const pack=(name,x,y,z,fn)=>{const g=group(x,y,z),k=kit(mats);fn(k);k.into(g);parts[name]=g;return g}
 drum(K,'petrol',6.75,.06,-1.05,1);drum(K,'rust',7.32,.05,-.55,2.2);pack('drumA',7.9,.36,.55,k=>drum(k,'red',-.43,0,0,0,0,-1.571));pack('drumB',5.45,.05,-1.9,k=>drum(k,'petrol',0,0,0))
 const tyre=new T.TorusGeometry(.255,.098,14,44),stackT=(K,x,z,n,Q)=>{for(let i=0;i<n;i++)K.put('rubber',tyre,x+.05*(Q()-.5),.14+i*.175,z+.05*(Q()-.5),Q()*6,1.571+.03*(Q()-.5),0,[1,1,.92])}
 {const Q=rng(21);stackT(K,8.15,1.75,4,Q);stackT(K,8.72,1.35,2,Q);K.put('rubber',tyre,8.45,.38,2.35,.7,.30,0);pack('tyre',7.65,.36,2.95,k=>k.put('rubber',tyre,0,0,0,.5,.12,0))}
 // Folding chair, blanket, thermos, by the fire. One person.
 pack('chair',7.18,.10,2.62,k=>k.at(0,0,0,-2.25,k=>{for(const x of [-.21,.21]){k.bar('galv',[x,0,.22],[x,.86,-.20],.011);k.bar('galv',[x,0,-.24],[x,.47,.20],.011)}k.slab('red',.42,.022,.38,.01,0,.45,.02);k.slab('red',.42,.20,.02,.01,0,.76,-.165,0,-.42);k.slab('blanket',.36,.05,.46,.022,.03,.485,.04,.1);k.slab('blanket',.35,.26,.04,.018,.03,.36,.27,.1,.12)}))
 K.at(6.98,.10,1.72,0,K=>{K.cyl('petrol',.045,.045,.25,0,.13,0);K.cyl('galv',.040,.044,.07,0,.285,0)})
 const can=(K,m,x,y,z,ry,rz=0)=>K.at(x,y,z,ry,K=>{K.slab(m,.34,.44,.165,.035,0,.22,0);for(const o of [-.05,0,.05])K.box(m,.18,.018,.016,0,.475,o);for(const s of [-1,1])K.box(m,.02,.05,.13,s*.09,.455,0);K.cyl('iron',.028,.028,.05,.13,.46,0,0,0,-.5);for(const s of [-1,1]){K.box(m,.40,.012,.01,0,.22,s*.084,0,0,.9);K.box(m,.40,.012,.01,0,.22,s*.084,0,0,-.9)}},0,rz)
 can(K,'red',5.62,.05,1.18,.5);can(K,'olive',5.28,.05,.98,.9);can(K,'olive',5.75,.12,.62,2.0,1.50)
 // Pallets and split wood against the wall, shovel stood in the drift.
 K.at(5.9,.03,-2.55,.12,K=>{for(let r=0;r<3;r++){for(let i=0;i<7;i++)K.box('wood',.092,.018,1.0,-.45+i*.15,.135+r*.145,0);for(const x of [-.46,0,.46])K.box('wood',.09,.09,1.0,x,.08+r*.145,0);for(let i=0;i<3;i++)K.box('wood',1.0,.018,.09,0,.028+r*.145,-.45+i*.45)}})
 {const Q=rng(33);for(let r=0;r<4;r++)for(let i=0;i<6-r;i++)K.cyl(Q()<.5?'wood':'bark',.055+.02*Q(),.06+.02*Q(),.46,5.55+i*.135+r*.067,.56+r*.115,-2.35+.03*Q(),0,1.571,0,9)}
 K.at(4.95,.0,-2.15,.6,K=>{K.cyl('wood',.016,.018,1.15,0,.92,0);K.bar('wood',[-.07,1.5,0],[.07,1.5,0],.014);K.slab('red',.27,.36,.02,.01,0,.24,.0,0,-.06)},.10,-.13)
 // Gas bottles in a cage; condenser unit; the stack of dead batteries.
 K.at(5.62,.05,-4.65,0,K=>{for(const [x,z] of [[-.32,-.2],[0,-.2],[.32,-.2],[-.16,.12],[.18,.12]]){K.cyl('cream',.135,.135,1.02,x,.56,z,0,0,0,24);K.put('cream',new T.SphereGeometry(.135,20,10,0,TAU,0,1.571),x,1.07,z,0,0,0,[1,.6,1]);K.cyl('galv',.06,.06,.11,x,1.19,z);K.cyl('red',.03,.03,.04,x,1.27,z)}
  for(const x of [-.55,.55])for(const z of [-.42,.38])K.bar('galv',[x,0,z],[x,1.55,z],.018);for(let i=0;i<=10;i++){const u=-.55+i*.11;K.bar('galv',[u,.05,.38],[u,1.55,.38],.0032,4);K.bar('galv',[.55,.05,-.42+i*.08],[.55,1.55,-.42+i*.08],.0032,4)}for(let i=0;i<=13;i++){const y=.06+i*.115;K.bar('galv',[-.55,y,.38],[.55,y,.38],.0032,4);K.bar('galv',[.55,y,.38],[.55,y,-.42],.0032,4)}K.box('galv',1.14,.02,.84,0,1.56,-.02)})
 // Phone booth, still lit, off the corner.
 pack('booth',8.05,.02,-4.35,k=>k.at(0,0,0,-.42,k=>{for(const x of [-.43,.43])for(const z of [-.43,.43])k.box('petrol',.06,2.12,.06,x,1.06,z);k.slab('petrol',.98,.24,.98,.03,0,2.22,0);k.box('petrol',.92,.08,.92,0,.04,0)
  for(const [x,z,r] of [[0,-.43,0],[-.43,0,1.571],[.43,0,1.571]])k.at(x,0,z,r,k=>{for(const y of [.12,.70,1.28,1.86,2.06])k.box('petrol',.82,.035,.035,0,y,0);k.box('petrol',.03,1.9,.03,0,1.1,0)})
  k.box('booth',.70,.12,.012,0,2.22,.50);k.box('booth',.62,.02,.62,0,2.085,0);k.slab('black',.24,.34,.12,.02,0,1.36,-.34);k.tube('black',[[-.17,1.44,-.28],[-.2,1.1,-.2],[-.1,.9,-.15],[.05,.95,-.12]],.009,6)}))
 {const g=parts.booth,m=new T.MeshStandardMaterial({color:0x9db7bd,roughness:.35,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});m.userData.glass=true;m.userData.noSnow=true;m.emissive=new T.Color(.16,.23,.24);for(const [x,z,r] of [[0,-.43,0],[-.43,0,1.571],[.43,0,1.571]]){const p=new T.Mesh(new T.PlaneGeometry(.80,1.92),m);const e=new T.Group();e.rotation.y=-.42;p.position.set(x,1.1,z);p.rotation.y=r;e.add(p);g.add(e)}}
 // Fuel tank on legs behind it, and the mast that used to be the radio.
 K.at(10.9,.0,-8.4,.25,K=>{const L=3.4;K.cyl('cream',.78,.78,L,0,2.75,0,0,1.571,0,40);for(const s of [-1,1])K.put('cream',new T.SphereGeometry(.78,32,14,0,TAU,0,1.571),0,2.75,s*L/2,0,s*1.571,0,[1,.28,1]);for(const z of [-1.2,0,1.2])K.put('rust',new T.TorusGeometry(.79,.016,6,44),0,2.75,z)
  for(const z of [-1.2,1.2]){for(const s of [-1,1])K.bar('rust',[s*.95,0,z],[s*.55,2.25,z],.045,8);K.bar('rust',[-.95,.5,z],[.55,2.1,z],.02);K.bar('rust',[.95,.5,z],[-.55,2.1,z],.02);K.box('rust',1.3,.09,.12,0,2.10,z)}
  for(const s of [-1,1])K.bar('rust',[s*.85,.6,-1.2],[s*.85,.6,1.2],.022);for(const x of [.86,1.18])K.bar('galv',[x,.0,.5],[x*.94,3.6,.5],.016);for(let i=0;i<12;i++)K.bar('galv',[.86,.25+i*.29,.5],[1.17,.25+i*.29,.5],.011,5);K.tube('iron',[[0,1.97,.6],[0,1.4,.7],[-.2,.9,.8],[-.2,.2,.9]],.03,8)})
 {const g=group(.6,3.9,-12.4),k=kit(mats),H=15.5,w=y=>.62-.40*y/H;for(let i=0;i<3;i++){const a=i/3*TAU+.4,p=y=>[Math.cos(a)*w(y),y,Math.sin(a)*w(y)],b=(i+1)/3*TAU+.4,q=y=>[Math.cos(b)*w(y),y,Math.sin(b)*w(y)];k.bar('galv',p(-3.9),p(H),.030,6);for(let j=0;j<21;j++){const y=j*.74;k.bar('galv',p(y),q(y+.74),.0125,5);k.bar('galv',p(y+.74),q(y+.74),.0125,5)}}
  for(const [y,a,r] of [[8.2,.9,.62],[10.9,2.6,.46],[12.6,.2,.38]])k.at(Math.cos(a)*.5,y,Math.sin(a)*.5,-a+1.571,k=>{k.put('white',new T.SphereGeometry(r*1.5,26,8,0,TAU,0,.72),0,0,-r*.95,0,1.571);k.bar('iron',[0,0,r*.2],[0,0,r*.95],.012);k.cyl('iron',.035,.035,.1,0,0,r*.98,0,1.571)})
  for(let i=0;i<6;i++)k.bar('galv',[0,H-3.2+i*.42,0],[.55*(i%2?1:-1),H-3.2+i*.42,.12],.012,5);k.cyl('galv',.012,.02,2.2,0,H+1.0,0);k.into(g);const b=new T.Mesh(new T.SphereGeometry(.15,14,10),mats.beacon);b.position.y=H+.25;b.userData.airy=true;g.add(b);parts.mast=g;parts.beacon=b
  for(const a of [.3,2.4,4.5])wire([V(.6,16,-12.4),V(.6+Math.cos(a)*4,8.3,-12.4+Math.sin(a)*4),V(.6+Math.cos(a)*8,.2,-12.4+Math.sin(a)*8)],.008,.10)}
 // Wind sock on the roof corner.
 {const g=new T.CylinderGeometry(.075,.17,1.35,18,14,true);g.rotateZ(1.571);g.translate(.675,0,0);const m=S(0xffffff,.85,0,'sock',{side:T.DoubleSide});m.userData.noSnow=true;m.onBeforeCompile=s=>{s.uniforms.wt=storm.time;s.vertexShader='uniform float wt;varying float sx;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);sx=position.x;{float k=position.x/1.35;transformed.y+=k*k*(.10*sin(wt*7.1-k*4.)+.05*sin(wt*13.-k*7.))-.10*k*k;transformed.z+=k*k*.13*sin(wt*5.3-k*3.);}');s.fragmentShader='varying float sx;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mod(floor(sx/.27),2.)<.5?vec3(.62,.13,.02):vec3(.70,.70,.66);')}
  const o=new T.Mesh(g,m);o.position.set(4.3,6.3,-4.6);o.rotation.y=.36;o.userData.airy=true;world.add(o);parts.sock=o;K.cyl('galv',.022,.028,2.5,4.3,5.15,-4.6);K.put('galv',new T.TorusGeometry(.17,.010,6,24),4.3,6.3,-4.6,.36+1.571)}
 K.into(world)
 world.traverse(o=>{if(o.isMesh&&o.parent&&Object.values(parts).includes(o.parent))o.castShadow=true})

 const wagonBox=(X,Z)=>X>8.9&&X<13.2&&Z>19.6&&Z<26.4
 return {parts,wagon,mats,bulbs,
  caps:[{x:3.2,z:13.9,w:15.6,d:14.4,top:9,bottom:0,res:.02,min:.30,max:8.6,sheet:wagonBox,accept:()=>true,depth:(X,Y,Z)=>wagonBox(X,Z)?.17:Y>5?.06:.11}],
  ice:[[[13.9,1.68,18.9],[15.6,1.68,18.5],{seed:71,per:15,max:.26,r:.010}],[[P2.x+.4,6.02,17.4],[STREET[0]-.2,6.12,16.95],{seed:73,per:16,max:.30,r:.010}],[[7.6,2.08,-3.8],[8.5,2.08,-4.2],{seed:75,per:14,max:.32,r:.012}],[[10.4,1.95,-10],[11.5,1.95,-6.8],{seed:77,per:10,max:.7,r:.018}],[[9.0,1.48,19.6],[7.95,1.48,17.4],{seed:79,per:12,max:.16,r:.007}]],
  update(t){const g=storm.gust.value,p=storm.power.value
   wm.amber.emissiveIntensity=9*blink(t)
   const [sg,sp]=parts.sign;sg.rotation.z=.028*Math.sin(t*9.7)*g+.02*Math.sin(t*23.);sg.rotation.x=-.05*g+.022*Math.sin(t*13.1);sp.rotation.y=.055*g*Math.sin(t*17.3)+.02*Math.sin(t*41.)
   for(const b of bulbs){const s=sway(b.amp,b.k,t,g);b.g.position.copy(b.p).add(s);b.g.rotation.set(.35*Math.sin(t*6.3+b.ph),0,.5*g*.6+.45*Math.sin(t*5.1+b.ph*2))}
   mats.bulbOn.color.setRGB(9.5*p,5.2*p,1.7*p);const s=t<CUE.blast?.92+.08*Math.sin(t*47):0;mats.lampHead.color.setRGB(16*s,14*s,10.5*s);mats.booth.color.setRGB(1.5*p,2*p,2.05*p)
   mats.beacon.color.setRGB(...((t*.8)%1<.45&&t<27.4?[16,.6,.35]:[.3,.02,.01]))
  }}
}
