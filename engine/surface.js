// Nightfall engine: every material goes through here once. It gets baked bounce light from the probes, wear in world
// space, and the weather that has settled on it. Tag a material with material.userData.finish:
//   metal · sheet (galvanised, corrugated) · paint (chipped enamel over steel) · wood · plaster · stone · cloth · plain
// userData.bare=true: leave it alone (glass, lamps, flames).
// Pieces that move carry `rest`/`restN` attributes (see wreck.js): dirt, rust and snow stay where they were on the piece.
import * as T from 'three'
import {F} from './shelter.js'
export const PROBE=`uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;
vec3 probeIrradiance(vec3 p,vec3 n){vec3 g=(p+n*probeStep*.5-probeMin)/probeStep,u=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=u.z*D;
 return n2.x*texture(probeTex,vec3(u.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb+n2.y*texture(probeTex,vec3(u.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb+n2.z*texture(probeTex,vec3(u.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;}
`
const WEAR={
 metal:`corr=smoothstep(.60,.72,wear*.39+patches.r*.42+speck.g*.31+run*.25+.07*splash);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.034,.016),vec3(.23,.105,.048),speck.r),corr*.9);
  diffuseColor.rgb*=clamp(.96+(speck.b-.5)*.31+(patches.g-.5)*.40-.17*splash,.48,1.23);sheen=.31*(patches.g-.5)+.21*(speck.r-.5)+corr*.48;`,
 sheet:`float spangle=texture2D(wearTex,uvw*5.3).g,edge=smoothstep(.40,.95,run+.35*(speck.b-.5));
  corr=smoothstep(.50,.70,patches.b*.46+speck.g*.30+run*.34+.10*(fleck-.5));float bloom_=smoothstep(.40,.62,patches.b*.5+run*.5);
  diffuseColor.rgb*=.80+.42*(spangle-.5)+.34*(patches.g-.5)-.16*edge;
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.66,.50),bloom_*.75);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.075,.030,.015),vec3(.27,.120,.050),speck.r*.7+fleck*.3),corr*.94);sheen=.26*(spangle-.5)+.20*(speck.r-.5)+.46*corr+.12*bloom_;tilt=(speck-.5)*.05;`,
 paint:`float chip=smoothstep(.60,.66,wear*.66+patches.r*.34+speck.g*.38+run*.22+.10*splash+.10*scoring);corr=chip*.9;
  diffuseColor.rgb=mix(diffuseColor.rgb*(.94+.30*(patches.g-.5)+.22*(speck.b-.5)-.18*splash-.14*stain),mix(vec3(.10,.038,.016),vec3(.29,.20,.13),smoothstep(.36,.76,speck.r)),chip);
  sheen=.28*(patches.g-.5)+.21*(speck.r-.5)+.21*scoring+.44*chip;`,
 wood:`vec2 g=nfAxis>.5?uvw.yx:uvw;float fibre=texture2D(wearTex,g*vec2(.36,9.4)+vec2(0.,patches.r*.11)).g,fine_=texture2D(wearTex,g*vec2(.9,41.)).b,crack=smoothstep(.635,.70,texture2D(wearTex,g*vec2(.21,5.1)+.37).b);
  float grey=smoothstep(.30,.62,patches.g+.25*(fibre-.5));
  diffuseColor.rgb*=.98+.50*(patches.g-.5)+.62*(fibre-.5)+.34*(fine_-.5)-.24*splash-.12*stain;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34,.5,.16)))*vec3(1.04,1.,.95),grey*.55);
  diffuseColor.rgb*=1.-.72*crack;sheen=.24*(fibre-.5)+.1*crack;tilt=vec3(fibre-.5,fine_-.5,fibre-fine_)*.16;`,
 plaster:`float fs=texture2D(wearTex,uvw*8.4).r,peel=smoothstep(.60,.64,patches.r*.62+speck.g*.30+.04*run);
  diffuseColor.rgb*=.93+.50*(patches.g-.5)+.34*(speck.b-.5)+.16*(fs-.5)-.09*stain-.30*splash;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.54,.46),peel*.8);sheen=.19*(speck.b-.5);tilt=(speck-.5)*.07;`,
 stone:`float agg=smoothstep(.52,.74,.61*fleck+.26*speck.g+.13*grit.g);diffuseColor.rgb*=.90+.36*(speck.g-.5)+.40*(patches.g-.5)-.19*splash-.16*stain;
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5,.4*agg);sheen=.22*(speck.g-.5);tilt=(vec3(grit.rb,fleck)-.5)*.16;`,
 cloth:`float weave=texture2D(wearTex,uvw*vec2(47.,43.)).b;diffuseColor.rgb*=.94+.30*(patches.g-.5)+.26*(weave-.5)-.2*splash;sheen=.1;tilt=(vec3(weave,speck.rg)-.5)*.10;`,
 plain:`diffuseColor.rgb*=.96+.22*(speck.b-.5)+.18*(patches.g-.5)-.10*splash;sheen=.19*(patches.b-.5);`}
export function surface({grime,probes,shelter,weather,air}){
 const Z=weather.settle,[dx,dz]=air.dir,done=new WeakSet()
 const px=new Uint8Array(512*512*4);let seed=1971;for(let i=0;i<px.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;px[i]=seed>>>24}
 const grain=new T.DataTexture(px,512,512);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;grain.minFilter=T.LinearMipMapLinearFilter;grain.magFilter=T.LinearFilter;grain.anisotropy=8;grain.needsUpdate=true
 const LAY=Z.kind==='wet'?`{ // rain: darker, glossier, running down the walls
   float open=wOpenSky(nfP+gN*.05)*(1.-nfRoom(nfP)),r=texture2D(wearTex,uvw*vec2(2.2,.10)+vec2(0.,nfTime*.10*(1.-abs(gN.y)))).b;
   float w=nfHold*max(open*smoothstep(-.2,.5,gN.y+.55),.55*open*smoothstep(.50,.62,r))+.25*exp(-max(nfP.y,0.)*3.)*open;w=clamp(w,0.,1.);
   diffuseColor.rgb*=1.-.42*w;roughnessFactor=mix(roughnessFactor,.10+.12*fleck,w*.86);}`:`{
   vec3 gn=normalize(gN);float open=wOpenSky(nfP+gn*.05),inside=nfRoom(nfP);
   float a=wn3(nfP*3.1),b=wn3(nfP*vec3(17.,19.,17.)),c=wn3(nfP*57.),px=max(length(fwidth(nfP)),.0005);c=mix(c,.5,smoothstep(.003,.012,px));
   float grit2=px<.0028?mix(wn3(nfP*vec3(170.,230.,170.)),.5,smoothstep(.0009,.0028,px)):.5,rough=.5*a+.32*b+.18*c,reach=mix(mix(.16,1.,open),.02,inside);
   float cap=smoothstep(.40,.74,gn.y+.34*(rough-.5)-.72*(1.-reach));
   float windward=max(0.,-dot(gn,vec3(${F(dx*.9)},0.,${F(dz*.9)})));
   float field=.52*wn3(nfP*vec3(1.5,1.1,1.5)+3.)+.26*a+.22*b,cov=(field-.50)*2.3+.46*windward+.34*exp(-max(nfP.y,0.)*2.3)+.10*smoothstep(1.,3.6,nfP.y)-.06;
   float speck2=.5+1.25*(.16*b+.42*c+.42*grit2-.5),rime=smoothstep(speck2-.22,speck2+.46,cov*mix(.62,1.,open))*(1.-inside);
   float hoar=${F(Z.hoar)}*(.05+.30*b*b+.16*smoothstep(.45,.8,field))*mix(1.,.04,inside),soft=${F(Z.amount)}*nfHold;
   float lay=max(cap,rime*.82*${F(Z.film)})*soft,frost=clamp(hoar*(1.-lay)*soft,0.,.6);
   vec3 col=vec3(${Z.color.map(F)})*(.86+.18*b+.10*(c-.5));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.49,.55),frost*.55);diffuseColor.rgb=mix(diffuseColor.rgb,col,lay);
   roughnessFactor=mix(mix(roughnessFactor,.66,frost),${F(Z.rough)}-.16*c,lay);metalnessFactor*=1.-max(lay,frost*.7);
   float ht=(rough+.35*b)*max(cap,rime*.22)*${F(Z.relief)}*nfHold;vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition),r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1)*faceDirection;
   vec3 gr=sign(det)*(dFdx(ht)*r1+dFdy(ht)*r2);if(abs(det)>1e-8)normal=normalize(mix(normal,normalize(abs(det)*normal-gr),smoothstep(.0,.3,lay)*(1.-smoothstep(.01,.05,px))));}`
 const shared={wearTex:{value:grime},grainMap:{value:grain},probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step},nfTime:{value:0}}
 function dress(m){
  if(!m?.isMeshStandardMaterial||done.has(m)||m.userData.bare)return;done.add(m)
  const finish=WEAR[m.userData.finish]?m.userData.finish:'plain',prior=m.onBeforeCompile,moving=!!m.defines?.NF_REST,own=m.userData.live??={hold:{value:1}},lit=!m.lightMap
  if(m.userData.along==='v')m.defines={...m.defines,NF_ALONG:1}
  m.customProgramCacheKey=()=>['nf',finish,moving,lit,!!m.defines?.NF_ALONG,Z.kind,m.userData.clean?1:0].join('|')
  m.onBeforeCompile=function(s,r){prior.call(this,s,r);Object.assign(s.uniforms,shared,{nfHold:own.hold})
   s.vertexShader=`varying vec3 nfP,nfN,nfW;
   #ifdef NF_REST
    attribute vec3 rest,restN;
   #endif
   `+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   {vec4 w=vec4(transformed,1.);vec3 n_=objectNormal;
   #ifdef USE_INSTANCING
    w=instanceMatrix*w;n_=mat3(instanceMatrix)*n_;
   #endif
   nfW=(modelMatrix*w).xyz;
   #ifdef NF_REST
    nfP=rest;nfN=restN;
   #else
    nfP=nfW;nfN=normalize(mat3(modelMatrix)*n_);
   #endif
   }`)
   s.fragmentShader=PROBE+`uniform sampler2D wearTex,grainMap;uniform float nfHold,nfTime;varying vec3 nfP,nfN,nfW;float corr=0.,sheen=0.,fleck=.5;vec3 tilt=vec3(0.),gN;vec2 uvw;\n`+shelter.GLSL+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    gN=normalize(nfN);if(!gl_FrontFacing)gN=-gN;
    {vec3 ax=abs(gN);uvw=ax.y>.65?nfP.xz:(ax.x>.71?nfP.zy:nfP.xy);
    #ifdef NF_ALONG
     float nfAxis=1.;
    #else
     float nfAxis=0.;
    #endif
    vec3 patches=texture2D(wearTex,uvw*.33).rgb,speck=texture2D(wearTex,uvw*2.67).rgb,grit=texture2D(grainMap,uvw*.57).rgb;float run=texture2D(wearTex,uvw*vec2(1.36,.087)).b;
    float scoring=smoothstep(.77,.88,texture2D(grainMap,uvw*vec2(.032,.79)).r);fleck=texture2D(wearTex,uvw*14.).b;
    float wear=(grit.g-.5)*.16+(fleck-.5)*.34,slope=1.-ax.y,splash=1.-smoothstep(.19,.87,nfP.y+.52*(patches.b-.5)+.14*(speck.b-.5)),stain=smoothstep(.48,.68,run+.24*(speck.g-.5))*slope;
    diffuseColor.rgb*=1.+(grit.r-.5)*.12+(fleck-.5)*.16;
    ${m.userData.clean?'':WEAR[finish]}}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(fleck-.5)*.14+sheen,.10,1.);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.-.95*corr;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*tilt);')
    .replace('#include <lights_physical_fragment>',LAY+'\n#include <lights_physical_fragment>')
    .replace('#include <lights_fragment_maps>',lit?`#include <lights_fragment_maps>
    #if defined(RE_IndirectDiffuse)
     irradiance+=probeIrradiance(nfW,normalize((vec4(geometryNormal,0.)*viewMatrix).xyz));
    #endif
    #if defined(RE_IndirectSpecular)
     radiance*=clamp(1.6*(1.-nfRoom(nfW)*.85)*mix(.45,1.,wOpenSky(nfW)),0.,1.);
    #endif`:'#include <lights_fragment_maps>')}
  m.needsUpdate=true}
 return {dress,all(world){world.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])dress(m)})},uniforms:shared}
}
