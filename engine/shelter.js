// Nightfall engine: which sky can a point see, and where is the air still. Roofs and rooms come from the film's place;
// the shelter they cast along the falling weather is closed form, so no texture and no sampler is spent on it.
import * as T from 'three'
export const F=v=>{const s=Number(v).toFixed(5);return s}
export const NOISE=`
float wh(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+1.),f.x),f.y);}
float wn3(vec3 p){float k=floor(p.y),f=p.y-k;f=f*f*(3.-2.*f);return mix(wn(p.xz+k*vec2(17.13,9.71)),wn(p.xz+(k+1.)*vec2(17.13,9.71)),f);}
float wfb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*wn(p);p=mat2(1.6,-1.2,1.2,1.6)*p+7.3;a*=.5;}return v/.96875;}
`
export function shelter(S,air){
 const [dx,dz]=air.dir,k=S.weather.slope,box=(a,b,s)=>`wBox(q,vec2(${F(a[0])},${F(a[1])}),vec2(${F(b[0])},${F(b[1])}),${s})`
 const roofs=S.roofs.map(r=>`{float up=${F(r.y)}-p.y;if(up>0.){vec2 q=p.xz-vec2(${F(dx*k)},${F(dz*k)})*up;float s=.05+.13*up,g=0.;
  ${(r.holes??[]).map(h=>`g+=${box(h.slice(0,2),h.slice(2),'.04+.05*up')};`).join('')}shade=max(shade,${box(r.lo,r.hi,'s')}*(1.-.86*min(1.,g)));}}`).join('\n')
 const GLSL=NOISE+`
 float wBox(vec2 p,vec2 lo,vec2 hi,float s){vec2 a=smoothstep(lo-s,lo+s,p)*(1.-smoothstep(hi-s,hi+s,p));return a.x*a.y;}
 float wOpenSky(vec3 p){float shade=0.;${roofs}return 1.-shade;}
 float nfRoom(vec3 p){float r=0.;${S.rooms.map(r=>`r=max(r,step(${F(r.lo[0])},p.x)*step(p.x,${F(r.hi[0])})*step(${F(r.lo[1])},p.y)*step(p.y,${F(r.hi[1])})*step(${F(r.lo[2])},p.z)*step(p.z,${F(r.hi[2])}));`).join('')}return r;}
 float nfRoomXZ(vec2 q){float r=0.;${S.rooms.map(r=>`r=max(r,${box([r.lo[0],r.lo[2]],[r.hi[0],r.hi[2]],'.10')});`).join('')}return r;}
 `
 const st=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 return {GLSL,room:p=>S.rooms.reduce((m,r)=>Math.max(m,st(r.lo[0]-.3,r.lo[0]+.3,p.x)*(1-st(r.hi[0]-.3,r.hi[0]+.3,p.x))*st(r.lo[2]-.3,r.lo[2]+.3,p.z)*(1-st(r.hi[2]-.3,r.hi[2]+.3,p.z))),0)}
}
// Three evaluates every lamp at every pixel. Skip a lamp once its cutoff, cone or shadow leaves nothing, and project
// into its shadow map only where that map is read. Also: probes carry diffuse light, the environment only reflections.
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
 swap('lights_fragment_maps','iblIrradiance += getIBLIrradiance( geometryNormal );','')
}
