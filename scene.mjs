// Nightfall scene: the ONE source of truth for geometry, materials, sun and the camera walk.
// Everything is boxes in metres (Y up). Windows are gaps; mullions are thin boxes, so the
// sun draws a window grid on the floor and the baker sees exactly the same holes.
//
//   node scene.mjs            -> writes scene.json (viewer) and scene.txt (C++ baker)
//
// Edit this file, then run ./make.sh (it rebuilds, re-bakes and renders).

import { writeFileSync } from "node:fs";
import { HEADLAMP, FIRE } from "./aftermath-layout.js";

// ---- seeded random (same seed -> same debris, same film) ----
let seed = 20261213;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const range = (a, b) => a + (b - a) * rnd();

// ---- materials: id -> albedo used by the baker; the viewer maps id -> procedural textures ----
export const MATERIALS = [
  { name: "concrete", albedo: [0.42, 0.38, 0.33], rough: 0.9 },  // 0 floor
  { name: "plaster",  albedo: [0.55, 0.50, 0.42], rough: 0.95 }, // 1 walls
  { name: "tile",     albedo: [0.36, 0.52, 0.48], rough: 0.55 }, // 2 pool tiles
  { name: "frame",    albedo: [0.10, 0.09, 0.08], rough: 0.6 },  // 3 window steel, trusses
  { name: "wood",     albedo: [0.38, 0.26, 0.16], rough: 0.8 },  // 4 planks, debris
  { name: "rubble",   albedo: [0.45, 0.36, 0.30], rough: 0.95 }, // 5 bricks, fallen plaster
  { name: "snow",     albedo: [0.80, 0.85, 0.90], rough: 0.8 },  // 6 settled snow
];

const boxes = [];
const box = (min, max, mat) => boxes.push({ min, max, mat });

function block(x,y,z,w,h,d,m=3){box([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],m)}
block(2,-.21,0,36,.2,34,6)
block(-2,0,-7,13,.19,6,0)
block(-2,.19,-9.9,13,3.4,.2,1)
for(let x of [-8.4,4.4])block(x,.19,-7,.2,3.4,6,1)
block(-2,3.59,-7,13.6,.28,6.8,0)
block(-2,2.94,-4,13,.65,.24,1)
block(-3,.19,-4,11,.53,.22,2)
for(let i=0;i<10;i++)block(-8.3+i*1.4,.19,-4,.09,2.75,.12)
block(-5,.2,-5.9,4,1,.6,4)
for(let x of [-3,2.7]){
 block(x,0,0,2.35,.16,1.12,0)
 block(x+.58,.16,0,.33,3.59,.33,1)
 block(x-.35,.16,0,.84,1.65,.55)
}
for(let i=0;i<24;i++)if(![0,1,5,19,20,21].includes(i))block(-6.9+i*.6,3.74,0,.59,.14,7,1)
for(let z of [-3.44,3.44,0])block(0,3.64,z,14.5,.43,.16)
for(let x of [-7.17,7.17])block(x,3.64,0,.16,.43,7)
// Only rays see these envelopes; the visible folded skins are authored in station.js.
// Their shallow volume replaces the missing optical part of the old structural proxy.
const canopyOpticalBodies=[]
const opaque=(lo,hi,m=3)=>canopyOpticalBodies.push({min:lo,max:hi,mat:m})
const seam=[-7.24,-6.61,-5.20,-3.84,-2.49,-1.15,.21,1.60,3.00,4.37,5.82,6.93,7.24]
for(let i=0;i<seam.length-1;i++){
 const x0=seam[i]+.010+(i===10?.042:0),x1=seam[i+1]-.010-(i===10?.035:0)
 if(x1>x0)opaque([x0,3.666,3.515],[x1,4.064,i>=10?3.572:3.584])
}
for(let i=0;i<24;i++){
 const x=-6.9+i*.60
 if([0,1,5,19,20,21].includes(i))continue
 opaque([x-.268,3.644,-3.37],[x+.262,3.666,i===22?2.58:3.40])
}
// Settled snow on the roof and the surviving canopy decks bounces daylight into every gap.
opaque([-8.7,3.875,-10.3],[4.7,3.93,-3.7],6)
for(let i=0;i<24;i++)if(![0,1,5,19,20,21].includes(i))opaque([-6.9+i*.6-.29,3.885,-3.45],[-6.9+i*.6+.29,3.95,3.45],6)
// The old sky was a sphere with a 300 m radius. Keep the initial 7.60/1.62/17.60 view
// but use its *visible* lunar bearing for direct light, volumetrics and every indirect bounce.
const skyDir=[.42,.204,-1], bearing=skyDir.map((d,i)=>d/Math.hypot(...skyDir)-[7.60,1.62,17.60][i]/300)
// Storm daylight: a pale sun low behind the station, most of the light arriving from the cloud itself.
const SUN={skyDir,dir:bearing.map(v=>v/Math.hypot(...bearing)),color:[1,.90,.76],intensity:1.42}
const SKY={zenith:[.215,.270,.335],horizon:[.300,.352,.410],ground:[.20,.225,.25],intensity:1}
const CAMERA={seconds:22,fps:30,fov:50}
// Light rig shared with the baker. station.js / goods.js create the same lights in real time;
// the baker uses them for every bounce (first-hit direct light stays real time).
// [x,y,z, r,g,b (colour*candela), dirX,dirY,dirZ (0 = omni), angle, penumbra, cutoff, jitterX,jitterY,jitterZ]
// Fixture hex labels are sRGB (as with THREE.Color(hex)). Bake and scatter in linear light.
const srgb=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
const hex=(h,i)=>[h>>16&255,h>>8&255,h&255].map(v=>srgb(v/255)*i)
const LAMPS=[]
for(const x of [-6,-2.8,3.3])LAMPS.push([x,3.385,1,...hex(0xf6efe2,12),0,-1,.065,1.16,.9,0,.75,0,.1])
for(const x of [-3.7,-1.1,1.4])LAMPS.push([x,4.38,3.93,...hex(0xff300c,22),0,0,0,0,0,9.5,1.1,.35,0])
LAMPS.push([9.16,3.42,-1.48,...hex(0xffac46,11),0,0,0,0,0,8,.5,.3,.1])
// Shop dramaturgy: the one warm room in the storm. It has to read through frosted glass from the road, so the
// tungsten pools burn against daylight; the service pocket stays cool.
const aim=(x,y,z,h,i,tx,ty,tz,angle,pen,cutoff=0,jx=.12,jz=.12)=>
 LAMPS.push([x,y,z,...hex(h,i),tx-x,ty-y,tz-z,angle,pen,cutoff,jx,0,jz])
aim(-6.5,2.49,-5.25,0xffbe86,19,-6.25,1.0,-5.74,.94,.76,4.8)
aim(-3.5,2.49,-5.25,0xffc790,36,-3.68,1.15,-5.79,.80,.66,4.9)
aim(-.5,2.49,-5.25,0xffb87c,24,-.69,.81,-4.47,.88,.76,4.5)
aim(2.5,2.49,-5.25,0xffb478,15,2.96,.45,-5.30,.88,.82,4.5)
aim(-6,2.56,-7.28,0xffbd80,15,-6,1.0,-7.69,.92,.79,4.0)
aim(-2,2.56,-7.28,0xcce8ec,6.5,-2,.7,-7.65,.84,.77,4.0)
aim(.9,2.56,-7.28,0xffbd80,14,1.09,.7,-7.46,.88,.79,4.2)
LAMPS.push([2.21,1.94,-6.12,...hex(0x91daeb,2.15),0,0,0,0,0,3.6,.4,.6,.1])
// Aged linear service fixture, and moon spill through the actual right aperture.
aim(-4.72,2.86,-8.02,0xccedde,7.2,-4.72,1.06,-8.62,.87,.88,4.1,.62,.055)
aim(7.25,3.88,-.12,0x91bdd2,34.0,2.30,.39,-5.95,.37,.84,9.6,.52,.33)
// Folded gooseneck on the notice board: a short optical throw, no change in entry framing.
aim(2.51,2.556,-3.460,0xffc284,8.5,2.49,1.51,-3.84,1.10,.9,5.2,.051,.038)
// Utility light on the rear service wall, aligned with the ribbed glass in afterhours.js.
aim(3.477,2.889,-9.637,0xffc283,.86,3.477,2.23,-9.723,1.24,.78,2.65,.056,.034)
// The two lights that say someone is alive: the pickup's last headlamp and the drum fire.
aim(...HEADLAMP.pos,0xffd49a,95,...HEADLAMP.aim,.44,1,30,.05,.05)
LAMPS.push([FIRE.x,FIRE.y+.12,FIRE.z,...hex(0xff7a28,11),0,0,0,0,0,10,.12,.15,.12])
// The board and cooler silhouettes are now visible to indirect bounces.
opaque([1.900,.239,-4.041],[3.096,2.802,-3.848],4)
for(const x of [1.28,2.46])opaque([x-.581,.208,-7.929],[x+.581,2.706,-6.969],3)
opaque([3.072,.267,-7.893],[4.207,1.034,-6.964],3)
// Irradiance probes (ambient cube) for everything that has no lightmap: props, pumps, goods.
const PROBES={min:[-10.5,.05,-11],step:.35,dim:[67,15,53]}
export const SCENE={materials:MATERIALS,boxes,sun:SUN,sky:SKY,camera:CAMERA,lamps:LAMPS,probes:PROBES,bounds:{min:[-16,0,-16],max:[20,9,16]}}
if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL("./scene.json", import.meta.url), JSON.stringify(SCENE));
  const t = [];
  const share=process.env.NF_LIGHT||'all',day=share==='lamps'?0:1; // light is additive: bake the day and the lamps apart
  t.push(`sun ${SUN.dir.join(" ")} ${SUN.color.map((c) => c * SUN.intensity * day).join(" ")}`);
  t.push(`sky ${[...SKY.zenith, ...SKY.horizon, ...SKY.ground].map((c) => c * SKY.intensity * day).join(" ")}`);
  for (const m of MATERIALS) t.push(`mat ${m.albedo.join(" ")}`);
  for (const b of boxes) t.push(`box ${b.min.join(" ")} ${b.max.join(" ")} ${b.mat}`);
  for (const b of canopyOpticalBodies) t.push('occluder '+b.min.join(" ")+' '+b.max.join(" ")+' '+b.mat);
  if(share!=='day')for (const l of LAMPS) t.push(`lamp ${l.join(" ")}`);
  t.push(`probes ${[...PROBES.min,PROBES.step,...PROBES.dim].join(" ")}`);
  writeFileSync(new URL("./scene.txt", import.meta.url), t.join("\n") + "\n");
  console.log(`scene: ${boxes.length} boxes`);
}
