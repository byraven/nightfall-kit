// Nightfall / film: one unbroken take through one pair of eyes. Everything here is a pure function of film time (s).
export const FPS=24,DURATION=38.5
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t
const hs=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)}
// Monotone cubic through [t,v] keys: no overshoot, so a light level never dips below what was written.
export function track(K){const n=K.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]))
 for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
 return t=>{if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=0;while(t>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],u=(t-K[i][0])/h,a=u*u*u,b=u*u
  return (2*a-3*b+1)*K[i][1]+(a-2*b+u)*h*m[i]+(-2*a+3*b)*K[i+1][1]+(a-b)*h*m[i+1]}}

// ---- cues, seconds
export const CUE={reveal:7.6,blast:13.6,tear:[17.0,20.5,23.7],gas:21.9,sign:19.0,lift:27.2,door:31.6,dead:33.1,truck:33.4,glass:36.9,black:37.62}
// Extra lamps, same row format as the baked rig: [x,y,z, r,g,b, dx,dy,dz, angle, penumbra, cutoff, jitter xyz]
export const HAZARD=[10.02,.92,20.62],STREET=[10.35,6.05,16.9],LANTERN=[1.5,1.16,-5.02]
export const LAMPS=[
 [...HAZARD,11,4.6,.5,0,0,0,0,0,11,0,0,0],
 [...STREET,62,54,40,.06,-1,-.03,.86,.75,14,0,0,0],
 [...LANTERN,5.4,3.0,1.05,0,0,0,0,0,7,0,0,0]]
const blink=t=>{const p=(t*1.42+.1)%1;return ss(0,.06,p)*(1-ss(.46,.56,p))}

// ---- weather
const white=track([[0,34],[2.4,50],[4.0,24],[5.2,32],[6.5,12],[8.0,2.0],[10.5,.75],[13,.9],[15.4,2.2],[17.4,.7],[21,.6],[24,.9],[26,.5],[29,.55],[31.4,.9],[33.4,.8],[35.6,1.0],[36.8,1.4],[37.4,3],[37.7,6]])
export const gust=track([[0,1.35],[3,1.65],[6,1.4],[8.6,.95],[12,.95],[13.6,1.15],[17,1.45],[22,1.6],[28,1.9],[31.5,2.0],[36.5,2.3],[38.5,2.5]])
const clear=track([[0,.10],[7,.12],[9.5,.95],[13,.85],[16,.50],[20,.75],[24,.55],[28,.60],[32,.50],[36,.50],[38,.30]])
const day=track([[0,1.18],[4,1.02],[7,.68],[10,.56],[14,.52],[20,.48],[27,.44],[32,.42],[36,.40],[37.7,.60]])
const halo=track([[0,.30],[6,.32],[8.6,.75],[14,.60],[18,.38],[22,.34],[30,.24],[38,.22]])
// The mains: hesitates, dies with the transformer, comes back short, browns out for good.
const mains=track([[0,1],[13.55,1],[13.6,1.35],[13.72,.02],[14.7,.02],[14.8,.55],[14.88,.05],[15.25,.05],[15.33,.8],[15.42,.25],[15.7,.9],[17,.92],[18.7,.90],[19.0,.42],[19.5,.86],[27.0,.8],[27.3,.2],[27.6,.6],[28.6,.5],[33.0,.5],[33.12,.0],[33.4,.32],[33.5,0],[39,0]])
export const arc=t=>{const age=t-CUE.blast,on=.62;const k=age<0||age>on?0:(age<.13?1:.35+.65*hs(Math.floor(t*31)))*(1-age/on*.4);const b=t-20.4,k2=b<0||b>.3?0:.35*hs(Math.floor(t*37));return age>=0&&age<6.5?{n:3,age,k:Math.max(k,k2)*2.6}:{n:4,age:-1,k:0}}
const hit=(t,at,s)=>{const a=t-at;return a<0||a>1.4?0:s*(Math.exp(-a*13)+.75*Math.exp(-Math.abs(a-.16)*20)+.4*Math.exp(-Math.abs(a-.45)*9))}
const FX=track([[0,66],[8,60],[14,52],[20,43],[26,36],[29,34],[31,32],[33,25],[34.4,18.5],[35.6,16.5],[36.6,14],[37.6,10]]),FZ=track([[0,-170],[8,-140],[14,-108],[20,-80],[26,-54],[29,-34],[31,-14],[33,10],[34.4,22],[35.6,21.5],[36.6,18],[37.6,11]]),FW=track([[0,11],[12,11],[20,9.6],[26,8.6],[31,8.2],[38,8]])
export function funnel(t){return [FX(t)+1.6*Math.sin(t*.7),FZ(t),ss(6.8,9.6,t),FW(t)]}
const STEP=1/120,N=Math.ceil(45/STEP),spin=new Float32Array(N+1),B=[0,1,2].map(()=>new Float32Array(N+1))
// Ambient wind is the storm's own until the funnel owns the lot; then everything leans toward it.
export function wind(t,x=6,z=6){const g=gust(t),[cx,cz]=funnel(t),dx=cx-x,dz=cz-z,r=Math.hypot(dx,dz)+1,k=ss(60,14,r)*.85,ux=dx/r,uz=dz/r,tx=-uz,tz=ux
 const w=[8.6*g*1.25,-1.55*(1.1-.35*k),-3.4*g*1.25],v=8.5*g
 return [mix(w[0],v*(ux*.55+tx*.84),k),mix(w[1],1.6,k),mix(w[2],v*(uz*.55+tz*.84),k)]}
for(let i=1;i<=N;i++){const t=i*STEP-2,w=wind(t);for(let a=0;a<3;a++)B[a][i]=B[a][i-1]+w[a]*STEP;spin[i]=spin[i-1]+STEP*(1.05+.55*ss(20,34,t))}
const at=(A,t)=>{const u=cl((t+2)/STEP,0,N-1),i=Math.floor(u);return A[i]+(A[i+1]-A[i])*(u-i)}
export const blow=t=>B.map(A=>at(A,t))
export function weather(t){
 const f=hit(t,9.3,.55)+hit(t,16.0,.8)+hit(t,23.3,.6)+hit(t,26.3,1)+hit(t,30.2,.6)+hit(t,34.75,.42)
 const q=.92+.05*Math.sin(t*13.1)+.03*Math.sin(t*31.7)
 return {gust:gust(t),white:white(t),clear:clear(t),day:day(t),sun:.80,power:mains(t)*(t>17?q:1),inner:t<33?.35+.65*Math.min(1,mains(t)):mains(t),flash:Math.min(1,f),vortex:funnel(t),spin:at(spin,t),halo:halo(t),gas:t<CUE.gas?1:t<CUE.gas+.35?hs(Math.floor(t*30)):0,name:t<CUE.sign-.5?1:t<CUE.sign+.5?hs(Math.floor(t*27)):0,
  iris:mix(1,1.22,ss(31.4,33,t))*mix(1,1.25,ss(33.2,34.6,t))}
}
export function lampLevel(t,i){return i===0?blink(t):i===1?(t<CUE.blast?(.38+.52*ss(6.5,9,t))+.1*Math.sin(t*47)*hs(Math.floor(t*9)):t<CUE.blast+.05?2:0):.86+.10*Math.sin(t*7.3)+.05*Math.sin(t*17.9)}
export {blink}

// ---- the walker. Feet first: a route in time, then the body on top of it, then the head.
const RX=track([[0,13.45],[3.6,12.9],[6.8,11.85],[8.3,11.2],[11,10.65],[13.4,9.75],[14.6,9.55],[17.6,8.3],[20,7.6],[21.9,7.05],[24.9,6.15],[27,5.5],[28.7,5.2],[29.6,5.05],[31.2,4.15],[32.2,3.55],[32.9,3.42],[33.7,3.50],[34.6,3.62],[36.6,3.60],[38,3.55]])
const RZ=track([[0,26.2],[3.6,23.4],[6.8,19.6],[8.3,17.9],[11,16.4],[13.4,14.6],[14.6,14.1],[17.6,10.9],[20,8.9],[21.9,7.3],[24.9,5.0],[27,2.9],[28.7,1.5],[29.6,.7],[31.2,-2.4],[32.2,-4.25],[32.9,-5.35],[33.7,-5.0],[34.6,-4.36],[36.6,-4.30],[38,-4.8]])
const soft=(K,w)=>{const f=track(K);return t=>{let s=0,n=0;for(let i=-6;i<=6;i++){const k=Math.exp(-i*i/11);s+=k*f(t+i*w/6);n+=k}return s/n}}
const YAW=soft([[0,-18],[2,-9],[4.2,-12],[6,-17],[7.6,-9],[9,4],[10.8,12],[12.6,6],[13.6,1],[14.5,3],[15.8,5],[17.0,-10],[18.2,-27],[19.30,-26],[20.0,-3],[20.6,12],[21.2,9],[21.9,17],[22.7,28],[23.6,18],[24.5,-15],[25.4,-9],[26.4,4],[27.4,14],[28.4,22],[29.4,30],[30.3,10],[31.2,-14],[32.1,-20],[32.7,-34],[33.3,-108],[33.95,-198],[34.6,-218],[35.6,-215],[36.6,-212],[38,-208]],.30)
const PIT=soft([[0,-4],[2,1],[4.2,1.5],[6,4],[7.6,6],[9,10],[10.8,13],[12.6,10],[14.3,14],[16,9],[17.7,13],[19.1,15],[19.8,21],[20.5,18],[21.2,10],[21.9,11],[22.7,14],[23.6,11],[24.5,23],[25.4,14],[26.4,9],[27.4,20],[28.4,27],[29.4,18],[30.3,8],[31.2,1],[32.1,-7],[32.8,-3],[33.6,2],[34.6,9],[35.6,12],[36.6,9],[38,5]],.30)
const osc=(t,f,p)=>.55*Math.sin(t*f+p)+.30*Math.sin(t*f*2.17+p*1.9)+.15*Math.sin(t*f*4.6+p*3.1)
// Shoves: the wind takes a shoulder, the body catches itself. [time, strength]
const SHOVE=[[1.5,.8],[4.7,1.1],[7.2,-.7],[12.2,.6],[16.5,1.0],[17.9,.4],[20.6,1.0],[23.1,-.8],[25.0,1.0],[27.7,1.3],[29.1,-1.1],[30.6,1.2]]
const shove=t=>SHOVE.reduce((s,[a,k])=>{const u=t-a;return u<0||u>3?s:s+k*Math.exp(-2.1*u)*Math.sin(4.4*u)*1.6},0)
// Ducks: fast down, slow up. [time, depth]
const DUCK=[[CUE.blast,1],[19.75,.85],[21.3,.35],[25.95,1.15],[28.0,.55],[32.0,.35],[35.6,.4],[37.2,.8]]
const duck=t=>DUCK.reduce((s,[a,k])=>{const u=t-a;return u<0||u>2.4?s:s+k*(1-Math.exp(-u*16))*Math.exp(-u*1.9)},0)
const speed=t=>Math.hypot(RX(t+.05)-RX(t-.05),RZ(t+.05)-RZ(t-.05))/.1
const PH=new Float32Array(46*60+1);for(let i=1;i<PH.length;i++)PH[i]=PH[i-1]+speed(i/60)/60/(.60+.10*Math.min(1.4,speed(i/60)))
const phase=t=>{const u=cl(t*60,0,PH.length-2),i=u|0;return PH[i]+(PH[i+1]-PH[i])*(u-i)}   // counts steps
export const footfalls=()=>{const a=[];for(let i=1;i<DURATION*240;i++){const p=phase((i-1)/240),q=phase(i/240);if(Math.floor(q)>Math.floor(p))a.push({t:i/240,x:RX(i/240),z:RZ(i/240),v:speed(i/240)})}return a}
let ground=null
function prepare(height){const n=DURATION*30+90,h=[];for(let i=0;i<n;i++)h.push(height(RX(i/30),RZ(i/30)));ground=h.map((_,i)=>{let s=0,w=0;for(let k=-14;k<=14;k++){const j=cl(i+k,0,n-1),q=Math.exp(-k*k/60);s+=h[j]*q;w+=q}return s/w})}
export function pose(t,height){
 if(!ground)prepare(height)
 const u=cl(t*30,0,ground.length-2),gi=u|0,floor=ground[gi]+(ground[gi+1]-ground[gi])*(u-gi)
 const v=Math.min(1,speed(t)/.9),p=phase(t),k=Math.floor(p),f=p-k,side=k%2?1:-1,amp=.75+.55*hs(k*1.7)
 // One step in deep snow: sink on the plant, haul up through the middle, small jolt where the heel lands.
 const bob=(-.030*Math.cos(f*Math.PI*2)-.016*Math.exp(-f*9))*amp*v,sway_=side*.026*Math.sin(f*Math.PI)*v,g=gust(t),room=ss(31.9,32.8,t),wild=(1-.75*room)*(.55+.45*g)
 const sh=shove(t)*(1-room),dk=duck(t),tr=(.10+.10*g)*(1-.8*room)*(Math.sin(t*21)+.7*Math.sin(t*31+1))*.30
 const shock=ss(CUE.lift-.4,CUE.lift+1.4,t)*(1-ss(30,32,t))
 const y=YAW(t),q=Math.PI/180,rx=Math.cos(y*q),rz=Math.sin(y*q)
 const lat=sway_+.13*sh+.018*osc(t,.9,.4)
 return {x:RX(t)+rx*lat*.6+.10*sh,y:floor+1.63+bob-.24*dk-.05*Math.abs(sh)*.6+.010*osc(t,1.25,2.1),z:RZ(t)+rz*lat*.6-.03*sh,
  yaw:y+wild*(1.25*osc(t,.83,1.2)+.30*osc(t,3.3,.2))+1.9*sh+.45*side*Math.sin(f*Math.PI)*v+tr*.6+shock*.34*Math.sin(t*22),
  pitch:PIT(t)+wild*(.95*osc(t,.97,.3)+.24*osc(t,3.9,2.2))-8.5*dk-.62*Math.cos(f*Math.PI*2-.6)*amp*v+tr+shock*.40*Math.sin(t*19+1),
  roll:wild*.8*osc(t,.61,2.7)+3.1*sh+.55*side*Math.sin(f*Math.PI-.3)*v+1.6*dk*Math.sin(t*3)+tr*.4,
  fov:63-2.5*ss(33,36,t)}
}
// Everything outdoors breathes hard; inside it slows.
export const breath=t=>.85*(1-.55*ss(32.5,34,t))

// Eyes settle on the station, on the shelves for a breath, then out through the door again.
const FOCUS=track([[0,13],[31.4,13],[32.2,3.2],[33.4,3.2],[34.2,13],[39,13]])
export const focus=t=>FOCUS(t)
