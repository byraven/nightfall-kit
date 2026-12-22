// Nightfall / film: the station comes apart. Regions of the finished, snowed-on set are cut out of its merged
// meshes and become rigid bodies; each flight is integrated once through the film's own wind, then replayed from t.
import * as T from 'three'
import {funnel,weather,CUE} from './film-script.js'
import {tumble} from './rigid.js'
import {fly,halves,LOOSE,SHEETS} from './flights.js'
import {rng,kit,lump} from './dressing.js'
import {TRUCK} from './aftermath-layout.js'
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)}

// ---- cutting: everything inside a box leaves its mesh, triangles on the border are clipped
function clip(poly,axis,at,sign){ // keep sign*(p[axis]-at)<=0, return [kept,rest]
 const a=[],b=[],n=poly.length,d=poly.map(v=>sign*(v.p[axis]-at))
 for(let i=0;i<n;i++){const j=(i+1)%n,P=poly[i],Q=poly[j];if(d[i]<=0)a.push(P);if(d[i]>=0)b.push(P)
  if(d[i]*d[j]<0){const t=d[i]/(d[i]-d[j]),m={p:P.p.map((v,k)=>v+(Q.p[k]-v)*t),a:P.a.map((v,k)=>v+(Q.a[k]-v)*t)};a.push(m);b.push(m)}}
 return [a.length>2?a:null,b.length>2?b:null]
}
const REST=new Map()
// The wear and snow shaders think in world space. Anything that flies keeps the coordinates, and the up, it was
// weathered in: `parked` is where it stood (nothing for carved pieces, whose vertices already are the parked world).
function weathered(m,vertex,uniform,shed){const key=m.customProgramCacheKey.bind(m)(),own=m.onBeforeCompile
 const go=function(s,r){own.call(this,s,r);if(uniform){s.uniforms.parkM={value:uniform};s.uniforms.shed=shed}
  s.vertexShader='varying vec3 nfN;\n'+(uniform?'uniform mat4 parkM;\n':'')+s.vertexShader.replace('surface=(modelMatrix*vec4(position,1.)).xyz','surface='+vertex('vec4(position,1.)')).replace('nfP=(modelMatrix*w).xyz','nfP='+vertex('w')).replace('cp=(modelMatrix*vec4(position,1.)).xyz','cp='+vertex('vec4(position,1.)')).replace('#include <begin_vertex>','#include <begin_vertex>\nnfN='+(uniform?'mat3(parkM)*normal':'normal')+';')
  s.fragmentShader='varying vec3 nfN;\n'+(uniform?'uniform float shed;\n':'')+s.fragmentShader.replace('vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz);','vec3 wN=normalize(nfN);').replace('if(dot(gN,cameraPosition-nfP)<0.)gN=-gN;','if(dot(gN,wN)<0.)gN=-gN;')
  if(uniform)s.fragmentShader=s.fragmentShader.replace('// Rime: supercooled','{float hold=wn3(nfP*2.3+4.)*.7+wn3(nfP*9.)*.3;cap*=1.-shed*smoothstep(.62-.42*shed,.72-.30*shed,1.-hold);}\n  // Rime: supercooled')}
 return [go,()=>key+(uniform?'|parked':'|rest')]}
function rest(m){
 if(!m.isMeshStandardMaterial)return m;if(REST.has(m))return REST.get(m)
 const c=m.clone();REST.set(m,c);c.lightMap=m.lightMap;c.map=m.map;c.envMap=m.envMap;c.userData=m.userData
 ;[c.onBeforeCompile,c.customProgramCacheKey]=weathered(m,v=>v+'.xyz');return c
}
// A whole object that will leave: its materials remember the matrix each mesh had while the snow fell on it.
// Returns how much of that snow the wind has taken back: 0 all there .. 1 nearly bare.
function park(o,own){o.updateMatrixWorld(true);const seen=new Set(),shed={value:0}
 o.traverse(q=>{const m=q.material;if(!q.isMesh||!m.isMeshStandardMaterial||m.userData.noSnow||seen.has(m))return
  let c=m;if(!own){c=m.clone();c.lightMap=m.lightMap;c.map=m.map;c.envMap=m.envMap;c.userData=m.userData;q.material=c}else seen.add(m)
  ;[c.onBeforeCompile,c.customProgramCacheKey]=weathered(m,v=>'(parkM*'+v+').xyz',q.matrixWorld.clone(),shed);c.needsUpdate=true})
 return shed}
function carve(world,all,skip){
 world.updateMatrixWorld(true);const groups=all.map(()=>{const g=new T.Group();g.matrixAutoUpdate=false;world.add(g);return g}),list=[]
 world.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!skip(o)&&!groups.includes(o.parent))list.push(o)})
 const bb=new T.Box3(),nm=new T.Matrix3(),v=V(0,0,0)
 for(const o of list){
  o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
  const low=o.userData.hang,tube=o.material.isMeshBasicMaterial,boxes=all.map(([l,h])=>low&&l[1]===3.30?[[l[0],low,l[2]],h]:tube&&l[1]===4.085?[[l[0],3.6,3.63],h]:[l,h]);const hits=boxes.map((b,i)=>i).filter(i=>{const [l,h]=boxes[i];return bb.max.x>l[0]&&bb.min.x<h[0]&&bb.max.y>l[1]&&bb.min.y<h[1]&&bb.max.z>l[2]&&bb.min.z<h[2]});if(!hits.length)continue
  const g=o.geometry,P=g.attributes.position,names=Object.keys(g.attributes).filter(k=>k!=='position'),I=g.index?g.index.array:null,count=I?I.length:P.count
  const W=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);W[i*3]=v.x;W[i*3+1]=v.y;W[i*3+2]=v.z}
  nm.getNormalMatrix(o.matrixWorld);const keep=[],cut=all.map(()=>null),extra=[]
  const vert=i=>({p:[W[i*3],W[i*3+1],W[i*3+2]],a:names.flatMap(k=>{const A=g.attributes[k];if(k==='normal'){v.fromBufferAttribute(A,i).applyMatrix3(nm).normalize();return [v.x,v.y,v.z]}return Array.from({length:A.itemSize},(_,c)=>A.getComponent(i,c))})})
  const emit=(dst,poly)=>{for(let k=2;k<poly.length;k++)dst.push(poly[0],poly[k-1],poly[k])}
  let touched=false
  for(let f=0;f<count;f+=3){const ids=[0,1,2].map(k=>I?I[f+k]:f+k),x=ids.map(i=>W[i*3]),y=ids.map(i=>W[i*3+1]),z=ids.map(i=>W[i*3+2])
   const lo=[Math.min(...x),Math.min(...y),Math.min(...z)],hi=[Math.max(...x),Math.max(...y),Math.max(...z)]
   let mine=-1;for(const h of hits){const [l,u]=boxes[h];if(hi[0]>l[0]&&lo[0]<u[0]&&hi[1]>l[1]&&lo[1]<u[1]&&hi[2]>l[2]&&lo[2]<u[2]){mine=h;break}}
   if(mine<0){keep.push(...ids);continue}
   touched=true;let polys=[ids.map(vert)]
   for(const h of hits){const [l,u]=boxes[h],next=[];for(let q of polys){let inside=q;for(let ax=0;ax<3&&inside;ax++){let r;[inside,r]=clip(inside,ax,u[ax],1);if(r)next.push(r);if(inside){[inside,r]=clip(inside,ax,l[ax],-1);if(r)next.push(r)}}if(inside)emit(cut[h]??=[],inside)}polys=next}
   for(const q of polys)emit(extra,q)
  }
  if(!touched)continue
  const make=vs=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(vs.flatMap(q=>q.p),3));let at=0;for(const k of names){const s=g.attributes[k].itemSize,A=new Float32Array(vs.length*s);vs.forEach((q,i)=>{for(let c=0;c<s;c++)A[i*s+c]=q.a[at+c]});G.setAttribute(k,new T.BufferAttribute(A,s));at+=s}return G}
  hits.forEach(h=>{if(!cut[h])return;const m=new T.Mesh(make(cut[h]),rest(o.material));m.castShadow=m.receiveShadow=true;m.renderOrder=o.renderOrder;m.frustumCulled=false;groups[h].add(m)})
  if(extra.length){const m=new T.Mesh(make(extra),rest(o.material));m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;world.add(m)}
  const G=g.clone();G.setIndex(keep);o.geometry=G;if(!keep.length)o.visible=false
 }
 return groups
}

const M=new T.Matrix4(),one=V(1,1,1),B4=new T.Matrix4()
// Drive a cut group by a flight: f(t) gives the middle and the turn since rest.
const drive=(g,f,c=f.c)=>t=>{const s=f(t);g.matrix.compose(s.p,s.q,one).multiply(M.makeTranslation(-c[0],-c[1],-c[2]));g.matrixWorldNeedsUpdate=true;g.visible=s.p.distanceTo(V(6,2,2))<170}

export function wreckage({world,drift,wreck,dressed,rig,ground}){
 const D=dressed.parts,moves=[],F=fly(ground),hit=F.hit,at=hit.t+.03,cut=F.sign.c[0]-.66
 // The name breaks its back on the pole. Until then the halves move as one.
 const [nameL,nameR]=halves(F.sign,at,cut,ground,[{v:1,w:1.1,twist:[.6,-1.2,0],fly:{air:.0125,up:12,pull:7,area:[.4,.4,.35],seed:51}},{v:.9,w:.8,twist:[-.4,.8,.5],kick:[0,.6,0],fly:{air:.0125,up:9,pull:4,area:[.4,.4,.35],seed:52}}])
 F.nameL=nameL;F.nameR=nameR
 const boxes=[
  [[-5.35,4.085,3.28],[cut,5.8,3.86]],    // 0 neon name, up to where it will break
  [[cut,4.085,3.28],[3.30,5.8,3.86]],     // 1 the rest of the name
  [[5.86,3.30,-3.86],[7.8,4.95,4.05]],    // 2 canopy tip
  [[3.95,3.30,-3.86],[5.86,4.95,4.05]],   // 3 the torn bay
  [[1.55,3.30,-3.52],[3.95,4.95,4.05]],   // 4 next bay in
  [[8.05,2.93,-2.6],[10.6,4.75,-.95]],    // 5 GAS
  [[8.05,1.74,-2.6],[10.6,2.93,-.95]],    // 6 the price board
 ]
 if(drift.ice)drift.ice.userData.hang=2.95
 const flex=new Set();world.traverse(o=>{const f=o.material?.userData?.finish??'';if(/^(cable|wire|sock|tarp)/.test(f)||o.material?.isShaderMaterial||o.renderOrder===5)flex.add(o)})
 const inParts=new Set(Object.values(D).filter(o=>o?.isGroup)),bulbs=new Set(dressed.bulbs.map(b=>b.g))
 const G=carve(world,boxes,o=>{if(flex.has(o)||!o.visible)return true;for(let p=o;p;p=p.parent)if(inParts.has(p)||bulbs.has(p)||p===wreck.truck||p===dressed.wagon)return true;return o.material.colorWrite===false})
 const [name,name2,tip,bay,bay2,gas,price]=G
 // Torn signs run on what is left in the cable, then go dark. Their tubes no longer follow the mains.
 const own=(g,at,amp)=>{const l=[];g.traverse(o=>{if(o.material?.isMeshBasicMaterial){const src=o.material;o.material=src.clone();l.push([o.material,src])}});moves.push(t=>{const k=t<at-.5?1:t<at+amp?(Math.sin(t*61)*Math.sin(t*37)>-.25?1:.12):0;for(const [m,src] of l)m.color.copy(src.color).multiplyScalar(k)})}
 const [t1,t2,t3]=CUE.tear,L=CUE.lift
 own(gas,CUE.gas,.45);own(price,CUE.gas,.3);own(name,CUE.sign+.3,at-CUE.sign-.3);own(name2,CUE.sign+.3,at-CUE.sign-.3)
 for(const [g,f] of [[name,nameL],[name2,nameR],[gas,F.gas],[price,F.price],[tip,F.tip],[bay,F.bay],[bay2,F.bay2]])moves.push(drive(g,f))
 // The vine and tarp hang from the bays that leave.
 const follow=(o,mv,g)=>{const base=o.matrixWorld.clone();o.matrixAutoUpdate=false;const inv=new T.Matrix4();moves.push(()=>{o.matrix.copy(g.matrix).multiply(base);o.visible=g.visible})}
 world.traverse(o=>{if(o.material?.userData?.flap)follow(o,null,bay)})
 // Lamp strings part at the canopy and whip downwind from whatever still holds the other end.
 const [sPole,sGas,,sFront]=D.strands
 const snap=(s,at,anchor,dir)=>{const a=V(...anchor),far=s.list.map(b=>b.p.clone());moves.push(t=>{const u=t-at;if(u<0)return;const k=ss(0,.55,u),fly=V(...dir).normalize();s.o.visible=false
   s.list.forEach((b,i)=>{const L=b.p.distanceTo(a),w=.16*Math.sin(t*11-L*2.1)*L*.35,q=far[i].clone().lerp(a.clone().addScaledVector(fly,L).add(V(w*.4,w+.05*L*Math.sin(t*7),w*.6)),k);b.g.position.copy(q);b.g.visible=u<.9||i%3===0})})}
 snap(sPole,L+.72,[10.02,4.55,5.58],[.86,.18,-.42]);snap(sGas,CUE.gas,[7.22,3.6,3.3],[.80,.25,-.52]);snap(sFront,L+1.6,[-1.2,3.56,3.44],[.92,.16,-.30])

 // ---- loose things: three roof sheets, the painted board, drums, tyre, chair, booth
 const mats=dressed.mats,sheetG=(()=>{const g=new T.PlaneGeometry(2.3,.92,64,3);g.rotateX(-1.571);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.024*Math.sin(p.getX(i)*41)+.05*Math.sin(p.getX(i)*1.3)*Math.abs(p.getZ(i)));g.computeVertexNormals();return g})()
 const tin=mats.galv.clone();tin.side=T.DoubleSide;tin.color.set(0x6c6a62);tin.userData={finish:'trimMetal',noSnow:true};tin.onBeforeCompile=mats.galv.onBeforeCompile;tin.customProgramCacheKey=()=>'trimMetal|tin'
 // A loose thing trembles, then goes. c: its middle at rest.
 const loose=(o,f,c,from,seed,hidden)=>{const q0=o.quaternion.clone(),p0=o.position.clone(),off=p0.clone().sub(V(...c)),q=new T.Quaternion(),e=new T.Euler(),bot=V(c[0],p0.y,c[2]);void bot
  moves.push(t=>{if(t<from){const a=ss(from-1.6,from,t);q.setFromEuler(e.set(.030*a*Math.sin(t*19+seed),0,.034*a*Math.sin(t*27)));o.position.copy(p0);o.quaternion.copy(q0).premultiply(q);o.visible=!hidden;return}
   const s=f(t);q.set(...s.q);o.position.copy(off).applyQuaternion(q).add(V(...s.p));o.quaternion.copy(q0).premultiply(q);o.visible=Math.hypot(...s.p)<150})}
 SHEETS.forEach((s,i)=>{const o=new T.Mesh(sheetG,tin);o.castShadow=o.receiveShadow=true;o.position.set(...s.p);world.add(o);loose(o,F.sheets[i],s.p,s.from,s.seed,s.hidden)})
 for(const k in LOOSE){const s=park(D[k]),a=LOOSE[k].from;moves.push(t=>{s.value=.8*ss(a,a+1.2,t)})}
 for(const k in LOOSE)loose(D[k],F.loose[k],LOOSE[k].c,LOOSE[k].from,LOOSE[k].seed)
 // The struck pole takes the blow and rings.
 if(wreck.pole){const q0=wreck.pole.quaternion.clone(),q=new T.Quaternion(),e=new T.Euler();moves.push(t=>{const u=t-hit.t,k=u<0?0:Math.exp(-u*1.9)*Math.sin(u*17);wreck.pole.quaternion.copy(q0).premultiply(q.setFromEuler(e.set(-.010*k,0,-.017*k)));wreck.pole.updateMatrixWorld(true)})}
 // What each blow gives off: [t, x,y,z, ...] rows for bursts.js, and the same list for the sound.
 const powder=[],spark=[],blows=[];for(const [n,f,metal] of [['sign',F.sign,1],['signL',nameL,1],['signR',nameR,1],['gas',F.gas,1],['price',F.price,1],['tip',F.tip,.4],['bay',F.bay,.4],['bay2',F.bay2,.4],...F.sheets.map((f,i)=>['sheet'+i,f,.35]),...Object.keys(LOOSE).map(k=>[k,F.loose[k],k==='tyre'?0:.2])])
  for(const h of f.hits){if(h.t>38||(n==='sign'&&h.t>at)||h.j<.35)continue;blows.push([n,h.t,...h.p,h.j,h.s]);const k=Math.min(1,h.j/6);if(h.s<0){if(h.j>.8)powder.push([h.t,...h.p,.5+.5*k,.12,.5+.4*k,Math.round(6+16*k),.55+.6*k])}else{powder.push([h.t,...h.p,.35+.6*k,.3,.35+.5*k,Math.round(5+20*k),.5+.6*k]);if(metal*k>.05)spark.push([h.t,...h.p,.5,.1,.3,Math.round(30+260*k*metal),3+5*k])}}

 // The snow each loose thing wore goes with it.
 {const L=[D.drumA,D.drumB,D.tyre,D.chair,D.booth],bb=new T.Box3();world.updateMatrixWorld(true)
  const B=L.map(o=>{bb.setFromObject(o);return [[bb.min.x-.10,Math.max(bb.min.y+.06,.22),bb.min.z-.10],[bb.max.x+.10,bb.max.y+.40,bb.max.z+.10]]}),own=carve(world,B,o=>o!==drift.snow&&o!==drift.ice)
  L.forEach((o,i)=>{const inv=o.matrixWorld.clone().invert(),g=own[i];moves.push(()=>{o.updateMatrixWorld(true);g.matrix.copy(o.matrixWorld).multiply(inv);g.matrixWorldNeedsUpdate=true;g.visible=o.visible})})}

 // ---- the pickup. Drags, lifts, rolls, and comes for the window.
 // Keys are the middle of the truck: [t, x,y,z, yaw,pitch,roll]
 const truck=wreck.truck,base=truck.quaternion.clone(),T0=CUE.truck,mid=V(2.5,.75,0),[cx,cz]=TRUCK.at(2.5,0),cy=.62,lampAt=V(.02,.85,.70),beam=V(-10,-.6,1.5)
 // It goes round the pole it hit, not through it: back off the wood, up behind it, then across the open sky.
 const KEY=[[T0,cx,cy,cz,0,0,0],[T0+.6,cx+.38,cy+.05,cz+.26,.06,.03,.05],[T0+1.4,cx-.25,cy+.95,cz+1.45,.42,.16,.34],[T0+2.2,9.7,3.0,8.1,.9,.45,1.25],[T0+3.0,7.8,3.5,3.9,1.3,.8,2.5],[T0+3.6,6.0,2.6,.2,1.6,.9,3.7],[T0+4.15,4.5,1.75,-2.8,1.85,1.0,4.9],[T0+4.6,3.4,1.4,-5,2,1,5.8]]
 const truckAt=t=>{let i=0;while(i<KEY.length-2&&t>KEY[i+1][0])i++;const A=KEY[i],B=KEY[i+1],h=B[0]-A[0],u=cl((t-A[0])/h),a=KEY[Math.max(0,i-1)],b=KEY[Math.min(KEY.length-1,i+2)],u2=u*u,u3=u2*u
  return A.slice(1).map((v,k)=>{const j=k+1,m0=i===0?0:(B[j]-a[j])/(B[0]-a[0])*h,m1=(b[j]-A[j])/(b[0]-A[0])*h;return (2*u3-3*u2+1)*A[j]+(u3-2*u2+u)*m0+(3*u2-2*u3)*B[j]+(u3-u2)*m1})}
 const load=[];let R3=null;const p3=V(0,0,0),d3=V(0,0,0)
 const shed=park(truck,true);moves.push(t=>{shed.value=.9*ss(T0+.5,T0+2,t)})
 for(const [a,k] of [[.75,.7],[1.05,1],[1.35,1],[1.7,.8],[2.1,.6]]){const p=truckAt(T0+a);powder.push([T0+a,p[0],p[1]+.5,p[2],1.3*k,.4,.9*k,Math.round(26*k),1.1*k])}
 const steer=t=>{const [x,y,z,yaw,pitch,roll]=truckAt(t),r=ss(T0-1.5,T0,t)*(1-ss(T0+.4,T0+1,t))
  truck.quaternion.setFromEuler(new T.Euler(pitch,yaw,roll+.03*r*Math.sin(t*13),'YXZ')).multiply(base);const o=mid.clone().applyQuaternion(truck.quaternion),o0=mid.clone().applyQuaternion(base),k=ss(T0,T0+.7,t)
  // rest position is the parked transform exactly
  truck.position.set(TRUCK.x,TRUCK.y,TRUCK.z).lerp(V(x-o.x,y-o.y,z-o.z),k);truck.position.y+=.03*r*Math.abs(Math.sin(t*17));void o0;truck.updateMatrixWorld(true)}
 // What stood in the bed stays with it until the bed is no longer under it.
 {const TL=T0+1.95,LOAD=[[['wood','cloth'],[3.55,.89,.36],[.66,.42,.57],-1,.02],[['red'],[3.435,.895,-.48],[.17,.45,.36],-1,.014],[['drum'],[4.35,.98,-.38],[.57,.62,.57],1,.013],[['tarp'],[4.55,.79,.45],[.85,.23,.23],0,.03]]
  steer(TL);const m0=truck.matrixWorld.clone(),q0=truck.quaternion.clone();steer(TL+.02);const m1=truck.matrixWorld.clone(),dq=truck.quaternion.clone().multiply(q0.clone().invert()),w=[dq.x,dq.y,dq.z].map(v=>v*2/.02*Math.sign(dq.w));steer(0)
  LOAD.forEach(([keys,c,size,round,air],i)=>{const a=V(...c).applyMatrix4(m0),v=V(...c).applyMatrix4(m1).sub(a).multiplyScalar(1/.02),out=V(0,1,0).applyQuaternion(q0).multiplyScalar(1.6)
   const f=tumble({p:a.toArray(),q:q0.toArray(),v:v.add(out).toArray(),w:w.map((x,k)=>x+[.8,-1.4,1.1,-.6][(i+k)%4]),size,from:TL,to:39,air,area:[.7,.7,.7],up:2,seed:71+i,round,ground})
   const g=new T.Group();world.add(g);const M=truck.children.filter(o=>keys.includes(o.name));for(const o of M)g.add(o);const mo=new T.Matrix4(),off=new T.Matrix4().makeTranslation(-c[0],-c[1],-c[2]),one=V(1,1,1),pp=V(0,0,0),qq=new T.Quaternion();g.matrixAutoUpdate=false;load.push(f)
   moves.push(t=>{if(t<TL)g.matrix.copy(truck.matrixWorld);else{const s=f(t);g.matrix.copy(mo.compose(pp.set(...s.p),qq.set(...s.q),one)).multiply(off)}g.matrixWorldNeedsUpdate=true;g.updateMatrixWorld(true)})})}
 moves.unshift(t=>{if(t<T0-1.5&&R3===null)return;steer(t)
  R3??=rig();p3.copy(lampAt).applyMatrix4(truck.matrixWorld);d3.copy(beam).transformDirection(truck.matrixWorld);R3.light.position.copy(p3).addScaledVector(d3,.12);R3.light.target.position.copy(p3).add(d3);R3.light.target.updateMatrixWorld();R3.pos.x=p3.x;R3.pos.y=p3.y;R3.pos.z=p3.z;R3.dir.x=d3.x;R3.dir.y=d3.y;R3.dir.z=d3.z})

 // ---- small stuff: shingles, paper, laths, needles, scraps of tin. A field that streams past the eye, and a ring round the funnel.
 const R=rng(909),kinds=[
  [(()=>{const s=new T.Shape([[-.15,-.11],[-.058,-.105],[-.054,.02],[-.046,.02],[-.043,-.11],[.045,-.10],[.050,.025],[.058,.02],[.062,-.112],[.10,-.09],[.118,-.03],[.15,.02],[.138,.05],[.15,.11],[.02,.108],[-.05,.092],[-.15,.11]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false,curveSegments:1}),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.9*p.getX(i)*p.getX(i)+.5*p.getY(i)*p.getX(i));g.computeVertexNormals();return g})(),new T.MeshStandardMaterial({color:0x4d4641,roughness:.9,side:T.DoubleSide}),70,.05],
  [(()=>{const g=new T.PlaneGeometry(.21,.29,4,4),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.05*Math.sin(p.getX(i)*14+p.getY(i)*9));g.computeVertexNormals();return g})(),new T.MeshStandardMaterial({color:0xb7ae98,roughness:.9,side:T.DoubleSide}),60,.09],
  [new T.BoxGeometry(1.1,.022,.075),new T.MeshStandardMaterial({color:0x5b4632,roughness:.9}),34,.035],
  [new T.CylinderGeometry(.005,.011,.55,5),new T.MeshStandardMaterial({color:0x20170f,roughness:1}),160,.06],
  [new T.BoxGeometry(.55,.008,.36),new T.MeshStandardMaterial({color:0x5d5a52,roughness:.45,metalness:.6}),26,.05],
  [lump(5,2,1.1,.6).scale(.034,.034,.034),new T.MeshStandardMaterial({color:0xaab6c2,roughness:.8}),170,.05]]
 // Too small and too many for the light probes: they take the sky from above and the snow's glow from below.
 const sky={value:0},open=m=>{m.onBeforeCompile=s=>{s.uniforms.skyK=sky;s.fragmentShader='uniform float skyK;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-.7*metalness)*mix(vec3(.13,.145,.17),vec3(.27,.315,.37),.5+.5*inverseTransformDirection(normal,viewMatrix).y)*skyK;`)};m.customProgramCacheKey=()=>'open';return m}
 for(const k of kinds){k[1].userData.noSnow=true;open(k[1]);k[4]=Array.from({length:k[2]},()=>[R(),R(),R(),R(),R(),R()]);const o=k[5]=new T.InstancedMesh(k[0],k[1],k[2]);o.frustumCulled=false;o.userData.airy=true;o.castShadow=false;world.add(o)}
 const ringN=620,ring=new T.InstancedMesh(new T.BoxGeometry(1.25,.05,.24),new T.MeshStandardMaterial({color:0x17181a,roughness:.9}),ringN);ring.frustumCulled=false;ring.userData.airy=true;world.add(ring);const seeds=Array.from({length:ringN},()=>[R(),R(),R(),R(),R()])
 const E=new T.Euler(),Q=new T.Quaternion(),P=V(0,0,0),Sx=V(1,1,1),BOX=[30,9,26],mod=(a,b)=>((a%b)+b)%b
 return {truckAt,load,pieces:G,F,at,powder,spark,blows,loose:LOOSE,
  update(t,eye,blow){
   for(const m of moves)m(t)
   const dens=.05*ss(9,13,t)+.35*ss(14,19,t)+.60*ss(20,27,t);sky.value=weather(t).day*.62
   for(const [g,m,n,,s,o] of kinds){let c=0;for(const q of s){if(q[5]>dens)continue
     const sp=.55+.45*q[3],w=q[4]*6.28,x=mod(q[0]*BOX[0]+blow[0]*sp-eye.x+BOX[0]/2,BOX[0])-BOX[0]/2+eye.x,z=mod(q[2]*BOX[2]+blow[2]*sp-eye.z+BOX[2]/2,BOX[2])-BOX[2]/2+eye.z
     const y=.25+BOX[1]*q[1]*q[1]+.55*Math.sin(t*(1.3+q[3])+w)+.25*Math.sin(t*3.7+w*2)
     const near=Math.hypot(x-eye.x,y-eye.y,z-eye.z),inside=x>-8.6&&x<4.6&&z<-3.7&&z>-10.5&&y<4;if(near<1.5||inside||y<.1)continue
     E.set(t*(3+7*q[3])+w,t*(1+3*q[4]),t*(4+6*q[0])+w*2);const edge=ss(0,2.5,BOX[0]/2-Math.abs(x-eye.x))*ss(0,2.5,BOX[2]/2-Math.abs(z-eye.z));o.setMatrixAt(c++,M.compose(P.set(x,y,z),Q.setFromEuler(E),Sx.setScalar(Math.max(.001,edge*(.6+.8*q[1])))))}
    o.count=c;o.instanceMatrix.needsUpdate=true}
   const [fx,fz,fk,fw]=funnel(t),A=blow[3]
   if(fk>.05){let c=0;for(const q of seeds){const h=Math.pow(q[1],1.7)*52,rad=fw*(.75+1.5*q[2]+.018*h),a=q[0]*6.283+A*(1.25-.35*q[2])*(9/fw)*1.0,y=h+1.2*Math.sin(t*1.7+q[3]*9);const s=(.22+1.0*q[3]*q[3])*fk*(1-.45*ss(40,110,Math.hypot(fx-eye.x,fz-eye.z)));E.set(t*3*q[4]+q[0]*9,a,t*5*q[2]);ring.setMatrixAt(c++,M.compose(P.set(fx-.16*h+Math.cos(a)*rad,y+.4,fz-.10*h+Math.sin(a)*rad),Q.setFromEuler(E),Sx.set(s*(.5+q[4]),s,s)))}ring.count=c;ring.instanceMatrix.needsUpdate=true}
   ring.visible=fk>.05
  }}
}
