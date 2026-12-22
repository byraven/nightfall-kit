// Nightfall / whiteout: what the storm leaves on the front element. Melted flakes near the rim bend the
// picture, fern frost creeps in from the corners. rg = bend, b = frost, a = light gathered by a drop.
import * as T from 'three'
export function frontElement(seed=5){
 const W=960,H=402,d=new Uint8Array(W*H*4),r=(()=>{let s=seed;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)})()
 const h=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
 const st=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 const f=new Float32Array(W*H)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W*2-1,v=y/H*2-1,edge=Math.pow(Math.pow(Math.abs(u),5)+Math.pow(Math.abs(v),7)*.55,.2)
  const n=.55*vn(x*.017,y*.017)+.28*vn(x*.045,y*.045)+.17*vn(x*.11,y*.11)
  // A hand's width in front of focus: no needles survive, only a breathing milky rim.
  f[y*W+x]=st(.88,1.22,edge+.26*(n-.5))*(.72+.28*vn(x*.07+3,y*.07))
  const k=(y*W+x)*4;d[k]=d[k+1]=128;d[k+2]=255*f[y*W+x];d[k+3]=0
 }
 // Drops sit on the glass, far inside focus: soft lenses that gather light, no outline.
 for(let i=0;i<15;i++){
  let x,y;do{x=r();y=r()}while(Math.max(Math.abs(x*2-1),Math.abs(y*2-1)*.95)<.66+.30*r())
  const R=5+13*Math.pow(r(),2.4),sx=.80+.14*r(),X=x*W,Y=y*H,q=Math.ceil(R)
  for(let b=-q;b<=q;b++)for(let a=-q;a<=q;a++){const px=Math.round(X+a),py=Math.round(Y+b);if(px<0||py<0||px>=W||py>=H)continue
   const e=Math.hypot(a/sx,b)/R;if(e>=1)continue
   const k=(py*W+px)*4,m=Math.sin(e*Math.PI)*st(1,.55,e);d[k]=128-46*a/R*m;d[k+1]=128-46*b/R*m;d[k+3]=Math.max(d[k+3],205*st(1,.35,e))}
 }
 const t=new T.DataTexture(d,W,H);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
