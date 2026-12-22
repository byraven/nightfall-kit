// Nightfall / whiteout: the storm you hear. Everything is synthesised from one noise buffer and a few oscillators,
// placed where its source stands, and driven by the same gust, arc and footfall the picture uses.
import {FIRE,ARC} from './aftermath-layout.js'
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),st=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const near=(d,r)=>1/(1+(d/r)**2)

export function rig(ctx,out){
 let seed=9173;const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const N=ctx.sampleRate*5|0,buf=ctx.createBuffer(2,N,ctx.sampleRate)
 for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<N;i++)d[i]=R()*2-1}
 const master=ctx.createGain(),limit=ctx.createDynamicsCompressor();master.gain.value=0;limit.threshold.value=-10;limit.ratio.value=8;limit.attack.value=.004;limit.release.value=.25
 master.connect(limit).connect(out)
 // Everything outside passes one door: a low-pass that closes when you step in.
 const door=ctx.createBiquadFilter();door.type='lowpass';door.frequency.value=17000;door.Q.value=.3;door.connect(master)
 const noise=(rate=1)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate;s.start(0,R()*4);return s}
 const band=(type,f,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b}
 const bed=(type,f,q,to,rate)=>{const b=band(type,f,q),g=ctx.createGain();g.gain.value=0;noise(rate).connect(b).connect(g).connect(to);return {f:b.frequency,g:g.gain}}
 const W={rumble:bed('lowpass',95,.6,door,.7),body:bed('bandpass',310,.55,door,.9),rush:bed('bandpass',980,.5,door),hiss:bed('highpass',5200,.4,door),
  howl:bed('bandpass',560,17,door),wail:bed('bandpass',840,24,door,1.1),flap:bed('bandpass',240,1.1,door)}
 const osc=(type,f,g,to)=>{const o=ctx.createOscillator(),k=ctx.createGain();o.type=type;o.frequency.value=f;k.gain.value=g;o.connect(k).connect(to);o.start();return k}
 const neon=ctx.createGain();neon.gain.value=0;neon.connect(door);osc('triangle',120,.30,neon);osc('sawtooth',240,.05,neon);osc('sine',360,.10,neon);osc('sine',1080,.012,neon)
 const cooler=ctx.createGain();cooler.gain.value=0;cooler.connect(master);osc('sine',58.5,.5,cooler);osc('triangle',117,.16,cooler);osc('sine',176,.05,cooler)
 const fire=bed('bandpass',420,.6,door,.8)
 const arc=ctx.createGain();arc.gain.value=0;arc.connect(door);{const chop=ctx.createGain();chop.gain.value=.5;const o=ctx.createOscillator();o.type='square';o.frequency.value=100;const d=ctx.createGain();d.gain.value=.5;o.connect(d).connect(chop.gain);o.start();const b=band('highpass',1700,.8);noise(1.3).connect(b).connect(chop).connect(arc);osc('sawtooth',100,.10,arc)}
 const burst=(when,dur,type,f,q,gain,to=door,attack=.002)=>{const s=ctx.createBufferSource();s.buffer=buf;const b=band(type,f,q),g=ctx.createGain();g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(gain,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur);s.connect(b).connect(g).connect(to);s.start(when,R()*4,dur+.05);return s}
 let pop=0,level=1,struck=-1
 return {
  volume(v,when=ctx.currentTime){level=v;master.gain.cancelScheduledValues(when);master.gain.setTargetAtTime(v,when,.6)},
  // Called every frame. `now` is audio time, `t` picture time.
  update(now,t,p,gust,indoors,arcing,bolt=null){
   const to=(param,v,tau=.12)=>param.setTargetAtTime(v,now,tau),g=clamp((gust-.62)/.74),d=(x,y,z)=>Math.hypot(p.x-x,p.y-y,p.z-z)
   const under=st(8.4,6.4,Math.abs(p.x))*st(4.6,3,p.z)*(1-indoors),slow=.5+.5*Math.sin(t*.9+2*Math.sin(t*.23)),quick=.5+.5*Math.sin(t*3.1+2.4*Math.sin(t*1.3))
   to(door.frequency,17000*Math.pow(.034,indoors),.18)
   to(W.rumble.g,.62+.75*g);to(W.body.g,.20+.52*g*g+.10*slow);to(W.body.f,250+190*g+60*quick)
   to(W.rush.g,.05+.23*g*g*(.6+.4*quick));to(W.rush.f,760+620*g);to(W.hiss.g,(.012+.055*g*g)*(1-.55*under))
   // Steel edges sing: louder beneath the canopy, pitch follows the gust.
   to(W.howl.f,430+330*g+45*slow,.35);to(W.howl.g,(.10+.75*g*g)*(.45+.9*under+.5*indoors)*slow,.3)
   to(W.wail.f,700+520*g+80*quick,.4);to(W.wail.g,(.55*g*g*g)*(.3+.9*under+.6*indoors)*(1-slow*.6),.35)
   to(W.flap.g,(.18+.62*g)*Math.max(0,Math.sin(t*(7.4+1.6*gust)))*near(d(5.1,3,3.4),1.9),.015)
   to(neon.gain,.055*near(d(-1.1,4.4,3.7),3.2)+.03*near(d(9.4,3.4,-1.5),1.8))
   to(cooler.gain,.075*near(d(1.9,1.2,-7),2.2)*(.25+.75*indoors))
   const f=near(d(FIRE.x,FIRE.y,FIRE.z),2.1);to(fire.g,.42*f*(.7+.5*quick))
   to(arc.gain,.85*arcing*near(d(ARC.x,ARC.y,ARC.z),7),.004)
   if(now>pop){pop=now+.03+.22*R();if(f>.04)burst(now+.01,.02+.05*R()*R(),'bandpass',900+3800*R(),1.6,1.6*f*R()*R())}
   // Thunder arrives late and muffled: snow swallows everything but the bottom of it.
   if(bolt&&bolt.age>=0&&bolt.age<2&&struck!==bolt.n){struck=bolt.n;const w=now+1.7;for(let i=0;i<7;i++)burst(w+i*.42+.3*R(),1.5+1.9*R(),'lowpass',70+130*R()/(1+i*.4),.7,(4.6-.5*i)*(.7+.5*R()),door,.05+.12*i)}
  },
  // Snow packs in two beats, heel then sole, each a rush of breaking grains. Indoors: boot rubber on tile.
  step(now,depth,indoors,pace){
   const v=(.55+.45*clamp(pace/2.6)+.12*R())*1.9
   if(depth>.02&&!indoors){const n=11+(R()*6|0),len=.17+.05*R();burst(now,.075,'lowpass',150,.8,.55*v)
    for(let i=0;i<n;i++){const u=i/n;burst(now+u*len+.012*R(),.018+.030*R(),'bandpass',950+1900*R()+500*u,1.3+R(),(.30+.30*R())*v*(u<.35?1-u:.55+.9*(u-.35)))}
    burst(now+.02,.2,'highpass',3600,.5,.055*v)}
   else{burst(now,.06,'lowpass',210,1.1,.62*v,master);burst(now+.004,.028,'bandpass',1500+300*R(),1.4,.13*v,master);if(R()<.3)burst(now+.05,.09,'bandpass',2500,5,.022*v,master)}
  }}
}
export function soundscape(){
 let ctx=null,r=null,on=true,ready=false
 const wake=()=>{if(ready||!on)return;try{ctx??=new (window.AudioContext||window.webkitAudioContext)();r??=rig(ctx,ctx.destination);ctx.resume();r.volume(.62);ready=true}catch{on=false}}
 for(const e of ['pointerdown','keydown'])window.addEventListener(e,wake)
 document.addEventListener('visibilitychange',()=>{if(ctx&&ready)document.hidden?ctx.suspend():ctx.resume()})
 return {get on(){return on},
  toggle(){on=!on;if(!r){if(on){ready=false;wake()}return on}if(on){ctx.resume();ready=true}r.volume(on?.62:0);return on},
  update(...a){if(ready&&on&&ctx.state==='running')r.update(ctx.currentTime,...a)},step(...a){if(ready&&on&&ctx.state==='running')r.step(ctx.currentTime+.005,...a)}}
}
