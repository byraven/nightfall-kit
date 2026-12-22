// Shared, full-parallax storefront reflection. A physically finite plane aperture uses
// the reflected eye, NOT the camera direction, as the apex of an off-axis view. This
// preserves registration even at the edge of a pane or while the visitor rolls/pans.
import * as T from 'three'
const Z = -3.874, LO = .7605, HI = 2.8635
const CLIP_PAD = .009
const EPS = .055
function footprint(eye, bounds) {
  // Intersect the real frustum with the pane rectangle. No GPU queries: at most ten
  // vertices in the clip polygon. A small retained margin avoids crop changes on turns.
  const F = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  const {left,right}=bounds
  let ring=[[left,LO],[right,LO],[right,HI],[left,HI]]
  for(const p of F.planes) {
    if(!ring.length)return null
    const { x,y,z }=p.normal, d=z*Z+p.constant
    let prev=ring.at(-1),pd=x*prev[0]+y*prev[1]+d
    const cut=[]
    for(const cur of ring){
      const cd=x*cur[0]+y*cur[1]+d
      if((cd>=0)!=(pd>=0)) {
        const k=pd/(pd-cd)
        cut.push([prev[0]+k*(cur[0]-prev[0]),prev[1]+k*(cur[1]-prev[1])])
      }
      if(cd>=0)cut.push(cur)
      prev=cur;pd=cd
    }
    ring=cut
  }
  if(ring.length<3)return null
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const [x,y] of ring){x0=Math.min(x,x0); x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}
  if(x1-x0<.012||y1-y0<.012)return null
  return { bounds:[x0,x1,y0,y1],x0:Math.max(left-.08,x0-.38),x1:Math.min(right+.08,x1+.38),
    y0:Math.max(LO-.08,y0-.18),y1:Math.min(HI+.08,y1+.18) }
}
export function storefront(world,renderer,count,options={}) {
 const mirror=new T.PerspectiveCamera(), panes=[]
 const bounds={left:-8.2525,right:-7.6+(count-1)*1.4+.6525}
 const target=w=>new T.WebGLRenderTarget(w,Math.round(w/3),{type:T.HalfFloatType,magFilter:T.LinearFilter,
   minFilter:T.LinearMipmapLinearFilter,depthBuffer:true,generateMipmaps:true})
 const native=target(options.capture&&options.width>2400?1536:960)
 const motion=options.capture?native:target(528)
 native.texture.name='Nightfall / vitrin'
 if(motion!==native)motion.texture.name='Nightfall / vitrin hareket'
 const map=new T.Vector4()
 const uniforms={displayMirror:{value:native.texture},displayRect:{value:map},displayBlend:{value:0}}
 let beat=1,last=-1e6, lastShift=-1e6, pulse=false, previous=null, cover=null, pos=new T.Vector3(999,0,0)
 const stats={visible:false,frames:0,enabled:true,side:0,quality:0}
 function update(eye,t,ground,quality=1,force=false){
   const flash=t>18.90&&t<19.26, every=force||t<last||flash!==pulse
   stats.visible=false;stats.enabled=quality>0
   uniforms.displayBlend.value=0
   const d=eye.position.z-Z, ad=Math.abs(d),side=Math.sign(d)
   if(ad<EPS || quality<=0 || (d<0 && eye.position.z<-10.1))return
   const rect=footprint(eye,bounds)
   if(!rect)return
   stats.visible=true;stats.side=side
   const {x0,x1,y0,y1}=rect, dx=x1-x0,dy=y1-y0
   const e=eye.position, sw=d>0?-1:1
   // Past the pumps the captured room reflection is indistinguishable and free.
   const far=options.capture?1:1-T.MathUtils.smoothstep(ad,10.5,13.5);if(far<=0)return
   const activate=quality*far*T.MathUtils.smoothstep(ad,EPS,.16)
   const same=e.distanceToSquared(pos)<1.e-10
   if(!same&&previous)lastShift=t
   const rt=!force&&(options.fast?.()||ad>4.1&&t-lastShift<.22)?motion:native
   // An off-axis aperture is view-direction independent. Reuse the previous
   // projection if it covers a stationary pan, including its edge filter.
   // The only changing local emitter (GAS) invalidates BOTH transitions.
   const [left,right,bottom,top]=rect.bounds
   if(!every&&same&&rt===previous&&cover&&
      left>=cover.x0+.03 && right<=cover.x1-.03 && bottom>=cover.y0+.03 && top<=cover.y1-.03){
     stats.mode='held';uniforms.displayBlend.value=activate
     return
   }
   if(!force&&!same&&rt===motion&&previous===rt&&!every&&cover&&(beat^=1)&&left>=cover.x0&&right<=cover.x1&&bottom>=cover.y0&&top<=cover.y1){stats.mode='held';uniforms.displayBlend.value=activate;return}
   map.set(sw>0?x0:x1,y0,sw/dx,1/dy)
   uniforms.displayMirror.value=rt.texture
   mirror.position.set(e.x,e.y,Z-d)
   mirror.rotation.set(0,d>0?Math.PI:0,0,'YXZ')
   mirror.updateMatrixWorld()
   const near=ad+CLIP_PAD,mul=near/ad
   const l=(sw>0?x0-e.x:e.x-x1)*mul
   const b=(y0-e.y)*mul
   mirror.near=near;mirror.far=390
   mirror.projectionMatrix.makePerspective(l,l+dx*mul,b+dy*mul,b,near,mirror.far)
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
   const saved=renderer.getRenderTarget(),sm=renderer.shadowMap, au=sm.autoUpdate, nu=sm.needsUpdate
   const old=panes.map(p=>p.visible)
   try{
    sm.autoUpdate=sm.needsUpdate=false
    panes.forEach(p=>p.visible=false)
    ground.secondary?.(true)
    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(world,mirror)
    last=t;pos.copy(e);cover=rect;previous=rt;pulse=flash
    stats.mode=rt===native?'full':'motion';stats.width=rt.width
    stats.frames++;stats.quality=activate
   } finally {
    renderer.setRenderTarget(saved)
    panes.forEach((p,i)=>p.visible=old[i])
    ground.secondary?.(false)
    sm.autoUpdate=au;sm.needsUpdate=nu
   }
   uniforms.displayBlend.value=activate
 }
 function secondary(fn){
  const v=uniforms.displayBlend.value
  try{uniforms.displayBlend.value=0;fn()}finally{uniforms.displayBlend.value=v}
 }
 return {update,secondary,stats,uniforms,panes}
}
