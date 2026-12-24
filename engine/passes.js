// Nightfall engine: the image pipeline's shaders, exactly as in the first film: contact shadows, bloom, and the
// final pass (lens, exposure, tone curve, print). lens.js and shutter.js hook into the lines of finalMat: keep them.
import * as THREE from 'three'
import {frontElement} from './frost.js'
export function puffTexture(){
  const n=48,d=new Uint8Array(n*n*n*2);let sd=91;const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);
  const grid=p=>{const g=new Float32Array(p*p*p).map(r),f=x=>x*x*(3-2*x);
    return (x,y,z)=>{x*=p/n;y*=p/n;z*=p/n;const i=x|0,j=y|0,k=z|0,u=f(x-i),v=f(y-j),w=f(z-k),at=(a,b,c)=>g[((c%p)*p+(b%p))*p+(a%p)],m=(a,b,t)=>a+(b-a)*t;
      return m(m(m(at(i,j,k),at(i+1,j,k),u),m(at(i,j+1,k),at(i+1,j+1,k),u),v),m(m(at(i,j,k+1),at(i+1,j,k+1),u),m(at(i,j+1,k+1),at(i+1,j+1,k+1),u),v),w)}};
  const a=grid(4),b=grid(9),c=grid(18),e=grid(6),f=grid(13),h=grid(24);
  for(let z=0,o=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){d[o++]=255*(.55*a(x,y,z)+.30*b(x,y,z)+.15*c(x,y,z));d[o++]=255*(.52*e(x,y,z)+.31*f(x,y,z)+.17*h(x,y,z));}
  const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RGFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;
}
export function passes({pass,hdr,ao,aoBlur,fog,blooms,LOOK,W,H}){
const aoMat = pass(`varying vec2 vUv; uniform sampler2D depthTex; uniform mat4 proj, invProj; uniform vec2 texel;
  vec3 vp(vec2 uv){ float z = texture2D(depthTex, uv).r; vec4 v = invProj * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main(){
    if (texture2D(depthTex, vUv).r >= 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 P = vp(vUv), pr = vp(vUv + vec2(texel.x, 0.0)), pl = vp(vUv - vec2(texel.x, 0.0)), pu = vp(vUv + vec2(0.0, texel.y)), pd = vp(vUv - vec2(0.0, texel.y));
    vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl, dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
    vec3 N = normalize(cross(dx, dy));
    vec2 rad = vec2(proj[0][0], proj[1][1]) * .5 / max(-P.z,.1);
    float a0 = ign(gl_FragCoord.xy) * 6.2832;
    float contact = 0., broad = 0.;
    for(int i=0;i<14;i++){
      float index = float(i), nearTap=step(index,6.);
      float a = a0+index*2.39996, ring = nearTap>.5 ? .045+index*.017 : .17+(index-7.)*.063;
      float R = mix(.62,.22,nearTap);
      vec2 uv = vUv+vec2(cos(a),sin(a))*rad*ring;
      if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
      vec3 v=vp(uv)-P; float d=length(v);
      float hit = max(0.,dot(N,v)/max(d,.002)-.1)*max(0.,1.-d*d/(R*R)) * smoothstep(.011,.034,d);
      contact+=hit*nearTap; broad+=hit*(1.-nearTap);
    }
    float shade=exp(-(.33*contact+.18*broad));
    gl_FragColor=vec4(vec3(mix(shade,1.,smoothstep(19.,33.,-P.z))),1.);
  }`, { depthTex: { value: hdr.depthTexture }, proj: { value: new THREE.Matrix4() }, invProj: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() } });
const aoBlurMat = pass(`varying vec2 vUv; uniform sampler2D src, depthTex; uniform vec2 texel; uniform float near, far;
  float lin(float z){ return near * far / (far - z * (far - near)); }
  void main(){ float z0 = lin(texture2D(depthTex, vUv).r), s = 0.0, w = 0.0;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 uv=vUv+vec2(float(x),float(y))*texel;
      float spatial=(x==0?2.:1.)*(y==0?2.:1.);
      float k=spatial * exp(-abs(lin(texture2D(depthTex,uv).r)-z0)/(.013*z0+.047));
      s+=texture2D(src,uv).r*k;w+=k;}
    gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0); }`, { src: { value: ao.texture }, depthTex: { value: hdr.depthTexture }, texel: { value: new THREE.Vector2() }, near: { value: 0.05 }, far: { value: 400 } });
const downMat = pass(`varying vec2 vUv; uniform sampler2D src; uniform vec2 texel; uniform float prefilter;
  void main(){ vec3 c = 0.25 * (texture2D(src, vUv + texel * vec2(-1,-1)).rgb + texture2D(src, vUv + texel * vec2(1,-1)).rgb
                             + texture2D(src, vUv + texel * vec2(-1,1)).rgb + texture2D(src, vUv + texel * vec2(1,1)).rgb);
    if (prefilter > 0.5) {
      float l=max(c.r,max(c.g,c.b));
      float soft=clamp((l-.65)/.7,0.,1.);
      c*=max(.175*soft*soft,l-1.)/max(l,1e-4);
      c=min(c,vec3(28.));
    }
    gl_FragColor = vec4(c, 1.0); }`, { src: { value: null }, texel: { value: new THREE.Vector2() }, prefilter: { value: 0 } });
const upMat = pass(`varying vec2 vUv; uniform sampler2D src; uniform vec2 texel;
  void main(){ vec3 c = vec3(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(src, vUv + texel * vec2(x, y)).rgb * (x == 0 && y == 0 ? 4.0 : (x == 0 || y == 0 ? 2.0 : 1.0));
    gl_FragColor = vec4(c / 16.0, 1.0); }`, { src: { value: null }, texel: { value: new THREE.Vector2() } });
upMat.blending = THREE.AdditiveBlending; upMat.transparent = true;
const finalMat = pass(`varying vec2 vUv; uniform sampler2D scene, fogTex, bloomTex, aoTex, finalDepth, front; uniform float glass, grade, sharp; uniform vec2 fogTexel; uniform float toe, exposure, bloom, grain, distort, fringe, frameK, frame, aspect, aoK; uniform vec2 px;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 aces(vec3 x){ return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  float metres(float z){return 20.0/(400.0-z*399.95);}
  vec4 volumeAt(vec2 uv){
    float d=metres(texture2D(finalDepth,uv).r);
    vec2 pt=uv/fogTexel-.5, frac=fract(pt);
    vec2 nearUv=(floor(pt+.5)+.5)*fogTexel;
    float nz=metres(texture2D(finalDepth,nearUv).r);
    float edge=max(fwidth(d),abs(d-nz));
    if(edge<.025+.035*d)return texture2D(fogTex,uv);
    // Resolve depth at silhouette pixels only; don't let bright air bleed through pillars or the roof.
    vec2 base=(floor(pt)+.5)*fogTexel;
    vec4 f=vec4(0.);
    float sum=0.;
    for(int y=0;y<2;y++)for(int x=0;x<2;x++){
      vec2 delta=vec2(float(x),float(y));
      vec2 q=base+delta*fogTexel;
      float dz=metres(texture2D(finalDepth,q).r);
      vec2 bilinear=mix(1.-frac,frac,delta);
      float w=bilinear.x*bilinear.y*exp(-abs(dz-d)/(.057+.035*d));
      sum+=w;f+=w*texture2D(fogTex,q);
    }
    return sum>.001?f/sum:texture2D(fogTex,nearUv);
  }
  vec3 radianceAt(vec2 uv){ vec4 f = volumeAt(uv); vec3 c = texture2D(scene, uv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(1.0, texture2D(aoTex, uv).r, aoK * (1.0 - smoothstep(1.5, 5.0, l)));
    return c * f.a + f.rgb + texture2D(bloomTex, uv).rgb * bloom; }
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(vec3(0.0031308), c)); }
  void main(){
    vec2 p = vUv * 2.0 - 1.0; p.x *= aspect; float r2 = dot(p, p) / (aspect * aspect);
    vec2 st = 0.5 + 0.5 * vec2(p.x / aspect, p.y) * (1.0 + distort * (r2 - 1.0 - 1.0/(aspect*aspect)));   // slight barrel, never past the frame
    vec4 fe=texture2D(front,vUv)*vec4(1.,1.,glass,glass);st=clamp(st+(fe.rg-.502)*.060*glass,.001,.999);
    vec2 dir = normalize(st - 0.5 + 1e-5) * r2 * fringe * px;                         // lateral CA: <= fringe px, edges only
    vec3 c = radianceAt(st);
    if(sharp>0.){ // resolve: bounded unsharp on the lit scene only, so haze and grain stay soft
      vec2 q=1./vec2(textureSize(scene,0));vec3 m=texture2D(scene,st).rgb,a=texture2D(scene,st+vec2(q.x,0.)).rgb,b=texture2D(scene,st-vec2(q.x,0.)).rgb,d=texture2D(scene,st+vec2(0.,q.y)).rgb,e=texture2D(scene,st-vec2(0.,q.y)).rgb;
      vec3 lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
      c+=(clamp(m+(m-.25*(a+b+d+e))*sharp,lo,hi)-m)*volumeAt(st).a;}
    if(fringe>0.){float k=smoothstep(.25,1.1,r2)*volumeAt(st).a;c.r+=k*(texture2D(scene,st+dir).r-texture2D(scene,st).r);c.b+=k*(texture2D(scene,st-dir).b-texture2D(scene,st).b);}
    // Frost scatters whatever light reaches it; droplets darken at their rim.
    {vec4 f=texture2D(fogTex,mix(st,vec2(.5),.12));c=mix(c,f.rgb*1.25+texture2D(bloomTex,st).rgb*.35+.02,.46*fe.b);c=mix(c,f.rgb*1.05+c*.62,.34*fe.a);}
    c=max(vec3(0.),c*exposure);
    float l=dot(c,vec3(.2126,.7152,.0722));
    // One luminance-dependent toe for all channels. Lift the first stop
    // without introducing a grey pedestal or magenta shifts in the sign.
    float relief=toe/(1.+19.*l)*(1.-smoothstep(.105,.34,l));
    vec3 mapped=aces(c*(1.+relief));
    // Preserve a coloured glass rim while a real bright filament can roll to white.
    float shoulder=smoothstep(.40,4.8,l);
    float mappedL=dot(mapped,vec3(.2126,.7152,.0722));
    c=mix(mapped,vec3(mappedL),.17*shoulder);
    float vig = 1. - smoothstep(.35, 1.55, length(vec2(p.x / aspect, p.y)) * 1.05); c *= mix(1.0, vig, 0.31);
    vec2 e = abs(vUv - 0.5) * 2.0; vec2 d = max(e - vec2(0.955, 0.93), 0.0);       // rounded sensor frame
    float corner = length(d / vec2(0.045, 0.07)); c *= mix(1.0, 1.-smoothstep(.7,1.,corner), frameK);
    c = srgb(c);
    // Print: gentle S, steel in the shadows, straw in the highlights.
    {vec3 s=c*c*(3.-2.*c);vec3 g=mix(c,s,.46);float y=dot(g,vec3(.2126,.7152,.0722));
     g=mix(vec3(y),g,1.09);g+=vec3(-.006,.001,.011)*(1.-smoothstep(.0,.42,y));g*=mix(vec3(1.),vec3(1.022,1.002,.958),smoothstep(.45,.95,y));c=mix(c,clamp(g,0.,1.),grade);}
    c += (hash(gl_FragCoord.xy) - 0.5) * grain;
    gl_FragColor = vec4(c, 1.0);
  }`, { sharp: { value: .25 }, front: { value: frontElement() }, glass: { value: LOOK.glass }, grade: { value: LOOK.grade }, scene: { value: hdr.texture }, fogTex: { value: fog.texture }, finalDepth: {value:hdr.depthTexture}, fogTexel: {value:new THREE.Vector2(1/fog.width,1/fog.height)}, bloomTex: { value: blooms[0].texture }, aoTex: { value: aoBlur.texture }, aoK: { value: LOOK.ao }, toe: { value: LOOK.toe }, exposure: { value: LOOK.exposure }, bloom: { value: LOOK.bloom },
  grain: { value: LOOK.grain }, distort: { value: LOOK.distort }, fringe: { value: LOOK.fringe }, frameK: { value: LOOK.frame }, frame: { value: 0 }, aspect: { value: W / H }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
return {aoMat,aoBlurMat,downMat,upMat,finalMat}
}
