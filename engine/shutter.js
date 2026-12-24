// Deterministic offline camera: multiple real native-resolution HDR exposures,
// *before* the display curve, one readback per output frame. No allocation in
// the walkable mode. Every sample remains a full scene + optical evaluation.
import * as T from 'three'
export function makeShutter({options={},renderer,cam,W,H,C,rt,pass,draw,finalMat,render,develop}){
 let plate,negative,print,active=false,shot=0,weight,filmSeconds=0
 const src=finalMat.fragmentShader,anchor='c=max(vec3(0.),c*exposure);'
 function allocate(){
  if(plate)return
  const cut=src.indexOf(anchor),a=src.indexOf('vec3 c = radianceAt(st)')
  if(a<0||cut<a)throw Error('Nightfall: missing linear capture point')
  plate=rt(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  plate.texture.name='Nightfall / linear exposure'
  weight={value:1}
  const F=finalMat.uniforms
  // Match the ordinary post stack exactly, replacing only the one
  // display transform with an additive image of scene radiance.
  negative=pass('uniform float shutterWeight;\n'+src.slice(0,cut+anchor.length)+
    '\n gl_FragColor=vec4(c*shutterWeight,shutterWeight); }',{...F,shutterWeight:weight})
  Object.assign(negative,{transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,
    blendSrc:T.OneFactor,blendDst:T.OneFactor})
  const end='uniform sampler2D negativeTex;\n'+src.slice(0,a)+
    'vec3 c=texture2D(negativeTex,vUv).rgb;'+src.slice(cut+anchor.length)
  print=pass(end,{...F,negativeTex:{value:plate.texture}})
 }
 function finish(){
  if(!active)return false
  const clear=renderer.autoClear
  try{renderer.autoClear=shot===0;draw(negative,plate);shot++}
  finally{renderer.autoClear=clear}
  return true
 }
 // Off-axis thin lens. Iris offsets are specified in *sensor pixels at
 // infinity* (x right, y up). Translate the physical eye in the sensor plane,
 // then shift the frustum by the opposite amount. Every point on the target
 // plane projects identically; other depths get real, occlusion-aware parallax.
 function frame(s){
  let [jx,jy]=s.jitter||[0,0],p=s.pose
  if(s.iris){
   const [ax,ay]=s.iris,rot=Math.PI/180
   const q=new T.Quaternion().setFromEuler(new T.Euler(rot*p.pitch,-rot*p.yaw,rot*(p.roll||0),'YXZ'))
   const toFocus=new T.Vector3(...s.focus).sub(new T.Vector3(p.x,p.y,p.z))
   const depth=toFocus.dot(new T.Vector3(0,0,-1).applyQuaternion(q))
   if(!Number.isFinite(depth)||depth<=.05)throw new RangeError('Focus must lie ahead of the camera')
   const shift=new T.Vector3(ax,ay,0).multiplyScalar(2*depth*Math.tan((p.fov??C.fov)*rot*.5)/H).applyQuaternion(q)
   jx-=ax;jy+=ay
   p={...p,x:p.x+shift.x,y:p.y+shift.y,z:p.z+shift.z}
  }
  if(jx||jy)cam.setViewOffset(W,H,jx,jy,W,H)
  else if(cam.view?.enabled)cam.clearViewOffset()
  return p
 }
 function expose(samples){
  if(!Array.isArray(samples)||!samples.length||samples.length>32||active)
    throw new RangeError('Expected one to 32 discrete exposures')
  let sum=0
  for(const s of samples){
    const w=s.weight??1
    if(!s.pose||!Number.isFinite(s.t)||!Number.isFinite(w)||w<=0)throw new TypeError('Invalid exposure')
    if(s.jitter&&(!Array.isArray(s.jitter)||s.jitter.length!==2||!s.jitter.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5)))
      throw new RangeError('Subpixel offsets must lie between -.5 and .5')
    if(s.iris&&(!Array.isArray(s.iris)||s.iris.length!==2||!s.iris.every(v=>Number.isFinite(v)&&Math.abs(v)<=18)
     ||!Array.isArray(s.focus)||s.focus.length!==3||!s.focus.every(Number.isFinite)))
      throw new RangeError('Optical sample requires iris:[x,y], focus:[x,y,z]')
    sum+=w
  }
  if(!Number.isFinite(sum))throw new TypeError('Invalid exposure total')
  allocate()
  shot=0;active=true;filmSeconds=0
  try{
   for(const s of samples){
    weight.value=(s.weight??1)/sum
    filmSeconds+=s.t*weight.value
    render(s.t,frame(s))
   }
   if(shot!==samples.length)throw Error('Incomplete exposure')
   finalMat.uniforms.frame.value=Math.round(filmSeconds*C.fps)
   develop(print,samples[samples.length-1].t,options.breath?.(filmSeconds)??0)
   return {samples:shot,time:filmSeconds,width:W,height:H}
  }finally{
   active=false
   if(cam.view?.enabled)cam.clearViewOffset()
   const end=samples[samples.length-1]
   if(end.iris){
    cam.position.set(end.pose.x,end.pose.y,end.pose.z);cam.updateMatrixWorld()
   }
   renderer.setRenderTarget(null)
  }
 }
 return {finish,expose}
}
