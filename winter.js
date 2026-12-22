// Nightfall / whiteout. One place for the weather every other module agrees on:
// wind, shelter, and the snow that settles on anything facing the sky.
import * as T from 'three'

// Prevailing wind, metres per second. Left to right across the forecourt and into the shopfront.
export const WIND = new T.Vector3(8.6, -1.55, -3.4)
// `day`, `vortex`, `spin`, `jog` and the two wind offsets are only driven by the film; the walkable storm leaves them at rest.
export const storm = { day:{value:1}, vortex:{value:new T.Vector4(0,0,0,1)}, spin:{value:0}, jog:{value:0}, blow:{value:new T.Vector3()}, blowWas:{value:new T.Vector3()}, time:{value:0}, gust:{value:1}, amount:{value:1}, flash:{value:0}, clear:{value:1}, power:{value:1} }

// Slow squalls: the storm breathes instead of holding one density. Pure function of t.
export function squall(t){
 const s=.5+.5*Math.sin(t*.171+.6)*Math.cos(t*.083-1.1), q=.5+.5*Math.sin(t*.47+2.*Math.sin(t*.13))
 return .66+.60*s+.30*q*q
}

// The cloud base opens and shuts over the lot: how much of the sun gets through.
export function clearing(t){
 const c=.5+.5*Math.sin(t*.137+1.25)*Math.cos(t*.061+.2)-.22*(squall(t)-1),k=Math.min(1,Math.max(0,(c-.12)/.56))
 return .16+.84*k*k*(3-2*k)
}
// Thundersnow. Rare, buried in the cloud, two or three stuttering strokes.
const hs=n=>{const v=Math.sin(n*91.7+2.1)*43758.5453;return v-Math.floor(v)}
export function lightning(t){
 const P=47,n=Math.floor(t/P),a=t-n*P-(15+22*hs(n)),q=(s,k)=>a<s?0:Math.exp(-(a-s)*k)
 return {n,age:a,k:a<0||a>1.6?0:Math.min(1,.75*q(0,16)+q(.13,11)*.9+q(.41,7)*.55*hs(n+.3))}
}

export const NOISE = `
float wh(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+1.),f.x),f.y);}
float wn3(vec3 p){float k=floor(p.y),f=p.y-k;f=f*f*(3.-2.*f);return mix(wn(p.xz+k*vec2(17.13,9.71)),wn(p.xz+(k+1.)*vec2(17.13,9.71)),f);}
float wfb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*wn(p);p=mat2(1.6,-1.2,1.2,1.6)*p+7.3;a*=.5;}return v/.96875;}
`
// Which sky can this point see? The canopy and shop are plain boxes, so the shelter they cast
// along the falling-snow direction is closed form: no texture, no sampler, soft with height.
// Six canopy decks are missing; snow falls through those bays and piles up below.
export const SHELTER = `
float wBox(vec2 p,vec2 lo,vec2 hi,float s){vec2 a=smoothstep(lo-s,lo+s,p)*(1.-smoothstep(hi-s,hi+s,p));return a.x*a.y;}
float wOpenSky(vec3 p){
 float shade=0.;
 float up=3.98-p.y;
 if(up>0.){
  vec2 q=p.xz-vec2(.62,-.25)*up; float s=.05+.13*up;
  float deck=wBox(q,vec2(-7.24,-3.5),vec2(7.24,3.56),s);
  float gap=wBox(q,vec2(-7.2,-3.3),vec2(-6.0,3.3),.04+.05*up)+wBox(q,vec2(-4.2,-2.4),vec2(-3.6,3.3),.04+.05*up)+wBox(q,vec2(4.2,-3.3),vec2(6.0,3.3),.04+.05*up);
  shade=deck*(1.-.86*min(1.,gap));
  shade=max(shade,wBox(q,vec2(-8.78,-10.35),vec2(4.78,-3.62),.03+.08*up));
 }
 return 1.-shade;
}`

// Settled snow, rime and hoar frost over every existing lit material. Runs after the surface has its
// own wear, before lighting, so shadows, lamps and baked bounce treat the snow as the real top layer.
const SNOW = `
 {
  vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz);
  vec3 gN=normalize(cross(dFdx(nfP),dFdy(nfP)));if(dot(gN,cameraPosition-nfP)<0.)gN=-gN;
  float open=wOpenSky(nfP+gN*.05);
  float indoors=wBox(nfP.xz,vec2(-8.34,-9.8),vec2(4.34,-3.98),.02)*step(nfP.y,3.6);
  float a=wn3(nfP*3.1),b=wn3(nfP*vec3(17.,19.,17.)),c=wn3(nfP*57.);
  float px=max(length(fwidth(nfP)),.0005);
  c=mix(c,.5,smoothstep(.003,.012,px));
  float grit=px<.0028?mix(wn3(nfP*vec3(170.,230.,170.)),.5,smoothstep(.0009,.0028,px)):.5;
  float rough=.5*a+.32*b+.18*c;
  // What the lee eddies carry in under the roof, and what the door lets into the shop.
  float blown=.34*exp(-max(0.,-nfP.z-2.)*.35)*step(-3.99,nfP.z)+.10;
  float sill=exp(-max(0.,-4.-nfP.z)*1.5);
  float reach=mix(mix(blown,1.,open),.42*sill,indoors);
  float cap=smoothstep(.40,.74,gN.y*.82+wN.y*.18+.34*(rough-.5)-.72*(1.-reach));
  // Rime: supercooled droplets freeze on whatever faces the wind, thickest near the edges and high up.
  float windward=max(0.,-dot(gN,normalize(vec3(.90,0.,-.42))));
  // Powder, not paint: a slow coverage field decides how much clings, single grains decide where. It packs on the
  // wind side, at the foot of a wall and in corners, and thins out through loose grains instead of ending in an edge.
  float field=.52*wn3(nfP*vec3(1.5,1.1,1.5)+3.)+.26*a+.22*b;
  float cov=(field-.50)*2.3+.46*windward+.34*exp(-max(nfP.y,0.)*2.3)+.10*smoothstep(1.,3.6,nfP.y)-.06;
  float speck=.5+1.25*(.16*b+.42*c+.42*grit-.5);
  float rime=smoothstep(speck-.22,speck+.46,cov*mix(.62,1.,open))*(1.-indoors);
  // Hoar: a thin crystal bloom, last to go on cold metal, strongest beside the broken glazing.
  float hoar=(.05+.30*b*b+.16*smoothstep(.45,.8,field))*mix(1.,.62*sill+.04,indoors);
  float snow=max(cap,rime*.82)*NFSNOW;
  float frost=clamp(hoar*(1.-snow)*NFSNOW,0.,.6);
  vec3 lay=vec3(.80,.865,.93)*(.86+.18*b)*mix(vec3(1.),vec3(.80,.96,.94),clamp(rime-cap,0.,1.)); // thin rime lets the cold metal through
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.49,.55),frost*.55);
  diffuseColor.rgb=mix(diffuseColor.rgb,lay,snow);
  roughnessFactor=mix(mix(roughnessFactor,.66,frost),.78-.16*c,snow);
  metalnessFactor*=1.-max(snow,frost*.7);
  float ht=(rough+.35*b)*max(cap,rime*.22)*.012; // only real depth casts relief; powder is too thin to
  vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition),r1=cross(dpy,normal),r2=cross(normal,dpx);
  float det=dot(dpx,r1)*faceDirection;
  vec3 gr=sign(det)*(dFdx(ht)*r1+dFdy(ht)*r2);
  if(abs(det)>1e-8)normal=normalize(mix(normal,normalize(abs(det)*normal-gr),smoothstep(.0,.3,snow)*(1.-smoothstep(.01,.05,px))));
 }
`
export function settle(world){
 const seen=new Set()
 world.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||seen.has(m)||m.userData.noSnow)return
  seen.add(m)
  if(m.userData.glass||m.transparent&&!m.userData.decal)return
  const soft=m.map&&!m.userData.tile?'.42':m.userData.decal?'.72':m.userData.tile?'.55':'1.'
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m)()
  m.customProgramCacheKey=()=>key+'|snow'+soft
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r)
   s.vertexShader='varying vec3 nfP;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   {vec4 w=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    w=instanceMatrix*w;
   #endif
   nfP=(modelMatrix*w).xyz;}`)
   s.fragmentShader='varying vec3 nfP;\n'+NOISE+SHELTER+s.fragmentShader.replace('#include <lights_physical_fragment>',SNOW.replaceAll('NFSNOW',soft)+'\n#include <lights_physical_fragment>')
  }
  m.needsUpdate=true
 })
}

// Three evaluates every lamp at every pixel, and carries nine shadow coordinates through every vertex.
// Most of the rig is indoors and reaches a few metres. Skip a lamp the moment its cutoff, cone or shadow
// leaves nothing, and project into its shadow map only where that map is actually read.
export function cullLights(){
 const C=T.ShaderChunk
 const swap=(k,a,b)=>{if(!C[k].includes(a))throw new Error('Nightfall: light chunk changed: '+k);C[k]=C[k].replace(a,b)}
 const k='lights_fragment_begin',call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
 swap(k,'vec3 geometryNormal = normal;',`vec3 geometryNormal = normal;
 vec3 nfWorld=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,nfWorldN=(vec4(normal,0.)*viewMatrix).xyz,nfTo;`)
 for(const [name,arr] of [['pointLight','pointLights'],['spotLight','spotLights']]){
  const from=C[k].indexOf(name+' = '+arr+'[ i ];'),at=C[k].indexOf(call,from)+call.length
  C[k]=C[k].slice(0,at)+'\n\t\t}'+C[k].slice(at)
  swap(k,name+' = '+arr+'[ i ];',name+' = '+arr+`[ i ]; nfTo=${name}.position-geometryPosition;
		if(${name}.distance==0.||dot(nfTo,nfTo)<${name}.distance*${name}.distance){`)
 }
 C[k]=C[k].replaceAll(call,'if(directLight.color.r+directLight.color.g+directLight.color.b>.0008&&dot(directLight.direction,geometryNormal)>0.) '+call)
 swap(k,'spotLightShadow.shadowRadius, vSpotLightCoord[ i ] )','spotLightShadow.shadowRadius, spotLightMatrix[ i ]*vec4(nfWorld+nfWorldN*spotLightShadow.shadowNormalBias,1.) )')
 swap('shadowmap_pars_fragment','varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];','uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];')
 swap('shadowmap_pars_vertex','varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];','')
 swap('shadowmap_vertex','vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;','')
}
