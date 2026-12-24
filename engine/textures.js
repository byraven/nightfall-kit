// Nightfall engine: surfaces painted by code. grime is the noise everything wears.
import * as T from 'three'
import {rng} from './time.mjs'
const S=1024
function value(size,period,s){const r=rng(s),g=new Float32Array(period*period).map(()=>r()),o=new Float32Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const fx=x/size*period,fy=y/size*period,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,a=u*u*(3-2*u),b=v*v*(3-2*v),at=(p,q)=>g[q%period*period+p%period];o[y*size+x]=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b}return o}
function fbm(size,base,oct,s){const o=new Float32Array(size*size);let amp=.5,sum=0;for(let k=0;k<oct;k++){const n=value(size,base<<k,s+k*101);for(let i=0;i<o.length;i++)o[i]+=n[i]*amp;sum+=amp;amp*=.5}for(let i=0;i<o.length;i++)o[i]/=sum;return o}
function tex(paint,srgb=true,size=S){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),d=x.createImageData(size,size);paint(d.data,size);x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;return t}
export function textures(){
 const A=fbm(S,4,8,11),B=fbm(S,8,7,23),C=fbm(S,16,6,37),toS=v=>Math.round(255*Math.pow(Math.min(1,Math.max(0,v)),1/2.2)),with_=f=>(d,n)=>{for(let i=0;i<n*n;i++){const c=f(i,i%n,i/n|0);for(let k=0;k<3;k++)d[i*4+k]=toS(c[k]);d[i*4+3]=255}}
 const kinds={ // [repeat in metres, paint]
  concrete:[3,a=>i=>{const k=.72+.55*A[i]+.25*(C[i]-.5)-(C[i]>.78?.25:0);return a.map(c=>c*k)}],
  plaster:[4,a=>i=>{const k=.8+.45*A[i]+.15*(C[i]-.5),p=Math.min(1,Math.max(0,(A[i]*.7+B[i]*.3-.6)*12)),u=[.40,.30,.24].map(c=>c*(.8+.4*C[i]));return a.map((c,j)=>c*k*(1-p)+u[j]*p)}],
  tile:[1.6,a=>{const r=[...Array(64)].map((_,i)=>rng(i*131+5)());return (i,x,y)=>{const n=S/8,g=x%n<2||y%n<2,k=(.85+.3*r[(y/n|0)*8+(x/n|0)])*(.75+.35*A[i]);return g?[.2,.2,.18]:a.map(c=>c*k)}}],
  brick:[1.0,a=>{const r=[...Array(256)].map((_,i)=>rng(i*73+9)());return (i,x,y)=>{const h=S/16,w=S/4,row=y/h|0,X=(x+(row%2)*w/2)%S,g=y%h<5||X%w<5,k=.62+.62*r[(row*16+(X/w|0))%256]+.35*(C[i]-.5);return g?[.30,.28,.25].map(c=>c*(.7+.5*B[i])):a.map(c=>c*k)}}],
  wood:[1.5,a=>(i,x,y)=>{const g=.75+.25*Math.sin(y*.35+B[i]*9)+.2*A[i];return a.map(c=>c*g)}],
  rust:[1,a=>i=>{const r=Math.max(0,B[i]-.5)*2;return [.09+.35*r,.08+.15*r,.07+.05*r]}],
  rubble:[.8,a=>i=>(B[i]>.5?[.5,.28,.2]:a).map(c=>c*(.75+.5*C[i]))]}
 return {grime:tex((d,n)=>{for(let i=0;i<n*n;i++){d[i*4]=255*A[i];d[i*4+1]=255*B[i];d[i*4+2]=255*C[i];d[i*4+3]=255}},false),
  make:m=>{const [metres,f]=kinds[m.texture]??kinds.concrete;return {map:tex(with_(f(m.albedo))),metres:m.metres??metres}}}
}
