// EXAMPLE FILM · script.mjs: when things happen. Every function takes film time in seconds and nothing else.
import {track,ss,hs,flicker} from '../../engine/time.mjs'
import {makeWind} from '../../engine/weather.mjs'
import {walker} from '../../engine/walk.mjs'
import {PLACE} from './place.mjs'
export const DURATION=5.5
export const CUE={sheet:[1.55,2.25,2.95,3.6],post:2.75,sign:3.15,dark:4.55}
// Wind: light at first, then the outflow in front of the wall hits
const gust=track([[0,.55],[.9,.75],[1.5,1.15],[2.6,1.35],[3.6,1.6],[5.5,2.0]])
export const air=makeWind({weather:PLACE.weather,toward:[.42,.91],gust,seconds:DURATION})
const white=track([[0,.30],[1.5,.42],[3.0,.75],[4.2,1.8],[5.0,4.6],[5.5,7]]),day=track([[0,1],[2.5,.92],[4,.70],[5,.42],[5.5,.34]]),front=track([[0,-150],[1.5,-116],[3,-72],[4.2,-34],[4.9,-8],[5.5,24]])
export const weather=t=>({white:white(t),day:day(t),sun:track([[0,1],[3.2,.85],[4.8,.12]])(t),clear:track([[0,.9],[3,.7],[5,.15]])(t),halo:1.1,amount:track([[0,.35],[1.6,.7],[3.5,1]])(t),wall:[front(t),105,1],iris:1+.35*ss(4,5.3,t)})
export const level=(t,group)=>group==='fire'?flicker(t)*1.0:(t<CUE.dark?1-.35*ss(2.6,2.7,t)*(hs(Math.floor(t*24))>.72?1:0):Math.max(0,.5-(t-CUE.dark)*2)*(hs(Math.floor(t*30))>.4?1:.2))
export const walk=walker({seconds:DURATION,air,sink:.6,fov:66,
 path:[[0,-.35,3.9],[1.4,-.45,2.5],[2.3,-.60,1.9],[3.4,-.55,1.2],[5.5,-.75,.5]],
 look:[[0,-3,4],[1.2,-7,7],[1.9,-6,13],[2.6,-13,7],[3.3,-4,12],[4.2,2,12],[5.5,4,9]],
 shove:[[1.55,.7],[2.95,1.0],[4.4,1.3]],duck:[[2.25,.55],[3.55,.75],[4.75,.6]],quake:[[4.2,5.6,.6]],focus:[[0,10],[5.5,14]]})
