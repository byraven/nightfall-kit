// Nightfall • 11:48. All new surfaces sit on existing fixtures, not in navigation lanes.
// In metres. Local procedural printing; no external images, fonts, lights or animation loop.
import * as T from 'three'
import {pendants,sinkStation} from './interior-fabric.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { coolerCenters, coolerZ, freezer, displayIslands } from './market-layout.js'

const tau = 2 * Math.PI, half = Math.PI / 2
const clock = [3.477,2.23,-9.723], lamp = [clock[0],2.889,-9.637]
const randStream = seed => () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296)
function canvas(width,height) {
 const c = document.createElement('canvas')
 c.width=width; c.height=height
 return c.getContext('2d')
}

// One stock of age-toned print for the clock, radio, machine plate, and endcap.
function printStock() {
 const a=canvas(1024,1024), rand=randStream(1148), cells={}
 function rect(x,y,w,h,c) {a.fillStyle=c; a.fillRect(x,y,w,h)}
 function round(x,y,r,c) {a.fillStyle=c; a.beginPath(); a.arc(x,y,r,0,tau); a.fill()}
 function type(s,x,y,font,c,w) {a.textAlign='center';a.textBaseline='middle';a.font=font;a.fillStyle=c;a.fillText(s,x,y,w)}
 function cell(name,x,y,w,h,draw) {
  a.save();a.translate(x,y);a.beginPath();a.rect(0,0,w,h);a.clip();draw()
  a.restore(); cells[name]=[(x+1)/1024,(1023-y-h)/1024,(w-2)/1024,(h-2)/1024]
 }
 const ink='#332c22', paper='#ecd8ac', ox='#843420', spruce='#20443e'
 cell('face',4,4,608,608,()=>{
  // The dial is printed, not the hands. The innermost chamfer shades the top edge.
  a.translate(304,304)
  rect(-305,-305,610,610,'#e6dec5')
  for(let i=0;i<335;i++){
   const t=rand()*tau,r=(1-rand()**3)*300
   round(r*Math.cos(t),r*Math.sin(t),.3+rand()**3*3.6,'#754f312d')
  }
  a.strokeStyle='#8b765d';a.lineWidth=1.5;a.beginPath();a.arc(0,0,275,0,tau);a.stroke()
  for(let i=0;i<60;i++){
   const big=i%5===0
   a.save();a.rotate(i*tau/60)
   rect(big?-5.5:-1.65,-283,big?11:3.3,big?29:13,big?ink:'#765740')
   a.restore()
  }
  for(let i=1;i<=12;i++){
   const t=i*tau/12
   type(String(i),Math.sin(t)*208,-Math.cos(t)*208+4,'bold 76px Helvetica Neue, Arial',i===12?ox:ink,81)
  }
  // Local service garage's old flying wheel.
  for(let i=0;i<3;i++)rect(-54+9*i,-106+8*i,108-18*i,5,ox)
  round(0,-95,22,ox); round(0,-95,14,'#ebd8af');round(0,-95,10,ox)
  type('NIGHTFALL',0,91,'bold 27px Georgia',spruce,158)
  type('E L E C T R I C',0,117,'13px Menlo',ink,130)
  const rim=a.createRadialGradient(-3,16,239,0,0,310)
  rim.addColorStop(0,'#583e2100');rim.addColorStop(.59,'#58423618');rim.addColorStop(1,'#221611c4')
  rect(-305,-305,610,610,rim)
 })
 cell('speaker',620,4,400,357,()=>{
  rect(0,0,400,357,'#4b3d2e')
  for(let i=0;i<89;i++){
   const y=i*4
   rect(0,y,400,2,i%3===0?'#ac956d':'#79674d')
   for(let k=0;k<50;k++)rect(8*k+(i%2)*4,y,3,3,rand()>.07?'#e1c79a':'#65442c')
  }
  const shade=a.createRadialGradient(181,186,88,181,186,179)
  shade.addColorStop(0,'#26160763');shade.addColorStop(.63,'#190d0622');shade.addColorStop(.76,'#1b100b75');shade.addColorStop(.8,'#edd59e20');shade.addColorStop(1,'#b7864f0d')
  rect(0,0,400,357,shade)
  for(let i=0;i<74;i++)rect(1+rand()*400,rand()*352,1+rand()*8,1+rand()*4,'#231b1377')
 })
 cell('dial',620,369,400,154,()=>{
  const glow=a.createLinearGradient(0,0,400,0)
  glow.addColorStop(0,'#654023');glow.addColorStop(.2,'#ecab55');glow.addColorStop(.72,'#c6985a');glow.addColorStop(1,'#614025')
  rect(0,0,400,154,glow)
  for(let y of [13,64,104,140])rect(17,y,366,2,'#542b17')
  for(let i=0;i<=60;i++){
   rect(20+i*6,65,i%5===0?2:1,i%5===0?16:8,ink)
   rect(20+i*6,90+(i%5===0?0:6),1,i%5===0?14:8,ink)
  }
  for(let i=0;i<=6;i++){
   type(['55','65','75','90','110','135','160'][i],27+i*57,40,'bold 25px Arial',ink,49)
   type(String([88,91,94,97,101,104,108][i]),27+i*57,123,'bold 21px Arial',ink,49)
  }
  rect(157,2,4,147,'#b12615');rect(161,2,3,147,'#7235205e')
 })
 cell('plate',620,531,400,80,()=>{
  rect(0,0,400,80,'#b99b63');rect(5,5,390,70,'#3c3930')
  type('M E R I D I A N',200,34,'bold italic 39px Georgia',paper,296)
  type('CASH  REGISTER  CO.',200,62,'bold 15px Arial','#deb781',226)
 })
 cell('returns',4,620,301,225,()=>{
  rect(0,0,301,225,'#bfae8b')
  rect(7,6,287,212,'#7c7557');rect(9,8,283,208,'#e0ceaa')
  rect(10,9,281,35,spruce)
  type('BOTTLE  RETURNS',151,28,'bold 21px Georgia',paper,253)
  type('EMPTIES',62,56,'bold 12px Arial',ink,78)
  type('COUNT',166,56,'bold 12px Arial',ink,65)
  type('CASH',249,56,'bold 12px Arial',ink,56)
  for(let i=0;i<7;i++)rect(9,68+i*21,282,1,'#6d6747')
  for(let x of [113,219])rect(x,44,1,150,'#6d6747')
  for(const [i,title] of ['Ridge','Orchard','Cola','North','Spring'].entries()){
   const y=79+i*21
   type(title,61,y,'italic bold 15px Georgia','#304348',86)
   if(i!==3){rect(169,y-5,2,10,'#404140'); type('5¢',248,y,'italic 16px Georgia','#304348',45)}
  }
  type('4',169,183,'italic 18px Georgia',ink,27);type('20¢',250,183,'italic 17px Georgia',ink,49)
  type('RETURN BOTTLES IN CRATE',150,205,'bold 11px Arial',ox,248)
 })
 for(const [i,s] of ['REGULAR','DECAF'].entries()){
  cell('coffee'+i,4,852+i*84,301,76,()=>{
   const cocoa=i===0?'#553223':'#a14624'
   rect(0,0,301,76,'#cfb88d');rect(6,6,289,64,cocoa)
   type(s,151,39,'bold 37px Georgia',paper,212)
   for(const u of [22,279]){round(u,39,5,'#aa8b64');rect(u-3,38,6,2,'#45372e')}
  })
 }
 for(const [i,s] of ['FUSES','SEAL KIT','TIRE PATCH'].entries()){
  cell('kit'+i,314,620+i*83,243,77,()=>{
   a.scale(.648,.655)
   const paint=[ox,'#263b50',spruce][i]
   rect(0,0,376,118,paper);rect(7,8,362,102,paint)
   rect(13,14,92,90,paper)
   for(let k=0;k<3;k++)rect(20+6*k,48+k*10,78-12*k,6,paint)
   round(59,61,23,paint);round(59,61,12,paper); round(59,61,7,paint)
   type(s,238,52,'bold 40px Arial',paper,235)
   type('NIGHTFALL  •  ROAD SERVICE',238,88,'bold 14px Arial',paper,229)
  })
 }
 cell('therm',314,873,243,96,()=>{
  a.scale(.761,.757)
  rect(0,0,320,127,'#d4cea8')
  for(let i=0;i<=40;i++)rect(20+7*i,26,i%5===0?3:1,i%5===0?41:16,ink)
  for(let i=0;i<5;i++)type(['20','30','40','50','60'][i],20+i*70,92,'bold 27px Arial',ink,39)
  rect(92,15,69,8,spruce);rect(161,15,125,8,ox)
  rect(132,12,5,69,'#b32410')
 })
 // The trail map sold here matches the trail notice at the doorway.
 cell('pass',567,620,125,277,()=>{
  rect(0,0,125,277,'#d6be90')
  rect(5,6,115,265,'#224844')
  rect(8,10,109,245,'#e0c494')
  type('ELK PASS',63,32,'bold 23px Georgia',spruce,104)
  type('M O T O R   R O U T E',63,53,'bold 9px Arial',ink,98)
  const sky=a.createLinearGradient(0,62,0,202)
  sky.addColorStop(0,'#d96e3f');sky.addColorStop(1,'#fcc76b')
  rect(8,63,109,155,sky);round(86,104,22,'#f7d496')
  for(const [k,c] of ['#b05c35','#794927','#19403f','#10302d'].entries()){
   a.fillStyle=c;a.beginPath();a.moveTo(8,216)
   for(let x=8;x<=117;x++)a.lineTo(x,127+17*k+14*Math.cos(x*.06+1.11*k)+rand()*3)
   a.lineTo(117,216);a.fill()
  }
  a.strokeStyle='#e9be7a';a.lineWidth=3;a.beginPath()
  a.moveTo(49,217);a.bezierCurveTo(108,201,77,186,49,188);a.quadraticCurveTo(11,178,37,172);a.stroke()
  type('TRAIL MAP',63,237,'bold 16px Georgia',spruce,103)
  type('NIGHTFALL',63,263,'bold 10px Arial',paper,90)
  for(let k=0;k<15;k++)rect(8+rand()*104,rand()*277,1,37,'#f2d29615')
 })
 cell('change',568,900,122,122,()=>{
  rect(0,0,122,122,'#928776')
  round(61,61,56,'#d5cbb5');round(61,61,51,'#847969');round(61,61,48,'#bdb5a1')
  for(let i=0;i<24;i++)round(61+43*Math.cos(i*tau/24),61+43*Math.sin(i*tau/24),1.9,'#786954')
  for(const [v,c] of [[0,'#685e4d'],[-3,'#d2c7b6']]){
   a.beginPath();a.moveTo(27,75+v);a.lineTo(54,35+v);a.lineTo(65,57+v);a.lineTo(73,42+v);a.lineTo(96,75+v)
   a.fillStyle=c;a.fill()
  }
  rect(44,81,35,3,'#706858')
 })
 cell('service',699,755,320,256,()=>{
  rect(0,0,320,256,'#af9e79');rect(5,5,310,246,'#3b423b')
  type('F R O S T   K I N G',160,35,'bold 24px Arial',paper,274)
  rect(16,55,288,2,paper)
  for(const [i,s] of ['TYPE 2-C   115 V   60 HZ','05 / 76     NO. 37114','COIL SERVICE   10 / 79'].entries())
   type(s,160,82+i*30,'bold 16px Menlo',paper,270)
  rect(13,167,294,74,'#d1bf9d')
  type('KEEP VENTS CLEAR',160,203,'bold 24px Arial',ink,274)
 })
 const map=new T.CanvasTexture(a.canvas)
 map.colorSpace=T.SRGBColorSpace; map.anisotropy=8
 return {map,cells}
}

// Existing 1.01 × 1.983 m cold-room glazing, not another translucent surface.
// R carries menisci; G carries the change in frosted coverage and roughness.
// Warm worn thumb arc around each latch; liquid trails follow gravity, not UV noise.
function coldGlass(world) {
 const doors=[]
 world.traverse(o=>{
  if(!o.material?.transparent || !o.material.userData.glass || o.geometry?.type!=='PlaneGeometry')return
  if(Math.abs(o.position.z+6.698)<.001 && coolerCenters.includes(o.position.x))doors.push(o)
 })
 if(doors.length!==2)return
 const N=1024, data=new Uint8Array(N*N*4), r=randStream(1976)
 const band=Array.from({length:512},(_,x)=>Math.sin(x*.042)*.018+Math.sin(2+x*.111)*.007)
 function bead(x,y,rx,ry,k){
  for(let j=Math.max(0,Math.floor(y-ry));j<=Math.min(N-1,y+ry);j++)
   for(let i=Math.max(0,Math.floor(x-rx));i<=Math.min(N-1,x+rx);i++){
    let m=1-((i-x)/rx)**2-((j-y)/ry)**2
    if(m<=0)continue
    const o=4*(i+N*j)
    data[o]=Math.max(data[o],221*k*Math.sqrt(m))
    data[o+1]=Math.min(252,data[o+1]+124*k*m)
   }
 }
 for(let door=0;door<2;door++){
  const sx=door*N/2
  for(let j=0;j<N;j++){
   const v=j/N, along=.015*Math.sin(j*.053+door)+.006*Math.cos(j*.16)
   for(let i=0;i<N/2;i++){
    const u=i/512
    const edge=Math.min(u,1-u,v*2.25,(1-v)*1.68)+along+band[i]
    const wet=Math.max(0,1-Math.max(0,edge)*4.28)**2
    const swipe=((u-.11)/.153)**2+((v-.503+(u-.1)*.21)/.103)**2
    const vapor=(.22+wet*.44+Math.max(0,(.35-v)*(.39+band[i]))+r()*(.025+wet*.15))*(1-.72*Math.max(0,1-swipe))
    const o=4*(j*N+sx+i)
    data[o]=r()*7*wet;data[o+1]=255*Math.min(1,vapor);data[o+3]=255
   }
  }
  for(let i=0;i<4100;i++){
   const x=sx+3+r()*506,y=3+r()*1018,o=4*(Math.round(x)+N*Math.round(y)),s=.24+1.25*r()**3
   if(i>400 && data[o+1]<86)continue
   bead(x,y,s,s*(1+r()*.67),.44+r()*.51)
  }
  for(let i=0;i<18;i++){
   const x=sx+8+(i%3===0?r()*495:i%3===1?r()**2*91:491-r()**1.67*67),y=9+r()*861
   const h=12+94*r()**2,phi=r()*tau
   for(let j=0;j<h;j++)bead(x+1.12*Math.sin(j*.115+phi),y+j,.83,1.43,.26*(1-j/h))
   bead(x+1.12*Math.sin(phi),y,1.42,2.68,.94)
  }
 }
 const frost=new T.DataTexture(data,N,N)
 frost.magFilter=T.LinearFilter;frost.minFilter=T.LinearMipmapLinearFilter;frost.generateMipmaps=true
 frost.anisotropy=4;frost.needsUpdate=true
 for(const d of doors){
  const uv=d.geometry.attributes.uv, side=coolerCenters.indexOf(d.position.x)
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.496+.002+side*.5)
  uv.needsUpdate=true
  const m=d.material
  m.bumpMap=frost; m.bumpScale=.00135; m.alphaMap=frost; m.roughnessMap=frost
  m.opacity=.36; m.roughness=.81; m.color.setHex(0x86a9a5); m.needsUpdate=true
 }
 // Fog changes transmission, not the strength of the room's reflected image.
 // Keep reflected radiance out of ordinary opacity scaling, especially at grazing angles.
 const material=doors[0].material
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float nfEdge=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   float nfFace=.039+.936*nfEdge*nfEdge*nfEdge*nfEdge*nfEdge;
   float nfMist=diffuseColor.a;
   diffuseColor.a=nfMist+(1.-nfMist)*nfFace;
   outgoingLight=(totalDiffuse*nfMist+reflectedLight.directSpecular*min(.20,nfMist+.019)
                +reflectedLight.indirectSpecular*mix(.72,.40,nfMist))/max(.02,diffuseColor.a);
   #include <opaque_fragment>`)
 }
}

// Merge by finish and by room to keep the checkout culled from the threshold and vice versa.
function bench(world, cells, paints, zone) {
 const groups=new Map()
 let basis
 function at(x,y,z,yaw,f){
  basis=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
  f()
  basis=null
 }
 function add(mat,g,rgb,x,y,z,rot,name){
  if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  g.translate(x,y,z)
  if(basis)g.applyMatrix4(basis)
  if(name){
   const uv=g.attributes.uv,[x0,y0,w,h]=cells[name]
   for(let i=0;i<uv.count;i++)uv.setXY(i,x0+uv.getX(i)*w,y0+uv.getY(i)*h)
  }
  const n=g.attributes.position.count
  const c=rgb?.isColor?rgb:new T.Color(rgb), a=new Float32Array(n*3)
  for(let i=0;i<n;i++)c.toArray(a,3*i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  if(!g.index)g.setIndex(new T.BufferAttribute(Uint16Array.from({length:n},(_,i)=>i),1))
  if(!groups.has(mat))groups.set(mat,[])
  groups.get(mat).push(g)
 }
 const block=(mat,c,x,y,z,w,h,d,r,rot)=>add(mat,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,rot)
 const disc=(mat,c,x,y,z,r,d,N=24)=>add(mat,new T.CylinderGeometry(r,r,d,N),c,x,y,z,[half,0,0])
 const rim=(mat,c,x,y,z,r,d,N=40)=>add(mat,new T.TorusGeometry(r,d,5,N),c,x,y,z)
 const rod=(mat,c,p,q,r,s=r,N=9)=>{
  const u=new T.Vector3(...q).sub(new T.Vector3(...p)),len=u.length()
  const g=new T.CylinderGeometry(s,r,len,N)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.normalize()))
  add(mat,g,c,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2)
 }
 const print=(name,x,y,z,w,h,rot,c=0xffffff)=>add('ink',new T.PlaneGeometry(w,h),c,x,y,z,rot,name)
 function flush(){
  for(const [name,list] of groups){
   const geo=mergeGeometries(list),o=new T.Mesh(geo,paints[name])
   o.name='Nightshift • '+zone+' · '+name
   o.castShadow=name!=='bulb'&&name!=='ink';o.receiveShadow=name!=='bulb'
   world.add(o)
   for(const g of list)g.dispose()
  }
 }
 return {at,add,block,disc,rim,rod,print,flush}
}

const black=0x201f1b, nickel=0xbfb496, bronze=0xb78e4d, moss=0x29534d
function bay({add,block,disc,rim,rod,print}) {
 const [x,y,z]=clock,[u,v,w]=lamp
 const oxtail=0x823b2a
 // The clock stopped with the cash slip and ledger: 11:48 PM.
 disc('matte',black,x,y,z-.044,.268,.058,56)
 disc('matte',oxtail,x,y,z-.012,.284,.046,64)
 rim('matte',oxtail,x,y,z+.009,.269,.014,64)
 rim('alloy',nickel,x,y,z+.017,.255,.005,72)
 disc('matte',0xe4d5b4,x,y,z+.005,.253,.01,64)
 add('ink',new T.CircleGeometry(.253,72),0xffffff,x,y,z+.0129,null,'face')
 for(const [min,r,wid,depth,c] of [[59,.142,.015,.016,black],[48,.207,.009,.021,black],[16,.217,.0028,.027,oxtail]]){
  const t=min*tau/60
  block('matte',c,x+.389*r*Math.sin(t),y+.389*r*Math.cos(t),z+depth,wid,r*1.222,.003,0,[0,0,-t])
 }
 disc('alloy',bronze,x,y,z+.03,.016,.01,24)
 disc('matte',oxtail,x,y,z+.036,.007,.005,14)
 // Ceramic socket, bent guard, threaded globe; all wall-mount details stay above head height.
 disc('matte',black,u,v+.073,-9.769,.097,.066,36)
 disc('alloy',0x8f856f,u,v+.073,-9.737,.081,.013,32)
 block('matte',0x464841,u,v+.087,-9.687,.065,.048,.135,.009)
 rod('alloy',0x6a6757,[u,v+.068,w],[u,v+.114,w],.079,.051,30)
 rod('matte',0x948975,[u,v+.051,w],[u,v+.073,w],.089,.085,30)
 const lens=new T.LatheGeometry([[0,-.079],[.039,-.075],[.057,-.059],[.064,-.045],[.064,.037],[.057,.055],[.044,.064],[0,.064]].map(a=>new T.Vector2(...a)),26)
 add('bulb',lens,new T.Color(3.45,1.72,.74),u,v,w)
 for(const dy of [-.045,-.002,.041]){
  add('alloy',new T.TorusGeometry(.07,.0036,5,24),0x655f4f,u,v+dy,w,[half,0,0])
 }
 for(let i=0;i<8;i++){
  const t=i*tau/8+.2,a=u+.07*Math.cos(t),b=w+.07*Math.sin(t)
  rod('matte',0x39352e,[a,v+.055,b],[a,v-.047,b],.0032,.0032,6)
  rod('matte',0x39352e,[a,v-.047,b],[u,v-.089,w],.0032,.0032,6)
 }
 rod('alloy',nickel,[u,v-.09,w],[u,v-.081,w],.016)
 for(const side of [-1,1])disc('alloy',bronze,u+side*.061,v+.065,-9.725,.007,.007,10)
 rod('matte',0x656255,[u,v+.15,-9.778],[u,3.59,-9.778],.011)
 for(let yy of [3.148,3.465]){
  block('alloy',nickel,u,yy,-9.772,.054,.017,.017)
  for(let side of [-1,1])disc('matte',black,u+side*.019,yy,-9.762,.003,.005,8)
 }

 // Refrigerator service faces are visible when walking around the back into the aisle.
 for(const p of coolerCenters) {
  // Close the deep jambs: a side view must not look straight through the gap
  // between the back liner, shelves and glass. The original chrome trim stays exposed.
  // A pressed header box brings the unchanged painted sign just proud of the door.
  block('matte',0x1c3835,p,2.593,-6.848,1.155,.268,.311,.012)
  for(const h of [2.477,2.707])block('alloy',0x9a957e,p,h,-6.692,1.098,.008,.007)
  for(const s of [-1,1]){
   disc('alloy',0x978773,p+s*.55,2.588,-6.692,.006,.005,8)
   block('matte',0x26504e,p+s*.559,1.423,-6.856,.047,2.087,.29,.006)
   block('alloy',0x99947b,p+s*.529,1.422,-6.768,.009,2.018,.091)
   for(let j=0;j<5;j++){
    const yh=.479+j*.39
    block('matte',0x586059,p+s*.514,yh-.028,-6.85,.042,.022,.212)
   }
   for(const yy of [.57,1.416,2.304]){
    block('alloy',0x777871,p+s*.54,yy,-6.689,.025,.057,.015,.003)
    disc('matte',black,p+s*.54,yy,-6.68,.004,.004,8)
   }
  }
  block('matte',0x243a35,p,2.447,-6.852,1.067,.035,.287)
  block('alloy',0x99896c,p,2.467,-6.719,1.122,.012,.027)
  block('matte',0x30362f,p,.410,-6.853,1.114,.036,.284)
  // Fine polished shelf guard wires and terminals pick up the vertical strip edge.
  for(let j=0;j<5;j++){
   const h=.48+j*.39
   rod('alloy',0x8f8f79,[p-.529,h+.045,-6.727],[p+.529,h+.045,-6.727],.0026,.0026,6)
   for(const d of [-.483,.483])block('alloy',0x8e8c78,p+d,h+.03,-6.728,.009,.039,.006)
  }
  const zr=coolerZ-.47
  block('matte',0x27302c,p,.696,zr-.002,.872,.671,.006,.002)
  block('matte',0x14201e,p,.746,zr-.006,.722,.357,.005)
  for(let i=0;i<12;i++)block('matte',0x445550,p,.585+i*.029,zr-.013,.7,.013,.018,0,[.38,0,0])
  for(const dx of [-.403,.403])for(const y of [.412,1.01])disc('alloy',nickel,p+dx,y,zr-.007,.008,.008,10)
  print('service',p+.287,1.25,zr-.0018,.212,.168,[0,Math.PI,0])
  // Condenser conduit and clipped power cord, terminating at cabinet bottom.
  const a=p-.488
  rod('matte',black,[a,.267,zr-.007],[a,1.656,zr-.007],.011)
  for(const yy of [.423,.983,1.51])block('alloy',0x858273,a,yy,zr-.011,.039,.018,.022)
  for(const yy of [1.222,1.62]){
   block('alloy',nickel,p-.455,yy,-6.68,.063,.056,.006,.002)
   for(let d of [-.022,.022])disc('matte',black,p-.455+d,yy,-6.675,.004,.004,9)
  }
  // Recessed cabinet thermometer set into the lower grille; not printed on the glass.
  block('matte',black,p+.31,.322,-6.923,.182,.078,.018,.006)
  print('therm',p+.31,.322,-6.913,.158,.057)
 }
 const a=freezer.x,b=freezer.z
 for(const dx of [-.39,.38]){
  rod('alloy',nickel,[a+dx-.055,1.027,b-.461],[a+dx+.055,1.027,b-.461],.009)
  block('alloy',0x85795e,a+dx,.937,b-.472,.095,.107,.021,.004)
 }
 for(const side of [-1,1]){
  disc('alloy',nickel,a+side*.11,.983,b+.496,.009,.006,12)
  block('alloy',0x938465,a+side*.475,.363,b+.469,.044,.066,.012,.004)
 }
 disc('alloy',nickel,a+.327,.793,b+.466,.039,.014,24)
 disc('matte',0x30332d,a+.327,.793,b+.478,.031,.012)
 block('matte',0xb5a076,a+.327,.809,b+.485,.003,.018,.003)
 for(let i=-3;i<=3;i++){
  const t=i*.586
  block('matte',0xc7b58c,a+.327+.054*Math.sin(t),.793+.054*Math.cos(t),b+.464,.003,.01,.001,0,[0,0,-t])
 }
}

function radio({add,block,rod,disc,print}) {
 // Scuffed green portable AM/FM set in the hand-width gap between bottles and coffee.
 const x=-5.536,y=1.255,z=-5.812
 for(const d of [-.133,.133])block('matte',black,x+d,y+.005,z,.056,.011,.105,.004)
 block('matte',moss,x,y+.125,z,.405,.232,.148,.016)
 block('alloy',0xb1864b,x,y+.125,z+.067,.393,.218,.015,.007)
 block('matte',0x4e3923,x,y+.124,z+.074,.377,.203,.006,.003)
 print('speaker',x-.079,y+.124,z+.0774,.214,.193)
 block('matte',0xb9a17c,x+.106,y+.123,z+.08,.151,.198,.01,.004)
 block('alloy',bronze,x+.028,y+.126,z+.081,.006,.199,.006)
 block('matte',black,x+.105,y+.175,z+.087,.142,.061,.013,.005)
 print('dial',x+.105,y+.175,z+.094,.128,.048,null,new T.Color(4.4,3.32,2.53))
 for(const dx of [.071,.138]){
  const a=x+dx,b=y+.087
  disc('alloy',bronze,a,b,z+.089,.031,.012)
  disc('matte',black,a,b,z+.103,.027,.024)
  disc('alloy',0xd5b878,a,b,z+.117,.020,.006)
  const t=dx>.1?.61:-.43
  block('matte',black,a+.012*Math.sin(t),b+.012*Math.cos(t),z+.12,.002,.012,.002,0,[0,0,-t])
 }
 for(let i=0;i<5;i++)block('matte',i===3?0x7b3222:0xdecda8,x+.063+i*.021,y+.248,z+.035,.017,i===1?.014:.021,.028,.002)
 // Pivoting carry handle; a telescoping aerial is canted away from the coffee pots.
 for(const d of [-.161,.161]){
  block('alloy',nickel,x+d,y+.269,z,.012,.065,.026,.003)
  disc('alloy',bronze,x+d,y+.252,z+.013,.009,.013,12)
 }
 block('matte',0x453428,x,y+.306,z,.335,.025,.031,.008)
 block('alloy',bronze,x,y+.309,z+.016,.301,.004,.002)
 const p=[x-.147,y+.24,z-.047],q=[x-.107,y+.44,z-.06],t=[x-.072,y+.615,z-.071]
 rod('alloy',nickel,p,q,.0041,.0032)
 rod('alloy',nickel,q,t,.002,.0016)
 disc('matte',black,...t,.005,.008,9)
 // The stamped rear case and ventilation are visible to the cashier.
 block('matte',0x26312c,x+.048,y+.073,z-.073,.252,.086,.006,.003)
 for(let i=0;i<7;i++)block('matte',0x17231d,x-.055,y+.138+i*.009,z-.0745,.168,.004,.0018)
 for(const d of [-.182,.182])for(const h of [.04,.208])disc('alloy',nickel,x+d,y+h,z-.074,.004,.005,9)
}

function checkout({add,block,rod,disc,print}) {
 const x=-3.72
 // Recessed mechanical register bezel, drawer reveal, thumb catch and fluted crank.
 const glass=-5.809
 for(const d of [-1,1]){
  block('alloy',bronze,x,1.61+d*.047,glass-.002,.393,.0045,.009,.001)
  block('alloy',bronze,x+d*.194,1.61,glass-.002,.0045,.096,.009,.001)
  for(const v of [-1,1])disc('alloy',nickel,x+d*.198,1.61+v*.052,glass-.005,.00265,.006,9)
  block('matte',black,x,1.33+d*.046,-5.639,.543,.003,.003)
  block('matte',black,x+d*.271,1.33,-5.639,.003,.092,.003)
  block('alloy',bronze,x,1.33+d*.04,-5.638,.533,.0018,.002)
  disc('alloy',bronze,x+d*.151,1.324,-5.607,.017,.011,16)
  disc('alloy',0x8f662d,x+d*.151,1.324,-5.599,.009,.008,14)
  block('matte',0x403322,x+d*.151,1.324,-5.594,.011,.002,.002,0,[0,0,d*.77])
  // Narrow machine vents on the upper housing, with an abraded brass return edge.
  for(let i=0;i<8;i++)block('matte',0x665637,x+d*.2905,1.491,-6.079+i*.016,.0015,.079,.005)
  block('alloy',bronze,x+d*.29,1.431,-5.98,.003,.004,.207)
  for(let dy of [-1,1])disc('alloy',nickel,x+d*.23,1.49+dy*.032,-5.838,.0043,.004,10)
 }
 disc('alloy',nickel,x+.226,1.328,-5.636,.022,.013,20)
 disc('matte',black,x+.226,1.328,-5.627,.017,.006,16)
 block('alloy',bronze,x+.226,1.328,-5.624,.004,.022,.002)
 block('alloy',bronze,x,1.488,-5.838,.241,.053,.008,.003)
 print('plate',x,1.488,-5.833,.236,.047)
 for(const side of [-1,1])disc('alloy',bronze,x+side*.104,1.488,-5.832,.004,.006,12)
 rod('alloy',bronze,[-3.436,1.48,-5.92],[-3.412,1.48,-5.92],.037,.029,20)
 rod('matte',black,[-3.313,1.55,-6.04],[-3.233,1.55,-6.04],.021,.021,20)
 for(let i=0;i<6;i++)rod('matte',0x503723,[-3.307+i*.013,1.55,-6.04],[-3.304+i*.013,1.55,-6.04],.022,.022,14)
 // The uncollected 51 cents below the 11:48 slip: two quarters and a penny.
 for(const [a,b,r,c] of [[-3.345,-5.604,.01215,0xd9d6c8],[-3.376,-5.637,.01215,0xe8e2d4],[-3.386,-5.585,.00952,0xbe784b]]){
  rod('alloy',c,[a,1.2551,b],[a,1.2571,b],r,r,21)
  add('ink',new T.CircleGeometry(r*.93,22),c,a,1.25738,b,[-half,0,a*53],'change')
 }
 // Small curved enamel bands sit on each urn, clear of its level indicator and tap.
 for(const [i,u] of [-5.13,-4.78].entries()){
  add('ink',new T.CylinderGeometry(.1392,.1395,.0295,12,1,true,-.269,.829),0xffffff,u,1.574,-5.76,null,'coffee'+i)
  rod('alloy',0x918269,[u,1.645,-5.76],[u,1.653,-5.76],.140,.139,30)
  rod('alloy',0x68655b,[u,1.282,-5.76],[u,1.289,-5.76],.141,.141,30)
 }
 // A wax pencil next to, not on top of, the flat handwritten note.
 const origin=[-4.364,1.172,-8.433], point=d=>[origin[0]+d*.38,origin[1],origin[2]-d*.92499]
 rod('matte',0xb5792d,point(0),point(.146),.0055,.0055,6)
 rod('alloy',nickel,point(.146),point(.159),.0058,.0058,12)
 rod('matte',0x854837,point(.159),point(.168),.0053,.0053)
 rod('matte',0xd0a568,point(0),point(-.015),.0055,.0014,6)
 rod('matte',black,point(-.015),point(-.018),.0014,.0003,6)
}

// Use the existing shelf clips and bottle-return clipboard, not extra objects in the path.
function aisle(world, b) {
 const {print}=b, {x,z,lengthScale}=displayIslands[2]
 print('returns',x-.06,1.0248,z+.164*lengthScale,.254,.191,[-half,.147,0,'YXZ'])
 // Mounts come from goods.js before batching. The original packet and its printed
 // strip rotate as one; old sources that lack the brackets need no special casing.
 world.traverse(o=>{
  for(const [a,b,c,theta,id] of o.material?.userData?.roadLabels||[])
   print('kit'+id,a,b,c,.08,.024,[0,theta,0])
 })
}


// Opposite the returns shelf: the two deliberately empty slots in the road-kit rack.
// Battery lantern off; its formed reflector only catches light from the cooler and pendants.
function roadKit({at,add,block,disc,rim,rod,print}) {
 const {x,z}=displayIslands[1], deck=1.3875
 at(x+.144,deck,z-.097,1.37,()=>{
  for(const d of [-1,1])block('matte',black,.055*d,.007,.001,.025,.014,.101,.002)
  block('matte',0xb04326,0,.084,0,.172,.149,.112,.012)
  block('matte',0x54261e,0,.021,0,.172,.008,.112,.002)
  block('alloy',0xdbbe83,0,.147,0,.174,.004,.114,.002)
  for(const d of [-1,1]){
   block('alloy',0xb39f75,.061*d,.184,0,.008,.058,.019,.003)
   block('matte',black,.06*d,.164,0,.018,.012,.033,.002)
   disc('alloy',nickel,d*.071,.033,.056,.004,.007,10)
  }
  block('matte',0x43302a,0,.211,0,.137,.021,.023,.006)
  block('matte',black,.015,.164,.007,.035,.011,.029,.003)
  block('alloy',0xdcca98,.02,.171,.011,.02,.006,.018,.001)
  disc('matte',0x262622,0,.085,.065,.072,.031,32)
  rim('alloy',0xcac7a2,0,.085,.082,.067,.006,32)
  const bowl=new T.LatheGeometry([[.062,.085],[.049,.076],[.036,.067],[.018,.059],[.009,.057]].map(a=>new T.Vector2(...a)),28)
  // Open the housing in front of the pressed reflector.
  add('alloy',bowl,0xe0ddc8,0,.085,.024,[half,0,0])
  rim('matte',black,0,.085,.108,.064,.003,32)
  rim('alloy',nickel,0,.085,.109,.067,.0032,32)
  disc('matte',0xd9c599,0,.085,.09,.011,.017,16)
  add('matte',new T.CylinderGeometry(.07,.07,.027,32,1,true),0x312f27,0,.085,.095,[half,0,0])
 })
 // Folded takeaway maps in a short painted wire stand. All copies have a paper edge.
 at(x+.159,deck,z+.136,1.49,()=>{
  block('matte',0x41372c,0,.006,0,.164,.012,.163,.003)
  for(const d of [-1,1]){
   rod('alloy',0xb28b56,[.067*d,.009,.059],[.067*d,.064,.059],.0031)
   rod('alloy',0xb28b56,[.067*d,.01,-.067],[.067*d,.171,-.067],.0031)
  }
  for(const [y,v] of [[.064,.059],[.171,-.067]])rod('alloy',0xb28b56,[-.067,y,v],[.067,y,v],.0031)
  for(let i=0;i<3;i++){
   const h=.225-i*.012,dx=(i-1)*.009,y=.012+.49*h,v=-.036+i*.024
   block('matte',0xc8b180,dx,y,v,.106,h,.007,.001,[-.21,0,0])
   print('pass',dx,y+.00085,v+.00396,.104,h-.003,[-.21,0,0])
  }
 })
}

// Small local correction for the lacquered shelf lips and checker-floor bounce absent
// from the box-only bake. Feed the existing six-direction ambient volume once, before
// the convolved room capture. No extra lights, LUT, light leaks through front glazing,
// material recompilation or per-frame sampling. Preserve the original binary atlas.
function aisleBounce({tex,min,dim,step},lamps) {
 if(tex.type!==T.HalfFloatType || lamps.length<15)return
 const {x:nx,y:ny,z:nz}=dim, data=tex.image.data
 // Source index in the common rig; centre of first reflection, diffuse return factor.
 const patches=[[9,-.894,.22,-4.79,.068],[10,2.35,.22,-5.3,.026],[12,-2.02,1.36,-7.43,.029],[14,1.77,1.44,-6.51,.108]]
 const {fromHalfFloat,toHalfFloat}=T.DataUtils
 for(let k=0;k<nz;k++){
  const z=min.z+k*step
  if(z> -4.55||z< -7.94)continue
  for(let i=0;i<nx;i++){
   const x=min.x+i*step
   if(x< -2.65||x>2.24)continue
   let inside=0
   for(const island of displayIslands){
    const dx=Math.max(0,Math.abs(x-island.x)-.452), dz=Math.max(0,Math.abs(z-island.z)-.801*island.lengthScale)
    inside=Math.max(inside,Math.max(0,1-4.6*(dx*dx+dz*dz))**2)
   }
   if(inside<.005)continue
   for(let j=1;j<ny;j++){
    const y=min.y+j*step
    if(y>2.29)break
    const mask=inside*Math.max(0,1-((y-1.167)/1.173)**2)
    const lobes=new Float32Array(18)
    for(const [id,u,v,w,f] of patches){
     const dx=u-x,dy=v-y,dz=w-z,r2=dx*dx+dy*dy+dz*dz
     const d=Math.sqrt(r2+.032),power=mask*f/(1.+.63*r2)
     const dirs=[dx,-dx,dy,-dy,dz,-dz]
     for(let a=0;a<6;a++){
      const k=power*(.4+.65*Math.max(0,dirs[a]/d))*(a===2?.39:1)
      for(let c=0;c<3;c++)lobes[a*3+c]+=k*lamps[id][3+c]
     }
    }
    for(let a=0;a<6;a++){
     const offset=4*(((a*nz+k)*ny+j)*nx+i)
     for(let c=0;c<3;c++){
      const old=fromHalfFloat(data[offset+c])
      data[offset+c]=toHalfFloat(old+Math.min(old*1.18,lobes[a*3+c]))
     }
    }
   }
  }
 }
 tex.needsUpdate=true
}

export function afterhours({world,scene,PROBES}) {
 aisleBounce(PROBES,scene.lamps)
 pendants(world)
 const {cells,map}=printStock()
 const paints={
  matte:new T.MeshStandardMaterial({roughness:.53,metalness:.05,vertexColors:true}),
  alloy:new T.MeshStandardMaterial({roughness:.325,metalness:.64,vertexColors:true}),
  ink:new T.MeshStandardMaterial({roughness:.65,vertexColors:true,map}),
  bulb:new T.MeshBasicMaterial({vertexColors:true})
 }
 paints.matte.userData.finish='cabinet'
 paints.ink.userData.finish='paper'
 paints.alloy.userData.glass=true // station's in-room, box-corrected probe, never the outside field
 paints.alloy.userData.nfShopMetal=true
 const right=bench(world,cells,paints,'Cold storage'),left=bench(world,cells,paints,'Counter')
 bay(right);aisle(world,right);roadKit(right);right.flush()
 radio(left);checkout(left);sinkStation(left);left.flush()
 coldGlass(world)
}
