// Nightfall engine: weather as data. A film names one of these and may override any field. Node-safe.
// wind/fall m/s · slope: how far the falling stuff drifts per metre of drop (decides what a roof shelters)
// haze: air density · layer: 1/m, how fast it thins with height · ceiling: top of the blown layer, m
// grain: [count, box m, radius range m] per layer; flutter: wandering; lean: how much of the wind it takes
// settle: what lies on surfaces and ground · sky: colours of the two cloud decks and the range on the horizon
export const WEATHER={
 snow:{wind:9.25,fall:1.55,slope:.67,haze:.0125,layer:.16,ceiling:13,air:[.122,.156,.202],glow:[.36,.29,.205],low:2.3,
  grain:{layers:[[115000,[58,18,58],[.0065,.018]],[88000,[20,10,20],[.0024,.0078]],[8800,[7,5,7],[.0013,.0040]]],tint:[1,1,1],flutter:1,stray:.75,dense:1,shutter:1/96,patchy:1},
  settle:{kind:'snow',color:[.80,.865,.93],rough:.78,amount:1,film:1,hoar:1,relief:.012,depth:.50,drift:1,ripple:0,hills:.6},
  sky:{low:[.150,.188,.236],high:[.040,.058,.088],halo:[.86,.70,.50],veil:[.140,.174,.220],rock:[.030,.034,.040],cap:[.74,.80,.88],relief:1},veil:1,breath:.85,frost:1},
 sand:{wind:13,fall:.35,slope:1.1,haze:.020,layer:.055,ceiling:42,air:[.158,.122,.088],glow:[.50,.335,.195],low:3.0,
  grain:{layers:[[60000,[46,14,46],[.0030,.0070]],[90000,[18,7,18],[.0011,.0032]],[9000,[6,4,6],[.0007,.0018]]],tint:[1.05,.86,.62],flutter:.35,stray:.35,dense:.62,shutter:1/110,patchy:1},
  settle:{kind:'sand',color:[.42,.315,.215],rough:.93,amount:.92,film:.55,hoar:0,relief:.007,depth:.42,drift:1.25,ripple:1,hills:2.6},
  sky:{low:[.205,.155,.110],high:[.070,.078,.095],halo:[.98,.64,.34],veil:[.190,.142,.098],rock:[.105,.062,.040],cap:[.205,.130,.080],relief:.62},veil:1.15,breath:0,frost:0},
 rain:{wind:6.5,fall:8.6,slope:.42,haze:.0085,layer:.05,ceiling:30,air:[.085,.105,.130],glow:[.20,.19,.17],low:1.1,
  grain:{layers:[[70000,[34,16,34],[.0016,.0026]],[70000,[14,9,14],[.0008,.0015]],[5000,[5,4,5],[.0005,.0010]]],tint:[1.25,1.3,1.4],flutter:.05,stray:.12,dense:.50,shutter:1/64,patchy:.5,splash:9000},
  settle:{kind:'wet',color:[.05,.055,.06],rough:.12,amount:0,film:0,hoar:0,relief:0,depth:0,drift:0,ripple:0,hills:.5},
  sky:{low:[.098,.120,.150],high:[.026,.036,.052],halo:[.34,.32,.30],veil:[.090,.110,.136],rock:[.022,.027,.028],cap:[.045,.055,.055],relief:.8},veil:.5,breath:.5,frost:0},
 ash:{wind:3.6,fall:.95,slope:.75,haze:.0150,layer:.07,ceiling:36,air:[.118,.100,.092],glow:[.62,.24,.085],low:1.2,
  grain:{layers:[[52000,[46,16,46],[.0060,.017]],[34000,[18,9,18],[.0025,.0080]],[2600,[7,5,7],[.0013,.0042]]],tint:[.62,.60,.60],flutter:1.7,stray:1.1,dense:.95,shutter:1/70,patchy:.7,ember:.022},
  settle:{kind:'ash',color:[.255,.245,.240],rough:.96,amount:.95,film:.5,hoar:0,relief:.008,depth:.16,drift:.7,ripple:0,hills:.8},
  sky:{low:[.150,.105,.085],high:[.042,.036,.036],halo:[1.0,.36,.12],veil:[.130,.098,.082],rock:[.026,.023,.022],cap:[.11,.105,.10],relief:1.1},veil:.7,breath:0,frost:0},
 dust:{wind:4.2,fall:.12,slope:.9,haze:.0100,layer:.045,ceiling:40,air:[.165,.140,.108],glow:[.50,.37,.22],low:1.3,
  grain:{layers:[[16000,[30,12,30],[.0022,.0048]],[26000,[12,6,12],[.0008,.0020]],[3600,[4,3,4],[.0004,.0010]]],tint:[1,.93,.80],flutter:1.5,stray:1.4,dense:.55,shutter:1/70,patchy:.6},
  settle:{kind:'dust',color:[.40,.345,.275],rough:.95,amount:.50,film:.42,hoar:0,relief:.004,depth:.07,drift:.5,ripple:.25,hills:.9},
  sky:{low:[.225,.190,.150],high:[.080,.086,.096],halo:[.95,.70,.42],veil:[.205,.172,.132],rock:[.080,.064,.050],cap:[.17,.14,.11],relief:.7},veil:.8,breath:0,frost:0}}
const join=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?join(a[k]??{},b[k]):b[k];return o}
// ?weather=rain in the address shows the same set in another weather (look tests only: its light was not baked for it).
export const weatherOf=(name,over={})=>{const try_=new URLSearchParams(globalThis.location?.search??'').get('weather');if(try_&&try_!==name){name=try_;over={}}
 if(!WEATHER[name])throw Error('Unknown weather: '+name+' ('+Object.keys(WEATHER).join(', ')+')');return {name,...join(WEATHER[name],over)}}

import {cl,ss,mix} from './time.mjs'
/* The wind of one film. toward: [x,z] it blows to; gust(t): strength around 1; funnel(t): [x,z,strength,radius] or null.
   wind(t,x,z) pushes the wreckage, blow(t) is its running integral: speeding up never teleports a grain. */
export function makeWind({weather,toward=[1,0],gust=()=>1,funnel=null,seconds=60}){
 const l=Math.hypot(...toward),D=[toward[0]/l,toward[1]/l],V=weather.wind,F=weather.fall
 const wind=(t,x=0,z=0)=>{const g=gust(t),w=[D[0]*V*g*1.25,-F*1.1,D[1]*V*g*1.25];if(!funnel)return w
  const [cx,cz,on]=funnel(t),dx=cx-x,dz=cz-z,r=Math.hypot(dx,dz)+1,k=ss(60,14,r)*.85*on,ux=dx/r,uz=dz/r,v=V*g
  return [mix(w[0],v*(ux*.55-uz*.84),k),mix(w[1],1.6,k),mix(w[2],v*(uz*.55+ux*.84),k)]}
 const S=1/120,N=Math.ceil((seconds+4)/S),B=[0,1,2].map(()=>new Float32Array(N+1)),R=new Float32Array(N+1)
 for(let i=1;i<=N;i++){const t=i*S-2,w=wind(t,0,0),g=gust(t);for(let a=0;a<3;a++)B[a][i]=B[a][i-1]+w[a]*S;R[i]=R[i-1]+S*(1.05+.3*g)}
 const at=(A,t)=>{const u=cl((t+2)/S,0,N-1),i=Math.floor(u);return A[i]+(A[i+1]-A[i])*(u-i)}
 return {wind,gust,funnel,dir:D,vector:[D[0]*V,-F,D[1]*V],blow:t=>B.map(A=>at(A,t)),spin:t=>at(R,t)}
}
