// Nightfall engine: one pair of eyes. Feet first (a route in time), then the body on top, then the head. Node-safe.
import {cl,ss,hs,osc,track,soft} from './time.mjs'
/* path: [[t,x,z],...] · look: [[t,yaw,pitch],...] degrees, yaw 0 looks to -z, + to the right · fov: number or keys
   shove: [[t,strength],...] a gust takes the shoulder · duck: [[t,depth],...] fast down, slow up · quake: [[t0,t1,strength],...] the ground shakes
   focus: metres, number or keys · eye: height of the eyes · sink: how deep each step works (1 deep snow or sand, .5 hard floor) */
export function walker({path,look,seconds,air,fov=63,shove=[],duck=[],quake=[],focus=12,eye=1.63,sink=1,breath=()=>.85,calm=()=>0}){
 const keys=v=>typeof v==='number'?()=>v:track(v)
 const RX=track(path.map(k=>[k[0],k[1]])),RZ=track(path.map(k=>[k[0],k[2]])),YAW=soft(look.map(k=>[k[0],k[1]])),PIT=soft(look.map(k=>[k[0],k[2]])),FOV=keys(fov),FOCUS=keys(focus)
 const shoved=t=>shove.reduce((s,[a,k])=>{const u=t-a;return u<0||u>3?s:s+k*Math.exp(-2.1*u)*Math.sin(4.4*u)*1.6},0)
 const ducked=t=>duck.reduce((s,[a,k])=>{const u=t-a;return u<0||u>2.4?s:s+k*(1-Math.exp(-u*16))*Math.exp(-u*1.9)},0)
 const shaken=t=>quake.reduce((s,[a,b,k])=>s+k*ss(a-.15,a+.35,t)*(1-ss(b,b+1.2,t)),0)
 const speed=t=>Math.hypot(RX(t+.05)-RX(t-.05),RZ(t+.05)-RZ(t-.05))/.1
 const PH=new Float32Array(Math.ceil(seconds+4)*60+1);for(let i=1;i<PH.length;i++)PH[i]=PH[i-1]+speed(i/60)/60/(.60+.10*Math.min(1.4,speed(i/60)))
 const phase=t=>{const u=cl(t*60,0,PH.length-2),i=u|0;return PH[i]+(PH[i+1]-PH[i])*(u-i)}
 let floor_=null
 function prepare(height){const n=Math.ceil(seconds*30)+90,h=[];for(let i=0;i<n;i++)h.push(height(RX(i/30),RZ(i/30)));floor_=h.map((_,i)=>{let s=0,w=0;for(let k=-14;k<=14;k++){const j=cl(i+k,0,n-1),q=Math.exp(-k*k/60);s+=h[j]*q;w+=q}return s/w})}
 return {seconds,breath,focus:FOCUS,speed,at:t=>[RX(t),RZ(t)],
  footfalls(){const a=[];for(let i=1;i<seconds*240;i++){if(Math.floor(phase(i/240))>Math.floor(phase((i-1)/240)))a.push({t:i/240,x:RX(i/240),z:RZ(i/240),v:speed(i/240)})}return a},
  pose(t,height){
   if(!floor_)prepare(height)
   const u=cl(t*30,0,floor_.length-2),i=u|0,floor=floor_[i]+(floor_[i+1]-floor_[i])*(u-i)
   const v=Math.min(1,speed(t)/.9),p=phase(t),k=Math.floor(p),f=p-k,side=k%2?1:-1,amp=(.75+.55*hs(k*1.7))*sink
   const bob=(-.030*Math.cos(f*Math.PI*2)-.016*Math.exp(-f*9))*amp*v,sway=side*.026*Math.sin(f*Math.PI)*v,g=air.gust(t),room=calm(t),wild=(1-.75*room)*(.55+.45*g)
   const sh=shoved(t)*(1-room),dk=ducked(t),tr=(.10+.10*g)*(1-.8*room)*(Math.sin(t*21)+.7*Math.sin(t*31+1))*.30,q=shaken(t)
   const y=YAW(t),r=Math.PI/180,rx=Math.cos(y*r),rz=Math.sin(y*r),lat=sway+.13*sh+.018*osc(t,.9,.4)
   return {x:RX(t)+rx*lat*.6+.10*sh*air.dir[0],y:floor+eye+bob-.24*dk-.03*Math.abs(sh)+.010*osc(t,1.25,2.1),z:RZ(t)+rz*lat*.6+.10*sh*air.dir[1],
    yaw:y+wild*(1.25*osc(t,.83,1.2)+.30*osc(t,3.3,.2))+1.9*sh+.45*side*Math.sin(f*Math.PI)*v+tr*.6+q*.34*Math.sin(t*22),
    pitch:PIT(t)+wild*(.95*osc(t,.97,.3)+.24*osc(t,3.9,2.2))-8.5*dk-.62*Math.cos(f*Math.PI*2-.6)*amp*v+tr+q*.40*Math.sin(t*19+1),
    roll:wild*.8*osc(t,.61,2.7)+3.1*sh+.55*side*Math.sin(f*Math.PI-.3)*v+1.6*dk*Math.sin(t*3)+tr*.4,fov:FOV(t)}}}
}
