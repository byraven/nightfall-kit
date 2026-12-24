// WHERE. Pure data: metres, y is up, the camera looks toward -z. The light baker and the viewer both read this file.
// After changing walls, lamps, sun or ground:  python3 nf.py bake <film> --quick
import {weatherOf} from '../../engine/weather.mjs'

// One tin-roofed shed in a flooded yard. Replace it with your own place.
const shed={x0:-5.2,x1:-1.6,z0:-9.2,z1:-5.2,h:2.7},wall=.12

export const PLACE={
 weather:weatherOf('rain'),          // snow · sand · rain · ash · dust, or weatherOf('rain',{wind:11}) to change a value
 event:'funnel',                     // the big thing in the sky: 'funnel' · 'wall' · null. script.mjs moves it
 bodyColor:[.36,.40,.46],            // its colour

 sun:{dir:[.55,.26,-.80],color:[1,.80,.60],power:1.5},   // dir points at the sun
 ground:{lo:[-15,-22],hi:[15,14]},   // the lit ground around the walk; it runs on to the horizon by itself
 region:{x:-16,z:-24,size:38},       // the square where drifts, puddles and footprints are worked out
 bareGround:[.105,.090,.074],
 pools:[[2.9,-1.0,2.3,1.9],[-2.6,1.6,1.8,1.3],[4.4,-7.5,2.8,3.4]],   // water: [x, z, radius x, radius z]

 // Walls are boxes. Their light is baked, so they get soft shadows and bounced colour.
 materials:[{name:'planks',albedo:[.25,.20,.155],rough:.9,texture:'wood',finish:'wood'}],
 boxes:[
  {lo:[shed.x0,0,shed.z0],hi:[shed.x1,shed.h,shed.z0+wall],mat:'planks'},                          // back
  {lo:[shed.x0,0,shed.z0],hi:[shed.x0+wall,shed.h,shed.z1],mat:'planks'},                          // left
  {lo:[shed.x1-wall,0,shed.z0],hi:[shed.x1,shed.h,shed.z1],mat:'planks'},                          // right
  {lo:[shed.x0,0,shed.z1-wall],hi:[-4.55,shed.h,shed.z1],mat:'planks'},                            // front, around a door
  {lo:[-4.55,2.08,shed.z1-wall],hi:[-3.65,shed.h,shed.z1],mat:'planks'},
  {lo:[-3.65,0,shed.z1-wall],hi:[-3.05,shed.h,shed.z1],mat:'planks'},                              // and a window
  {lo:[-3.05,0,shed.z1-wall],hi:[-2.05,1.05,shed.z1],mat:'planks'},
  {lo:[-3.05,1.95,shed.z1-wall],hi:[-2.05,shed.h,shed.z1],mat:'planks'},
  {lo:[-2.05,0,shed.z1-wall],hi:[shed.x1,shed.h,shed.z1],mat:'planks'},
  {lo:[shed.x0-.15,shed.h,shed.z0-.15],hi:[shed.x1+.15,shed.h+.10,shed.z1+.02],mat:'planks'}],     // roof
 // Large things built in set.js that should still block baked light: rough stand-ins, never drawn.
 occluders:[{lo:[-5.2,2.55,-5.2],hi:[-1.6,2.62,-3.2],mat:'planks'}],

 // Lamps of one group go out together (level() in script.mjs). air: how much each one lights the rain around it.
 lamps:[
  {p:[-2.9,2.02,-4.3],color:0xffb060,power:9,range:10,air:1},                 // under the porch
  {p:[-3.3,1.9,-7.2],color:0xffa04c,power:9,range:7,air:.6},                  // inside
  {p:[-1.05,1.45,-4.1],color:0xff8a3c,power:6,range:9,group:'fire',jitter:[.12,.15,.12]}],
 probes:{lo:[-7,.1,-11],hi:[5,4.6,5],step:.45},     // where moving things pick up bounced light

 // Nothing falls under a roof, no wind blows in a room.
 roofs:[{lo:[-5.2,-5.2],hi:[-1.6,-3.2],y:2.6},{lo:[-5.35,-9.35],hi:[-1.45,-5.2],y:2.8}],
 rooms:[{lo:[-5.1,0,-9.1],hi:[-1.7,2.7,-5.3]}],

 // What flying pieces can hit. The id lets a piece ignore the thing it is torn from.
 solids:[
  {id:'shed',lo:[-5.35,0,-9.35],hi:[-1.45,2.8,-5.2]},
  {id:'drum',lo:[-1.35,0,-4.4],hi:[-.75,.9,-3.8]}]}
