// Nightfall / film: daylight, lamp light and the neon's share of it were baked apart, so their bounce can be balanced on any frame.
// When the transformer goes, the red leaves the snow and the walls, not only the tubes.
import * as T from 'three'
export async function relight(renderer,LW,LH,{dim:[PX,PY,PZ]}){
 const [ld,ll,ln,pd,pl,pn]=await Promise.all(['day/lightmap','lamps/lightmap','neon/lightmap','day/probes','lamps/probes','neon/probes'].map(n=>fetch('build/'+n+'.bin').then(r=>r.arrayBuffer()).then(b=>new Float32Array(b))))
 const tex=a=>{const d=new Float32Array(LW*LH*4);for(let i=0,n=LW*LH;i<n;i++){d[i*4]=a[i*3];d[i*4+1]=a[i*3+1];d[i*4+2]=a[i*3+2];d[i*4+3]=1}
  const t=new T.DataTexture(d,LW,LH,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t}
 const U={a:{value:tex(ld)},b:{value:tex(ll)},c:{value:tex(ln)},k:{value:new T.Vector3()}}
 const rt=new T.WebGLRenderTarget(LW,LH,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform highp sampler2D a,b,c;uniform vec3 k;void main(){ivec2 p=ivec2(gl_FragCoord.xy);gl_FragColor=vec4(max(vec3(0.),texelFetch(a,p,0).rgb*k.x+texelFetch(b,p,0).rgb*k.y+texelFetch(c,p,0).rgb*k.z),1.);}'}))
 quad.frustumCulled=false;const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1);s.add(quad)
 let cube=null,day=-1,lamp=-1,neon=-1
 // probes.bin is [probe][6 faces][rgb]; the 3D texture stacks the faces along z
 const n=PX*PY*PZ,src=new Uint32Array(n*6);for(let id=0;id<n;id++)for(let a=0;a<6;a++){const i=id%PX,j=((id/PX)|0)%PY,k=(id/(PX*PY))|0;src[((a*PZ+k)*PY+j)*PX+i]=(id*6+a)*3}
 return {map:rt.texture,probes(t){cube=t},
  mix(kd,kl,kn,open,rect){ // the lamp layer contains the neon: only the difference is added
   if(Math.abs(kd-day)<.004&&Math.abs(kl-lamp)<.004&&Math.abs(kn-neon)<.004)return
   day=kd;lamp=kl;neon=kn;kn-=kl;U.k.value.set(kd,kl,kn)
   const old=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(rt);renderer.render(s,c);renderer.setRenderTarget(old);renderer.autoClear=ac
   const h=cube.image.data,H=T.DataUtils.toHalfFloat
   for(let q=0;q<src.length;q++){const o=src[q];for(let e=0;e<3;e++)h[q*4+e]=H(Math.max(0,pd[o+e]*kd+pl[o+e]*kl+pn[o+e]*kn))}
   cube.needsUpdate=true
   const [x,y,w,ht]=rect;let m=0;open.set(0,0,0);for(let i=0;i<w;i+=7)for(const j of [3,ht-4]){const o=((y+j)*LW+x+i)*3;open.x+=ld[o]*kd+ll[o]*kl+ln[o]*kn;open.y+=ld[o+1]*kd+ll[o+1]*kl+ln[o+1]*kn;open.z+=ld[o+2]*kd+ll[o+2]*kl+ln[o+2]*kn;m++}open.multiplyScalar(1/m)
  }}
}
