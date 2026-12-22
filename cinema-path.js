// Nightfall / whiteout: a 30-second tour on rails. Each shot also owns its stretch of storm time, so the arc,
// the gusts and the sun land where the camera is looking. Poses are [x, y, z, yaw, pitch, fov].
const FPS=24
const SHOTS=[
 {id:'road',   s:6.0,at:19.1,from:[8.0,1.62,18.6,-12.0,-3.6,48],to:[7.0,1.42,15.6,-13.6,-2.0,45],arc:[-.10,.03,0]},   // the transformer lets go at 20.3
 {id:'wreck',  s:4.6,at:9.6, from:[7.7,1.34,8.5,74,-9,47],     to:[8.7,1.50,9.7,63,-5.0,47],     arc:[-.12,.05,0]},   // one headlamp still burning
 {id:'fire',   s:4.6,at:11.6,from:[9.05,1.12,4.45,-72,2.0,43],to:[10.1,1.34,5.7,-63,2.4,43],     arc:[0,-.03,.06]},
 {id:'door',   s:4.8,at:2.0, from:[1.95,1.60,-.55,13,-3,48],   to:[3.45,1.62,-1.75,-1,-4,45],    arc:[-.06,.02,0]},
 {id:'shelter',s:4.4,at:6.4, from:[3.45,1.66,-4.62,-64,-5,53], to:[1.75,1.58,-4.80,-76,-4,50],   arc:[0,.02,.03]},
 {id:'whiteout',s:5.6,at:51, from:[-9.0,1.45,7.4,41,6.5,50],   to:[-10.9,1.75,9.7,37,4.6,50],    arc:[.10,.06,0]},
]
let at=0
for(const s of SHOTS){s.start=at;at+=s.s}
export const filmDuration=at
export const filmCuts=Object.freeze([...SHOTS.map(s=>s.start),at])
export const filmCutFrames=Object.freeze(filmCuts.map(x=>Math.round(x*FPS)))
const shotAt=t=>{const q=Math.max(0,Math.min(filmDuration-1e-4,t));return SHOTS.findLast(s=>q>=s.start-1e-6)}
export const filmSceneTime=t=>{const s=shotAt(t);return s.at+t-s.start}
export function filmPose(t){
 const s=shotAt(t),u=Math.max(0,Math.min(1,(t-s.start)/s.s)),q=u+(u*u*(3-2*u)-u)*.5
 const [x,y,z,yaw,pitch,fov]=s.from.map((a,i)=>a+(s.to[i]-a)*q+(s.arc[i]||0)*4*q*(1-q))
 // A breath of handheld, slow enough to feel carried rather than shaken.
 const T=s.at+t-s.start,w=(f,p)=>Math.sin(T*f+p)*.6+Math.sin(T*f*2.13+p*1.7)*.4
 return {x:x+.010*w(1.1,.4),y:y+.012*w(1.37,2.1),z,yaw:yaw+.16*w(.83,1.2),pitch:pitch+.12*w(.97,.3),roll:.22*w(.61,2.7),fov}
}
