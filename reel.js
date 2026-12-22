// Opt in only. The film never overwrites the visitor's walking coordinates.
import * as rail from './cinema-path.js'
const {filmPose}=rail, duration=rail.filmDuration??20;
const sceneTime=rail.filmSceneTime??(t=>t);
export function makeReel({cam,canvas,liveFov,english=true,onBegin}){
 const label=(en,tr)=>english?en:tr
 const bar=document.querySelector('aside'),help=bar.querySelector('.nf-help')
 const button=document.createElement('button')
 button.type='button';button.id='nf-film';button.title=label(duration+'-second cinematic tour (C)',duration+' saniyelik sinema turu (C)')
 button.textContent='▷  '+duration+label(' s',' sn');button.setAttribute('aria-keyshortcuts','C');button.setAttribute('aria-label',label('Play '+duration+'-second cinematic tour',duration+' saniyelik sinema turunu izle'))
 help.append(button)
 const tip=document.createElement('div')
 tip.id='nf-reel';tip.setAttribute('role','status')
 tip.textContent=(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)?label('Tap to return','Dönmek için dokun'):label('Esc to return','Dönmek için Esc')
 document.body.append(tip)
 let on=false,start=0,pause=0
 function end(){
  if(!on)return
  on=false;pause=0;bar.classList.remove('nf-cinema');tip.classList.remove('on')
  cam.fov=liveFov();cam.updateProjectionMatrix()
 }
 function toggle(){
  if(on){end();return}
  button.blur()
  onBegin?.()
  start=performance.now()
  on=true;bar.classList.add('nf-cinema');tip.classList.add('on')
 }
 button.addEventListener('click',toggle)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  if(e.code==='KeyC'){toggle();return}
  if(on&&e.code!=='KeyF'&&e.code!=='KeyL'&&e.code!=='KeyQ')end()
 })
 canvas.addEventListener('pointerdown',e=>{
  if(!on)return
  end();e.preventDefault();e.stopImmediatePropagation()
 },true)
 document.addEventListener('visibilitychange',()=>{
  if(!on)return
  if(document.hidden)pause=performance.now()
  else if(pause){start+=performance.now()-pause;pause=0}
 })
 const playback=()=>{
  if(!on)return null
  const t=Math.max(0,((pause||performance.now())-start)/1000)
  if(t>=duration){end();return null}
  const pose=filmPose(t)
  // Wider coverage in a portrait window; the native landscape rail is untouched.
  if(cam.aspect<1.57){
    pose.fov=Math.min(103,Math.atan(Math.tan(pose.fov*Math.PI/360)*1.57/cam.aspect)*360/Math.PI)
  }
  return {t:sceneTime(t),elapsed:t,pose}
 }
 playback.duration=duration
 return playback
}
