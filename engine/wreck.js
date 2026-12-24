// Nightfall engine: things that come loose. Define a piece while building the set; its flight is flown once the ground
// is known, then replayed from film time. Three kinds:
//  piece(object,{...})  any object, modelled where it stands: rattles, swings on its last fixing, flies, hits, dents
//  sheet({...})         sheet metal: flaps, buckles along creases, peels off its last row of nails, keeps its bend
//  beam({...})          timber: bows, splits along the grain into long splinters, the free half goes
import * as T from 'three'
import {cl,ss,rng,hs} from './time.mjs'
import {tumble} from './rigid.js'
const V=(...a)=>new T.Vector3(...a),Q=(...a)=>new T.Quaternion(...a)
const restore=g=>{if(!g.attributes.normal)g.computeVertexNormals();g.setAttribute('rest',g.attributes.position.clone());g.setAttribute('restN',g.attributes.normal.clone());return g}
const own=m=>{const c=m.clone();c.defines={...c.defines,NF_REST:1};c.userData={...m.userData,live:{hold:{value:1}}};return c}
const vn=(x,s=0)=>{const i=Math.floor(x),f=x-i,k=f*f*(3-2*f);return hs(i+s*57.3)*(1-k)+hs(i+1+s*57.3)*k}
export function wreckage({world,air,solids,bursts}){
 const all=[]
 const reg=o=>{all.push(o);return o},flyer=(o,ground)=>tumble({air,solids,ground,...o})
 // hold: how much of the settled snow or sand is still on it
 const shed=(mats,t,go)=>{const k=t<go?1:.22+.78*Math.exp(-(t-go)*2.6);for(const m of mats)m.userData.live.hold.value=k}
 /* object: world-space model. c: middle, size: extents (measured if left out). h: last fixing, ax: axis and angle of the swing.
    rattle, slip, go: when it starts to shake, to swing, to fly. dent: metres of crumple at the first hard hit. sound: 'sheet'|'timber'|'steel'|'drum'. */
 function piece(object,{c,size,h,ax=[0,0,1],rattle,slip,go,angle=0,pow=2.2,keep=.8,kick=[0,0,0],twist=[0,0,0],shake=.014,dent=0,sound='timber',...fly}){
  object.updateMatrixWorld(true);const box=new T.Box3().setFromObject(object);c??=box.getCenter(V()).toArray();size??=box.getSize(V()).toArray();rattle??=go-2;slip??=go-.4;h??=c
  const root=new T.Group(),C=V(...c),mats=[],dents=[],R=rng(Math.round(go*977)+7);root.position.copy(C)
  object.traverse(o=>{if(!o.isMesh)return;const g=(o.geometry.index&&dent?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);restore(g);g.translate(-C.x,-C.y,-C.z)
   const m=o.material.isMeshStandardMaterial?own(o.material):o.material;if(m!==o.material)mats.push(m);const x=new T.Mesh(g,m);x.castShadow=o.castShadow;x.receiveShadow=o.receiveShadow;x.userData={...o.userData};root.add(x)
   if(dent&&m!==o.material){const p=g.attributes.position,a=p.array.slice(),b=p.array.slice(),n=g.attributes.normal.array.slice(),spots=[...Array(5)].map(()=>[V(R()-.5,R()-.5,R()-.5).multiply(V(...size)),.16+.30*R(),dent*(.4+.8*R())])
     for(let i=0;i<p.count;i++){const q=V().fromArray(a,i*3),to=q.clone().negate().normalize();for(const [s,r,d] of spots){const k=Math.exp(-q.distanceToSquared(s)/(r*r));q.addScaledVector(to,d*k)}q.toArray(b,i*3)}
     const g2=g.clone();g2.setAttribute('position',new T.BufferAttribute(b,3));g2.computeVertexNormals();dents.push([g,a,b,n,g2.attributes.normal.array])}})
  world.add(root);let flight=null,H=V(...h),A=V(...ax).normalize(),rel=C.clone().sub(H),bent=false
  const pose=t=>{const a=ss(rattle,slip+.3,t),u=cl((t-slip)/(go-slip)),w=shake*a*(1-.6*u)*(Math.sin(t*23+c[0])+.6*Math.sin(t*37.3+1)+.5*Math.sin(t*9.1)),q=Q().setFromAxisAngle(A,angle*Math.pow(u,pow)+w);return {p:rel.clone().applyQuaternion(q).add(H),q}}
  return reg({root,go,sound,launch(ground){const s=pose(go),b=pose(go-.004),v=s.p.clone().sub(b.p).multiplyScalar(250).clampLength(0,14);flight=flyer({p:s.p.toArray(),q:s.q.toArray(),v:v.add(V(...kick)).toArray(),w:A.clone().multiplyScalar(angle*pow/(go-slip)*keep).add(V(...twist)).toArray(),size,from:go,...fly},ground);this.hits=flight.hits;this.at=t=>t<go?pose(t):(r=>({p:V(...r.p),q:Q(...r.q)}))(flight(t))},
   update(t){const s=this.at(t);root.position.copy(s.p);root.quaternion.copy(s.q);shed(mats,t,go);if(dents.length){const f=this.hits.find(x=>x.j>1.2),on=!!f&&t>f.t;if(on!==bent){bent=on;for(const [g,a,b,n,n2] of dents){g.attributes.position.array.set(on?b:a);g.attributes.normal.array.set(on?n2:n);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}}}}})
 }
 /* at: middle of the last nailed edge, along: unit direction from it to the free edge, up: which face looks out. length (along), width.
    rattle: the free edge starts to flap; slip: nails go one after another; go: it is off. curl: radians it has bent through at the end. */
 function sheet({at,along,up=[0,1,0],length=2.2,width=.9,wave=.076,ridge=.009,material,rattle,slip,go,curl=1.0,creases=3,seed=1,kick=[0,1.5,0],twist=[0,0,0],flap=.10,sound='sheet',drag=.085,...fly}){
  const R=rng(seed*7919+3),X=V(...along).normalize(),Y=V(...up),Z=V().crossVectors(X,Y).normalize();Y.crossVectors(Z,X).normalize();const M=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),O=V(...at)
  const ns=40,nz=Math.max(8,Math.round(width/(wave||.12)*8)),cr=[...Array(creases)].map((_,i)=>[(i+.35+.5*R())/creases*.92,.018+.03*R(),.25+1.5*R()*R(),(R()-.5)*.5]),tot=cr.reduce((s,c)=>s+c[2],0)
  // bend profile along the sheet (0..1), slanted a little across it so no crease is ruler straight
  const prof=(s,z)=>{let k=.16*s*s;for(const [c,w,g,sl] of cr)k+=.84*g/tot*ss(c+sl*z-w,c+sl*z+w,s);return k}
  const n=(ns+1)*(nz+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),idx=[],zs=[...Array(nz+1)].map((_,j)=>(j/nz-.5)*width)
  const cor=zs.map(z=>wave?ridge*Math.sin(z/wave*6.2832):0),dcor=zs.map(z=>wave?ridge*6.2832/wave*Math.cos(z/wave*6.2832):0),P=zs.map(z=>Float32Array.from({length:ns+1},(_,i)=>prof(i/ns,z)))
  for(let i=0;i<ns;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j;idx.push(a,a+1,a+nz+2,a,a+nz+2,a+nz+1)}
  const shape=(th,ripple,ph)=>{const c=V();for(let j=0;j<=nz;j++){let x=0,y=0;const z=zs[j],side=1+.16*Math.sin(z*3.1+seed);for(let i=0;i<=ns;i++){const s=i/ns,a=th*side*P[j][i]+ripple*s*(Math.sin(s*5.2-ph)+.35*Math.sin(s*11-ph*1.7+z*2.)),k=(i*(nz+1)+j)*3,sn=Math.sin(a),cs=Math.cos(a);if(i){x+=cs*length/ns;y+=sn*length/ns}
     pos[k]=x-sn*cor[j];pos[k+1]=y+cs*cor[j];pos[k+2]=z;const l=Math.hypot(1,dcor[j]);nor[k]=-sn/l;nor[k+1]=cs/l;nor[k+2]=-dcor[j]/l;c.x+=pos[k];c.y+=pos[k+1];c.z+=pos[k+2]}}return c.multiplyScalar(1/n)}
  shape(0,0,0);const g=new T.BufferGeometry(),rest=pos.slice(),rn=nor.slice();for(let i=0;i<n;i++){V().fromArray(rest,i*3).applyQuaternion(M).add(O).toArray(rest,i*3);V().fromArray(rn,i*3).applyQuaternion(M).toArray(rn,i*3)}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('rest',new T.BufferAttribute(rest,3));g.setAttribute('restN',new T.BufferAttribute(rn,3));g.setIndex(idx)
  const m=own(material);m.side=T.DoubleSide;const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.position.copy(O);mesh.quaternion.copy(M);world.add(mesh)
  const state=t=>{const g_=air.gust(t),u=cl((t-slip)/(go-slip)),f=flap*ss(rattle,rattle+.8,t)*g_;if(t<go)return [curl*Math.pow(u,1.7)*(1+.10*Math.sin(t*19+seed)*u),f*(1-.4*u)+.06*u,t*17+seed];const a=t-go;return [curl*(.62+.38*Math.exp(-a*3))*(1+.22*Math.exp(-a*1.1)*Math.sin(a*15)),(f+.06)*(.25+.75*Math.exp(-a*1.2)),t*17+seed]}
  let flight=null,frozen=null
  return reg({root:mesh,go,sound,launch(ground){const c1=shape(...state(go-.012)).clone(),c=shape(...state(go-1e-5)).clone(),p=c.clone().applyQuaternion(M).add(O),v=c.clone().sub(c1).multiplyScalar(1/.012).applyQuaternion(M).clampLength(0,9),w=Z.clone().multiplyScalar(curl*.9/(go-slip)).add(V(...twist))
    flight=flyer({p:p.toArray(),q:M.toArray(),v:v.add(V(...kick)).toArray(),w:w.toArray(),size:[length*.86,.16,width],area:[.35,1,.35],drag,from:go,seed,mu:.5,bounce:.12,...fly},ground);this.hits=flight.hits;this.at=t=>t<go?{p,q:M}:(r=>({p:V(...r.p),q:Q(...r.q)}))(flight(t))},
   update(t){const still=t<rattle;if(still&&frozen)return;frozen=still;const c=shape(...(still?[0,0,0]:state(t)));g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;if(t<go){mesh.position.copy(O);mesh.quaternion.copy(M)}else{const s=this.at(t);mesh.quaternion.copy(s.q);mesh.position.copy(s.p).sub(c.applyQuaternion(s.q))}shed([m],t,go)}})
 }
 /* a → b: from the end that holds to the end that goes. w, d: section, up: direction of d. cut: where it breaks (0..1).
    bend: when it starts to bow, go: when it parts, lean: direction the free half falls to, ragged: metres of splinter. */
 function beam({a,b,w=.1,d=.1,up,cut=.5,bend,go,angle=.42,lean=[air.dir[0],0,air.dir[1]],ragged=.34,material,seed=1,kick=[0,.8,0],twist=[0,0,0],sound='timber',drag=.02,holds=true,...fly}){
  const A=V(...a),B=V(...b),L=A.distanceTo(B),X=B.clone().sub(A).normalize(),U=up?V(...up):Math.abs(X.y)>.8?V(0,0,1):V(0,1,0),Z=V().crossVectors(X,U).normalize(),Y=V().crossVectors(Z,X).normalize(),M=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),R=rng(seed*4447+11),at=cut*L
  const ny=Math.max(3,Math.min(7,Math.round(d/.016))),nz=Math.max(3,Math.min(9,Math.round(w/.014))),off=[...Array(ny*nz)].map((_,k)=>{const y=k/nz|0,z=k%nz;return ragged*(.62*(vn(z*.55+seed,1)-.5)+.42*(vn(y*.8+seed,2)-.5)+.62*Math.pow(R(),2.6)*(R()<.5?-1:1)*.8)})
  const raw=[2.3,1.72,1.12]
  const half=side=>{const pos=[],col=[],idx=[],far=side<0?0:L,near=at+side*ragged*.95 // the solid part runs far..near, fibres near..their own end
   const quad=(p,c)=>{const o=pos.length/3;for(const q of p)pos.push(...q);for(let i=0;i<4;i++)col.push(...c[i]);idx.push(o,o+1,o+2,o,o+2,o+3)}
   const tube=(x0,x1,y0,y1,z0,z1,tip,outer)=>{const m=(y0+y1)/2,q=(z0+z1)/2,k=tip,Y0=m+(y0-m)*k,Y1=m+(y1-m)*k,Z0=q+(z0-q)*k,Z1=q+(z1-q)*k,one=[1,1,1],e=tip<1?raw:one
     const f=[[[x0,y0,z0],[x0,y0,z1],[x1,Y0,Z1],[x1,Y0,Z0]],[[x0,y1,z1],[x0,y1,z0],[x1,Y1,Z0],[x1,Y1,Z1]],[[x0,y1,z0],[x0,y0,z0],[x1,Y0,Z0],[x1,Y1,Z0]],[[x0,y0,z1],[x0,y1,z1],[x1,Y1,Z1],[x1,Y0,Z1]]]
     f.forEach((p,i)=>{const c=outer[i]?one:raw.map(v=>v*(.8+.4*R())),c2=tip<1&&outer[i]?raw.map(v=>v*.62+.38):c;quad(x1>x0?p:[p[1],p[0],p[3],p[2]],[c,c,c2,c2])})
     return [[x1,Y0,Z0],[x1,Y0,Z1],[x1,Y1,Z1],[x1,Y1,Z0]]}
   const h=d/2,v=w/2;const cap=tube(near,far,-h,h,-v,v,1,[1,1,1,1]);quad(side>0?cap:[cap[3],cap[2],cap[1],cap[0]],[raw,raw,raw,raw].map(()=>[1,1,1]))
   for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const y0=-h+d*j/ny,y1=-h+d*(j+1)/ny,z0=-v+w*i/nz,z1=-v+w*(i+1)/nz,end=at+off[j*nz+i]*(side<0?1:1)+side*-.02,o=[j===0,j===ny-1,i===0,i===nz-1],mid=end+side*Math.min(.13,Math.abs(near-end)*.6)
     tube(near,mid,y0,y1,z0,z1,1,o);const c=tube(mid,end,y0,y1,z0,z1,.22,o);quad(side<0?c:[c[3],c[2],c[1],c[0]],[raw,raw,raw,raw])}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);const u=g.toNonIndexed();u.computeVertexNormals();u.applyQuaternion(M).translate(A.x,A.y,A.z);return restore(u)}
  const mk=own(material);mk.vertexColors=true;mk.side=T.DoubleSide;if(Math.abs(X.y)>.8)mk.userData.along='v'
  const whole=new T.BoxGeometry(L,d,w,6,1,1).translate(L/2,0,0).applyQuaternion(M).translate(A.x,A.y,A.z);const plain=own(material);if(Math.abs(X.y)>.8)plain.userData.along='v';const W=new T.Mesh(restore(whole),plain)
  const root=new T.Group(),lo=new T.Mesh(half(-1),mk),freeMat=own(mk),C=A.clone().addScaledVector(X,(at+L)/2),hg=half(1);freeMat.userData.along=mk.userData.along;hg.translate(-C.x,-C.y,-C.z);const hi=new T.Mesh(hg,freeMat);root.add(W,lo,hi);for(const x of root.children)x.castShadow=x.receiveShadow=true;world.add(root)
  const D=V(...lean).normalize(),H=A.clone().addScaledVector(X,at).addScaledVector(D,(Math.abs(D.dot(Y))*d+Math.abs(D.dot(Z))*w)/2),axis=V().crossVectors(X,D).normalize(),rel=C.clone().sub(H),pose=t=>{const u=cl((t-bend)/(go-bend)),q=Q().setFromAxisAngle(axis,angle*u*u*u+.006*Math.sin(t*31+seed)*ss(bend-1,bend,t));return {p:rel.clone().applyQuaternion(q).add(H),q}}
  bursts.chips.push([go,...A.clone().addScaledVector(X,at).toArray(),...D.toArray(),46,4.2]);bursts.powder.push([go,...A.clone().addScaledVector(X,at).toArray(),.15,.15,.15,5,.35])
  let flight=null;const crack=go-(go-bend)*.34
  return reg({root,go,sound,launch(ground){const s=pose(go),b=pose(go-.004),v=s.p.clone().sub(b.p).multiplyScalar(250);flight=flyer({p:s.p.toArray(),q:s.q.toArray(),v:v.add(V(...kick)).toArray(),w:axis.clone().multiplyScalar(angle*3/(go-bend)*.8).add(V(...twist)).toArray(),size:[0,1,2].map(i=>Math.max(.05,Math.abs(X.getComponent(i))*(L-at)+Math.abs(Y.getComponent(i))*d+Math.abs(Z.getComponent(i))*w)),drag,from:go,seed,...fly},ground);this.hits=flight.hits;this.at=t=>t<go?pose(t):(r=>({p:V(...r.p),q:Q(...r.q)}))(flight(t))},
   update(t){const split=t>=crack;W.visible=!split;lo.visible=split;hi.visible=split;const s=this.at(t);hi.position.copy(s.p);hi.quaternion.copy(s.q);if(!split){const w_=.004*ss(bend-1,bend,t)*Math.sin(t*31);W.position.set(D.x*w_,0,D.z*w_)}else W.position.set(0,0,0);shed([freeMat],t,go)}})
 }
 return {all,piece,sheet,beam,launch(ground){for(const p of all){p.launch(ground);for(const h of p.hits.slice(0,4))if(h.s===-1&&h.j>.5)bursts.powder.push([h.t,...h.p,.35,.05,.35,Math.min(16,4+h.j*2|0),Math.min(1,.25+.1*h.j)])}},update(t){for(const p of all)p.update(t)},
  events:()=>all.flatMap(p=>[{t:p.go,kind:'break',sound:p.sound,p:p.at(p.go).p.toArray()},...p.hits.map(h=>({t:h.t,kind:'hit',sound:p.sound,p:h.p,j:h.j}))])}
}
