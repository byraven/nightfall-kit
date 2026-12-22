// Live first person only. Off-screen film and still rendering bypass this module.
import { walkingRig } from './walker.js'

const text={
 en:{label:'Nightfall movement controls',keys:'WASD · Walk　Drag · Look　Shift · Sprint　L · Lens　Q · Quality',
  touch:'Left · Walk　Right · Look',lens:'Anamorphic',lensName:'Anamorphic lens',lensTitle:'Anamorphic lens (L)',
  quality:'Sharp',qualityName:'Fast graphics mode',qualityTitle:'Quality (Q)',views:'Viewpoints',
  spots:['Entrance','Pump','Door','Store','Mountains','Road','Register','Canopy'],hide:'H · Hide',show:'Show controls',hideTitle:'Hide controls',full:'Fullscreen',nofull:'Fullscreen is unavailable in this browser.'},
 tr:{label:'Nightfall gezi kontrolleri',keys:'WASD · Yürü　Sürükle · Bak　Shift · Hızlan　L · Lens　Q · Kalite',
  touch:'Sol taraf · Yürü　Sağ taraf · Bak',lens:'Anamorfik',lensName:'Anamorfik lens',lensTitle:'Anamorfik lens (L)',
  quality:'Net',qualityName:'Hızlı grafik modu',qualityTitle:'Grafik kalitesi (Q)',views:'Hazır bakış noktaları',
  spots:['Giriş','Pompa','Kapı','Market','Dağlar','Yol','Kasa','Saçak'],hide:'H · Gizle',show:'Kontrolleri göster',hideTitle:'Kontrolleri gizle',full:'Tam ekran',nofull:'Bu tarayıcıda tam ekran açılamadı.'}
}
const poses=[[7.6,17.6,-11.6,-4],[3.91,3.65,-26,-9],[3.78,-2.11,0,0],[3.68,-4.56,-70,-8],
 [1.32,-1.66,94,2],[9.2,9.5,-48,0],[-2.46,-4.48,-43,-11],[6.35,9.65,-39,6]]
const motionKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
const RAD=Math.PI/180
export function explore(camera,canvas,{english=true,ground,onStep}={}){
 const ctrl=walkingRig(ground,onStep),{p}=ctrl, t=english?text.en:text.tr
 const keys=new Set(), bar=document.createElement('aside')
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
 const coarse=window.matchMedia('(pointer:coarse)')
 let pad=null, drag=null, tx=0,tz=0, touchLook=false
 let last=performance.now()
 const key=k=>Number(keys.has(k))
 canvas.tabIndex=0
 bar.setAttribute('aria-label',t.label)
 bar.innerHTML='<div class="nf-help"><span class="nf-keys"></span><span class="nf-touch"></span><button id="nf-lens" aria-pressed="true"></button><button id="nf-quality" aria-pressed="false"></button></div><nav></nav>'
 document.body.append(bar)
 bar.querySelector('.nf-keys').textContent=t.keys
 bar.querySelector('.nf-touch').textContent=t.touch
 for(const [sel,label,name,title] of [['#nf-lens',t.lens,t.lensName,t.lensTitle],['#nf-quality',t.quality,t.qualityName,t.qualityTitle]]){
  const b=bar.querySelector(sel)
  b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',name)
 }
 const nav=bar.querySelector('nav')
 nav.setAttribute('aria-label',t.views)
 function control(name,callback){
  const b=document.createElement('button');b.type='button';b.textContent=name
  b.addEventListener('click',e=>{callback();if(e.detail>0)b.blur()})
  nav.append(b)
  return b
 }

 // A discreet physical cue only while a thumb is pressed. It never catches a
 // pointer, enters the keyboard order, or appears in frames during stills/film.
 const guide=document.createElement('div'), nub=document.createElement('span')
 guide.setAttribute('aria-hidden','true');guide.hidden=true
 Object.assign(guide.style,{position:'fixed',pointerEvents:'none',border:'1px solid #ffe1ac60',borderRadius:'50%',background:'#0c151847',zIndex:'2',boxSizing:'border-box'})
 Object.assign(nub.style,{position:'absolute',left:'50%',top:'50%',width:'26px',height:'26px',border:'1px solid #ffe1ac80',
  borderRadius:'50%',background:'#d7ac6f42',boxSizing:'border-box',transform:'translate(-50%,-50%)'})
 guide.append(nub);document.body.append(guide)

 function releaseCapture(id){
  if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 }
 function clearPointers(){
  const a=pad?.id,b=drag?.id
  pad=drag=null;tx=tz=0;guide.hidden=true
  releaseCapture(a);releaseCapture(b)
 }
 function suspend(){
  keys.clear();clearPointers();ctrl.halt();last=performance.now()
 }
 function jump(i){
  const [x,z,a,b]=poses[i]
  const portrait=i===0&&innerWidth/Math.max(innerHeight,1)<.75
  suspend()
  ctrl.jump(x,z+(portrait ? 3.4 : 0),-a*RAD+(portrait ? .025 : 0),b*RAD)
 }
 jump(0)
 t.spots.forEach((s,i)=>{
  const b=control((i+1)+' '+s,()=>jump(i))
  b.setAttribute('aria-keyshortcuts',String(i+1))
 })
 const ui=control(t.hide,()=>{
  const hidden=bar.classList.toggle('small')
  ui.title=hidden?t.show:t.hideTitle
  ui.setAttribute('aria-label',ui.title)
  ui.setAttribute('aria-expanded',String(!hidden))
 })
 ui.title=t.hideTitle;ui.setAttribute('aria-label',t.hideTitle);ui.setAttribute('aria-expanded','true')
 const full=control('⛶',async()=>{
  if(!document.fullscreenEnabled)return
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{full.title=t.nofull}
 })
 full.title=t.full;full.setAttribute('aria-label',t.full)
 if(!document.fullscreenEnabled)full.hidden=true

 function update(when=performance.now()){
  const now=Math.max(last,when),dt=Math.min(.100,(now-last)*.001);last=now
  const side=key('KeyD')-key('KeyA')+tx,forward=key('KeyW')-key('KeyS')+tz
  const turn=key('ArrowLeft')-key('ArrowRight'),tilt=key('ArrowUp')-key('ArrowDown')
  ctrl.advance(dt,side,forward,key('ShiftLeft')||key('ShiftRight'),turn,tilt,reduce.matches?0:((coarse.matches||touchLook) ? .38 : 1))
 }
 function input(e){
  // Events between render frames divide time at their real timestamps. A late
  // delivery cannot rewind the traveller or apply input to elapsed time twice.
  const now=performance.now()
  update(e.timeStamp>0?Math.min(now,e.timeStamp):now)
 }
 function noKeys(el){
  return el instanceof Element&&(el.isContentEditable||el.matches('input, textarea, select, [role="textbox"]'))
 }
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||noKeys(e.target))return
  const k=e.code
  if(motionKeys.has(k)){
   if(e.repeat&&!keys.has(k))return
   if(k.startsWith('Arrow'))e.preventDefault()
   if(!keys.has(k)){input(e);keys.add(k);touchLook=false}
   return
  }
  if(e.repeat)return
  if(k==='KeyH')ui.click()
  if(k==='KeyF')full.click()
  if(k==='KeyR')jump(0)
  if(/^Digit[1-8]$/.test(k))jump(Number(k.slice(-1))-1)
 })
 window.addEventListener('keyup',e=>{
  if(keys.has(e.code)){input(e);keys.delete(e.code)}
 })
 window.addEventListener('blur',suspend)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
 reduce.addEventListener?.('change',()=>{update()})

 canvas.addEventListener('pointerdown',e=>{
  const touch=e.pointerType==='touch', bounds=canvas.getBoundingClientRect()
  if(!touch&&e.button!==0)return
  const walk=touch&&(e.clientX-bounds.left)<bounds.width*.43
  if(walk?(pad!==null):(drag!==null))return
  input(e);touchLook=touch
  try{canvas.setPointerCapture(e.pointerId)}catch{return}
  if(walk){
   const size=Math.max(44,Math.min(62,Math.min(bounds.width,bounds.height)*.135))
   pad={id:e.pointerId,x:e.clientX,y:e.clientY,size}
   Object.assign(guide.style,{left:(pad.x-size)+'px',top:(pad.y-size)+'px',width:2*size+'px',height:2*size+'px'})
   nub.style.transform='translate(-50%,-50%)';guide.hidden=false
  }else{
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,scale:touch ? .0051 : .004}
  }
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===pad?.id){
   input(e)
   const u=(e.clientX-pad.x)/pad.size,v=(pad.y-e.clientY)/pad.size,r=Math.hypot(u,v)
   const norm=Math.max(1,r), dead=.105
   const k=r>dead?Math.min(1,(r-dead)/(1-dead))/r:0
   tx=u*k;tz=v*k
   nub.style.transform='translate(calc(-50% + '+(pad.size*u/norm)+'px), calc(-50% + '+(-pad.size*v/norm)+'px))'
  }else if(e.pointerId===drag?.id){
   input(e)
   ctrl.look((drag.x-e.clientX)*drag.scale,(drag.y-e.clientY)*drag.scale)
   drag.x=e.clientX;drag.y=e.clientY
  }
 })
 function release(e,hard=false){
  if(e.pointerId===pad?.id){
   input(e);pad=null;tx=tz=0;guide.hidden=true
   if(hard)ctrl.halt()
  }
  if(e.pointerId===drag?.id){input(e);drag=null}
 }
 canvas.addEventListener('pointerup',e=>release(e))
 canvas.addEventListener('pointercancel',e=>release(e,true))
 canvas.addEventListener('lostpointercapture',e=>release(e,true))
 // A trackpad pinch / OS gesture may cancel one pointer without touching the other.
 const frame=()=>{
  update()
  camera.position.set(p.x,p.y,p.z)
  camera.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
  camera.updateMatrixWorld()
 }
 frame.suspend=suspend
 frame.telemetry=ctrl.telemetry
 return frame
}
