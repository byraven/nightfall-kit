// Nightfall / film: who leaves, when, and how it was fixed. No meshes here, so a flight can be flown and judged in node.
import * as T from 'three'
import {CUE} from './film-script.js'
import {tumble} from './rigid.js'
const V=(...a)=>new T.Vector3(...a),QU=(...a)=>new T.Quaternion(...a),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)}
const L=CUE.lift,[t1,t2,t3]=CUE.tear
/* A fixed piece: shakes from `rattle`, swings about the last fixing from `slip`, parts at `go`.
   c: middle, size: extents, h: last fixing, ax/angle/pow: the swing, keep: how much of the spin survives the break. */
export function hung({c,size,h,ax,rattle,slip,go,angle,pow=2.2,keep=.8,kick=[0,0,0],twist=[0,0,0],shake=.014,...fly},ground){
 const C=V(...c),H=V(...h),A=V(...ax).normalize(),rel=C.clone().sub(H)
 const pose=t=>{const a=ss(rattle,slip+.3,t),u=cl((t-slip)/(go-slip)),w=shake*a*(1-.6*u)*(Math.sin(t*23+c[0])+.6*Math.sin(t*37.3+1)+.5*Math.sin(t*9.1)),q=QU().setFromAxisAngle(A,angle*Math.pow(u,pow)+w);return {p:rel.clone().applyQuaternion(q).add(H),q}}
 const s=pose(go),b=pose(go-.004),v=s.p.clone().sub(b.p).multiplyScalar(250),om=angle*pow/(go-slip)
 const f=tumble({p:s.p.toArray(),q:s.q.toArray(),v:v.add(V(...kick)).toArray(),w:A.clone().multiplyScalar(om*keep).add(V(...twist)).toArray(),size,from:go,ground,...fly})
 return Object.assign(t=>{if(t<go)return pose(t);const r=f(t);return {p:V(...r.p),q:QU(...r.q)}},{hits:f.hits,go,c,size})
}
// Two halves of one thing: together until `at`, then each on its own.
export function halves(whole,at,cut,ground,o){const {c,size}=whole,x0=c[0]-size[0]/2,x1=c[0]+size[0]/2
 return [[x0,cut,o[0]],[cut,x1,o[1]]].map(([a,b,k])=>{const m=[(a+b)/2,c[1],c[2]],d=V(m[0]-c[0],0,0),with_=t=>{const s=whole(t);return {p:d.clone().applyQuaternion(s.q).add(s.p),q:s.q}}
  const s=with_(at),e=with_(at-.008),v=s.p.clone().sub(e.p).multiplyScalar(125),dq=s.q.clone().multiply(e.q.clone().invert()),w=V(dq.x,dq.y,dq.z).multiplyScalar(2*125*Math.sign(dq.w||1))
  const f=tumble({p:s.p.toArray(),q:s.q.toArray(),v:v.multiplyScalar(k.v??1).add(V(...(k.kick??[0,0,0]))).toArray(),w:w.multiplyScalar(k.w??1).add(V(...(k.twist??[0,0,0]))).toArray(),size:[b-a,size[1],size[2]],from:at,ground,...k.fly})
  return Object.assign(t=>{if(t<at)return with_(t);const r=f(t);return {p:V(...r.p),q:QU(...r.q)}},{hits:f.hits,go:at,c:m,size:[b-a,size[1],size[2]]})})}
export const SIGN={c:[-1.2,4.80,3.52],size:[8.3,1.43,.46],h:[2.75,4.53,3.6],ax:[.25,1,-.80],rattle:CUE.sign-3.4,slip:17.805,go:CUE.sign,angle:.5645,pow:2.239,keep:.827,kick:[2.13,1.45,.40],air:.0102,up:11.9,pull:5.6,area:[.4,.4,.35],seed:47}
export const FIXED={
 gas:{c:[9.45,3.78,-1.93],size:[2.3,1.69,.40],h:[8.5,2.95,-1.8],ax:[-.1,-.35,-1],rattle:CUE.gas-3.2,slip:CUE.gas-1.1,go:CUE.gas,angle:.62,twist:[.6,1.4,0],kick:[1.5,2.6,-.6],air:.016,area:[.8,.8,.95],up:9,pull:6,seed:3,skip:[8,9,10],free:.8},
 price:{c:[9.22,2.33,-1.86],size:[2.3,1.19,.30],h:[8.6,2.9,-1.8],ax:[0,.2,-1],rattle:CUE.gas-.6,slip:CUE.gas+2.2,go:CUE.gas+3.4,angle:-.9,twist:[.8,.8,0],kick:[1,2,0],air:.022,area:[.8,.8,.95],up:8,pull:4,seed:4,skip:[8,9,10],free:.8},
 tip:{c:[6.6,3.95,.1],size:[1.45,.62,7.2],h:[5.9,4.02,0],ax:[.05,.06,1],rattle:L-4.2,slip:L-.4,go:L+.75,angle:1.25,kick:[.8,4.0,-.6],twist:[.3,.4,0],air:.0085,up:12,pull:8,seed:6,skip:[2,3],free:.7},
 bay:{c:[4.9,3.95,0],size:[1.9,.62,7.3],h:[3.95,4.02,0],ax:[-.07,.05,1],rattle:L-.6,slip:L+.8,go:L+2.0,angle:1.35,kick:[.6,4.2,-.5],twist:[-.5,.3,0],air:.0085,up:12,pull:8,seed:7,skip:[1,2],free:.7},
 bay2:{c:[2.75,3.95,.1],size:[2.4,.62,7.2],h:[1.55,4.02,0],ax:[.05,-.04,1],rattle:L+1.6,slip:L+3.3,go:L+4.6,angle:1.2,kick:[.5,4.2,-.5],twist:[.4,.3,0],air:.0085,up:12,pull:8,seed:8,skip:[0,1],free:.7}}
const tin={size:[2.3,.06,.92],air:.085,area:[.4,1,.4],up:7}
export const SHEETS=[
 {p:[2.7,4.40,3.05],from:t1,v:[2,4.5,2.2],w:[3,1.5,-7],seed:11},{p:[4.6,4.42,2.6],from:t2,v:[1.5,4.2,3.2],w:[5,1,-6],seed:12},{p:[.6,4.40,2.9],from:t3,v:[4,4.0,3.4],w:[2,2,-9],seed:13},{p:[-3,4.44,-3.4],from:t2+2.4,v:[4,5,1.5],w:[4,1,-7],seed:14},{p:[3.9,4.34,-7],from:L-1.2,v:[2,6,1],w:[1,3,-8],seed:15,pull:6},
 {p:[-9.5,1.0,10.6],from:20.6,v:[9,3.4,-1.2],w:[2,3,-8],seed:21,hidden:true},{p:[-7,.9,7.4],from:25.35,v:[10,3.6,-1.0],w:[3,1,-9],seed:22,hidden:true}].map(o=>({...tin,...o,skip:[0,1,2,4],free:.25}))
export const LOOSE={
 drumA:{c:[7.915,.36,.55],size:[.89,.60,.60],round:0,from:18.4,v:[.25,.1,-2.0],w:[-6.6,0,0],air:.02,area:[.7,.8,.8],up:0,seed:31},
 drumB:{c:[5.45,.495,-1.9],size:[.60,.89,.60],round:1,from:26,v:[.6,.3,-.3],w:[-.6,0,-2.2],air:.02,area:[.8,.7,.8],up:0,seed:32},
 tyre:{c:[7.65,.36,2.95],size:[.70,.70,.20],round:2,from:19,v:[1.6,.4,-.6],w:[-.4,0,-4],air:.012,area:[.7,.7,.7],up:0,seed:33},
 chair:{c:[7.17,.52,2.62],size:[.62,.86,.58],from:22.6,v:[2.4,4.2,-1.2],w:[1,1.5,-3],air:.05,area:[.45,.45,.45],up:3,seed:34},
 booth:{c:[8.05,1.19,-4.35],size:[1.0,2.32,1.0],from:28.4,v:[.6,.6,-.3],w:[-.5,.3,-1.5],air:.013,area:[1,1,1],up:10,pull:6,seed:35}}
export const BREAK={at:0,cut:0}
export function fly(ground){
 const sign=hung(SIGN,ground),hit=sign.hits.find(h=>h.s>=11),o={sign,hit}
 for(const k in FIXED)o[k]=hung(FIXED[k],ground)
 o.sheets=SHEETS.map(s=>tumble({...s,ground}));o.loose={};for(const k in LOOSE)o.loose[k]=tumble({...LOOSE[k],p:LOOSE[k].c,ground})
 return o
}
