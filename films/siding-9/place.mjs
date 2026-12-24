// EXAMPLE FILM · "Siding 9": a desert railway halt at dusk, a dust wall coming. A finished example; films/starter is the one to begin from.
// place.mjs: where it is. Pure data (metres, y up), read by the light baker and by the viewer. Camera looks to -z at yaw 0.
import {weatherOf} from '../../engine/weather.mjs'
const deck=.5
export const PLACE={
 weather:weatherOf('sand'),
 event:'wall',                                   // 'wall' | 'funnel' | null: the big thing in the sky; its clock is in script.mjs
 bodyColor:[.74,.60,.47],
 sun:{dir:[.62,.205,-.78],color:[1,.74,.48],power:3.1},
 ground:{lo:[-16,-24],hi:[16,16]},region:{x:-20,z:-28,size:44},
 clear:[{lo:[1.4,-60],hi:[4.5,60],depth:.13,soft:.7}],   // the track bed: blown thin
 bareGround:[.23,.165,.11],
 floors:[{lo:[-3.2,-14.2],hi:[1.0,4.6],y:deck+.028}],     // what feet stand on besides the ground
 roofs:[{lo:[-3.4,-12.4],hi:[-.55,-4.4],y:3.05},{lo:[-7.3,-12.4],hi:[-3.1,-4.2],y:3.6}],
 rooms:[{lo:[-6.95,.45,-12],hi:[-3.42,3.5,-4.6]}],
 materials:[{name:'adobe',albedo:[.46,.345,.245],rough:.95,texture:'plaster',finish:'plaster'},{name:'stone',albedo:[.30,.245,.195],rough:.95,texture:'concrete'}],
 boxes:[
  ...[[-12,-11],[-9.8,-8.8],[-7.7,-6.7],[-5.5,-4.6]].map(([a,b])=>({lo:[-3.45,0,a],hi:[-3.2,3.5,b],mat:'adobe'})),
  ...[[-11,-9.8],[-6.7,-5.5]].flatMap(([a,b])=>[{lo:[-3.45,0,a],hi:[-3.2,1.4,b],mat:'adobe'},{lo:[-3.45,2.55,a],hi:[-3.2,3.5,b],mat:'adobe'}]),
  {lo:[-3.45,2.65,-8.8],hi:[-3.2,3.5,-7.7],mat:'adobe'},
  {lo:[-7.2,0,-12.25],hi:[-6.95,3.5,-4.35],mat:'adobe'},{lo:[-6.95,0,-12.25],hi:[-3.2,3.5,-12],mat:'adobe'},{lo:[-6.95,0,-4.6],hi:[-3.2,3.5,-4.35],mat:'adobe'},
  {lo:[-7.3,3.5,-12.35],hi:[-3.12,3.68,-4.25],mat:'stone'},{lo:[-6.95,0,-12],hi:[-3.45,deck,-4.6],mat:'stone'},
  {lo:[-7.3,3.68,-12.35],hi:[-7.05,3.98,-4.25],mat:'adobe'},{lo:[-7.05,3.68,-4.5],hi:[-3.12,3.98,-4.25],mat:'adobe'},{lo:[-7.05,3.68,-12.35],hi:[-3.12,3.98,-12.1],mat:'adobe'}],
 occluders:[{lo:[-3.2,.40,-14.2],hi:[1.0,deck,4.6],mat:'stone'},{lo:[-3.2,2.95,-12.4],hi:[-.6,3.0,-4.4],mat:'stone'}],   // stand-ins for the set's meshes, so the baked light knows them
 lamps:[ // group: what goes out together
  {p:[-1.7,2.32,-6.1],color:0xffb566,power:7,range:8,air:1},
  {p:[-1.7,2.32,-10.4],color:0xffb566,power:7,range:8,air:1},
  {p:[-5.1,2.5,-6.2],color:0xffa852,power:9,range:7,air:.6},{p:[-5.1,2.5,-10.2],color:0xffa852,power:8,range:7,air:.6},
  {p:[-2.95,1.62,-2.2],color:0xff8a3c,power:5,range:9,group:'fire',jitter:[.12,.15,.12]}],
 probes:{lo:[-8,.1,-15],hi:[6,5.4,6],step:.42},
 edges:[[[-.6,3.0,-12.4],[-.6,3.0,-4.4],.10],[[1.0,.55,-14],[1.0,.55,4.4],.05],[[-7.2,4.0,-4.3],[-3.1,4.0,-4.3],.12]],
 // what flying things can hit
 solids:[{id:'house',lo:[-7.3,0,-12.35],hi:[-3.12,3.95,-4.25]},{id:'deck',lo:[-3.2,0,-14.2],hi:[1.0,.53,4.6]},{id:'porch',lo:[-3.2,2.86,-12.4],hi:[-.55,3.0,-8.1]},
  {id:'drum',lo:[-3.2,.5,-2.5],hi:[-2.6,1.4,-1.9]},{id:'pole',lo:[5.1,0,-6.15],hi:[5.4,7.5,-5.85]},{id:'crates',lo:[-2.95,.5,-.7],hi:[-1.95,1.5,.5]}]}
