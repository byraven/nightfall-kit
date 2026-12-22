// Nightfall / film: one torn-off thing in the wind. A box with real inertia, pushed patch by patch by the air that
// passes it, stopped by whatever still stands. Integrated once, replayed from film time.
import {wind,funnel,CUE} from './film-script.js'
const DT=1/240,L=CUE.lift
// What can be hit: [lo, hi, from, to]. Canopy bays stop being there when they leave.
export const SOLID=[
 [[-7.25,3.62,-3.65],[1.55,4.24,3.62]],[[1.55,3.62,-3.65],[3.95,4.24,3.62],0,L+4.6],[[3.95,3.62,-3.65],[5.86,4.24,3.62],0,L+2.0],[[5.86,3.62,-3.65],[7.25,4.24,3.62],0,L+.75],
 [[-9,0,-10.6],[4.9,3.95,-4]],[[3.95,3.9,-5.1],[4.3,6.5,-4.3]],[[-.3,0,-13.2],[1.6,20,-11.4]],[[9.2,3.4,-14.2],[12.8,7.9,-5.7]],
 [[8.05,1.74,-2.6],[10.6,4.75,-.95],0,CUE.gas],[[8.2,0,-2.0],[8.45,2.9,-1.6]],[[10.1,0,-2.0],[10.35,2.9,-1.6]],
 [[10.35,0,5.75],[10.75,2.6,6.15]],[[9.85,2.4,5.45],[10.35,5.0,5.85]],[[9.35,4.8,5.15],[9.95,7.7,5.6]],[[7.9,6.95,5.0],[10.7,7.3,5.4]],
 // what stands about the yard: tyre stacks, fire drum, drums, crates, posts, pumps
 [[7.80,0,1.40],[8.50,.86,2.10]],[[8.38,0,1.0],[9.06,.52,1.70]],[[6.04,0,1.62],[6.66,1.08,2.28]],[[5.35,0,-1.5],[7.65,.95,-.45]],[[5.0,0,-2.75],[6.25,.72,-1.95]],[[12.5,0,.7],[13.2,1.0,1.4]],[[7.3,0,4.0],[8.6,1.3,4.2]]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const axes=([x,y,z,w])=>[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]]
const hash=n=>{const v=Math.sin(n*91.7+2.3)*43758.5453;return v-Math.floor(v)}
/* p,v,w,q: state at release (q turns the thing as it stood). size: full extents. area: how much of each face is solid
   (0..1), air: half rho Cd / mass, per m2. up: updraught near the funnel's feet, m/s2 at full wind; pull: toward the funnel.
   skip: solids it leaves from, ignored for `free` seconds. */
export function tumble({p,q=[0,0,0,1],v=[0,0,0],w=[0,0,0],size,from,to=40,air=.012,area=[1,1,1],up=3,pull=0,ground=()=>.2,mu=.45,bounce=.18,free=0,skip=[],seed=1,gustiness=.35,damp=.12,round=-1}){
 const h=size.map(s=>s/2),I=[(size[1]**2+size[2]**2)/12,(size[0]**2+size[2]**2)/12,(size[0]**2+size[1]**2)/12].map(i=>Math.max(i,.02))
 const n=Math.ceil((to-from)/DT)+1,keep=2,out=new Float32Array((Math.ceil(n/keep)+2)*7),hits=[];let m=0
 const P=[...p],Q=[...q],U=[...v],W=[...w],sph=Math.hypot(...h)
 // patches: every face split so that no patch is longer than ~1.2 m
 const patch=[];for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3,nb=Math.max(2,Math.ceil(size[b]/1.4)),nc=Math.max(2,Math.ceil(size[c]/1.4)),A=size[b]*size[c]/nb/nc*area[a];if(A<.002)continue
  for(let i=0;i<nb;i++)for(let j=0;j<nc;j++){const r=[0,0,0];r[b]=((i+.5)/nb-.5)*size[b];r[c]=((j+.5)/nc-.5)*size[c];patch.push([a,r,A,hash(seed*31+patch.length)*6.28])}}
 // contact points: a lattice on the box's edges
 const pts=[];{const N=size.map(s=>Math.max(1,Math.round(s/.7)));for(let i=0;i<=N[0];i++)for(let j=0;j<=N[1];j++)for(let k=0;k<=N[2];k++){const e=(i%N[0]===0)+(j%N[1]===0)+(k%N[2]===0);if(e>=2)pts.push([(i/N[0]-.5)*size[0],(j/N[1]-.5)*size[1],(k/N[2]-.5)*size[2]])}}
 if(round>=0){pts.length=0;const b=(round+1)%3,c=(round+2)%3;for(const e of [-1,1])for(let i=0;i<36;i++){const r=[0,0,0];r[round]=e*h[round];r[b]=h[b]*Math.cos(i*Math.PI/18);r[c]=h[c]*Math.sin(i*Math.PI/18);pts.push(r)}}
 // and lattices on the solids' own edges, for corners that meet a broad side
 const solids=SOLID.map(([lo,hi,a=0,b=99],i)=>{const e=[],N=[0,1,2].map(k=>Math.max(1,Math.round((hi[k]-lo[k])/.5)));for(let x=0;x<=N[0];x++)for(let y=0;y<=N[1];y++)for(let z=0;z<=N[2];z++){if((x%N[0]===0)+(y%N[1]===0)+(z%N[2]===0)>=2)e.push([lo[0]+(hi[0]-lo[0])*x/N[0],lo[1]+(hi[1]-lo[1])*y/N[1],lo[2]+(hi[2]-lo[2])*z/N[2]])}return {lo,hi,a,b,e,i}})
 const store=()=>out.set([...P,...Q],7*m++)
 for(let i=0;i<n;i++){const t=from+i*DT;if(i%keep===0)store()
  let R=axes(Q);const F=[0,0,0],T=[0,0,0],toW=r=>[R[0][0]*r[0]+R[1][0]*r[1]+R[2][0]*r[2],R[0][1]*r[0]+R[1][1]*r[1]+R[2][1]*r[2],R[0][2]*r[0]+R[1][2]*r[1]+R[2][2]*r[2]]
  const [fx,fz,fk]=funnel(t),near=Math.min(1,Math.max(0,1.25-Math.hypot(fx-P[0],fz-P[2])/90))
  for(const [a,r,A,ph] of patch){const d=toW(r),x=P[0]+d[0],z=P[2]+d[2],[wx,wy,wz]=wind(t,x,z),g=1+gustiness*Math.sin(t*(5+3*Math.sin(ph))+ph+x*.35),vel=cross(W,d),rel=[wx*g-U[0]-vel[0],wy+up*.55-U[1]-vel[1],wz*g-U[2]-vel[2]],nn=R[a],un=dot(rel,nn),k=air*A*Math.abs(un)*un
   const f=[nn[0]*k+rel[0]*air*A*.6,nn[1]*k+rel[1]*air*A*.6,nn[2]*k+rel[2]*air*A*.6];F[0]+=f[0];F[1]+=f[1];F[2]+=f[2];const c=cross(d,f);T[0]+=c[0];T[1]+=c[1];T[2]+=c[2]}
  F[1]+=-9.81+up*near;if(pull){const d=[fx-P[0],16-P[1],fz-P[2]],l=Math.hypot(...d);for(let a=0;a<3;a++)F[a]+=pull*d[a]/l*fk}
  for(let a=0;a<3;a++)U[a]+=F[a]*DT
  const invI=x=>{const l=[dot(R[0],x)/I[0],dot(R[1],x)/I[1],dot(R[2],x)/I[2]];return toW(l)}
  {const wl=R.map(e=>dot(e,W)),tl=R.map(e=>dot(e,T)),g=cross(wl,wl.map((x,a)=>x*I[a])),al=tl.map((x,a)=>(x-g[a])/I[a]-damp*wl[a]);const d=toW(al);for(let a=0;a<3;a++)W[a]+=d[a]*DT;const s=Math.hypot(...W);if(s>14)for(let a=0;a<3;a++)W[a]*=14/s}
  // contacts
  const C=[];const gy=ground(P[0],P[2]);if(P[1]-sph<gy+.6)for(const r of pts){const d=toW(r),y=P[1]+d[1],e=ground(P[0]+d[0],P[2]+d[2])-y;if(e>0)C.push([d,[0,1,0],e,-1])}
  for(const s of solids){if(t<s.a||t>=s.b||(t<from+free&&skip.includes(s.i)))continue;const {lo,hi}=s;let far=0;for(let a=0;a<3;a++){const g=Math.max(lo[a]-P[a],P[a]-hi[a],0);far+=g*g}if(far>sph*sph)continue
   for(const r of pts){const d=toW(r),x=[P[0]+d[0],P[1]+d[1],P[2]+d[2]];if(x[0]<lo[0]||x[0]>hi[0]||x[1]<lo[1]||x[1]>hi[1]||x[2]<lo[2]||x[2]>hi[2])continue
    let best=9,nn=null;for(let a=0;a<3;a++)for(const sg of [-1,1]){const e=(sg<0?x[a]-lo[a]:hi[a]-x[a])+((P[a]-(lo[a]+hi[a])/2)*sg<0?.6:0);if(e<best){best=e;nn=[0,0,0];nn[a]=sg}}C.push([d,nn,Math.min(best,.3),s.i])}
   for(const e of s.e){const d=[e[0]-P[0],e[1]-P[1],e[2]-P[2]],l=R.map(b=>dot(b,d));if(Math.abs(l[0])>h[0]||Math.abs(l[1])>h[1]||Math.abs(l[2])>h[2])continue
    let best=9,ax=0,sg=1;for(let a=0;a<3;a++){const g=h[a]-Math.abs(l[a]);if(g<best){best=g;ax=a;sg=Math.sign(l[a])||1}}const cen=[(lo[0]+hi[0])/2-P[0],(lo[1]+hi[1])/2-P[1],(lo[2]+hi[2])/2-P[2]];if(size[ax]<.6)sg=Math.sign(dot(R[ax],cen))||1;C.push([d,R[ax].map(x=>-x*sg),Math.min(best,.3),s.i])}}
  if(C.length){let J=0,at=null;const N=C.length;for(let it=0;it<4;it++)for(const c of C){const [d,nn]=c,vel=cross(W,d),rv=[U[0]+vel[0],U[1]+vel[1],U[2]+vel[2]],vn=dot(rv,nn);if(vn>=0)continue
     const rn=cross(d,nn),kn=1+dot(rn,invI(rn)),j=-(1+(vn<-1?bounce:0))*vn/kn;const tv=[rv[0]-vn*nn[0],rv[1]-vn*nn[1],rv[2]-vn*nn[2]],tl=Math.hypot(...tv),imp=nn.map(x=>x*j);if(tl>1e-3){const td=tv.map(x=>x/tl),rt=cross(d,td),jt=Math.min(mu*j,tl/(1+dot(rt,invI(rt))));for(let a=0;a<3;a++)imp[a]-=td[a]*jt}
     for(let a=0;a<3;a++)U[a]+=imp[a];const dw=invI(cross(d,imp));for(let a=0;a<3;a++)W[a]+=dw[a];if(j>J){J=j;at=c}}
   let deep=0,push=[0,0,0];for(const [,nn,e] of C)if(e>deep){deep=e;push=nn}for(let a=0;a<3;a++)P[a]+=push[a]*Math.max(0,deep-.01)*.25
   if(at&&J>.12){const last=hits[hits.length-1];const row={t:+t.toFixed(3),p:at[0].map((x,a)=>+(x+P[a]).toFixed(2)),j:+J.toFixed(2),s:at[3]};if(last&&t-last.t<.06){if(J>last.j)Object.assign(last,row,{t:last.t})}else hits.push(row)}}
  for(let a=0;a<3;a++)P[a]+=U[a]*DT
  const [x,y,z,e]=Q,k=DT/2;Q[0]+=k*(W[0]*e+W[1]*z-W[2]*y);Q[1]+=k*(W[1]*e+W[2]*x-W[0]*z);Q[2]+=k*(W[2]*e+W[0]*y-W[1]*x);Q[3]+=k*(-W[0]*x-W[1]*y-W[2]*z);const l=Math.hypot(...Q);for(let a=0;a<4;a++)Q[a]/=l
 }
 store();const D=DT*keep
 const at=t=>{const u=Math.min(m-1.001,Math.max(0,(t-from)/D)),i=u|0,f=u-i,a=i*7,g=k=>out[a+k]+(out[a+7+k]-out[a+k])*f,r=[g(3),g(4),g(5),g(6)],l=Math.hypot(...r);return {p:[g(0),g(1),g(2)],q:r.map(x=>x/l)}}
 return Object.assign(at,{hits})
}
