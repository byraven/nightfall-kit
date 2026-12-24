// WHEN. Everything is a function of film time in seconds, and of nothing else.
import {track,ss,hs,flicker,stroke} from '../../engine/time.mjs'
import {makeWind} from '../../engine/weather.mjs'
import {walker} from '../../engine/walk.mjs'
import {PLACE} from './place.mjs'

export const DURATION=6

// The moments that matter. set.js uses the same numbers, so picture, wreckage and sound stay together.
export const CUE={sheets:[1.7,2.5,3.3,4.0],post:2.9,dark:4.6,lightning:[.7,4.5]}

// track([[time, value], ...]) runs smoothly through its keys.
const gust=track([[0,.6],[1.2,.9],[2.5,1.4],[4,1.8],[6,2.1]])
const funnel=t=>[track([[0,-4],[3,4],[6,14]])(t),track([[0,-120],[3,-92],[6,-50]])(t),1,track([[0,8],[6,7]])(t)]   // [x, z, strength, radius]

export const air=makeWind({weather:PLACE.weather,toward:[.55,.83],gust,funnel,seconds:DURATION})

// white: density of the air · day, sun: how bright · flash: lightning · iris: exposure · amount: how much falls
export const weather=t=>({
 white:track([[0,.45],[3,.65],[6,1.2]])(t),
 day:track([[0,1],[4,.8],[6,.6]])(t),
 sun:track([[0,1],[3.5,.5],[5,.2]])(t),
 flash:CUE.lightning.reduce((sum,at)=>sum+stroke(t,at,.45),0),
 iris:1.12+.3*ss(4.4,5.6,t)})

// How bright a lamp group is: the fire flickers, the lamps stutter and die.
export const level=(t,group)=>group==='fire'?flicker(t):t<CUE.dark-.5?1:t<CUE.dark?(hs(Math.floor(t*24))>.45?1:.15):0

export const walk=walker({seconds:DURATION,air,sink:.7,fov:64,
 path:[[0,1.5,4.9],[2,1.0,2.9],[3.4,.75,2.1],[6,.45,1.0]],               // [time, x, z] of the feet
 look:[[0,-13,3],[1.4,-18,3],[2.4,-20,8],[3.2,-14,5],[4.4,2,8],[6,6,9]],  // [time, yaw, pitch] of the head, degrees
 shove:[[1.7,.6],[3.3,1.0],[5,1.2]],                                     // [time, strength]: a gust takes the shoulder
 duck:[[2.55,.5],[4.05,.8]],                                             // [time, depth]: something passes overhead
 quake:[[4.6,6.2,.4]],                                                   // [from, to, strength]
 focus:[[0,8],[4,9],[6,20]]})                                            // metres
