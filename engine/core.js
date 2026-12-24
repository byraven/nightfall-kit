// Nightfall engine: puts a film's place, script and set into the storm and develops the picture. It knows no location.
// three.js holds the scene graph and the draw calls; weather, wear, air, lens and tone are our own GLSL. Everything is a
// pure function of film time: studio.film(t) always gives the same frame.
import * as THREE from 'three'
import {calibratedPenumbra} from './penumbra.js'
import {prepare} from './place.mjs'
import {shelter as makeShelter,cullLights,F} from './shelter.js'
import {surface} from './surface.js'
import {textures} from './textures.js'
import {passes,puffTexture} from './passes.js'
import {FUNNEL,WALL} from './bodies.js'
import {ground as makeGround} from './ground.js'
import {grains} from './grains.js'
import {sky as makeSky} from './sky.js'
import {wreckage} from './wreck.js'
import {bursts as makeBursts} from './bursts.js'
import {fire as makeFire} from './fire.js'
import {makeLens} from './lens.js'
import {makeShutter} from './shutter.js'
import {HAZE,EDGE} from './resolve.js'
export async function start({PLACE,script,build,folder='./'}){
 script={weather:()=>({}),...script}
 const q=new URLSearchParams(location.search),W=+(q.get('w')||innerWidth),H=+(q.get('h')||innerHeight),PASS=q.get('pass')||'',S=prepare(PLACE),air=script.air,Wx=S.weather,Z=Wx.settle
 cullLights();calibratedPenumbra()
 const LOOK={exposure:.92,bloom:.056,lens:1,glass:Wx.frost,grade:1,toe:.05,grain:.0026,distort:.030,fringe:.7,frame:0,ao:1,haze:Wx.haze,airGlow:.20,grains:1,...PLACE.look}
 for(const k of Object.keys(LOOK))if(q.has(k))LOOK[k]=+q.get(k)
 const base={...LOOK}
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!gl)throw Error('WebGL 2 needed')
 const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:false,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(W,H);renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;document.body.append(canvas)
 const {grime,make}=textures(),world=new THREE.Scene(),storm=Object.fromEntries(Object.entries({time:0,gust:1,flash:0,clear:1,day:1,sky:1,jog:0,spin:0,amount:1}).map(([k,v])=>[k,{value:v}]));storm.blow={value:new THREE.Vector3()};storm.blowWas={value:new THREE.Vector3()};storm.vortex={value:new THREE.Vector4(0,0,0,1)};storm.wall={value:new THREE.Vector4(-1e4,60,0,0)}
 const shelter=makeShelter(S,air)
 // ---- baked light: daylight and every lamp group apart, mixed again for each frame
 const shares=['day',...S.groups],bin=(s,n)=>fetch(`${folder}build/${s}/${n}.bin`).then(r=>{if(!r.ok)throw Error('This film has no baked light yet. Run: python3 nf.py bake <film>');return r.arrayBuffer()}).then(b=>new Float32Array(b))
 const [lm,pr,maps,cubes]=await Promise.all([fetch(folder+'build/day/lightmap.json').then(r=>{if(!r.ok)throw Error('This film has no baked light yet. Run: python3 nf.py bake <film>');return r.json()}),fetch(folder+'build/day/probes.json').then(r=>r.json()),Promise.all(shares.map(s=>bin(s,'lightmap'))),Promise.all(shares.map(s=>bin(s,'probes')))]),LW=lm.width,LH=lm.height
 if(maps.some(m=>m.length!==maps[0].length))throw Error('The baked light does not match place.mjs any more. Run: python3 nf.py bake <film>')
 const [PX,PY,PZ]=pr.dim,half=THREE.DataUtils.toHalfFloat,cube=new THREE.Data3DTexture(new Uint16Array(PX*PY*PZ*24).fill(15360),PX,PY,PZ*6);cube.format=THREE.RGBAFormat;cube.type=THREE.HalfFloatType;cube.minFilter=cube.magFilter=THREE.LinearFilter;cube.wrapS=cube.wrapT=cube.wrapR=THREE.ClampToEdgeWrapping;cube.unpackAlignment=1
 const at=new Uint32Array(PX*PY*PZ*6);for(let id=0,n=PX*PY*PZ;id<n;id++)for(let a=0;a<6;a++){const i=id%PX,j=(id/PX|0)%PY,k=id/(PX*PY)|0;at[((a*PZ+k)*PY+j)*PX+i]=(id*6+a)*3}
 const probes={tex:cube,min:new THREE.Vector3(...pr.min),dim:new THREE.Vector3(PX,PY,PZ),step:pr.step}
 const cam=new THREE.PerspectiveCamera(60,W/H,.05,400),rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o})
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad)
 const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',pass=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false}),draw=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(qs,qc)}
 const light=rt(LW,LH),layers=maps.map(a=>{const d=new Float32Array(LW*LH*4);for(let i=0,n=LW*LH;i<n;i++){d[i*4]=a[i*3];d[i*4+1]=a[i*3+1];d[i*4+2]=a[i*3+2];d[i*4+3]=1}const t=new THREE.DataTexture(d,LW,LH,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t})
 const mixer=pass(`${layers.map((_,i)=>`uniform highp sampler2D l${i};uniform float k${i};`).join('')}void main(){ivec2 p=ivec2(gl_FragCoord.xy);gl_FragColor=vec4(${layers.map((_,i)=>`texelFetch(l${i},p,0).rgb*k${i}`).join('+')},1.);}`,Object.fromEntries(layers.flatMap((t,i)=>[['l'+i,{value:t}],['k'+i,{value:0}]])));light.texture.channel=1
 const floor=lm.charts.find(c=>c[0]===0&&c[16]>.5),ambient=new THREE.Vector3();let mixed=null
 function relight(k){if(mixed&&k.every((v,i)=>Math.abs(v-mixed[i])<.004))return;mixed=k.slice();k.forEach((v,i)=>mixer.uniforms['k'+i].value=v);const ac=renderer.autoClear;renderer.autoClear=false;draw(mixer,light);renderer.setRenderTarget(null);renderer.autoClear=ac
  const h=cube.image.data;for(let o=0;o<at.length;o++){const s=at[o];for(let e=0;e<3;e++){let v=0;for(let i=0;i<k.length;i++)v+=cubes[i][s+e]*k[i];h[o*4+e]=half(Math.max(0,v))}}cube.needsUpdate=true
  const [,,x,y,w,ht]=floor;let n=0,a=[0,0,0];for(let i=0;i<w;i+=5)for(const j of [3,ht-4]){const o=((y+j)*LW+x+i)*3;for(let e=0;e<3;e++)for(let l=0;l<k.length;l++)a[e]+=maps[l][o+e]*k[l];n++}ambient.set(a[0]/n,a[1]/n,a[2]/n)}
 // ---- boxes with a lightmap: one quad per chart, except the ground, which has a body of its own
 const per=S.materials.map(()=>({pos:[],nor:[],uv:[],uv1:[],idx:[]})),dress=surface({grime,probes,shelter,weather:Wx,air})
 const looks=S.materials.map((m,i)=>i?make(m):null)
 for(const c of lm.charts){const [b,,x,y,w,h,ox,oy,oz,ux,uy,uz,vx,vy,vz,nx,ny,nz]=c;if(!b)continue;const i=S.boxes[b].mat,g=per[i],o=g.pos.length/3,m=looks[i].metres
  for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){const p=[ox+ux*s+vx*t,oy+uy*s+vy*t,oz+uz*s+vz*t],a=Math.abs(nx)>.5?[p[2],p[1]]:Math.abs(ny)>.5?[p[0],p[2]]:[p[0],p[1]];g.pos.push(...p);g.nor.push(nx,ny,nz);g.uv.push(a[0]/m,a[1]/m);g.uv1.push((x+s*w)/LW,(y+t*h)/LH)}g.idx.push(o,o+1,o+2,o,o+2,o+3)}
 S.materials.forEach((m,i)=>{const g=per[i];if(!g.idx.length)return;const e=new THREE.BufferGeometry();for(const [k,n] of [['pos',3],['nor',3],['uv',2],['uv1',2]])e.setAttribute({pos:'position',nor:'normal',uv:'uv',uv1:'uv1'}[k],new THREE.Float32BufferAttribute(g[k],n));e.setIndex(g.idx);const x=new THREE.MeshStandardMaterial({map:looks[i].map,roughness:m.rough??.9,metalness:m.metal??0,lightMap:light.texture});x.userData.finish=m.finish??({wood:'wood',plaster:'plaster',rust:'metal'}[m.texture]??'stone');const o=new THREE.Mesh(e,x);o.castShadow=o.receiveShadow=true;world.add(o)})
 // ---- sun and lamps
 const sunDir=new THREE.Vector3(...S.sun.dir).normalize(),sunCol=new THREE.Color(...S.sun.color),sun=new THREE.DirectionalLight(sunCol,S.sun.power),R=S.region,mid=new THREE.Vector3(R.x+R.size/2,2,R.z+R.size/2),reach=S.sun.reach??Math.min(26,R.size*.55)
 sun.position.copy(mid).addScaledVector(sunDir,60);sun.target.position.copy(mid);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:130});sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=2.5;world.add(sun,sun.target)
 const rows=S.lamps.length?S.lamps.map(l=>l.row):[[0,-99,0,0,0,0,0,0,0,0,0,1,0,0,0]],shadowed=[]
 const bulbs=S.lamps.map((l,i)=>{const [x,y,z,r,g,b,dx,dy,dz,an,pen,cut]=l.row,k=Math.max(r,g,b,1e-6),c=new THREE.Color(r/k,g/k,b/k),o=an?new THREE.SpotLight(c,k,cut,an,pen,2):new THREE.PointLight(c,k,cut,2);o.position.set(x,y,z);world.add(o);if(an){o.target.position.set(x+dx,y+dy,z+dz);world.add(o.target)}if(an&&l.shadow&&shadowed.length<4){o.castShadow=true;o.shadow.mapSize.set(1024,1024);o.shadow.bias=-.00042;o.shadow.normalBias=.014;o.shadow.radius=3;o.shadow.camera.near=.075;o.shadow.camera.far=cut||10;shadowed.push([i,o])}o.userData.full=k;return o})
 const bolt=new THREE.HemisphereLight(0xb9ceff,0x93a6cc,0);world.add(bolt)
 // ---- the air: marched at half size
 const hdr=rt(W,H,{depthBuffer:true,samples:4,depthTexture:new THREE.DepthTexture(W,H)}),fog=rt(W>>1,H>>1),fogRaw=rt(W>>1,H>>1),ldr=rt(W,H,{type:THREE.UnsignedByteType}),ao=rt(W>>1,H>>1),aoBlur=rt(W>>1,H>>1),blooms=[];for(let i=1,w=W>>1,h=H>>1;i<=5;i++,w>>=1,h>>=1)blooms.push(rt(Math.max(1,w),Math.max(1,h)))
 const BODY=S.event==='funnel'?FUNNEL.replaceAll('NSTEP','84'):S.event==='wall'?WALL.replaceAll('NSTEP','72'):'',body=!!BODY,v3=a=>new THREE.Vector3(...a),NL=rows.length,puff=puffTexture()
 const fogMat=pass(`#define NLAMP ${NL}
 ${shadowed.map(([i])=>`uniform highp sampler2DShadow sd${i};uniform mat4 sm${i};uniform float sh${i};`).join('')}
 float seen(int k,vec3 p){${shadowed.map(([i])=>`if(k==${i}&&sh${i}>.5){vec4 c=sm${i}*vec4(p,1.);vec3 s=c.xyz/c.w;if(c.w<.0001||any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 0.;return texture(sd${i},vec3(s.xy,s.z-.0027));}`).join('')}return 1.;}
 uniform vec4 lpos[NLAMP],lcol[NLAMP],ldir[NLAMP];uniform float lair[NLAMP];uniform float airGlow;varying vec2 vUv;uniform sampler2D depthTex;uniform highp sampler3D puff;uniform mat4 invProj,camWorld,sunMatrix;uniform highp sampler2DShadow sunDepth;uniform float sunHas,clear,haze,time,gust,flash,jog;uniform vec3 sunRad,camPos,sunDir,airCol,glowCol,wind;
 ${shelter.GLSL}
 float curtain(vec3 x){vec3 q=x-wind*time;float a=texture(puff,q*vec3(.021,.034,.021)).r,b=texture(puff,(q-wind*time*.35)*vec3(.075,.13,.075)+a*.11).g,low=exp(-max(x.y,0.)*1.5),mid=exp(-max(x.y,0.)*${F(Wx.layer)}),sheet=smoothstep(.30,.74,a*.62+b*.38);return (.20+1.55*sheet)*(.30+.70*mid)+${F(Wx.low)}*low*smoothstep(.42,.80,b*.7+a*.3);}
 ${BODY.replaceAll('TEXT',S.event==='wall'?'.16':'.24')}
 void main(){float z=texture2D(depthTex,vUv).r;vec4 v=invProj*vec4(vUv*2.-1.,z*2.-1.,1.);v/=v.w;vec3 P=(camWorld*v).xyz,ray=P-camPos;float dist=length(ray);ray/=dist;
  float L=z>=.99999?min(170.,(${F(Wx.ceiling)}-camPos.y)/max(ray.y,.02)):min(dist,170.);
  ivec2 o4=ivec2(gl_FragCoord.xy)&3;int b4=((o4.x^o4.y)&1)*8+(o4.y&1)*4+(((o4.x^o4.y)>>1)&1)*2+((o4.y>>1)&1);float j=fract((float(b4)+.5)/16.+jog),tau=0.,sig=haze*gust,m=max(0.,dot(ray,normalize(vec3(sunDir.x,.12,sunDir.z))));vec3 sum=vec3(0.);
  vec3 air=airCol*(.80+.45*ray.y)+glowCol*(.22*pow(m,6.)+.24*pow(m,2.))*(.4+.6*clear)+flash*vec3(.30,.38,.55);float mu=dot(ray,sunDir);vec3 shaft=sunRad*clear*(.6156/pow(1.3844-1.24*mu,1.5))/12.566;
  ${body?'float vT,vAt;vec3 V=marchBody(camPos,ray,z>=.99999?900.:dist,j,vT,vAt);bool met=false;':''}
  const int STEPS=46;float prev=0.;for(int i=0;i<STEPS;i++){float u=(float(i)+1.)/float(STEPS),next=L*u*u,t=mix(prev,next,j),dt=next-prev;prev=next;vec3 p=camPos+ray*t;float room=nfRoom(p),d=sig*curtain(p)*mix(1.,.05,room),T1=exp(-d*dt),s=1.;
   if(sunHas>.5&&t<62.){vec3 c=(sunMatrix*vec4(p,1.)).xyz;if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.))))s=texture(sunDepth,vec3(c.xy,c.z-.0012));}
   ${body?'if(!met&&t>vAt){met=true;sum+=exp(-tau)*V;tau-=log(max(vT,.0005));}':''}
   sum+=exp(-tau)*(1.-T1)*(air+shaft*s*(1.-room));tau+=d*dt;}
  ${body?'float mean=(met?tau+log(max(vT,.0005)):tau)/max(L,.01);if(!met){sum+=exp(-tau)*V;tau-=log(max(vT,.0005));}':'float mean=tau/max(L,.01);'}
  vec3 lampAir=vec3(0.);for(int k=0;k<NLAMP;k++){vec3 o=lpos[k].xyz-camPos;float tc=dot(o,ray),h2=max(dot(o,o)-tc*tc,0.),hh=sqrt(h2+.20),tq=clamp(tc,0.,L);vec3 l=ray*tq-o;float dd=sqrt(h2)+abs(tq-tc),win=lcol[k].w>0.?pow(clamp(1.-pow(dd/lcol[k].w,4.),0.,1.),2.):exp(-dd*.10);if(win<.002)continue;float cone=1.;
   if(ldir[k].w>-1.5){float ta=clamp(tc-hh*.76,0.,L),tb=clamp(tc+hh*.76,0.,L);vec3 a=ray*ta-o,b=ray*tb-o;float ca=smoothstep(ldir[k].w,lpos[k].w,dot(normalize(a+1e-4),ldir[k].xyz)),cb=smoothstep(ldir[k].w,lpos[k].w,dot(normalize(b+1e-4),ldir[k].xyz)),cq=smoothstep(ldir[k].w,lpos[k].w,dot(normalize(l+1e-4),ldir[k].xyz));
    if(ca>.015)ca*=mix(.08,1.,seen(k,camPos+ray*ta));if(cb>.015)cb*=mix(.08,1.,seen(k,camPos+ray*tb));if(cq>.015)cq*=mix(.08,1.,seen(k,camPos+ray*tq));cone=.29*ca+.29*cb+.42*cq;if(cone<.003)continue;}
   float seg=(atan((L-tc)/hh)+atan(tc/hh))/hh;vec3 at_=camPos+ray*tq;float local=mix(.35+.65*curtain(at_),.20,nfRoom(at_))*lair[k];lampAir+=lcol[k].rgb*(cone*win*seg*local*(.95-.19*dot(ray,normalize(l+1e-4)))*exp(-mean*tq));}
  sum+=lampAir*airGlow*haze*(.55+.45*gust);gl_FragColor=vec4(sum,exp(-tau));}`,{
  depthTex:{value:hdr.depthTexture},invProj:{value:new THREE.Matrix4()},camWorld:{value:new THREE.Matrix4()},camPos:{value:new THREE.Vector3()},sunDir:{value:sunDir},wind:{value:v3(air.vector).multiplyScalar(.82)},airCol:{value:v3(Wx.air)},glowCol:{value:v3(Wx.glow)},puff:{value:puff},haze:{value:LOOK.haze},airGlow:{value:LOOK.airGlow},time:storm.time,gust:storm.gust,flash:storm.flash,clear:storm.clear,jog:storm.jog,spin:storm.spin,vortex:storm.vortex,wall:storm.wall,bodyCol:{value:v3(S.bodyColor??[1,1,1])},wdir:{value:new THREE.Vector2(...air.dir)},
  sunDepth:{value:null},sunMatrix:{value:new THREE.Matrix4()},sunHas:{value:0},sunRad:{value:new THREE.Vector3(sunCol.r,sunCol.g,sunCol.b).multiplyScalar(S.sun.power*.86)},...Object.fromEntries(shadowed.flatMap(([i])=>[['sd'+i,{value:null}],['sm'+i,{value:new THREE.Matrix4()}],['sh'+i,{value:0}]])),
  lpos:{value:rows.map(l=>new THREE.Vector4(l[0],l[1],l[2],l[9]?Math.cos(l[9]*(1-l[10])):1))},lcol:{value:rows.map(l=>new THREE.Vector4(l[3],l[4],l[5],l[11]))},ldir:{value:rows.map(l=>l[9]?new THREE.Vector4(...v3([l[6],l[7],l[8]]).normalize().toArray(),Math.cos(l[9])):new THREE.Vector4(0,-1,0,-2))},lair:{value:rows.map((_,i)=>S.lamps[i]?.air??1)}})
 const {aoMat,aoBlurMat,downMat,upMat,finalMat}=passes({pass,hdr,ao,aoBlur,fog,blooms,LOOK,W,H}),hazeMat=pass(HAZE,{src:{value:fogRaw.texture},depthTex:{value:hdr.depthTexture},texel:{value:new THREE.Vector2(1/fog.width,1/fog.height)}}),edgeMat=pass(EDGE,{src:{value:ldr.texture},px:{value:new THREE.Vector2(1/W,1/H)},grain:{value:0},frame:{value:0}}),lens=makeLens({THREE,pass,rt,draw,W,H,finalMat,LOOK})
 // ---- the film's own set
 relight(shares.map(()=>1))
 const burst=makeBursts({world,air,color:Z.kind==='wet'?[.26,.28,.30]:Z.color}),wreck=wreckage({world,air,solids:S.solids,bursts:burst}),fires=[],each=[],glows=[]
 const M={THREE,world,S,air,script,grime,puff,weather:Wx,add:(...o)=>{for(const x of o){x.traverse(m=>{if(m.isMesh&&m.material.isMeshStandardMaterial&&!m.userData.airy)m.castShadow=m.receiveShadow=true});world.add(x)}return o[0]},piece:wreck.piece,sheet:wreck.sheet,beam:wreck.beam,burst,fire(o){const f=makeFire({world,air,puff,...o});f.group=o.group;fires.push(f);return f},glow(m,group){glows.push([m,m.color.clone(),group]);return m},onUpdate:f=>each.push(f),lamps:bulbs,probes}
 await build(M)
 dress.all(world)
 const sky=makeSky({renderer,S,air,grime,U:storm});world.add(sky)
 const eye0={x:script.walk.at(0)[0],z:script.walk.at(0)[1]},field=makeGround({S:{...S,eye:S.eye??[eye0.x,eye0.z]},air,shelter,world,renderer,cam,W,H,gi:{map:light.texture,o:floor.slice(6,9),u:floor.slice(9,12),v:floor.slice(12,15),rect:[floor[2]/LW,floor[3]/LH,floor[4]/LW,floor[5]/LH]},grime,ambient,U:storm,prints:S.prints??[]})
 const standOn=(x,z)=>(S.floors??[]).reduce((h,f)=>x>f.lo[0]&&x<f.hi[0]&&z>f.lo[1]&&z<f.hi[1]?Math.max(h,f.y):h,field.height(x,z))
 wreck.launch(field.height);burst.build()
 const flakes=grains({S,air,shelter,U:storm,fogMat,finalMat,sunCol:{value:new THREE.Vector3(sunCol.r,sunCol.g,sunCol.b).multiplyScalar(S.sun.power)},mist:grime})
 {const p=script.walk.pose(script.DURATION*.5,standOn),c=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(.3,300,c);cc.position.set(p.x,p.y+1.2,p.z);fires.forEach(f=>f.update(0,0));wreck.update(0);cc.update(renderer,world);const g=new THREE.PMREMGenerator(renderer);world.environment=g.fromCubemap(c.texture).texture;g.dispose();c.dispose()}
 if(PASS){const grey=new THREE.Color(.5,.5,.5);world.traverse(o=>{if(!o.isMesh)return;const wire=PASS==='wire';if(!wire&&o.material.isMeshStandardMaterial&&!o.userData.airy){const m=o.material;m.customProgramCacheKey=()=>'clay'+(m.defines?.NF_REST?1:0)+(m.lightMap?1:0);const prior=m.onBeforeCompile;m.onBeforeCompile=function(s,r){prior.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','diffuseColor.rgb=vec3(.46);roughnessFactor=.92;metalnessFactor=0.;\n#include <lights_physical_fragment>')};m.needsUpdate=true}
   else if(wire){if(o===sky||o.userData.airy&&!o.receiveShadow){o.userData.gone=true;return}const w=new THREE.MeshBasicMaterial({wireframe:true,color:o.receiveShadow&&o.userData.airy?0x2c3640:0xb9c6d2,transparent:true,opacity:.5});o.material=w}});
  field.material.customProgramCacheKey=()=>'nf-ground-clay';const prior=field.material.onBeforeCompile;field.material.onBeforeCompile=s=>{prior(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','diffuseColor.rgb=vec3(.46);\n#include <lights_physical_fragment>')};field.material.needsUpdate=true}
 const lcol0=fogMat.uniforms.lcol.value.map(v=>v.clone()),sunRad0=fogMat.uniforms.sunRad.value.clone(),sunFull=sun.intensity,flakeSun=flakes.uniforms.sunCol.value.clone()
 const print=pass('varying vec2 vUv;uniform sampler2D src;void main(){gl_FragColor=vec4(pow(clamp(texture2D(src,vUv).rgb,0.,1.),vec3(.8)),1.);}',{src:{value:hdr.texture}})
 /* script.weather(t): any of gust white clear day sun sky flash halo iris amount wall:[front,height,strength] funnel:[x,z,strength,radius] */
 function weather(t){const w={white:1,clear:1,day:1,sun:1,flash:0,halo:1,iris:1,amount:1,...script.weather(t)},U=fogMat.uniforms,lvl=(g,i=0)=>script.level?.(t,g,i)??1
  storm.time.value=t;storm.gust.value=air.gust(t);storm.flash.value=w.flash;storm.clear.value=w.clear;storm.day.value=w.day;storm.sky.value=(w.sky??w.day)*1;storm.jog.value=(t*761.37)%1;storm.spin.value=air.spin(t);storm.amount.value=w.amount;storm.blow.value.set(...air.blow(t));storm.blowWas.value.set(...air.blow(t-Wx.grain.shutter))
  const f=w.funnel??air.funnel?.(t);if(f)storm.vortex.value.set(...f);if(w.wall)storm.wall.value.set(w.wall[0],w.wall[1],w.wall[2]??1,t*5)
  LOOK.haze=base.haze*w.white;LOOK.airGlow=base.airGlow*Math.pow(w.white,-.42)*w.halo;LOOK.exposure=base.exposure*w.iris;sun.intensity=sunFull*w.clear*w.sun;U.sunRad.value.copy(sunRad0).multiplyScalar(w.sun);flakes.uniforms.sunCol.value.copy(flakeSun).multiplyScalar(w.clear*w.sun)
  U.airCol.value.set(...Wx.air).multiplyScalar(w.day);U.glowCol.value.set(...Wx.glow).multiplyScalar(w.day);bolt.intensity=1.5*w.flash*(1-.8*shelter.room(cam.position));dress.uniforms.nfTime.value=t;world.environmentIntensity=w.day*.9
  bulbs.forEach((b,i)=>{const k=Math.max(0,lvl(S.lamps[i].group,i)),c=U.lcol.value[i],o=lcol0[i];b.intensity=b.userData.full*k;c.x=o.x*k;c.y=o.y*k;c.z=o.z*k});for(const [m,c,g] of glows)m.color.copy(c).multiplyScalar(Math.max(0,lvl(g)))
  relight([w.day,...S.groups.map(g=>Math.round(Math.max(0,lvl(g))*24)/24)]);field.uniforms.amb.value=ambient;const L=[0,1,2].map(i=>U.airCol.value.getComponent(i));wreck.update(t);burst.update(t,L.map(v=>v*(1+1.6*w.flash)));fires.forEach(f=>f.update(t,f.group?lvl(f.group):1,L));for(const f of each)f(t,w)}
 let bound=false,shutter=null
 function develop(mat,t,breath=0){finalMat.uniforms.grain.value=0;draw(mat,ldr);edgeMat.uniforms.grain.value=LOOK.grain;draw(edgeMat,null);if(LOOK.grains>0&&PASS!=='clay')flakes.draw(renderer,cam,t,hdr.depthTexture,W,H,{share:LOOK.grains,breath})}
 function render(t,pose){const r=Math.PI/180;cam.position.set(pose.x,pose.y,pose.z);cam.rotation.set(pose.pitch*r,-pose.yaw*r,(pose.roll??0)*r,'YXZ');if(cam.fov!==pose.fov){cam.fov=pose.fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld();weather(t)
  if(PASS==='wire'){world.traverse(o=>{if(o.userData.gone)o.visible=false});renderer.setRenderTarget(hdr);renderer.setClearColor(0x0a0d11,1);renderer.clear();renderer.render(world,cam);draw(print,null);return}
  field.mirror?.();renderer.setRenderTarget(hdr);renderer.clear();renderer.render(world,cam)
  if(!bound){bound=true;const U=fogMat.uniforms,s=sun.shadow,d=s.map?.depthTexture;if(d&&d.compareFunction!=null){U.sunDepth.value=d;U.sunMatrix.value=s.matrix;U.sunHas.value=1}for(const [i,o] of shadowed){const d=o.shadow.map?.depthTexture;if(d&&d.compareFunction!=null){U['sd'+i].value=d;U['sm'+i].value=o.shadow.matrix;U['sh'+i].value=1}}}
  const U=fogMat.uniforms;U.invProj.value.copy(cam.projectionMatrixInverse);U.camWorld.value.copy(cam.matrixWorld);U.camPos.value.copy(cam.position);U.haze.value=LOOK.haze;U.airGlow.value=LOOK.airGlow;draw(fogMat,fogRaw);draw(hazeMat,fog)
  aoMat.uniforms.proj.value.copy(cam.projectionMatrix);aoMat.uniforms.invProj.value.copy(cam.projectionMatrixInverse);aoMat.uniforms.texel.value.set(1/ao.width,1/ao.height);draw(aoMat,ao);aoBlurMat.uniforms.texel.value.set(1/ao.width,1/ao.height);draw(aoBlurMat,aoBlur)
  let src=hdr.texture,sw=W,sh=H;blooms.forEach((b,i)=>{downMat.uniforms.src.value=src;downMat.uniforms.texel.value.set(1/sw,1/sh);downMat.uniforms.prefilter.value=i?0:1;draw(downMat,b);src=b.texture;sw=b.width;sh=b.height});lens.render({scn:hdr,blooms})
  for(let i=blooms.length-1;i>0;i--){upMat.uniforms.src.value=blooms[i].texture;upMat.uniforms.texel.value.set(1/blooms[i].width,1/blooms[i].height);const ac=renderer.autoClear;renderer.autoClear=false;draw(upMat,blooms[i-1]);renderer.autoClear=ac}
  const X=finalMat.uniforms;X.toe.value=LOOK.toe;X.glass.value=LOOK.glass;X.grade.value=LOOK.grade;X.exposure.value=LOOK.exposure*(1+.12*shelter.room(cam.position));X.bloom.value=LOOK.bloom;X.distort.value=LOOK.distort;X.fringe.value=LOOK.fringe;X.frameK.value=LOOK.frame;X.aoK.value=LOOK.ao
  if(!shutter.finish())develop(finalMat,t,script.walk.breath(t))}
 const C={fps:24,fov:60};shutter=makeShutter({options:{breath:script.walk.breath},renderer,cam,W,H,C,rt,pass,draw,finalMat,render,develop})
 const pose=t=>script.walk.pose(t,standOn)
 // A real iris: each exposure looks through its own point of the lens, so what is near falls softly out of focus.
 const iris=(p,i,n,t)=>{const r=.40*H/1080*Math.sqrt((i*7%n+.5)/n),a=i*2.39996,k=Math.PI/180,f=script.walk.focus(t),c=Math.cos(p.pitch*k);return {iris:[r*Math.cos(a),r*Math.sin(a)],focus:[p.x+f*c*Math.sin(p.yaw*k),p.y+f*Math.sin(p.pitch*k),p.z-f*c*Math.cos(p.yaw*k)]}}
 return window.studio={seconds:script.DURATION,renderer,world,cam,groundAt:standOn,look:LOOK,
  film(t,n=8,open=.4){if(PASS==='wire')return render(t,pose(t));return shutter.expose(Array.from({length:n},(_,i)=>{const s=Math.max(0,t+((i+.5)/n-.5)*open/24),p=pose(s);return {t:s,pose:p,jitter:[(i+.5)/n-.5,((i*.618+.31)%1)-.5],...iris(p,i,n,s)}}))},
  // everything the soundtrack needs, from the same clock as the picture
  events(){const rate=60,r=[];for(let i=0;i<=script.DURATION*rate;i++){const t=i/rate,p=pose(t),w=script.weather(t);r.push([p.x,p.y,p.z,p.yaw,air.gust(t),w.wall?Math.max(0,1-Math.max(0,p.x*air.dir[0]+p.z*air.dir[1]-w.wall[0])/180):0,w.flash??0,shelter.room(p)])}return {seconds:script.DURATION,rate,weather:Wx.name,keys:['x','y','z','yaw','gust','event','flash','room'],rows:r,steps:script.walk.footfalls(),events:[...wreck.events(),...(script.sounds??[])],fires:fires.map(f=>f.p)}}}
}
