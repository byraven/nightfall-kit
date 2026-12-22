// The interior waxed floor sits 21 cm ABOVE the forecourt. Projecting the road
// mirror here would separate the reflected fixture feet from the tiles. Use a
// finite off-axis aperture with near plane fixed on the top of the actual deck.
import * as T from 'three'
const Y=.210, x0=-8.40, x1=4.32, z0=-9.88, z1=-4.14
const dx=x1-x0, dz=z1-z0
const patch=`
uniform sampler2D tileImage;
uniform float nfTile;
`
const illuminated=`
#include <lights_fragment_end>
if(nfTile>0. && faceAxis.y>.97 && surface.y>.205){
  vec2 p=(surface.xz-vec2(-8.4,-9.88))/vec2(12.72,5.74);
  vec2 q=vec2(textureSize(tileImage,0));
  vec3 d=normalize(surface-cameraPosition);
  vec3 n=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz);
  // Normal tilt of worn glaze shifts the apparent fixture, never the dust map.
  float cosI=clamp(dot(n,-d),.035,1.);
  float r=clamp(material.roughness,.1,.92);
  vec2 slope=n.xz*(.64+.50*(1.-cosI));
  vec2 uv=p+slope*vec2(.022,.047)*(1.-lip);
  float lodAA=log2(max(1.,max(length(dFdx(p)*q),length(dFdy(p)*q))));
  float radius=mix(.50,1.08,cosI)*1.19*r*r;
  float lod=max(lodAA,log2(max(1.,radius*q.y/5.74)));
  vec2 along=d.xz/vec2(12.72,5.74)*radius*.55;
  vec3 reflected=.56*textureLod(tileImage,uv,lod).rgb+
     .22*(textureLod(tileImage,uv-along,lod).rgb+textureLod(tileImage,uv+along,lod).rgb);
  float fr=mix(.038,.023,seamDamp);
  float energy=mix(fr,1.,pow(1.-cosI,5.))*(1.-.78*r*r);
  // No additive duplicate cube reflection. Dry grout and bare clay remain dull.
  float weight=nfTile*(1.-smoothstep(.49,.80,r))*(1.-lip)*(1.-.92*bareBody);
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,min(reflected,vec3(8.))*energy,weight);
  reflectedLight.directSpecular*=1.-weight*.36;
}`
export function tiledeck(world,renderer,{capture,width}){
 const count=capture&&width>=2500?1344:640
 const rt=new T.WebGLRenderTarget(count,Math.round(count*dz/dx),{type:T.HalfFloatType,
   magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:true})
 rt.texture.name='Nightfall / tile'
 const U={tileImage:{value:rt.texture},nfTile:{value:0}}
 const mirror=new T.PerspectiveCamera()
 const area=new T.Box3(new T.Vector3(x0,Y-.006,z0),new T.Vector3(x1,Y+.006,z1))
 const frustum=new T.Frustum(), matrix=new T.Matrix4()
 const mesh=[], materials=new Set()
 world.traverse(o=>{if(o.material?.userData.tile){mesh.push(o);materials.add(o.material)}})
 materials.forEach(m=>{
  const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'|reflective-tile'
  m.onBeforeCompile=(s,r)=>{
   prior(s,r)
   Object.assign(s.uniforms,U)
   s.fragmentShader=patch+s.fragmentShader.replace('#include <lights_fragment_end>',illuminated)
  };m.needsUpdate=true
 })
 const pos=new T.Vector3(Infinity,0,0)
 const stats={surfaces:mesh.length,updated:0,visible:false}
 let last=-1e3
 function prepare(){U.nfTile.value=0}
 function update(eye,t,ground,enabled=1){
  stats.visible=false
  const e=eye.position,d=e.y-Y
  if(enabled<=0 || e.z>-.55 || e.z< -10.26 || e.x< -8.60 || e.x>4.56 || d<.09)return
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  if(!frustum.intersectsBox(area))return
  const strength=enabled*(1.-T.MathUtils.smoothstep(e.z,-3.64,-.55))
  stats.visible=true
  // The support is the physical floor, so turning the camera doesn't invalidate
  // this map. The only moving light is outside (the roadside price sign).
  if(!capture && pos.distanceToSquared(e)<1.e-10 && t>=last &&
     (t>18.90 && t<19.26)===(last>18.90 && last<19.26)){
    U.nfTile.value=strength;return
  }
  mirror.position.set(e.x,2*Y-e.y,e.z)
  mirror.rotation.set(Math.PI*.5,0,0)
  mirror.updateMatrixWorld()
  const near=d+.003,mul=near/d
  mirror.near=near;mirror.far=80
  mirror.projectionMatrix.makePerspective((x0-e.x)*mul,(x1-e.x)*mul,(z1-e.z)*mul,(z0-e.z)*mul,near,mirror.far)
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  const saved=renderer.getRenderTarget(),sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate
  const old=mesh.map(o=>o.visible),floor=ground.surface,floorVisible=floor?.visible
  try{
   sm.autoUpdate=sm.needsUpdate=false
   mesh.forEach(o=>o.visible=false)
   if(floor)floor.visible=false
   renderer.setRenderTarget(rt)
   renderer.clear()
   renderer.render(world,mirror)
   stats.updated++;pos.copy(e);last=t
  }finally{
   renderer.setRenderTarget(saved)
   if(floor)floor.visible=floorVisible
   mesh.forEach((o,i)=>o.visible=old[i])
   sm.autoUpdate=au;sm.needsUpdate=nu
  }
  U.nfTile.value=strength
 }
 return {prepare,update,stats}
}
