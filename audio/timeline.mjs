// What the picture knows, for the sound to follow: node audio/timeline.mjs > build/film/timeline.json
import {pose,footfalls,funnel,weather,gust,CUE,DURATION,arc} from '../film-script.js'
const flat=()=>.1,R=100,rows=[];for(let i=0;i<=DURATION*R;i++){const t=i/R,p=pose(t,flat),w=weather(t),f=funnel(t);rows.push([p.x,p.y,p.z,p.yaw,p.pitch,gust(t),w.white,f[0],f[1],f[2],w.power,arc(t).k,w.name,w.gas].map(v=>+v.toFixed(4)))}
console.log(JSON.stringify({rate:R,keys:['x','y','z','yaw','pitch','gust','white','fx','fz','fk','power','arc','name','gas'],rows,steps:footfalls(),cue:CUE,duration:DURATION}))
