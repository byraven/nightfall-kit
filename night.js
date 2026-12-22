import * as T from 'three'
import {groundMesh} from './snowfield.js'
export function pavement(world,renderer,cam,W,H,gi,options={}){
// A water plane at y=0, not a flipped screen image. Re-project each puddle ray with the
// reflected view and depth, and keep first-order radiance separate from direct illumination.
const capture=options.capture!==false
// A 4K render gets a true higher density reflection (~2.5 MP); the live viewer
// never allocates that buffer. Scale the mip limit below to keep the same angular lobe.
function ceiling(w,h){
 if(!capture||w*h<=2100000)return 680000
 return Math.min(2500000,680000+(w*h-2100000)*.294)
}
const ratio=(w,h,n)=>Math.min(1,Math.sqrt(n/(w*h)))
function target(n){
 const k=ratio(W,H,n),w=Math.ceil(W*k),h=Math.ceil(H*k)
 const rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:0,generateMipmaps:true,
  minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthTexture:new T.DepthTexture(w,h)})
 rt.texture.name='Nightfall / water '+n
 return rt
}
const full=target(ceiling(W,H)),walking=capture?null:target(312000)
const mirror=cam.clone(), texMat=new T.Matrix4()
const U={refl:{value:null},texMat:{value:texMat},
 nfReflDepth:{value:null},nfInvDepth:{value:new T.Vector4()},
 nfReflSize:{value:new T.Vector2(full.width,full.height)},nfMirrorOn:{value:0},
 gi:{value:gi.map},giO:{value:new T.Vector3(...gi.o)},giU:{value:new T.Vector3(...gi.u)},giV:{value:new T.Vector3(...gi.v)},giRect:{value:new T.Vector4(...gi.rect)}}
const floor=groundMesh({field:options.field,gi,U,GRIME:options.GRIME,ambient:options.ambient})
world.add(floor)
const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
const clipPlane=new T.Plane(), clip=new T.Vector4(), corner=new T.Vector4()
const inv=new T.Matrix4(), up=new T.Vector3(0,1,0)
 // Camera clipping is conservative. Outside pavement, only porous gravel and foliage;
 // from the shop, the sole sight line to exterior ground is the actual front opening.
 const frustum=new T.Frustum(), vp=new T.Matrix4()
 const bounds=(x,y,z,X,Y,Z)=>new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))
 const forecourt=bounds(-9,-.02,-5,12,.02,19),asphalt=bounds(10.77,-.02,-185,19.24,.02,185)
 const front=bounds(-8.53,.08,-4.03,4.53,3.05,-3.97)
 // A large box can straddle every side plane even if all rays point away.
 function faces(axis,sign){
  const m=cam.matrixWorld.elements
  corner.set(Math.sign(sign*m[axis])||1,Math.sign(sign*m[axis+4])||1,1,1)
  corner.applyMatrix4(cam.projectionMatrixInverse)
  return sign*(corner.x*m[axis]+corner.y*m[axis+4]+corner.z*m[axis+8])>-.0001
 }
 const lastWorld=new T.Matrix4(),lastProjection=new T.Matrix4()
 const stats={draws:0,mode:'initial',width:0,height:0}
 let beat=0,last=-Infinity,lastMove=-Infinity,previous=null,dimmed=false
 function visible(){
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const e=cam.matrixWorld.elements
  if(e[12]>-8.28&&e[12]<4.27&&e[14]<-4.04&&e[14]>-9.78&&e[13]>.20&&e[13]<3.5&&(!faces(2,1)||!frustum.intersectsBox(front)))return false
  if((e[12]<-9&&!faces(0,1))||(e[12]>19.24&&!faces(0,-1)))return false
  return frustum.intersectsBox(forecourt)||frustum.intersectsBox(asphalt)
 }
 const reflect=t=>{
 if(!visible()){stats.mode='culled';U.nfMirrorOn.value=0;previous=null;return}
 // Never reuse a projection across a camera change. Only the stationary viewer
 // reuses a frame for slow clouds. The actual GAS lamp transition refreshes immediately.
 const flicker=t>18.9&&t<19.26
 const projectionSame=cam.projectionMatrix.equals(lastProjection)
 const same=projectionSame&&cam.matrixWorld.equals(lastWorld)
 // Footstep sway decays asymptotically. Restore full density on the same threshold
 // as the main image, while still reprojecting for *every* change in camera pose.
 if(previous&&(!projectionSame||cam.matrixWorld.elements.some((x,i)=>Math.abs(x-lastWorld.elements[i])>1e-6)))lastMove=t
 const rt=!capture&&(options.fast?.()||t-lastMove<.175)?walking:full
 U.nfMirrorOn.value=1
 if(!capture&&rt===previous&&same&&t>=last&&t-last<.105&&dimmed===flicker){
  stats.mode='held';return
 }
 // Walking: refresh every other frame. The image is stored on the ice plane, so it stays anchored.
 if(!capture&&rt===walking&&previous===rt&&projectionSame&&(beat^=1)){stats.mode='held';return}
 U.refl.value=rt.texture;U.nfReflDepth.value=rt.depthTexture
 U.nfReflSize.value.set(rt.width,rt.height)
 // Mirror the complete camera basis, including roll. Reflect local Y as well
 // to retain the right-handed basis, and let the texture projector do the rest.
 mirror.position.setFromMatrixPosition(cam.matrixWorld)
 mirror.position.y*=-1
 mirror.quaternion.setFromRotationMatrix(cam.matrixWorld)
 mirror.quaternion.x*=-1;mirror.quaternion.z*=-1
 mirror.updateMatrixWorld()
 mirror.projectionMatrix.copy(cam.projectionMatrix)
 // 16% overscan for lobe filtering + ripple displacement at viewport boundaries.
 const p=mirror.projectionMatrix.elements
 p[0]/=1.16;p[5]/=1.16;p[8]/=1.16;p[9]/=-1.16
 // Clip against the plane itself, including custom shaders and mesh undersides.
 // Use a 2 mm tolerance: still safely above the baked slab at y=-10 mm.
 clipPlane.set(up,.002).applyMatrix4(mirror.matrixWorldInverse)
 clip.set(clipPlane.normal.x,clipPlane.normal.y,clipPlane.normal.z,clipPlane.constant)
 corner.set(Math.sign(clip.x)||1,Math.sign(clip.y)||1,1,1)
 corner.applyMatrix4(inv.copy(mirror.projectionMatrix).invert())
 const facing=corner.dot(clip)
 if(facing<=.0001){stats.mode="culled";previous=null;U.nfMirrorOn.value=0;return}
 clip.multiplyScalar(2/facing)
 p[2]=clip.x;p[6]=clip.y;p[10]=1+clip.z;p[14]=clip.w
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
 texMat.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse)
 const iw=inv.copy(texMat).invert().elements
 U.nfInvDepth.value.set(iw[3],iw[7],iw[11],iw[15])
 const saved=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
 const visibleFloor=floor.visible
 // The sun/depth pass refreshed the frame's shadows before entering either mirror.
 const sm=renderer.shadowMap, au=sm.autoUpdate, nu=sm.needsUpdate
 floor.visible=false
 if(!capture&&!minor)sift()
 const off=capture?[]:minor.filter(o=>o.visible);off.forEach(o=>o.visible=false)
 try{
  sm.autoUpdate=sm.needsUpdate=false
  renderer.setRenderTarget(rt)
  if(!renderer.autoClear)renderer.clear()
  renderer.render(world,mirror)
  last=t;previous=rt;dimmed=flicker
  lastWorld.copy(cam.matrixWorld);lastProjection.copy(cam.projectionMatrix)
  stats.draws++;stats.mode=rt===full?'full':'motion';stats.width=rt.width;stats.height=rt.height
 }finally{
  floor.visible=visibleFloor;off.forEach(o=>o.visible=true);sm.autoUpdate=au;sm.needsUpdate=nu
  renderer.setRenderTarget(saved,face,level)
 }
}
reflect.stats=stats
reflect.surface=floor
// Ice shows shapes and lamps, not price tags: small props and everything indoors stay out of the mirror.
let minor=null
function sift(){minor=[];const b=new T.Box3(),s=new T.Vector3();world.updateMatrixWorld()
 world.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.parent===floor||o.userData.airy||o.material.isMeshBasicMaterial)return
  b.setFromObject(o);b.getSize(s);const indoor=b.max.z<-4.02&&b.min.z>-10.2&&b.min.x>-8.5&&b.max.x<4.5;if(indoor||s.length()<.55)minor.push(o)})}
let beforeSecondary=0
reflect.secondary=on=>{
 // Three still binds all samplers even when the indirect branch is disabled.
 // Do not let the storefront allocate an uninitialized or just-resized depth map.
 if(on)beforeSecondary=U.nfMirrorOn.value
 U.nfMirrorOn.value=on?0:beforeSecondary
 U.refl.value=on?null:(previous?.texture||null)
 U.nfReflDepth.value=on?null:(previous?.depthTexture||null)
}
reflect.resize=(w,h)=>{
 for(const [rt,n] of [[full,ceiling(w,h)],[walking,312000]]){
  if(!rt)continue
  const k=ratio(w,h,n)
  const width=Math.max(1,Math.ceil(w*k)),height=Math.max(1,Math.ceil(h*k))
  if(rt.width===width&&rt.height===height)continue
  // r187 resizes color attachments first; the depth attachment is a separate
  // object. Let setSize release the old owned storage, then pair a fresh depth.
  rt.setSize(width,height)
  rt.depthTexture=new T.DepthTexture(width,height)
 }
 U.refl.value=null;U.nfReflDepth.value=null;U.nfMirrorOn.value=0
 previous=null;lastMove=-Infinity
}
return reflect
}

