// WHAT stands there, and what comes loose. M is the engine; every call is explained in REFERENCE.md.
import {T,mat,glowing,merge,bar,tube,boards,drum,crate,wire,lantern} from '../../engine/kit.js'
import {CUE} from './script.mjs'

export function build(M){
 // Materials: finish, colour, roughness, metalness. The finish brings its own rust, cracks, dirt, and wet or snowy surface.
 const wood=mat('wood',0x6b543d,.88),dark=mat('wood',0x43352a,.9),tin=mat('sheet',0x9a9d9c,.42,.75),green=mat('paint',0x35564a,.5,.15),black=mat('plain',0x14130f,.6)

 // ---- The porch: a frame that stays, and four roof sheets that do not.
 const front=-3.3,posts=[-5.1,-3.4,-1.7]
 M.add(merge([
  ...posts.slice(0,2).map(x=>bar([x,0,front],[x,2.42,front],.11,.11)),
  bar([-5.25,2.47,front],[-3.3,2.47,front],.10,.14),
  bar([-5.2,2.66,-5.12],[-1.6,2.66,-5.12],.08,.10),
  ...[-5.0,-4.1,-3.2].map(x=>bar([x,2.66,-5.2],[x,2.50,front-.1],.055,.09))],dark))

 // M.sheet: held along its far edge, it flutters (rattle), peels (slip) and flies (go). All three are film seconds.
 ;[-1.95,-2.9,-3.8,-4.7].forEach((x,i)=>{const go=CUE.sheets[i]
  M.sheet({at:[x,2.76,-5.25],along:[0,-.10,1],length:2.15,width:.95,material:tin,seed:i+2,
   rattle:go-1.5,slip:go-.7,go,kick:[1.6,2.6,1.6],twist:[1.2,0,0],skip:['shed'],free:.6})})

 // M.beam: timber that bows, splits along its grain and loses its upper half.
 M.beam({a:[posts[2],0,front],b:[posts[2],2.42,front],w:.11,d:.11,cut:.45,bend:CUE.post-.7,go:CUE.post,material:dark,seed:4,
  lean:[.6,0,.8],kick:[1.0,.8,1.4],twist:[.4,0,-.5]})
 M.beam({a:[-3.3,2.47,front],b:[-1.55,2.47,front],w:.10,d:.14,cut:.2,bend:CUE.post-.5,go:CUE.post+.1,material:dark,seed:8,
  lean:[.3,-1,.3],kick:[.8,1.4,1.2],twist:[.8,.5,0]})

 // ---- The shed: board cladding, a door, a lit window.
 M.add(merge([
  ...boards({o:[-5.2,.02,-5.17],run:[0,2.66,0],step:[1,0,0],count:5,width:.125,thick:.03,up:[0,0,1],seed:3}),
  ...boards({o:[-3.65,.02,-5.17],run:[0,2.66,0],step:[1,0,0],count:4,width:.143,thick:.03,up:[0,0,1],seed:5}),
  ...boards({o:[-3.05,.02,-5.17],run:[0,1.0,0],step:[1,0,0],count:7,width:.137,thick:.03,up:[0,0,1],seed:6}),
  ...boards({o:[-2.05,.02,-5.17],run:[0,2.66,0],step:[1,0,0],count:3,width:.142,thick:.03,up:[0,0,1],seed:7}),
  ...boards({o:[-1.57,.02,-9.2],run:[0,2.66,0],step:[0,0,1],count:27,width:.142,thick:.03,up:[1,0,0],seed:9})],wood))
 M.add(merge(boards({o:[-4.53,.03,-5.24],run:[0,2.02,0],step:[1,0,0],count:6,width:.143,thick:.035,up:[0,0,1],seed:8,ragged:0}),green))
 const glass=new T.Mesh(new T.PlaneGeometry(1,.9),M.glow(glowing(0xff9c46,1.1),'lamps'));glass.position.set(-2.55,1.5,-5.26);glass.userData.airy=true;M.world.add(glass)   // M.glow ties it to a lamp group
 M.add(merge([-3.03,-2.55,-2.07].map(x=>bar([x,1.05,-5.18],[x,1.95,-5.18],.05,.06)).concat([1.07,1.5,1.93].map(y=>bar([-3.05,y,-5.18],[-2.05,y,-5.18],.05,.05))),green))
 lantern(M,[-2.9,2.44,-4.3],{shade:green,seed:2})

 // ---- In the yard: a burning drum, crates, a pole and its wires.
 M.add(drum({at:[-1.05,0,-4.1],m:mat('metal',0x6a3b26,.75,.5)}))
 M.fire({p:[-1.05,.75,-4.1],height:.9,radius:.24,group:'fire'})
 M.add(crate({at:[-.35,0,-1.7],size:[.8,.5,.6],yaw:.3,m:wood,seed:3}),crate({at:[-.30,.52,-1.72],size:[.55,.38,.45],yaw:-.2,m:dark,seed:6}))
 const poles=[5,-9,-24,-42],lines=[-.55,.55]
 M.add(merge(poles.flatMap(z=>[tube([4.6,-.2,z],[4.6,6.6,z],.12,.09),bar([3.9,6.2,z],[5.3,6.2,z],.09,.10)]),dark))
 for(let i=0;i<poles.length-1;i++)for(const x of lines)wire(M,[4.6+x,6.28,poles[i]],[4.6+x,6.28,poles[i+1]],{sag:.5,r:.008,m:black,swing:.35,seed:i*3+x})

 // Sparks where the wire tears at the shed as the power goes: [time, x,y,z, direction, count, speed]
 M.burst.spark.push([CUE.dark,-1.6,2.7,-5.1,.4,.5,.6,40,3])
}
