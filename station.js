import {storm} from './winter.js'
import {verge} from './verge.js'
import {westFence,airWater,westReturn} from './west-shoulder.js'
import {outfall} from './service.js'
import {weather} from './weather.js'
import {landscape} from './forest.js'
import {fit} from './fitout.js'
import {stockDeck} from './market-layout.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function build(world,rnd,grime){
const V=(...a)=>new T.Vector3(...a),col=(r,g,b)=>new T.Color(r,g,b)
const lit=(r,g,b)=>new T.MeshBasicMaterial({color:col(r,g,b)})
const metal=(color,roughness=.48,metalness=.22)=>{
 const finish=color===0x76553b?'timber':color===0xb6a780?'paper':color===0x171919||color===0x301e0e||color===0x080a09?'rubber':''
 if(finish){metalness=0;roughness=finish==='timber'?.66:finish==='paper'?.86:.78}
 const m=new T.MeshStandardMaterial({color,roughness,metalness,bumpMap:grime,bumpScale:finish?.00065:.00155})
 m.userData.finish=finish
 return m
}
const iron=metal(0x42352c),silver=metal(0xa39e8a,.24,.46),black=metal(0x171c1c),red=metal(0x982c1b),cream=metal(0xeee1bb),wood=metal(0x76553b),hot=lit(7,.36,.07),lamp=lit(5,2.8,1.2),amber=lit(4,1.7,.19)
let meshes=[]
function mesh(g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);meshes.push(o);return o}
function box(x,y,z,w,h,d,m=iron,r=0){return mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(x,y,z,r,h,m){return mesh(new T.CylinderGeometry(r,r,h,16),m,x,y,z)}
function tube(points,r,m){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),32,r,7),m,0,0,0)}
function light(x,y,z,color,i,d){const l=new T.PointLight(color,i,d);world.add(l);l.position.set(x,y,z);return l}
// Downlights: fixtures with shades only throw light into a cone. Shadow maps render once (static scene).
function spot(x,y,z,color,i,angle,pen,shadow,tx=x,tz=z){
 const l=new T.SpotLight(color,i,0,angle,pen,2);l.position.set(x,y,z);l.target.position.set(tx,0,tz);world.add(l,l.target)
 if(shadow){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0004;l.shadow.normalBias=.02;l.shadow.radius=3;l.shadow.camera.near=.06;l.shadow.camera.far=12}
 return l
}
function art(x,y,z,w,h,paint,color,width=1024){
 let c=document.createElement('canvas');c.width=width;c.height=Math.round(width*h/w)
 let a=c.getContext('2d');a.scale(width/w,width/w);paint(a,w,h)
 let map=new T.CanvasTexture(c);map.anisotropy=16;map.colorSpace=T.SRGBColorSpace
 // Emitters (neon, back-lit faces) stay unlit; paper, paint and glass decals take the scene's light.
 const glow=!color||Math.max(color.r,color.g,color.b)>=.8
 let m
 if(glow)m=new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,side:T.DoubleSide})
 else{
  // printed paper reads at a real albedo: brightness was an emission level, rescale it
  const k=Math.max(color.r,color.g,color.b),f=k<.1?1:Math.min(1,Math.max(.6,k/.42))/k
  m=new T.MeshStandardMaterial({map,color:color.clone().multiplyScalar(f),roughness:.84,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide});m.userData.decal=true}
 // Damp poster stock lifts at its loose lower corner. Do not age luminous lettering.
 const pinned=!glow&&x>2.4&&x<3.5&&z>=-3.82&&z<=-3.798&&h>.14
 const geo=new T.PlaneGeometry(w,h,pinned?9:1,pinned?10:1)
 if(pinned){
  const pos=geo.attributes.position,uv=geo.attributes.uv,flip=Math.sin(x*57.)<0
  for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=uv.getY(i),bend=Math.max(0,(flip?u:1-u)-v-.56)/.44
   pos.setZ(i,.0023*(1-v)*Math.sin(u*11+y*8)+.022*bend*bend)
   pos.setY(i,pos.getY(i)+.011*bend*bend)
  }
  geo.computeVertexNormals()
 }
 return mesh(geo,m,x,y,z)
}
function label(x,y,z,w,h,str,c,face='Helvetica Neue'){
 return art(x,y,z,w,h,(a,w,h)=>{a.font='bold '+h*.8+'px "'+face+'"';a.fillStyle='white';a.textAlign='center';a.fillText(str,w/2,h*.78,w*.96)},c,512)
}
// No flat ambient: sky and bounce come from the lightmap (architecture) and baked probes (props).
// Pressed late-1950s canopy. Four dissimilar materials share one uninterrupted silhouette:
// folded oxide enamel, galvanised underskin, rubbed bright lips, and shadowed structural steel.
const folded=(c,r,m,finish)=>{const mat=metal(c,r,m);mat.userData.finish=finish;mat.bumpScale=.00072;return mat}
const fasciaOxide=folded(0x453b32,.49,.20,'soffitPaint')
const fasciaPetrol=folded(0x3d4a47,.43,.26,'soffitPaint')
const fasciaCold=folded(0x605b4b,.44,.29,'soffitPaint')
const fasciaVerge=folded(0x4e372c,.52,.20,'soffitPaint')
const capLip=folded(0x77776b,.39,.63,'trimMetal');capLip.userData.fasciaProbe=true
const enamelCab=folded(0x3d5048,.47,.16,'facadeEnamel')
const oxCab=folded(0x31433f,.52,.13,'facadeEnamel')
const fasciaTrace=folded(0x645943,.45,.29,'trimMetal')
const underIron=folded(0x282a28,.65,.25,'soffitPaint')
const roofSteel=folded(0x71685b,.62,.22,'soffitPaint')
const tyreGrime=folded(0x584736,.79,0,'soffitPaint')
const diffusedCap=lit(1.68,1.30,.79),sourceTube=lit(4.2,2.91,1.65),deadTube=folded(0x777b70,.72,0,'soffitPaint')
function skin(xs,section,m,curve=(x,y,z)=>[x,y,z]){
 const pos=[],uv=[],idx=[]
 for(let j=0;j<section.length;j++)for(let i=0;i<xs.length;i++){
  let [y,z]=section[j],x=xs[i];pos.push(...curve(x,y,z));uv.push(i/(xs.length-1),j/(section.length-1))
  if(i&&j){const d=pos.length/3-1,b=d-xs.length;idx.push(b-1,b,d,b-1,d,d-1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return mesh(g,m,0,0,0)
}
const stations=[-7.24,-6.61,-5.20,-3.84,-2.49,-1.15,.21,1.60,3.00,4.37,5.82,6.93,7.24]
const endCap=(x,y,z)=>{
 const wing=Math.max(0,Math.abs(x)-6.87)
 return [x,y-.017*wing, z-.83*wing*wing]
}
const wingskin=[[3.638,3.497],[3.638,3.547],[3.646,3.561],[3.662,3.566],[3.675,3.551],
 [3.686,3.548],[3.730,3.553],[3.782,3.569],[3.833,3.583],[3.853,3.577],
 [3.882,3.576],[3.924,3.584],[3.982,3.591],[4.034,3.578],[4.063,3.557],[4.074,3.523],[4.074,3.473]]
for(let i=0;i<stations.length-1;i++){
 const l=stations[i]+.005+(i===10?.042:0),r=stations[i+1]-.005-(i===10?.035:0),c=(l+r)/2
 let xs=[l,l+(r-l)*.247,c,l+(r-l)*.755,r]
 const last=i>=10,damaged=i===9||i===10
 const mat=[fasciaCold,fasciaPetrol,fasciaOxide,fasciaPetrol,fasciaVerge,fasciaPetrol,fasciaPetrol,fasciaOxide,fasciaPetrol,fasciaVerge,fasciaCold,fasciaOxide][i]
 const fold=(x,y,z)=>{
  let sag=damaged?.03*Math.sin(2.4*x)*Math.max(0,(3.90-y)*4):.005*Math.sin(2.33*x)*Math.sin((y-3.639)*7)
  return endCap(x,y+sag-(i===10?.050*Math.max(0,(3.89-y)*4):0),z+(i===10?.029*Math.max(0,(3.91-y)*5):0))
 }
 skin(xs,wingskin,mat,fold)
 for(const [y,z,depth] of [[3.661,3.575,.022],[3.830,3.589,.016],[4.050,3.590,.013]]){
  if(last&&y<3.78)continue
  // Extruded hem is round to light but thin in shadow; don't paint a glow line.
  skin(xs,[[y-depth*.49,z-.012],[y-depth*.49,z-.002],[y-depth*.28,z+.004],[y,z+.006],[y+depth*.33,z+.004],[y+depth*.49,z-.002],[y+depth*.49,z-.014]],capLip,fold)
 }
 const [bx,by,bz]=fold(l+.028,3.819,3.598)
 const plate=box(bx,by,bz,.032,i===10?.20:.377,.025,damaged?underIron:fasciaOxide,.004)
 if(damaged)plate.rotation.z=-.055
 for(const [y,z] of [[3.716,3.561],[3.962,3.593]]){
  const P=fold(l+.026,y,z)
  const pin=cyl(P[0],P[1],P[2]+.006,.0086,.007,capLip);pin.rotation.x=Math.PI*.5
 }
}
// The rounded front returns onto dark pressed side cheeks; hide the bare flat
// lightmap proxy so the moon grazes two lips, not a meter-wide white stripe.
const weatherCheek=folded(0x3c483f,.61,.07,'facadeEnamel')
const cheekPatina=folded(0x453a30,.63,.11,'soffitPaint')
const darkLip=folded(0x50584d,.48,.40,'trimMetal')
const cheekSection=[[3.631,7.218],[3.633,7.263],[3.648,7.281],[3.675,7.279],
 [3.706,7.263],[3.753,7.266],[3.786,7.276],[3.801,7.280],[3.848,7.276],
 [3.899,7.265],[4.030,7.269],[4.063,7.258],[4.083,7.219]]
for(const side of [-1,1]){
 const sections=[-3.489,-2.185,-.961,.522,1.975,3.493]
 for(let j=0;j<sections.length-1;j++){
  const l=sections[j]+.004,r=sections[j+1]-.005
  const xs=[l,(l+r)*.5,r]
  if(side===1)xs.reverse()
  const bend=(z,y,u)=>[side*(u-.34*Math.max(0,z-3.245)**2),y+.006*Math.sin(z*3.4)*(side+j%2),z]
  skin(xs,cheekSection,j===4&&side>0?cheekPatina:weatherCheek,bend)
  for(const [y,w] of [[3.677,.014],[3.801,.010]]){
   if(side>0&&j===4&&y<3.69)continue
   skin(xs,[[y-w/2,7.274],[y-w*.23,7.285],[y+w*.1,7.287],[y+w*.5,7.279]],darkLip,bend)
  }
  for(const height of [3.715,3.979]){
   const [x,y,z]=bend(l+.039,height,7.276)
   cyl(x,y,z,.0082,.011,underIron).rotation.z=Math.PI*.5
  }
 }
}
for(let i=0;i<33;i++){
 const x=-7.12+i*.445
 // preserve original random sequence; old unsupported chunks replaced by broken panel edges.
 if(rnd()<.23){rnd();rnd()}
 if(i%3!==0)continue
 box(x,3.584,-.011,.063,.114,6.83,underIron,.004)
 box(x,3.526,-.011,.087,.020,6.83,roofSteel,.004)
}
for(const z of [-2.47,-.298,2.685]){
 box(0,3.532,z,14.07,.064,.083,underIron,.004)
 box(0,3.503,z,14.07,.015,.109,roofSteel,.003)
}
const missing=[0,1,5,19,20,21],bayz=[-3.42,-2.52,-.362,2.632,3.475]
for(let i=0;i<24;i++){
 const x=-6.9+i*.60
 for(let j=0;j<4;j++){
  if(missing.includes(i)&&!(i===5&&j===0))continue
  if(i===22&&j===3)continue
  const l=x-.287,r=x+.289,a=bayz[j]+.017,b=bayz[j+1]-.022
  const sag=(i===18||i===23)&&j===3?.042:.006
  const y=3.651-.012*Math.sin(1.4*i+.583*j)
  skin([l,l+.027,l+.059,x,r-.054,r-.023,r],[[y+.026,a],[y,a+.013],[y-.007,a+.028],[y-.008,(a+b)/2],[y-.003,b-.03],[y+.012,b-.011],[y+.028,b]],i%6===2||j===3?roofSteel:fasciaCold,(u,v,z)=>{
   const d=Math.sin((u-l)/(r-l)*Math.PI);return[u,v-sag*d*Math.max(0,Math.sin((z-a)/(b-a)*Math.PI)),z]
  })
  // Narrow snap ribs read under the oblique light; no repeated chequer-shadows.
  box(l+.019,y-.009,(a+b)*.5,.024,.022,b-a,roofSteel,.002)
  if(i%3===0)for(const z of [a+.070,b-.065])cyl(l+.020,y-.024,z,.008,.009,underIron)
 }
}
for(const [x,z,len,twist] of [[-3.83,3.29,.51,.36],[4.56,3.27,.63,.64],[5.94,3.12,.43,.72],[6.79,2.49,.73,.19]]){
 const panel=skin([x-.248,x-.215,x+.075,x+.191],[[3.689,z-len],[3.688,z-len+.031],[3.679,z-.12],[3.619,z],[3.593,z+.031]],roofSteel,(u,v,w)=>[u,v-twist*(u-x+.21)*Math.max(0,w-z+.23),w])
 panel.material=roofSteel
 box(x-.194,3.636,z-.32,.046,.115,.055,underIron,.006)
}
for(let x of [-6,-2.8,0,3.3,6]){
 const powered=x!==0&&x!==6
 box(x,3.534,1,1.795,.133,.420,underIron,.034)
 box(x,3.473,1,1.755,.056,.391,roofSteel,.028)
 box(x,3.450,1,1.626,.026,.315,underIron,.020)
 for(const side of [-1,1]){
  box(x+side*.803,3.427,1,.047,.044,.296,roofSteel,.012)
  for(const z of [.851,1.149])cyl(x+side*.805,3.402,z,.013,.013,underIron)
 }
 for(const [i,z] of [.907,1.093].entries()){
  const o=cyl(x,3.416,z,.018,1.512,powered?sourceTube:deadTube)
  o.rotation.z=Math.PI*.5
  if(powered)box(x,3.429,z,1.523,.023,.059,diffusedCap,.008)
  else for(const side of [-1,1])box(x+side*.668,3.406,z,.029,.021,.078,fasciaOxide,.004)
 }
 for(const dz of [-.183,.183])box(x,3.426,1+dz,1.66,.026,.022,roofSteel,.004)
 if(powered)spot(x,3.385,1,0xf6efe2,12,1.16,.9,true,x,1.25)
}
for(let i=0;i<9;i++){
 rnd();rnd() // preserve the legacy cable x-position and sag draws, without altering the exterior seed.
}
for(const [x0,x1,z,h] of [[-6.55,-4.39,3.38,.17],[-3.75,-.92,3.367,.35],[1.13,3.48,3.379,.23],[5.06,6.68,3.349,.28]]){
 const span=x1-x0
 tube([[x0,3.598,z],[x0+span*.22,3.551-h*.58,z-.035],[x0+span*.52,3.596-h,z-.032],[x0+span*.81,3.572-h*.57,z-.009],[x1,3.585,z]],.010,underIron)
 for(const x of [x0,x1])box(x,3.584,z,.046,.058,.053,roofSteel,.006)
}
tube([[2.32,3.228,-.118],[2.32,3.462,-.103],[2.30,3.494,-.054],[2.30,3.502,.96],[3.23,3.502,.96]],.013,roofSteel)
for(const z of [.027,.403,.821])box(2.30,3.510,z,.052,.038,.032,underIron,.005)
for(let y of [4.18,4.55,4.92])box(-1,y,3.39,7.7,.041,.05,iron)
for(let x=-4.7;x<3;x+=.83)box(x,4.5,3.4,.042,1.2,.05,iron)
for(let x of [-3.7,-1.1,1.4])light(x,4.38,3.93,0xff300c,22,5)
// The old hand-lettered vector paths become one physical glass-tube assembly.
const signPaths=['M30 105 C55 24 147 3 125 58 L69 166 Q148 -64 163 61 L173 144 Q214 23 256 20 C213 47 203 101 175 155','M253 94 Q194 183 272 122 M264 71l4 -5','M325 107 C328 52 236 145 278 145 Q293 145 330 94 C290 194 272 209 259 187 Q251 175 332 137 L371 106','M348 144 Q431 -29 419 45 Q416 69 353 132 C443 42 366 169 424 130','M487 46 C410 164 437 159 483 121 M420 84 L513 74','M463 171 C535 -3 581 4 553 49 Q535 74 496 98 Q548 87 492 149 M487 107 L551 94','M603 104 C592 62 515 151 559 141 Q575 136 604 93 Q572 170 636 113','M625 121 C742 -23 682 13 646 74 Q589 184 675 116 C795 -23 732 22 693 82 Q635 195 775 102','M375 171 Q627 143 806 155']
 const neonMat=lit(8.5,.17,.10)
const buse=folded(0x544639,.63,.32,'trimMetal')
const neonP=(u,v,z=3.688)=>V(-5.25+u*.01,5.66-v*.01,z)
const radius=.0245
function neonLine(path){
 const tokens=path.match(/[MLCQl]|[-+]?\d*\.?\d+/g)
 let segments,prev,pu=0,pv=0
 const newPin=(v,r)=>{
  const n=mesh(new T.SphereGeometry(r,8,5),neonMat,v.x,v.y,v.z);return n
 }
 const commit=()=>{
  if(!segments?.curves.length)return
  const len=segments.getLength()
  const line=new T.TubeGeometry(segments,Math.max(8,Math.ceil(len/.026)),radius,12,false)
  mesh(line,neonMat,0,0,0)
  newPin(segments.getPoint(0),radius);newPin(segments.getPoint(1),radius)
 }
 let i=0
 const point=()=>{const u=+tokens[i++],v=+tokens[i++];return [u,v]}
 while(i<tokens.length){
  const cmd=tokens[i++]
  if(cmd==='M'){
   commit();segments=new T.CurvePath();[pu,pv]=point();prev=neonP(pu,pv);continue
  }
  if(cmd==='C'){
   const a=neonP(...point()),b=neonP(...point());[pu,pv]=point()
   const v=neonP(pu,pv);segments.add(new T.CubicBezierCurve3(prev,a,b,v));prev=v;continue
  }
  if(cmd==='Q'){
   const a=neonP(...point());[pu,pv]=point()
   const v=neonP(pu,pv);segments.add(new T.QuadraticBezierCurve3(prev,a,v));prev=v;continue
  }
  let [u,v]=point();if(cmd==='l'){u+=pu;v+=pv}
  const next=neonP(u,v);segments.add(new T.LineCurve3(prev,next));prev=next;pu=u;pv=v
 }
 commit()
}
for(const path of signPaths)neonLine(path)
for(const [u,v,anchor] of [[30,105,4.55],[69,166,4.18],[173,144,4.18],[175,155,4.18],[253,94,4.55],[278,145,4.18],[348,144,4.18],[375,171,4.18],[424,130,4.55],[487,46,4.92],[496,98,4.55],[559,141,4.18],[646,74,4.92],[693,82,4.55],[775,102,4.55],[806,155,4.18]]){
 const p=neonP(u,v,3.667)
 const straight=new T.LineCurve3(V(p.x,anchor,3.435),p)
 mesh(new T.TubeGeometry(straight,2,.009,6),buse,0,0,0)
 const ring=cyl(p.x,p.y,p.z-.019,.026,.029,buse);ring.rotation.x=Math.PI*.5
}
// Runoff has buckled the last fascia lap. Hem, overlapping patch, and rusted fasteners
// are real geometry so the neon catches their edges at street level.
const zinc=metal(0x666152,.54,.34),patchRed=metal(0x6b2d22,.59,.11)
const edgeOxide=metal(0x583825,.81,0);edgeOxide.userData.finish='paper'
for(const [x,y,z,bend] of [[5.74,3.817,3.627,.048],[6.59,3.770,3.602,.103]]){
 skin([x-.28,x-.244,x+.128,x+.272],[[y-.17,z+.044],[y-.143,z+.025],[y-.101,z+.014],[y+.107,z+.008],[y+.16,z-.015]],zinc,(u,v,w)=>[u,v-(u-x+.12)*bend,w+(y-v)*bend*1.56])
 for(const dx of [-.231,.167])for(const dy of [-.099,.089]){
  const screw=cyl(x+dx,y+dy-(dx+.12)*bend,z+.018,.010,.011,iron)
  screw.rotation.x=Math.PI*.5
 }
}
box(5.61,3.674,3.629,.561,.042,.056,patchRed,.002).rotation.z=-.071
for(let x of [5.772,6.985])tube([[x,3.61,3.48],[x+.05,3.56,3.42],[x+.03,3.47,3.20],[x+.068,3.38,3.03]],.009,iron)
// Dielectric is built once in polish.js; keep the original seeded sequence for the outside set.
for(let k=0;k<9;k++){
 const x=-7.6+k*1.4
 const count=380*5+3100*4+80*3+([1,3,7].includes(k)?15:0)
 for(let j=0;j<count;j++)rnd()
 if(k===0||k===5){
  const y=k===0?1.5:.93, span=k===0?1.8:1.29, a=k===0?-.57:.13
  box(x,y,-3.84,span,.141,.064,wood,.005).rotation.z=a
  // Bolts bite the actual window mullions (not the pane behind the brace).
  for(const u of [-1,1]){
   const dx=.462*span*u, sx=x+Math.cos(a)*dx,sy=y+Math.sin(a)*dx
   box(sx,sy,-3.805,.049,.118,.016,fasciaTrace,.008).rotation.z=a
   for(const h of [-.033,.033]){
    const xx=sx-Math.sin(a)*h,yy=sy+Math.cos(a)*h
    const bolt=cyl(xx,yy,-3.793,.0124,.010,underIron)
    bolt.rotation.x=Math.PI*.5
    bolt.geometry.dispose();bolt.geometry=new T.CylinderGeometry(.011,.0124,.010,6)
    box(xx,yy,-3.786,.013,.0024,.002,edgeOxide,.0007).rotation.z=.51*a*u
   }
  }
 }
}
airWater({box,cyl,metal,art,col,tube})
for(let [i,x] of [-3.45,.4].entries()){
 const z=-3.33
 // Replacement louvres sit in a true inset. Keep the existing exterior envelope.
 box(x,.57,z,.83,.8,.73,i===1?fasciaOxide:iron,.034)
 box(x,.592,-2.959,.739,.676,.021,underIron,.012)
 for(let j=0;j<7;j++){
  const y=.305+j*.086
  box(x,y,-2.930,.721,.039,.059,underIron,.006).rotation.x=-.12
  box(x,y+.020,-2.918,.725,.019,.045,i===0?fasciaTrace:weatherCheek,.004).rotation.x=.21
  for(const side of [-1,1]){
    const bolt=cyl(x+side*.342,y+.020,-2.892,.006,.007,edgeOxide);bolt.rotation.x=Math.PI*.5
  }
 }
 for(const d of [-.394,.394]){
  box(x+d,.585,-2.931,.032,.709,.051,fasciaTrace,.013)
  for(const y of [.236,.897])cyl(x+d,y,-2.900,.013,.013,underIron).rotation.x=Math.PI*.5
 }
 box(x,.948,-3.315,.534,.015,.048,roofSteel,.005)
 for(const d of [-.307,.307])box(x+d,.151,-3.34,.078,.059,.59,underIron,.012)
}
for(let x of [-5.6,6.13]){
 cyl(x,.48,-1,.33,.96,red)
 cyl(x,.966,-1,.305,.021,iron)
 cyl(x-.18,.991,-.91,.045,.04,black)
 cyl(x,.462,-1,.332,.22,cream)
 for(let j=0;j<4;j++)cyl(x,.38+j*.052,-1,.334,.009,iron)
 for(let i=0;i<3;i++)box(x-.15+i*.12,.5,-.675,.053,.08,.007,iron)
 for(let y of [.04,.33,.61,.94])cyl(x,y,-1,.346,.035,iron)
}
for(let i=0;i<16;i++){
 let x=rnd()*10-6
 box(x,.047,-2.61+rnd(),.14+rnd()*.89,.07,.16,wood).rotation.y=rnd()*3
}
westFence({box,cyl,metal,art,col,tube,mesh})
westReturn({box,cyl,metal,art,col,tube,mesh})

// Repair collar on the lower jamb and a ribbed, damp threshold. Floor level is unchanged.
const threshold=metal(0x625e48,.50,.34),dryRubber=metal(0x211e18,.94,0)
dryRubber.userData.finish='rubber'
box(3.72,.180,-3.909,1.019,.032,.226,threshold,.007)
for(let i=0;i<8;i++)box(3.72,.198,-4.008+i*.025,1.014,.004,.006,i<3?dryRubber:threshold)
for(let x of [3.284,4.154])cyl(x,.200,-3.926,.007,.004,silver)
box(4.399,.452,-3.864,.111,.425,.023,zinc,.005)
for(let y of [.268,.451,.637])cyl(4.397,y,-3.847,.011,.01,iron).rotation.x=Math.PI/2
// Pump anchor plates and narrow mortar repairs; below the dispenser, not stamped all over the lot.
for(const x of [-3.35,2.35]){
 for(let i of [-1,1])for(let j of [-1,1]){
  const u=x+i*.427,v=j*.285
  cyl(u,.161,v,.028,.004,edgeOxide)
  const stub=cyl(u,.178,v,.014,.027,iron)
  stub.geometry=new T.CylinderGeometry(.014,.014,.027,6)
 }
 for(let i=0;i<4;i++)box(x+.738+i*.022,.164,-.285+i*.047,.055-i*.009,.006,.075+i*.021,edgeOxide).rotation.y=.34*i
}
// Recessed drainage channels, slotted covers and paired anchors at the apron edge
const slot=metal(0x080a09,.94,0)
for(const [x,z,count] of [[2.6,2.03,3],[-3.15,2.03,3],[7.92,11.8,2]]){
 for(let j=0;j<count;j++){
  const u=x+j-(count-1)*.5
  box(u,.003,z,.996,.006,.326,slot)
  for(let sign of [-1,1]){
   box(u,.009,z+sign*.159,.995,.014,.024,iron)
   box(u,.016,z+sign*.149,.993,.005,.007,silver)
   box(u+sign*.47,.008,z,.052,.012,.29,iron)
   for(let d of [-.107,.107])cyl(u+sign*.47,.016,z+d,.014,.007,silver)
  }
  for(let n=-11;n<=11;n++)box(u+n*.039,.01,z,.019,.016,.289,iron)
  box(u,.009,z,.909,.008,.021,silver)
 }
}
const startSign=meshes.length
// Roadside pylon
for(let x of [8.55,9.45])cyl(x,2.23,-2,.088,4.46,iron)
box(9,4.43,-2,2.61,1.46,.27,red,.14)
box(9,4.43,-1.84,2.49,1.33,.075,black,.09)
const gas=art(9,4.46,-1.78,2.25,1.02,(a,w,h)=>{
 a.strokeStyle='white';a.lineWidth=.036;a.lineJoin='round';a.textAlign='center'
 a.font='bold .91px Arial';a.strokeText('GAS',w/2,.835,w-.12)
},col(4,1.72,.35),1536)
for(let i=0;i<11;i++){
 for(let y of [3.81,5.05])box(8+i*.2,y,-1.789,.023,.022,.022,silver)
}
for(let y of [3.89,4.97])box(9,y,-1.78,2.13,.025,.02,amber)
box(9,2.98,-1.79,2.21,1.11,.11,cream)
for(let i=0;i<3;i++)label(9,3.32-i*.33,-1.717,2,.29,['REG    1.79⁹','PLUS   1.89⁹','DIESEL 1.59⁹'][i],col(.013,.012,.009),'Menlo')
let glow=light(9,4.11,-1.48,0xffac46,7,6)
for(let y of [2.435,2.805,3.145,3.51])box(9,y,-1.705,2.23,.021,.017,iron)
for(let x of [7.885,10.115,9.01])box(x,2.98,-1.706,.033,1.14,.031,silver)
for(let i=0;i<5;i++)box(9,4.21+i*.14,-2.19,2.27,.029,.16,silver)
for(let x of [8.55,9.45]){
 for(let y of [.79,.95,1.11,1.53,2.17,3.71])cyl(x,y,-2,.113,.049,silver)
 cyl(x,.87,-2,.21,.34,iron)
}
tube([[8.55,3.83,-2.02],[8.27,3.69,-1.98],[8.14,3.31,-2.13],[8.33,2.13,-2],[8.55,1.61,-2]],.019,black)
for(const o of meshes.slice(startSign)){
 let axis=V(0,1,0),center=V(9,0,-2)
 o.position.sub(center).applyAxisAngle(axis,-.47).add(center);o.rotateY(-.47);o.position.x+=.48;o.position.y-=.69
}
glow.position.x+=.16;glow.position.y-=.69
// Shop interior: painted timber carries the glazing, not a flat object placed over a wall.
// Matte deep marine panels, exposed grain at handling level and burnished steel in real recesses.
const paintTimber=(color,roughness=.50)=>{
 const m=metal(color,roughness,0);m.userData.finish='paintTimber';m.bumpScale=.00065;return m
}
const marine=paintTimber(0x263e3c),deepMarine=paintTimber(0x263634),rail=paintTimber(0x3c4d43,.45),skirt=paintTimber(0x2c352d,.6)
const timberBeam=paintTimber(0x4b3527,.62),ceilingRib=paintTimber(0x4f493b,.62)
const gasket=metal(0x1b201d,.91,0);gasket.userData.finish='rubber'
const jambSteel=metal(0x4b5145,.53,.22),capMetal=metal(0x767666,.39,.33),oldBronze=metal(0x625745,.36,.40)
const skinPlaster=metal(0x9a8b6e,.81,0);skinPlaster.userData.finish='plaster'
const fastener=metal(0x666759,.46,.37)
function panelWall(primary,from,to,depth){
 const side=primary==='side',sg=side?Math.sign(depth):1,along=(u,y,n,w,h,t,m,r=0)=>
  side?box(depth-sg*n,y,u,t,h,w,m,r):box(u,y,depth+n,w,h,t,m,r)
 along((from+to)*.5,.720,.009,to-from,.934,.025,deepMarine)
 let u=from+.017
 for(let j=0;u<to-.025;j++){
  const next=Math.min(to-.007,u+.244+.037*Math.sin(j*2.681+depth))
  if(next-u<.032)break
  along((u+next)*.5,.714,.024,next-u-.005,.859,.023,j%7<2?deepMarine:marine)
  u=next
 }
 along((from+to)*.5,1.154,.035,to-from,.045,.063,rail,.008)
 along((from+to)*.5,1.135,.038,to-from,.012,.048,deepMarine,.003)
 along((from+to)*.5,.276,.035,to-from,.121,.040,skirt,.007)
 along((from+to)*.5,.334,.041,to-from,.012,.026,rail,.004)
}
panelWall('side',-9.739,-4.046,4.30)
panelWall('side',-9.740,-4.047,-8.30)
panelWall('back',-8.27,4.26,-9.80)
// Below the glass, the old concrete curb is clothed in oiled pine. The edge actually
// receives the shop and apron light, while the skirting sits behind the walking footfall.
box(-2.906,.438,-4.125,10.78,.489,.031,deepMarine)
for(let i=0;i<39;i++){
 const u=-8.162+i*.274,th=.240+.019*Math.sin(i*3.47)
 box(u,.454,-4.145,th,.427,.019,i%8<2?deepMarine:marine)
}
box(-2.906,.667,-4.145,10.79,.037,.054,rail,.008)
box(-2.906,.715,-4.102,10.81,.032,.146,deepMarine,.008)
box(-2.906,.736,-4.139,10.77,.015,.041,oldBronze,.004)
box(-2.906,.247,-4.153,10.79,.066,.047,skirt,.006)
for(const x of [-7.721,-6.301,-4.929,-3.523,-2.084,-.698,.693,2.173]){
 const n=cyl(x,.665,-4.155,.0062,.007,fastener)
 n.rotation.x=Math.PI*.5
}
// Purlins, laths, and surface conduit follow the building structure above the head line.
for(const z of [-9.57,-7.75,-5.91,-4.18]){
 box(-2.02,3.436,z,12.54,.225,.176,timberBeam,.013)
 box(-2.02,3.329,z,12.54,.026,.151,ceilingRib,.004)
 for(let sign of [-1,1]){
  box(sign<0?-8.248:4.199,3.434,z,.129,.287,.264,timberBeam,.009)
  for(let dz of [-.094,.094])cyl(sign<0?-8.205:4.155,3.403,z+dz,.013,.008,oldBronze).rotation.z=Math.PI/2
 }
}
for(let i=0;i<14;i++){
 const x=-8.09+i*.912+.049*Math.sin(i*7.9)
 box(x,3.558,-6.973,.035,.025,5.856,ceilingRib,.003)
}
for(let x of [-8.11,4.139]){
 box(x,3.499,-6.97,.033,.079,5.4,ceilingRib,.003)
 box(x,3.451,-6.97,.047,.022,5.4,timberBeam,.004)
}
tube([[4.252,1.35,-5.29],[4.256,2.35,-5.29],[4.250,3.273,-5.29],[4.185,3.388,-5.29],[-.21,3.388,-5.29]],.015,oldBronze)
for(const y of [1.58,2.18,2.74,3.21])box(4.252,y,-5.29,.058,.023,.053,jambSteel,.003)
box(4.246,1.325,-5.29,.078,.196,.131,jambSteel,.011)
box(4.202,1.335,-5.29,.013,.143,.101,rail,.004)
box(4.194,1.337,-5.29,.017,.027,.025,gasket,.004).rotation.x=.29
for(const y of [1.279,1.387])cyl(4.19,y,-5.29,.007,.006,fastener).rotation.z=Math.PI/2
const pwr=art(4.235,1.527,-5.29,.132,.074,(a,w,h)=>{
 a.fillStyle='#a4936e';a.fillRect(0,0,w,h);a.textAlign='center';a.fillStyle='#372c1d';a.font='bold .022px Georgia'
 a.fillText('PUMP LIGHTS',w*.5,h*.44,w*.89);a.font='.016px Menlo';a.fillText('1 / 2  ·  MAIN',w*.5,h*.78,w*.86)
},col(.24,.232,.211),256)
pwr.rotation.y=-Math.PI/2
// Replace the sill's exposed vertical cut edge with set-back reveals. Door gap remains 3.21…4.26.
for(const p of [[-8.29,-4.10],[-4.08,3.154]]){
 const [,end]=p,w=end-p[0],x=p[0]+w*.5
 box(x,.733,-3.909,w,.058,.172,marine,.009)
 box(x,.759,-3.797,w,.029,.049,capMetal,.006)
 box(x,.691,-3.879,w,.062,.062,skirt,.007)
 box(x,.635,-3.882,w,.008,.028,oldBronze)
}
for(const x of [-8.294,-6.9,-5.5,-4.1,-2.7,-1.3,.1,1.5,2.9]){
 box(x,1.809,-3.939,.09,2.05,.092,jambSteel,.009)
 for(let sign of [-1,1]){
  box(x+sign*.050,1.823,-3.876,.018,2.118,.038,gasket,.005)
  box(x+sign*.061,1.814,-3.864,.015,2.129,.033,marine,.004)
 }
 for(const y of [.869,2.314,2.711])cyl(x+.038,y,-3.841,.006,.009,fastener).rotation.x=Math.PI/2
}
for(const z of [-3.938,-3.855]){
 box(-2.595,2.435,z,11.40,.12,.06,deepMarine,.012)
 box(-2.595,2.369,z+.018,11.40,.018,.036,capMetal,.004)
 box(-2.595,2.50,z-.014,11.40,.029,.032,rail,.007)
}
box(-2.57,2.865,-3.886,11.43,.114,.107,jambSteel,.013)
box(-2.57,2.803,-3.831,11.43,.016,.038,capMetal,.004)
// Frame the actual doorway with a shadow line, without extending into the walk lane.
for(const x of [3.190,4.300]){
 const left=x<4
 box(x,1.597,-4.024,.038,2.806,.149,deepMarine,.007)
 box(x+(left?-.006:.006),1.604,-3.949,.025,2.804,.033,capMetal,.004)
 box(x+(left?-.014:.014),1.605,-4.095,.014,2.773,.035,gasket,.004)
 for(const y of [.437,1.608,2.738])cyl(x,y,-3.927,.008,.008,fastener).rotation.x=Math.PI/2
}
box(3.746,2.950,-4.021,1.142,.103,.181,deepMarine,.012)
box(3.746,2.898,-3.947,1.119,.017,.041,capMetal,.006)
for(let i=0;i<4;i++){
 let x=i*3-6.5
 spot(x,2.49,-5.25,0xffbf78,17,1.1,.75,false)
 const [radius,m,level]=[[.214,deepMarine,.44],[.284,jambSteel,1],[.207,marine,.32],[.182,deepMarine,.27]][i]
 cyl(x,3.496,-5.25,.068,.062,timberBeam)
 cyl(x,3.02,-5.25,.013,.899,oldBronze)
 const hood=cyl(x,2.644,-5.25,radius,.196,m)
 hood.geometry=new T.LatheGeometry([[0,.106],[.066,.106],[.086,.067],[.127,.033],[radius*.86,-.045],[radius,-.082],[radius,-.095],[radius*.954,-.095],[radius*.939,-.071],[radius*.855,-.034],[.058,.085],[0,.085]].map(([r,y])=>new T.Vector2(r,y)),32)
 cyl(x,2.549,-5.25,radius-.002,.016,oldBronze)
 cyl(x,2.536,-5.25,radius*.795,.021,lit(4.25*level,2.64*level,1.48*level))
 cyl(x,2.52,-5.25,.017,.012,fastener)
 // Shopfront header is built separately as one coherent sheet, not a bar per lamp.
}
for(let y of [.56,1,1.44,1.88,2.32]){
 box((stockDeck.left+stockDeck.right)*.5,y,stockDeck.z,stockDeck.right-stockDeck.left,.07,.64,wood)
}
// Small load-bearing purlin and dark reflector hide the weak, cold work strip at a grazing angle.
box(-4.7,3.022,-8,2.16,.074,.161,jambSteel,.009)
for(const sx of [-5.63,-3.77]){
 cyl(sx,3.291,-8,.014,.465,oldBronze)
 box(sx,2.946,-8,.072,.092,.162,deepMarine,.006)
}
for(const z of [-8.076,-7.924]){
 box(-4.7,2.958,z,2.12,.101,.023,jambSteel,.005)
 box(-4.7,2.900,z,2.12,.023,.034,deepMarine,.004)
}
const tubeLight=cyl(-4.7,2.932,-8,.014,1.962,lit(.79,1.09,1.01))
tubeLight.rotation.z=Math.PI/2
// Cloth-backed letter enamel repeats the fascia's small edges without competing with the neon.
const signRed=folded(0x702c22,.58,.10,'facadeEnamel')
const signDark=folded(0x3e2a24,.7,.12,'facadeEnamel')
box(-1.99,3.166,-3.851,12.40,.398,.123,signDark,.019)
for(const [i,left,right] of [[0,-8.13,-6.79],[1,-6.778,2.12],[2,2.132,4.13]]){
 const width=right-left,x=(left+right)*.5
 box(x,3.173,-3.780,width,.351,.046,i===1?signRed:signDark,.014)
 for(const y of [3.008,3.335])box(x,y,-3.753,width-.012,.015,.031,fasciaTrace,.003)
 for(const dx of [-1,1])for(const y of [3.029,3.307])cyl(x+dx*(width*.5-.048),y,-3.741,.009,.009,oldBronze).rotation.x=Math.PI*.5
}
art(-2.344,3.185,-3.752,8.71,.286,(a,w,h)=>{
 const paint='#c5a985',shadow='#2e1f1977'
 a.textAlign='center';a.textBaseline='middle';a.font='bold .225px Georgia'
 for(const [txt,x] of [['R O A D S I D E',w*.346],['S U P P L Y',w*.735]]){
  a.fillStyle=shadow;a.fillText(txt,x+.003,h*.58+.005,w*.55)
  a.fillStyle=paint;a.fillText(txt,x,h*.58,w*.55)
 }
 a.fillStyle='#ba9365';a.beginPath();a.arc(w*.562,h*.54,.027,0,7);a.fill()
 // Transitions are faded veneer wear, not arbitrary coarse paint flakes.
 a.globalCompositeOperation='destination-out'
 for(let i=0;i<85;i++){const t=i*52.377,j=(Math.sin(t)*.5+.5)*w,v=(Math.cos(t*7.21)*.5+.5)*h;a.fillStyle='#ffffff29';a.fillRect(j,v,.001+i%4*.004,.0015+i%5*.001)}
},col(.64,.62,.55),2048)
for(const row of [[-7.566,-3.255],[-3.23,1.874],[1.9,3.115]]){
 const [left,right]=row,mid=(left+right)*.5,span=right-left
 box(mid,.214,-3.854,span,.146,.077,signDark,.007)
 box(mid,.673,-3.832,span,.034,.047,fasciaTrace,.005)
 for(let j=0;j<Math.ceil(span/.708);j++){
  const l=left+j*.708,r=Math.min(right,l+.690)
  if(r-l<.055)continue
  const u=(l+r)/2
  box(u,.455,-3.865,r-l,.414,.091,j%4===1?oxCab:enamelCab,.009)
  box(u,.491,-3.812,r-l-.023,.016,.028,fasciaPetrol,.004)
  for(const n of [l+.081,r-.078]){
   if(n<l+.025||n>r-.025)continue
   cyl(n,.296,-3.816,.008,.008,fastener).rotation.x=Math.PI*.5
  }
 }
}
// A seam, drain callout and surface-conduit terminal near the visitor's right shoulder.
// All outlines stay inside the existing wall and the opening remains untouched.
const kick=folded(0x4c4d44,.59,.21,'facadeEnamel')
box(4.33,1.421,-3.913,.055,.419,.119,kick,.006)
box(4.3,1.428,-3.876,.016,.374,.105,fasciaPetrol,.003)
for(const y of [1.267,1.577])cyl(4.286,y,-3.862,.006,.007,oldBronze).rotation.z=Math.PI*.5
tube([[4.31,1.203,-3.948],[4.31,.813,-3.949],[4.31,.784,-3.974],[4.31,.780,-4.089]],.012,capLip)
for(const y of [.921,1.154])box(4.312,y,-3.949,.032,.027,.036,kick,.003)
// The late-night board light is the smallest practical on this face, not a
// replacement for the canopy. A folded shade, two screw ears, a slotted cage,
// and a fabric cord live wholly on the board, out of the 1.05 m walking gap.
const boardX=(new URLSearchParams(location.search).has("capture")&&!new URLSearchParams(location.search).has("match"))?3.00:2.51
{
 const x=boardX
 const socket=metal(0x4f4538,.33,.38),bell=folded(0x36514a,.43,.23,'facadeEnamel')
 const lip=metal(0xb69660,.35,.46)
 const opal=lit(9.4,6.1,3.4)
 box(x,2.704,-3.823,.149,.205,.048,bell,.013)
 box(x,2.705,-3.797,.109,.15,.017,socket,.007)
 for(const y of [2.651,2.762])cyl(x,y,-3.779,.008,.014,lip).rotation.x=Math.PI*.5
 tube([[x,2.71,-3.78],[x,2.758,-3.73],[x,2.827,-3.615],[x,2.823,-3.506],[x,2.762,-3.460]],.015,socket)
 const mount=cyl(x,2.757,-3.46,.038,.064,bell)
 for(const y of [2.755,2.746])cyl(x,y,-3.46,.041,.003,lip)
 const hood=cyl(x,2.681,-3.46,.156,.104,bell)
 hood.geometry=new T.LatheGeometry([[0,.062],[.037,.062],[.056,.04],[.081,.023],[.156,-.017],[.157,-.036],[.152,-.039],[.148,-.029],[.146,-.022],[.079,.016],[.055,.034],[0,.034]].map(p=>new T.Vector2(...p)),28)
 cyl(x,2.644,-3.46,.155,.006,lip)
 const bulb=cyl(x,2.62,-3.46,.06,.093,opal)
 bulb.geometry=new T.LatheGeometry([[0,.07],[.045,.06],[.052,.044],[.059,-.004],[.053,-.029],[.042,-.042],[.022,-.054],[0,-.057]].map(p=>new T.Vector2(...p)),24)
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5+.29,u=Math.sin(a),v=Math.cos(a)
  tube([[x+u*.069,2.658,-3.46+v*.069],[x+u*.065,2.59,-3.46+v*.065],[x+u*.043,2.567,-3.46+v*.043],[x,2.55,-3.46]],.0029,socket)
 }
 cyl(x,2.553,-3.46,.018,.009,socket)
 tube([[x-.019,2.72,-3.77],[x-.07,2.766,-3.765],[x-.062,2.912,-3.81],[x-.038,2.945,-3.82]],.006,black)
 // Terminal box and porcelain holders on the service side. Only settled oxidised
 // hardware reflects the sky: the recessed toggle and old eyelets remain matte.
 const px=4.415
 const tin=folded(0x4b5549,.54,.19,'facadeEnamel')
 box(px,1.70,-3.54,.033,.482,.318,tin,.015)
 for(const z of [-3.686,-3.394])box(px-.018,1.70,z,.012,.455,.013,capMetal,.003)
 for(const y of [1.488,1.915])for(const z of [-3.65,-3.442])cyl(px-.022,y,z,.0085,.012,oldBronze).rotation.z=Math.PI*.5
 box(px-.022,1.646,-3.568,.018,.166,.128,gasket,.006)
 box(px-.044,1.626,-3.57,.056,.099,.062,oldBronze,.007).rotation.z=-.32
 for(let i=0;i<3;i++)box(px-.022,1.507+i*.012,-3.566,.012,.004,.105,underIron)
 const slate=art(px-.025,1.829,-3.551,.208,.089,(a,w,h)=>{
  a.fillStyle='#bca274';a.fillRect(0,0,w,h);a.fillStyle='#47392c';a.fillRect(.003,.003,w-.006,h-.006);
  a.fillStyle='#c9b181';a.textAlign='center';a.font='bold .030px Georgia';a.fillText('SERVICE',w*.5,h*.461,w*.85)
  a.font='.016px Menlo';a.fillText('115 V  •  LINE B',w*.5,h*.79,w*.9)
 },col(.46,.429,.399),384)
 slate.rotation.y=-Math.PI*.5
}

// Anchored base shoe: cast-core, alternating gussets, dry top and salt apron.
const plinthCore=folded(0x616054,.85,0,'porousStone')
const plinthSkirt=folded(0x302f29,.66,.11,'facadeEnamel')
const paintStripe=folded(0x7c3224,.59,.07,'facadeEnamel')
for(let [ix,x] of [-3,2.7].entries()){
 const p=x+.58
 for(let y of [.548,.69,2.89,3.04])box(p,y,0,.356,.071,.356,paintStripe,.004)
 box(p,.208,0,.526,.082,.527,plinthCore,.013)
 box(p,.302,0,.474,.126,.486,plinthCore,.009)
 box(p,.392,0,.427,.069,.426,plinthSkirt,.009)
 box(p,.431,0,.387,.019,.388,fasciaOxide,.006)
 for(const side of [-1,1])for(const z of [-.189,.192]){
  cyl(p+side*.195,.371,z,.025,.008,fasciaTrace)
  cyl(p+side*.195,.383,z,.014,.021,edgeOxide).geometry=new T.CylinderGeometry(.013,.014,.021,6)
 }
 for(const off of [-.164,.164]){
  box(p+off,.409,.177,.046,.104,.036,underIron,.002).rotation.x=.31*(off<0?-1:1)
 }
 for(let j of [-1,1])cyl(x+j*1.08,.51,.465,.07,1.01,cream)
 if(ix===1){
  box(p+.158,.663,.103,.028,.381,.145,kick,.004)
  for(const y of [.527,.793])cyl(p+.179,y,.103,.008,.007,fasciaTrace).rotation.z=Math.PI*.5
 }
}
// lines, sagging utility wires
for(let i=0;i<12;i++){
 let z=6-i*12
 if(!i)continue // struck by the pickup: aftermath.js stands it up crooked and strings what is left
 cyl(10.6,3.9,z,.108,7.8,wood);box(10.6,7.33,z,2.45,.118,.126,iron)
 for(let k of [-1,0,1]){
  cyl(10.6+k,7.5,z,.06,.3,black)
  tube([[10.6+k,7.6,z],[10.6+k,6.68,z-6],[10.6+k,7.6,z-12]],.019,black)
 }
}
for(let i=0;i<1100;i++){
 let x=rnd()*32-14,z=rnd()*22-5,s=.012+rnd()**4*.14
 if(x>10&&x<19||rnd()<.7&&Math.abs(z)>.95)continue
 box(x,.013,z,s,s*.33,s*.72,i%5===0?wood:iron).rotation.y=rnd()*6
}
verge(rnd,mesh)
outfall({box,cyl,tube,art,col,capMetal,metal,skin,oldBronze,fasciaPetrol,oxCab,
  weatherCheek,fasciaTrace,underIron,black,cream,signRed,iron,edgeOxide})
let halo=document.createElement("canvas");halo.width=halo.height=256
const ctx=halo.getContext("2d"),gradient=ctx.createRadialGradient(128,128,0,128,128,128)
for(let i=0;i<=20;i++)gradient.addColorStop(i/20,"rgba(255,255,255,"+Math.pow(1-i/20,4)+")")
ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
const haloTex=new T.CanvasTexture(halo)
function mist(x,y,z,w,h,c){
 const m=new T.SpriteMaterial({map:haloTex,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);world.add(o);return m
}
const haze=mist(9.13,3.71,-1.52,7,6,col(.125,.054,.012))
for(let x of [-6,-2.8,3.3])mist(x,3.27,1.36,3.6,3.2,col(.046,.030,.018))
for(let x of [-6.5,-3.5,-.5,2.5])mist(x,2.53,-4.7,3,3,col(.05,.029,.012))
for(let i=0;i<12;i++)mist(15-rnd()*33,.5,-8-rnd()*19,16,3+rnd()*5,col(.006,.017,.023))
fit({meshes,box,cyl,art,label,metal,lit,tube,light,spot,rnd,col,iron,wood,cream,silver,black,red,lamp})
landscape(world,rnd)
const drips=weather({world,rnd,box,art,metal,wood,iron,black,silver,cream,red,col,tube,cyl})
let groups=new Map(),shopBatches=new Map()
for(let o of meshes){
 // Index static bevels so per-material batches can include and shadow them.
 if(!o.geometry.index&&o.geometry.type==='RoundedBoxGeometry'){
  const ids=Uint16Array.from({length:o.geometry.attributes.position.count},(_,i)=>i)
  o.geometry.setIndex(new T.BufferAttribute(ids,1))
 }
 if(o.material.transparent&&!o.material.userData.batchTransparent||!o.geometry.index){o.receiveShadow=!!o.material.userData.decal;world.add(o);continue}
 o.updateMatrix()
 // A polished fitting in the shop must see the warm counter and its own
 // ceiling, not the blue moon and the GAS sign of the forecourt probe.
 let batch=o.material
 if(batch.metalness>.10 && o.position.z< -4.05 && !batch.userData.pumpProbe &&
    !batch.userData.fasciaProbe && !batch.userData.glass && !batch.lightMap){
   if(!shopBatches.has(batch)){
    const next=batch.clone();next.userData.nfShopMetal=true
    next.onBeforeCompile=batch.onBeforeCompile
    shopBatches.set(batch,next)
   }
   batch=shopBatches.get(batch)
 }
 const a=groups.get(batch)||[];a.push(o.geometry.applyMatrix4(o.matrix));groups.set(batch,a)
}
for(let [m,a] of groups){let o=new T.Mesh(mergeGeometries(a),m);world.add(o);o.castShadow=o.receiveShadow=!m.transparent}
return t=>{drips(t);const w=storm.power.value;let f=(t>18.9&&t<19.26?.06:1)*w;neonMat.color.setRGB(8.5*w,.17*w,.10*w);diffusedCap.color.setRGB(1.68*w,1.42*w,1.06*w);sourceTube.color.setRGB(4.2*w,3.5*w,2.5*w);gas.material.color.setRGB(4*f,1.72*f,.35*f);haze.opacity=f;glow.intensity=(glow.userData.full??7)*f;amber.color.setRGB(4*f,1.7*f,.19*f)}
}

export function patina(world,map,probes){
 // Independent high-frequency pits and directional scuffing in world units
 const pixels=new Uint8Array(512*512*4)
 let seed=1971
 for(let i=0;i<pixels.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=seed>>>24}
 const grain=new T.DataTexture(pixels,512,512)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipMapLinearFilter;grain.magFilter=T.LinearFilter;grain.anisotropy=8;grain.needsUpdate=true
 world.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.userData.worn)return; m.userData.worn=true
  const prev=m.onBeforeCompile
  const decal=!!m.userData.decal,glass=!!m.userData.glass
  const finish=m.lightMap?'building':decal?'decal':glass?'glass':m.userData.tile?'tile':m.userData.enamel?'enamel':m.userData.finish||(m.map?'paper':'props')
  m.customProgramCacheKey=()=>finish
  m.onBeforeCompile=function(s){
   prev.call(this,s);s.uniforms.wearTex={value:map};s.uniforms.grainMap={value:grain}
   s.vertexShader='varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=(modelMatrix*vec4(position,1.)).xyz;')
   if(probes&&!m.lightMap){
    Object.assign(s.uniforms,{probeTex:{value:probes.tex},probeMin:{value:probes.min},probeDim:{value:probes.dim},probeStep:{value:probes.step}})
    s.fragmentShader=`uniform highp sampler3D probeTex;uniform vec3 probeMin,probeDim;uniform float probeStep;
    vec3 probeIrradiance(vec3 p,vec3 n){
     vec3 g=(p+n*probeStep*.5-probeMin)/probeStep,uvw=clamp((g+.5)/probeDim,.5/probeDim,1.-.5/probeDim),n2=n*n;float D=probeDim.z,Z=uvw.z*D;
     return n2.x*texture(probeTex,vec3(uvw.xy,(Z+(n.x>0.?0.:D))/(6.*D))).rgb
           +n2.y*texture(probeTex,vec3(uvw.xy,(Z+(n.y>0.?2.*D:3.*D))/(6.*D))).rgb
           +n2.z*texture(probeTex,vec3(uvw.xy,(Z+(n.z>0.?4.*D:5.*D))/(6.*D))).rgb;
    }
    `+s.fragmentShader.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
    #if defined(RE_IndirectDiffuse)
     irradiance+=probeIrradiance(surface,normalize((vec4(geometryNormal,0.)*viewMatrix).xyz));
    #endif`)
   }
   if(decal||glass){s.fragmentShader='varying vec3 surface;\n'+s.fragmentShader;return}
   s.fragmentShader='uniform sampler2D wearTex,grainMap; varying vec3 surface;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 faceAxis=abs(normalize(cross(dFdx(surface),dFdy(surface))));
    vec2 uvw=faceAxis.y>.65?surface.xz:(faceAxis.x>.71?surface.zy:surface.xy);
    vec3 patches=texture2D(wearTex,uvw*.33).rgb;
    vec3 speck=texture2D(wearTex,uvw*2.67).rgb;
    float run=texture2D(wearTex,uvw*vec2(1.36,.087)).b;
    vec3 grit=texture2D(grainMap,uvw*.57).rgb;
    float scoring=smoothstep(.77,.88,texture2D(grainMap,uvw*vec2(.032,.79)).r);
    float fleck=texture2D(wearTex,uvw*14.).b;
    float wear=(grit.g-.5)*.16+(fleck-.5)*.34;
    float corrosion=0., sheenDelta=0.;
    vec3 nfTilt=vec3(0.);
    float slope=1.-faceAxis.y;
    float splash=1.-smoothstep(.19,.87,surface.y+.52*(patches.b-.5)+.14*(speck.b-.5));
    float stain=smoothstep(.48,.68,run+.24*(speck.g-.5));
    diffuseColor.rgb*=1.+(grit.r-.5)*.19+(fleck-.5)*.18;
    ${finish==='tile'?`
    // Inset seams on actual 50 cm floor tiles. Heel-polish follows the door-to-till path.
    vec2 tc=fract((surface.xz+vec2(8.04,9.51))*2.+.5)-.5;
    vec2 rim=(1.-smoothstep(vec2(.0025),vec2(.011),.25-.5*abs(tc)))*faceAxis.y;
    nfTilt.xz=sign(tc)*rim*.25+(speck.rg-.5)*.04;
    float lip=max(rim.x,rim.y);
    float aisle=1.-smoothstep(.10,.80,abs(surface.z+4.87+.38*(patches.b-.5)));
    float tracked=aisle*smoothstep(.31,.62,patches.g+.38*(speck.r-.5));
    float nick=smoothstep(.57,.72,.56*speck.b+.44*fleck+.22*lip)*lip;
    float entrance=exp(-dot((surface.xz-vec2(3.72,-4.38))*vec2(1.27,1.50),(surface.xz-vec2(3.72,-4.38))*vec2(1.27,1.50)));
    float trackedClay=smoothstep(.46,.68,speck.g*.71+patches.r*.29+.31*entrance);
    float fromDoor=max(-4.06-surface.z,0.);
    float routeX=3.72-.73*smoothstep(.30,2.3,fromDoor);
    float route=exp(-pow(abs(surface.x-routeX+.13*(patches.g-.5))*2.42,2.))
              *(1.-smoothstep(-3.96,-3.72,surface.z))*(1.-smoothstep(1.43,2.64,fromDoor));
    float seamDamp=max(entrance,route*max(.32,.84-fromDoor*.31))*smoothstep(.35,.64,speck.b+.22*(patches.b-.5));
    vec2 sc=vec2(uvw.y+uvw.x*.31,uvw.x-uvw.y*.23);
    float heelMarks=smoothstep(.57,.71,texture2D(wearTex,sc*vec2(4.8,.84)).g)*smoothstep(.39,.67,patches.g);
    diffuseColor.rgb*=1.-(.13+.13*entrance+.09*route)*trackedClay-.17*heelMarks;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.63,.55,.47),seamDamp*.72);
    nfTilt.xz+=(speck.rb-.5)*.05*smoothstep(.27,.9,trackedClay);
    diffuseColor.rgb*=1.-.18*smoothstep(.51,.73,speck.b+.26*(patches.b-.5))*(1.-tracked);
    // Factory tile is still recognizable, but the original wax is rubbed through; rough and fine
    // warm veins interrupt the grid without adding a generic repeating decal.
    float ochre=smoothstep(.47,.65,patches.g+.52*(speck.g-.5)-.05*tracked);
    float bareBody=ochre*smoothstep(.61,.76,.63*speck.g+.37*fleck+.15*lip);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.74,.69)+vec3(.017,.011,.006),bareBody*.76);
    diffuseColor.rgb*=.87+.21*(patches.g-.5)+.19*(speck.b-.5)-.20*lip-.25*nick-.08*tracked;
    sheenDelta=.16-.34*tracked+.41*nick+.34*(patches.r-.5)+.24*heelMarks-.33*seamDamp+.35*bareBody;
    `:finish==='trimMetal'?`
    // Long cold-formed brush reads on clear faces, while actual rust is concentrated at bends.
    vec2 bruv=uvw*vec2(.20,16.3)+vec2(0.,.013*patches.b);
    float grainStroke=texture2D(wearTex,bruv).g;
    float milled=smoothstep(.49,.69,grainStroke+.17*(fleck-.5));
    float border=exp(-abs(surface.y-3.660)*36.)+.61*exp(-abs(surface.y-4.054)*52.);
    float tarnish=smoothstep(.53,.72,.51*patches.g+.33*speck.b+.16*fleck+.092*border);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.93+.23*(grainStroke-.5)),vec3(.101,.062,.038),tarnish*.66);
    sheenDelta=.23*(grainStroke-.5)+.12*milled+.29*tarnish-.08*speck.b;
    corrosion=.69*tarnish;
    nfTilt.z=(speck.g-.5)*.047;
    nfTilt.y=(grainStroke-.5)*.078*slope;
    `:finish==='soffitPaint'?`
    // The edge is stripped and gravity marks are local to the rolled drip and joint tracks.
    float panelDistance=abs(fract((surface.x+6.9)/.60+.5)-.5)*.60;
    float inFascia=smoothstep(3.386,3.565,surface.z)*smoothstep(3.64,3.682,surface.y)*slope;
    float foot=(1.-smoothstep(3.669,3.707,surface.y));
    float joint=(1.-smoothstep(.009,.062,panelDistance))*faceAxis.y;
    float stream=smoothstep(.45,.67,run+.18*(speck.b-.5))*inFascia;
    float burn=smoothstep(.51,.73,.59*speck.r+.27*patches.b+.14*fleck+.174*foot*inFascia+.12*joint+.13*stream);
    float salts=smoothstep(.55,.707,.45*patches.g+.46*speck.g+.09*fleck+.12*joint)*(.71+.29*faceAxis.y);
    diffuseColor.rgb*=.91+.32*(patches.g-.5)+.25*(speck.b-.5)-.21*stream-.19*joint;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.079,.045,.028),vec3(.228,.136,.080),speck.r),burn*.81);
    diffuseColor.rgb+=vec3(.025,.021,.014)*salts;
    corrosion=burn*.86;
    sheenDelta=.33*(patches.g-.5)+.24*(speck.r-.5)+burn*.40+.18*salts-.11*stream;
    nfTilt+=(vec3(speck.r,patches.b,run)-.5)*vec3(.059,.022,.066);
    `:finish==='facadeEnamel'?`
    float lower=1.-smoothstep(.25,.68,surface.y+.22*(speck.b-.5));
    float gasketSeam=exp(-abs(surface.y-.494)*37.);
    float fromSill=smoothstep(.35,.61,run+.16*(patches.g-.5))*slope;
    float scratch=smoothstep(.54,.706,speck.r*.43+patches.b*.37+fleck*.20+.13*lower+.12*gasketSeam*scoring);
    diffuseColor.rgb*=(.95+.43*(patches.g-.5)+.23*(speck.b-.5)-.30*lower-.16*fromSill);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.102,.047,.025),vec3(.238,.191,.124),speck.b),.78*scratch);
    corrosion=scratch*.58;
    sheenDelta=.33*(patches.r-.5)+.19*(fleck-.5)+.35*scratch-.14*fromSill;
    `:finish==='porousStone'?`
    float capY=exp(-abs(surface.y-.251)*39.);
    float aggregate=smoothstep(.52,.74,.61*fleck+.26*speck.g+.13*grit.g+.12*capY);
    float chalk=smoothstep(.60,.71,patches.r*.62+speck.g*.38+.12*splash);
    diffuseColor.rgb*=.86+.29*(speck.g-.5)-.19*splash-.18*stain;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.147,.139,.116),.74*aggregate+.18*chalk);
    sheenDelta=.22*(speck.g-.5)+.11*aggregate+.12*chalk;
    nfTilt+=(vec3(grit.rb,fleck)-.5)*.06*aggregate;
    `:finish==='paintTimber'?`
    // Old oil paint sat on vertical timber; don’t turn blue paint into rusty metal.
    float capHeight=exp(-abs(surface.y-1.158)*34.);
    float stripHeight=exp(-abs(surface.y-.289)*22.);
    float paintHum=(1.-smoothstep(.26,.84,surface.y+.16*(speck.g-.5)))*step(-9.95,surface.z)*(1.-step(-3.84,surface.z));
    float capAbuse=capHeight*(.32+.67*scoring)+.41*stripHeight+.28*paintHum;
    float brush=texture2D(wearTex,uvw*vec2(5.5,.26)).r;
    float rubbed=smoothstep(.606,.744,.47*speck.r+.28*brush+.18*fleck+.235*capAbuse);
    diffuseColor.rgb*=.98+(patches.g-.5)*.66+(brush-.5)*.35-.22*paintHum;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.107,.095,.059),vec3(.255,.191,.106),brush),rubbed*.84);
    sheenDelta=.30*(patches.b-.5)+.23*(brush-.5)+.42*rubbed-.17*paintHum-.12*capHeight*(1.-rubbed);
    `:finish==='plaster'?`
    float fineSurface=texture2D(wearTex,uvw*8.4).r;
    diffuseColor.rgb*=.91+.55*(patches.g-.5)+.37*(speck.b-.5)+.16*(fineSurface-.5)-.12*stain;
    sheenDelta=.19*(speck.b-.5)+.13*(fleck-.5);
    `:finish==='timber'?`
    vec2 woodUv=uvw; if(abs(surface.z+5.585)<.055&&surface.y<1.22)woodUv=woodUv.yx;
    float fibre=texture2D(wearTex,woodUv*vec2(.36,7.4)+vec2(0.,patches.r*.11)).g;
    float grainLine=smoothstep(.52,.71,fibre+.16*(speck.b-.5));
    diffuseColor.rgb*=.99+.46*(patches.g-.5)+.38*(fibre-.5)-.14*grainLine-.26*splash;
    sheenDelta=.30*(fibre-.5)+.14*grainLine-.24*splash;
    float shelfLip=(1.-smoothstep(.008,.024,abs(fract((surface.y-.394)/.306+.5)-.5)*.306))*
       smoothstep(-7.11,-7.02,surface.z)*(1.-smoothstep(-5.45,-5.38,surface.z))*
       smoothstep(.36,.43,surface.y)*(1.-smoothstep(1.61,1.67,surface.y))*slope;
    float rawWood=.46*shelfLip*smoothstep(.49,.70,.53*fibre+.35*speck.b+.12*patches.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.221,.134,.073),rawWood);
    sheenDelta+=.34*rawWood;
    `:finish==='paper'||finish==='rubber'||finish==='ceramic'?`
    diffuseColor.rgb*=.95+.22*(speck.b-.5)+.16*(patches.g-.5);
    sheenDelta=.19*(patches.b-.5);
    `:finish==='building'?`
    // Tinted mineral tide, rust originating below conduit clamps and panel screws.
    float postD=min(abs(surface.x+2.42),abs(surface.x-3.28));
    float post=(1.-smoothstep(.155,.19,postD))*(1.-smoothstep(.16,.18,abs(surface.z)));
    float base=post*(1.-smoothstep(.58,.99,surface.y+.19*(patches.g-.5)+.16*(speck.b-.5)));
    float streakA=(1.-smoothstep(.006,.039,abs(postD-.116+.018*(speck.r-.5))))*post*
      smoothstep(1.38,1.96,surface.y+.23*stain)*(1.-smoothstep(2.08,2.21,surface.y));
    float flange=smoothstep(3.42,3.49,surface.z)*(1.-smoothstep(3.54,3.6,surface.z))*smoothstep(3.64,3.71,surface.y);
    float boltD=abs(fract(surface.x/1.39+.5)-.5)*1.39;
    float streakB=flange*(1.-smoothstep(.009,.056,boltD+.011*(speck.g-.5)))*smoothstep(3.69,4.02,surface.y+.07*stain);
    float toe=1.-smoothstep(.15,.235,abs(surface.y-.172));
    float pier=1.-smoothstep(.26,.56,abs(surface.z));
    float plinth=pier*toe*smoothstep(.39,.63,patches.g+.31*(speck.b-.5));
    float faceLeak=smoothstep(-4.04,-3.92,surface.z)*(1.-smoothstep(-3.85,-3.75,surface.z))*
       smoothstep(1.65,2.18,surface.y)*(1.-smoothstep(2.94,3.08,surface.y));
    float mullions=abs(fract((surface.x+8.30)/1.4+.5)-.5)*1.4;
    float leak=(1.-smoothstep(.012,.102,mullions+.045*(speck.b-.5)))*faceLeak*stain;
    corrosion=min(1.,(.24+.71*stain+.42*(speck.g-.5))*(streakA+streakB)+.24*base*stain+.16*leak);
    corrosion=clamp(corrosion,0.,1.);
    diffuseColor.rgb*=.99+.24*(patches.g-.5)+.21*(speck.b-.5)-.19*splash*slope-.23*base-.09*stain*slope;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.128,.054,.021),.75*corrosion);
    diffuseColor.rgb*=1.-.32*plinth-.32*leak;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.117,.108,.081),.28*plinth*smoothstep(.47,.66,fleck));
    // The lime coat was once warm white. Casein paint flakes in small ceiling leaks,
    // at skirting contact only, and near the door reveal.
    float insideWall=(1.-smoothstep(.007,.023,min(abs(surface.x-4.30),abs(surface.x+8.30))))*
      smoothstep(-9.82,-9.77,surface.z)*(1.-smoothstep(-4.03,-3.98,surface.z))*slope;
    float insideCeil=faceAxis.y*(1.-smoothstep(.007,.023,abs(surface.y-3.590)))*
      step(-8.32,surface.x)*step(surface.x,4.321)*step(-9.82,surface.z)*step(surface.z,-4.);
    float capDamp=insideWall*smoothstep(2.65,3.55,surface.y)*smoothstep(.39,.73,run+.23*(speck.g-.5));
    float crackCoat=insideWall*smoothstep(.45,.73,patches.g+.26*(speck.b-.5))*
      smoothstep(1.04,1.23,surface.y)*(1.-smoothstep(1.59,2.0,surface.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.84,.87,.80),insideWall*.82);
    diffuseColor.rgb*=1.-.39*capDamp-.23*crackCoat;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.59,.53),insideCeil*(.65+.33*speck.g));
    sheenDelta=.23*(speck.b-.5)+.17*(patches.r-.5)-.22*base-.17*slope*stain-.19*plinth-.19*leak;
    `:finish==='enamel'?`
    // Abraded shoulders, exposed base and fine runoff from the two lines of screws.
    float dx=abs(surface.x-(surface.x>0.?2.35:-3.35));
    float edgePaint=max(smoothstep(.362,.470,dx),max(splash*.9,smoothstep(1.995,2.127,surface.y)));
    float screw=1.-smoothstep(.003,.018,abs(dx-.357+.007*(speck.r-.5)));
    screw*=smoothstep(.84,1.032,surface.y)*(1.-smoothstep(1.04,1.06,surface.y))*smoothstep(.31,.34,surface.z);
    float chip=smoothstep(.632,.676,wear*.66+patches.r*.34+speck.g*.38+run*.22+.145*edgePaint+.08*scoring+.055*screw);
    corrosion=clamp(chip+.53*screw*(.25+.75*stain)+.22*splash*stain,0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.114,.038,.014),vec3(.31,.227,.155),smoothstep(.36,.76,speck.r)),corrosion);
    diffuseColor.rgb*=.965+.22*(speck.b-.5)-.16*splash-.055*stain;
    sheenDelta=-.027+.28*(patches.g-.5)+.21*(speck.r-.5)+.21*scoring+.44*corrosion;
    `:`
    float outside=step(-3.86,surface.z);
    float rustMask=wear*.39+patches.r*.42+speck.g*.31+run*.25+.067*splash+.045*outside;
    corrosion=smoothstep(.649,.707,rustMask)*(.45+.55*outside);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.04,.017)*(.62+speck.r),corrosion);
    diffuseColor.rgb*=clamp(.957+(speck.b-.5)*.31+(patches.g-.5)*.40-.17*splash-.08*stain*slope,.48,1.23);
    sheenDelta=.31*(patches.g-.5)+.21*(speck.r-.5)+corrosion*.48+scoring*.11-.11*splash*outside;
    `}
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+wear*.46+sheenDelta,.102,1.);
   `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   metalnessFactor*=1.-.95*corrosion;
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*nfTilt);
   `)
  }
 })
}