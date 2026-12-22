// Where the end of the story happened. Shared by the baker, the walker and the viewer. Metres.
export const POLE={x:10.6,z:6,lean:[-1.05,-.86]}                     // struck pole, offset of its head at 7.6 m; station.js leaves this one out
export const TRUCK=(()=>{const a=-.6435,c=Math.cos(a),s=Math.sin(a),r=(x,z)=>[c*x+s*z,-s*x+c*z],d=r(1,0),n=r(.18,-.10)
 const o=[POLE.x+d[0]*.12-n[0],POLE.z+d[1]*.12-n[1]]
 return {angle:a,x:o[0],y:-.17,z:o[1],at:(x,z)=>{const p=r(x,z);return [o[0]+p[0],o[1]+p[1]]}}})()
export const HEADLAMP=(()=>{const [x,z]=TRUCK.at(.02,.70),[u,w]=TRUCK.at(-10,1.5);return {pos:[x,.68,z],aim:[u,-.35,w]}})()
export const FIRE={x:6.35,y:1.02,z:1.95}
export const BOARD={x:7.95,z:4.2,yaw:-.02}
export const BARRIER={x:14.9,z:-15.2}
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),along=(P,u)=>{const i=Math.min(P.length-2,Math.floor(u)),t=u-i,q=k=>P[Math.max(0,Math.min(P.length-1,k))];return [0,1].map(n=>cr(q(i-1)[n],q(i)[n],q(i+1)[n],q(i+2)[n],t))}
const curve=(P,n)=>Array.from({length:n},(_,i)=>along(P,i/(n-1)*(P.length-1)))
export const truckRuts=curve([[17.0,25.5],[16.6,19],[15.9,14.4],[14.6,11.2],[12.7,8.7]],12)
export const oldRuts=curve([[10.6,17.6],[7.9,13.4],[4.2,9.0],[.2,6.3],[-4.5,5.0],[-9.4,5.4]],12)
// Someone climbed out, steadied against the wing, and made for the light.
export const trail=(()=>{
 const P=[TRUCK.at(2.2,1.35),TRUCK.at(1.0,1.75),[9.1,8.7],[7.3,6.7],[6.0,4.6],[4.75,2.6],[4.25,.2],[3.8,-2.6]]
 const pt=u=>along(P,u)
 const out=[];let last=pt(0),left=true,need=.3,s=17;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 for(let u=0;u<P.length-1;u+=.004){const p=pt(u),d=Math.hypot(p[0]-last[0],p[1]-last[1]);if(d<need)continue
  const yaw=Math.atan2(p[0]-last[0],-(p[1]-last[1])),side=(left?-1:1)*(.10+.05*r());out.push([p[0]+Math.cos(yaw)*side,p[1]+Math.sin(yaw)*side,yaw+(left?-.12:.12)+(r()-.5)*.2,left,.8+.4*r()]);left=!left;last=p;need=.50+.16*r()}
 return out
})()
const cell=(x,z,r)=>{const [a,b]=TRUCK.at(x,z);return [a-r,b-r,a+r,b+r]}
export const wreckSolids=[...[.45,1.35,2.25,3.15,4.05,4.7].flatMap(x=>[cell(x,-.45,.50),cell(x,.45,.50)]),
 [FIRE.x-.30,FIRE.z-.30,FIRE.x+.30,FIRE.z+.30],[BOARD.x-.32,BOARD.z-.16,BOARD.x+.32,BOARD.z+.16]]
export const ARC={x:POLE.x-.62,y:5.62,z:POLE.z-.42}
