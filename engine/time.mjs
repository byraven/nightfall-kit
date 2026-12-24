// Nightfall engine: small maths every film uses. Node-safe, no three.js.
export const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t
export const ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)}
export const hs=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)}
export const osc=(t,f,p=0)=>.55*Math.sin(t*f+p)+.30*Math.sin(t*f*2.17+p*1.9)+.15*Math.sin(t*f*4.6+p*3.1)
export const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
// Monotone cubic through [time, value] keys: never overshoots what was written.
export function track(K){const n=K.length;if(n===1)return()=>K[0][1];const d=[],m=[];for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]))
 for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
 return t=>{if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=0;while(t>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],u=(t-K[i][0])/h,a=u*u*u,b=u*u
  return (2*a-3*b+1)*K[i][1]+(a-2*b+u)*h*m[i]+(-2*a+3*b)*K[i+1][1]+(a-b)*h*m[i+1]}}
// The same, blurred over `w` seconds: heads turn like this, lamps do not.
export const soft=(K,w=.3)=>{const f=track(K);return t=>{let s=0,n=0;for(let i=-6;i<=6;i++){const k=Math.exp(-i*i/11);s+=k*f(t+i*w/6);n+=k}return s/n}}
// Three stuttering strokes of lightning at `at`.
export const stroke=(t,at,s=1)=>{const a=t-at;return a<0||a>1.4?0:s*(Math.exp(-a*13)+.75*Math.exp(-Math.abs(a-.16)*20)+.4*Math.exp(-Math.abs(a-.45)*9))}
// How bright a flame burns, for the lamp that stands in for it.
export const flicker=(t,seed=0)=>.80+.13*Math.sin(t*7.3+seed)+.07*Math.sin(t*17.9+seed*2)+.12*(hs(Math.floor(t*11)+seed)-.5)
