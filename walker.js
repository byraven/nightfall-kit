// Nightfall's first-person rig. World units are metres. No renderer, DOM, audio,
// or wall clock here: film poses never run through this simulation.
import { marketSolids } from './market-layout.js'
import { wreckSolids } from './aftermath-layout.js'

const TAU=2*Math.PI, RAD=Math.PI/180, MAX_PITCH=1.37
const WALK=1.74, RUN=3.20, RADIUS=.19, SKIN=2e-5
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const smooth=(v)=>{const t=clamp(v,0,1);return t*t*(3-2*t)}
const L=-13, R=19, N=-16, S=24

// Authoring footprints are unchanged, including the real doorway, checkout and
// cooler aisles. Expand once for the footprint instead of changing shelf positions.
const layout=[
 [-8.55,-10.2,-8.25,-3.82],[4.23,-10.2,4.59,-3.55],[-8.5,-10.1,4.5,-9.76],
 [-8.5,-4.17,3.21,-3.69],...marketSolids,
 [8.55,-2.53,10.36,-1.41],[5.74,-2.08,6.51,-.63],[-8.33,-3.24,-7.53,-2.4],
 [-7.21,-5.57,-6.88,-5.25],[-8.16,-5.59,-7.17,-4.49],[-6.58,-6.93,-6.04,-6.42],
 [-4.12,-6.93,-3.59,-6.42],[-6,-1.35,-5.22,-.65],[-9.95,-6.6,-9.64,9.8],
 ...[-3,2.7].map(x=>[x-1.2,-.58,x+1.21,.6]),
 ...[-7.1,-3.45,.4,1.65].map(x=>[x-.45,-3.86,x+.45,-2.84]),
 [-2.84,-3.73,-.36,-2.74],[-3.08,-10.72,-1.7,-10.08],[1.8,-10.72,3.1,-10.08],[-.46,-11.36,.88,-10.32],
 ...wreckSolids,
 ...Array.from({length:4},(_,i)=>[10.43,5.82-i*12,10.77,6.18-i*12])
]
const solids=layout.map(([l,n,r,s])=>[l-RADIUS,n-RADIUS,r+RADIUS,s+RADIUS])
export const clearAt=(x,z)=>x>L&&x<R&&z>N&&z<S&&!solids.some(([l,n,r,s])=>x>l&&x<r&&z>n&&z<s)
const blockers=[...solids,[-Infinity,-Infinity,L,Infinity],[R,-Infinity,Infinity,Infinity],
 [-Infinity,-Infinity,Infinity,N],[-Infinity,S,Infinity,Infinity]]

// Point swept against the expanded solids, with a deterministic tangent slide.
// The nearest hit and all coincident face normals are handled together. Sampling
// only a frame's endpoint would tunnel and alternating X/Z order catches corners.
function slide(out,dx,dz){
 let hx=false,hz=false
 for(let pass=0;pass<3 && dx*dx+dz*dz>1e-18;pass++){
  let best=1,bx=false,bz=false
  for(const [l,n,r,s] of blockers){
   let a=-Infinity,b=Infinity,c=-Infinity,d=Infinity
   if(dx>0){a=(l-out.x)/dx;b=(r-out.x)/dx}
   else if(dx<0){a=(r-out.x)/dx;b=(l-out.x)/dx}
   else if(out.x<=l||out.x>=r)continue
   if(dz>0){c=(n-out.z)/dz;d=(s-out.z)/dz}
   else if(dz<0){c=(s-out.z)/dz;d=(n-out.z)/dz}
   else if(out.z<=n||out.z>=s)continue
   const t=Math.max(a,c),exit=Math.min(b,d)
   if(t< -1e-10||t>best+1e-10||exit<=t+1e-10)continue
   if(t<best-1e-10){best=Math.max(0,t);bx=bz=false}
   bx||=a>=c-1e-10;bz||=c>=a-1e-10
  }
  if(!bx&&!bz){out.x+=dx;out.z+=dz;break}
  const advance=Math.max(0,best-SKIN/Math.hypot(dx,dz))
  out.x+=dx*advance;out.z+=dz*advance
  hx||=bx;hz||=bz
  dx=bx?0:dx*(1-advance);dz=bz?0:dz*(1-advance)
 }
 // Bit flags avoid allocations on the hot path.
 return Number(hx)+2*Number(hz)
}

export function walkingRig(ground=()=>0,onStep=()=>{}){
 const p={x:7.6,y:1.62,z:17.6,yaw:11.6*RAD,pitch:-4*RAD,roll:0}
 let f=0,s=0,vx=0,vz=0,traveled=0,phase=0,steps=0,bob=0,speed=0,lift=0
 function halt(){
  f=s=vx=vz=bob=speed=p.roll=0
  eye(0)
 }
 function eye(factor,dt=0){
  const rise=p.x>-8.48&&p.x<4.47&&p.z>-10 ? .19*smooth((-3.753-p.z)/.365) : 0
  const foot=phase*TAU, a=factor*bob
  const pack=ground(p.x,p.z)*(1-Math.min(1,rise/.19))
  // Climb with the drift at a rate set by time, and come to a true rest: 2 mm from level, standing still, is level.
  lift+=(pack-lift)*(factor===0?1:1-Math.exp(-dt*9))
  if(speed===0&&Math.abs(pack-lift)<.002)lift=pack
  p.y=1.62+Math.max(rise,lift*.82)+a*(.0058*Math.sin(foot)+.0018*Math.sin(foot*2-.60))
  p.roll=a*.00105*Math.sin(foot*.5)
 }
 function jump(x,z,yaw,pitch){
  p.x=x;p.z=z;p.yaw=yaw;p.pitch=pitch
  traveled=phase=steps=0
  halt()
 }
 function look(yawChange,pitchChange){
  p.yaw+=yawChange
  if(Math.abs(p.yaw)>TAU*3)p.yaw%=TAU
  p.pitch=clamp(p.pitch+pitchChange,-MAX_PITCH,MAX_PITCH)
 }
 function advance(dt,side,forward,running,hor,ver,headMotion){
  dt=clamp(dt,0,.100)
  if(!dt){eye(headMotion,dt);return}
  const norm=Math.max(1,Math.hypot(side,forward)),limit=running?RUN:WALK
  const tc=side*limit/norm,tf=forward*limit/norm,des=tc*tc+tf*tf
  // Circa 150 ms to a full walking pace. Release is faster (~7 cm at walking
  // speed), and a reversal brakes first instead of sliding past the new direction.
  const count=Math.max(1,Math.ceil(dt*120-1e-10)),h=dt/count
  for(let i=0;i<count;i++){
   if(hor||ver)look(hor*h*1.48,ver*h*1.01)
   if(!des&&s===0&&f===0){speed=vx=vz=0;bob=Math.max(0,bob-h*8.8);continue}
   const dot=tc*s+tf*f, cur=s*s+f*f
   const tau=!des?.041:dot<0?.037:des<cur?.062:.067
   const k=Math.exp(-h/tau),area=-tau*Math.expm1(-h/tau)
   const ds=tc*h+(s-tc)*area,df=tf*h+(f-tf)*area
   s=tc+(s-tc)*k;f=tf+(f-tf)*k
   const c=Math.cos(p.yaw),g=Math.sin(p.yaw)
   const x=p.x,z=p.z
   const hit=slide(p,ds*c-df*g,-df*c-ds*g)
   // Absorb normal speed upon collision so turning away is responsive, even
   // after leaning against a shelf or the pump at sprint pace.
   vx=hit&1?0:s*c-f*g
   vz=hit&2?0:-f*c-s*g
   if(hit){s=vx*c-vz*g;f=-vx*g-vz*c}
   if(!des&&s*s+f*f<.023*.023){s=f=vx=vz=0}
   const length=Math.hypot(p.x-x,p.z-z)
   speed=length/h
   traveled+=length
   const previous=phase
   const stride=.68+.21*smooth((speed-WALK)/(RUN-WALK))
   phase+=length/stride
   const fell=Math.floor(phase)-Math.floor(previous);steps+=fell
   if(fell>0){const l=steps%2===0,c=Math.cos(p.yaw),g=Math.sin(p.yaw),u=l?-.11:.11;onStep(p.x+u*c-.16*g,p.z-u*g-.16*c,-p.yaw,l)}
   // Distance advances the cadence (not keypresses), so blocked travel cannot bob.
   const desired=smooth(speed/.69)*(.73+.27*smooth(speed/RUN))
   bob+=clamp(desired-bob,-h*8.8,h*5.5)
  }
  eye(headMotion,dt)
 }
 return {p,halt,jump,look,advance,telemetry:()=>({x:p.x,z:p.z,speed,vx,vz,traveled,steps,bob,
  yaw:p.yaw,pitch:p.pitch,roll:p.roll,eye:p.y})}
}
