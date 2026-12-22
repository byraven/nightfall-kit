// County-road shoulder and the west service cabinet. All details stand inside
// the old fence/cabinet footprints; the walkable slab is unaltered.
// Separate fixed seeded details do not disturb the original scene's random sequence.
import * as T from 'three';
export function westFence({box,cyl,metal,art,col,tube,mesh}) {
 let seed=0x5f77ac2b
 const n=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const timbers=[0x584635,0x63513c,0x4f4337].map(c=>{
   const m=metal(c,.72,0);m.userData.finish='timber';m.bumpScale=.00057;return m
 })
 const socket=metal(0x413835,.83,.17), galv=metal(0x797c70,.48,.41)
 const dry=metal(0x756047,.80,0);dry.userData.finish='paper'
 const reflect=metal(0x824b34,.39,.0);reflect.userData.finish='ceramic'
 const bent=metal(0x63594b,.83,0);bent.userData.finish='porousStone'
 const postX=-9.80
 const centers=[-6.48,-5,-1,2,5,8,9.62]
 for(let j=0;j<centers.length;j++){
   const z=centers[j], x=postX+(n()-.5)*.044, top=1.288+(n()-.5)*.12, skew=(n()-.53)*.102
   const p=box(x,top*.5,z,.15,top,.175,timbers[j%3],.010)
   p.rotation.z=skew;p.rotation.y=(n()-.5)*.10
   const topPiece=box(x-.45*top*skew,top-.001,z,.149,.014,.174,dry,.006);topPiece.rotation.z=skew
   box(x, .037,z,.246,.060,.242,bent,.018).rotation.y=skew
   for(let [i,y] of [.426,.958].entries()){
     const plate=box(x+.081,y,z,.015,.079,.151,socket,.006);plate.rotation.y=.16*(j===4?-1:1)
     for(let k of [-1,1]){
       const washer=cyl(x+.093,y+k*.025,z+k*.046,.013,.010,galv);washer.rotation.z=Math.PI/2
     }
     // Sun-checked old nail stain beneath its original tabs.
     box(x+.090,y-.045,z+.041,.01,.023,.012,dry,.002)
   }
   if(j===2||j===4){
     const y=top-.169, rail=box(x+.080,y,z,.020,.077,.061,galv,.006)
     rail.rotation.x=(j===4?.135:-.102)
     const cast=box(x+.094,y,z,.021,.064,.051,reflect,.007)
     cast.rotation.x=rail.rotation.x
   }
 }
 // Rails are separate pieces, with cut ends at their actual fasteners. No double
 // rails crossing each other, no seamless stock beam. Keep the signature left silhouette.
 for(let j=0;j<centers.length-1;j++)for(let [k,h] of [.435,.978].entries()){
   const z0=centers[j]+.044,z1=centers[j+1]-.070, z=(z0+z1)*.5
   const u=(n()-.5)*.116,y=h+u,dep=z1-z0
   const member=box(postX+.012,y,z,.091,.121+(n()-.5)*.022,dep,timbers[(j+k+1)%3],.008)
   member.rotation.x=(n()-.5)*.032
   const pale=box(postX+.036,y+.054,z+.082,.028,.008,dep*.713,dry,.003)
   pale.rotation.x=member.rotation.x;pale.position.y+=.012
 }
 // No target-grade prop scatter: pine duff, mineral flakes and rock rest
 // exactly along the erosion line. Main walking corridor stays flush.
 const pos=[],uv=[],colors=[],indices=[]
 function chip(x,z,r,h,warm,j){
   const i=pos.length/3, shift=n()*.57
   const c=[.088+warm*.068,.094+warm*.034,.089+warm*.032]
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3+shift
    const d=r*(.69+.38*n())
    pos.push(x+Math.cos(a)*d, h*(.14+.24*n()), z+Math.sin(a)*d)
    uv.push(.39+.32*Math.cos(a),.42+.36*Math.sin(a))
    colors.push(...c.map(v=>v*(.45+n()*.41)))
   }
   pos.push(x-r*.32,h,z+r*.09);uv.push(.20,.52)
   colors.push(...c.map(v=>v*(.94+n()*.41)))
   for(let k=0;k<6;k++)indices.push(i+6,i+(k+1)%6,i+k)
 }
 for(let j=0;j<380;j++){
   const z=-3.68+n()*14.21,x=-8.23-n()**1.67*1.47
   const fence=Math.max(0,(-8.23-x)/1.47)
   chip(x,z,.011+n()**2.9*.056,.003+n()**2*.018,.27+.69*fence,j)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 const d=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.83})
 d.userData.finish='porousStone';mesh(g,d,0,0,0)
}
export function airWater({box,cyl,metal,art,col,tube}) {
 const x=-7.1,z=-3.33, wall=-3.23
 const cast=metal(0x413c34,.77,.25)
 const skin=metal(0x5e766a,.45,.22);skin.userData.finish='facadeEnamel'
 const scar=metal(0x684432,.68,.32);scar.userData.finish='trimMetal'
 const zinc=metal(0x898884,.36,.54), rub=metal(0x242820,.91,0)
 const gauge=metal(0xd4c19c,.56,0);gauge.userData.finish='ceramic'
 const glass=new T.MeshPhysicalMaterial({color:0xbdb5a3,roughness:.21,metalness:0,transparent:true,
  opacity:.11,ior:1.48,depthWrite:false})
 glass.userData.glass=true
 const ring=metal(0x8c7553,.36,.61);ring.userData.finish='trimMetal'
 const cotter=metal(0xc1aa7b,.43,.44);cotter.userData.finish='trimMetal'
 // Existing air cabinet foot print x[-7.515,-6.685], z[-3.695,-2.965].
 box(x,.130,z,.821,.255,.722,cast,.027);box(x,.558,z,.827,.777,.718,skin,.033)
 box(x,.510,-2.970,.729,.686,.044,skin,.017)
 box(x,.518,-2.946,.642,.622,.010,scar,.007)
 box(x,.518,-2.937,.617,.592,.018,skin,.010)
 box(x,.968,z,.865,.055,.755,zinc,.026)
 box(x,.994,z+.009,.776,.013,.666,skin,.004)
 for(let i=0;i<8;i++){
  const y=.244+.038*i
  box(x+.083,y,-2.919,.285,.020,.013,rub,.005)
  box(x+.083,y+.008,-2.907,.274,.008,.018,skin,.004)
 }
 for(const s of [-1,1])for(const y of [.218,.811]){
  const bolt=cyl(x+s*.286,y,-2.914,.014,.010,scar);bolt.rotation.x=Math.PI/2
  box(x+s*.286,y,-2.907,.015,.0017,.0015,rub).rotation.z=s*.32
 }
 const face=x+.092
 for(const [r,depth,m] of [[.117,-2.914,scar],[.108,-2.895,zinc],[.097,-2.889,rub],[.091,-2.882,gauge],[.088,-2.878,glass]]){
   const rim=cyl(face,.692,depth,r,.019,m)
   rim.geometry.dispose()
   rim.geometry=new T.CylinderGeometry(r,r,.019,64)
   rim.rotation.x=Math.PI/2
 }
 art(face,.692,-2.872,.178,.178,(c,w,h)=>{
   const u=w/2,v=h/2
   c.clearRect(0,0,w,h)
   c.beginPath();c.arc(u,v,.088,0,Math.PI*2);c.fillStyle='#c5af82';c.fill()
   c.strokeStyle='#4b493e';c.lineWidth=.0014
   for(let i=0;i<31;i++){
     const a=i*.147+2.55,co=Math.cos(a),si=Math.sin(a),inner=i%5===0?.058:.067
     c.beginPath();c.moveTo(u+co*.078,v+si*.078);c.lineTo(u+co*inner,v+si*inner);c.stroke()
   }
   c.fillStyle='#322c22';c.textAlign='center';c.font='bold 0.014px Menlo'
   for(let [a,y,v] of [[-.049,-.011,'0'],[-.032,-.031,'20'],[0,-.043,'40'],[.029,-.031,'60'],[.051,-.011,'80']])c.fillText(v,u+a,h/2+y)
   c.font='bold 0.012px Menlo';c.fillText('PSI',u,v+.039)
   c.strokeStyle='#732c1c';c.lineWidth=.0025;c.beginPath();c.moveTo(u-.012,v+.008);c.lineTo(u-.026,v-.054);c.stroke()
   c.fillStyle='#40372a';c.beginPath();c.arc(u,v,.006,0,Math.PI*2);c.fill()
 },col(.40,.36,.28),512).material.side=T.FrontSide
 // Coiled black hose restrained to the cabinet's left, with a real return hook.
 const P=x-.241
 for(let j=0;j<3;j++){
   const coords=Array.from({length:13},(_,i)=>{
    const a=i*Math.PI/6
    return [P+.079*Math.sin(a)+j*.016,.51+.244*Math.cos(a),-2.917+.022*j-.012*Math.sin(a)]
   })
   const hose=tube(coords,.0108,rub), curve=hose.geometry.parameters.path
   hose.geometry.dispose();hose.geometry=new T.TubeGeometry(curve,56,.0108,14,false)
 }
 tube([[x-.289,.734,-2.945],[x-.319,.743,-2.905],[x-.324,.705,-2.875]],.012,zinc)
 tube([[x-.255,.552,-2.876],[x-.228,.534,-2.861],[x-.175,.559,-2.858]],.012,ring)
 // Bare rubs where the hose actually meets its stamped hook.
 for(const [dx,y,v,a] of [[-.304,.717,-2.886,.23],[-.247,.546,-2.877,.31]]){
  const m=box(x+dx,y,v,.027,.013,.012,cotter,.004);m.rotation.z=a
 }
 for(const [dx,y] of [[-.062,.758],[.065,.624]]){
   const screw=cyl(face+dx,y,-2.885,.0086,.014,cotter);screw.rotation.x=Math.PI/2
   box(face+dx,y,-2.876,.010,.0015,.003,rub,.0005).rotation.z=.37
 }
 // Closed freshwater tap in the right lower recess.
 const tap=cyl(x+.288,.361,-2.901,.029,.069,ring);tap.rotation.x=Math.PI/2
 tube([[x+.288,.36,-2.877],[x+.291,.354,-2.850],[x+.302,.321,-2.836]],.014,ring)
 box(x+.288,.391,-2.87,.086,.012,.019,zinc,.006)
 // Decades-old porcelain stencil, not lit or copied from the reference.
 const u=x-.04,v=1.106,g=wall+.056
 // Iron oxide starts under the actual spigot and follows the side seam,
 // with a dry centre and thin lower discharge. This is diffuse weathering.
 art(x+.286,.235,-2.925,.077,.207,(c,w,h)=>{
  const paint=c.createLinearGradient(0,0,0,h)
  paint.addColorStop(0,'#a16b3944');paint.addColorStop(.24,'#713721b9')
  paint.addColorStop(.67,'#65372068');paint.addColorStop(1,'#392c2100')
  c.fillStyle=paint
  for(let i=0;i<5;i++){
   const dx=(i-2)*w*.087,y0=((i*11)%7)*h*.032
   c.beginPath();c.moveTo(w*.47+dx,y0)
   c.bezierCurveTo(w*.71+dx,h*.44,w*.42+dx,h*.73,w*.50+dx,h*(.88+i*.023))
   c.bezierCurveTo(w*.45+dx,h*.71,w*.49+dx,h*.4,w*.38+dx,y0)
   c.closePath();c.fill()
  }
 },col(.38,.34,.278),384).material.side=T.FrontSide
 // Riveted into the cabinet rather than hanging in front of glazing.
 for(const dx of [-.275,.275]){
   box(u+dx,1.026,wall-.007,.029,.149,.044,scar,.007)
   box(u+dx,.997,wall-.011,.078,.010,.117,scar,.005)
 }
 box(u,v,wall+.019,.72,.221,.047,cast,.020)
 box(u,v,wall+.044,.682,.188,.016,skin,.016)
 art(u,v,g,.651,.166,(c,w,h)=>{
   const C=c.createLinearGradient(0,0,0,h)
   C.addColorStop(0,'#beb08e');C.addColorStop(.55,'#d5c4a0');C.addColorStop(1,'#a89b79')
   c.fillStyle=C;c.fillRect(0,0,w,h)
   c.strokeStyle='#435748';c.lineWidth=.0028;c.strokeRect(.006,.008,w-.012,h-.016)
   c.textAlign='center';c.fillStyle='#34453a';c.font='bold 0.062px Georgia';c.fillText('AIR · WATER',w/2,.085,w-.068)
   c.fillStyle='#405143';c.font='0.021px Menlo';c.fillText('CHECK PRESSURE COLD',w/2,.133,w-.065)
   const d=(i,k)=>.5+.5*Math.sin(127.3*i+63.271*k)
   for(let i=0;i<137;i++){
    const x=d(i,6)*w,y=d(i,9)*h,r=.00027+.0016*d(i,3)**5
    if(i%4&&Math.min(x,w-x,y,h-y)>.017)continue
    c.fillStyle=i%3?'#070a07a8':'#beab7676'
    c.beginPath();c.ellipse(x,y,r,r*.6,i,0,6.2832);c.fill()
   }
 },col(.46,.43,.37),1024).material.side=T.FrontSide
 for(const s of [-1,1]){
  const k=cyl(u+s*.321,v,g,.006,.006,zinc);k.rotation.x=Math.PI/2
 }
}


// West return sits in the original wall envelope. Nothing protrudes into the
// 1.09 m fenced lane; the right edge of all new parts is inside x=-8.548.
export function westReturn({box,cyl,metal,tube,mesh,art,col}) {
 const ox=metal(0x414e4a,.61,.22)
 ox.userData.finish='facadeEnamel';ox.bumpScale=.00062
 const olive=metal(0x566259,.45,.38)
 olive.userData.finish='trimMetal';olive.bumpScale=.00061
 const dull=metal(0x54554a,.74,.21), used=metal(0x57443a,.76,.12)
 const black=metal(0x242a26,.88,.03)
 const pale=metal(0x71766c,.47,.36)
 pale.userData.finish='trimMetal'
 // Deep lapped flashing over the lower wall, with folded upper lips and actual
 // daylight-deep joins; no photo pasted onto the entire wall.
 const n=34,start=-9.76, step=.166
 for(let i=0;i<n;i++){
   const z=start+step*(i+.5), width=step-.004
   const strain=.009*Math.sin(i*9.718)+.012*Math.sin(i*2.9)
   box(-8.514,.448+strain,z,.023,.504,width,ox,.006)
   box(-8.533,.468+strain,z+width*.448,.012,.507,.020,i%4===1?dull:ox,.003)
   if(i%3===0)for(const y of [.231,.689]){
     const pin=cyl(-8.538,y,z,.0068,.007,pale);pin.rotation.z=Math.PI*.5
   }
 }
 for(const [y,w,d] of [[.225,.034,.038],[.704,.030,.026],[.726,.043,.032]]){
   box(-8.523,y,-6.939,w,d,5.676,olive,.004)
 }
 // Damp lower trim wraps the corner and resolves the old disconnected wall.
 const topZ=-4.078
 box(-8.523,1.805,topZ,.046,3.231,.061,olive,.006)
 box(-8.486,1.809,-4.048,.084,3.241,.029,ox,.006)
 for(const y of [.396,1.264,2.158,2.943,3.418]){
   const p=cyl(-8.545,y,topZ,.0092,.006,pale);p.rotation.z=Math.PI*.5
 }
 // A service return hood covers a louvered slit rather than advertising a false
 // door. Flat back fits in the wall; brushed seams catch only real light.
 const z=-5.61, y=2.228
 box(-8.511,y,z,.030,.268,.531,used,.012)
 box(-8.533,y,z,.015,.224,.476,black,.004)
 for(let j=0;j<5;j++){
   const b=box(-8.542,y-.082+j*.039,z,.015,.019,.458,j%2?ox:olive,.005)
   b.rotation.z=-.30
 }
 box(-8.531,y+.138,z,.029,.058,.556,dull,.009)
 for(const v of [-.231,.231]){
  const p=cyl(-8.542,y+.099,z+v,.0085,.0065,pale);p.rotation.z=Math.PI*.5
 }
 // Old thin conductor permits access along the weatherboard with the same
 // clearance. Offset joint and clips hold it around a real termination box.
 const ux=-8.532, uz=-6.81
 tube([[ux,3.36,uz-.029],[ux,2.93,uz],[ux,1.933,uz],
      [ux,1.779,uz+.054],[ux,1.529,uz+.061],[ux,1.391,uz+.061]],.011,used)
 box(-8.516,1.307,uz+.06,.057,.149,.191,ox,.008)
 box(-8.542,1.307,uz+.06,.012,.119,.155,olive,.006)
 for(let k=0;k<4;k++)box(-8.55,1.282+k*.02,uz+.060,.004,.003,.092,black,.001)
 for(const h of [1.655,2.496,3.103])box(-8.535,h,uz,.025,.026,.062,dull,.003)
 for(const dy of [1.262,1.355]){
  const s=cyl(-8.547,dy,uz+.098,.0079,.007,pale);s.rotation.z=Math.PI*.5
 }
 const runoff=art(-8.503,1.005,uz+.06,.101,.511,(c,w,h)=>{
   const fade=c.createLinearGradient(0,0,0,h)
   fade.addColorStop(0,'#12191236');fade.addColorStop(.170,'#44261894')
   fade.addColorStop(.561,'#67463765');fade.addColorStop(.85,'#87573743');fade.addColorStop(1,'#55403200')
   c.fillStyle=fade
   for(let i=0;i<7;i++){
    const x=w*(.45+.055*(i-3)),r=w*(.02+.03*Math.abs(Math.sin(i*17.21)))
    c.beginPath();c.moveTo(x-r,h*.02)
    for(let j=1;j<=12;j++)c.lineTo(x-r*(1-j*.065)+w*.07*Math.sin(j*.39+i*.93),j*h/12)
    for(let j=12;j>=0;j--)c.lineTo(x+r*(1-j*.068)+w*.07*Math.sin(j*.39+i*.93),j*h/12)
    c.closePath();c.fill()
   }
 },col(.26,.252,.221),256)
 runoff.rotation.y=-Math.PI*.5;runoff.material.side=T.FrontSide
}


// Left-side service props use a preformed hollow sidewall and tread cut
// into the geometry, not doubled torus rings. Bounds match existing props.
export function spentTyres({cyl,metal}){
 const stock=metal(0x383b34,.61,0)
 const rubber=new T.MeshPhysicalMaterial({color:stock.color,roughness:stock.roughness,metalness:0,
   clearcoat:.070,clearcoatRoughness:.51,ior:1.49,vertexColors:true,bumpMap:stock.bumpMap,bumpScale:.00048})
 stock.dispose()
 rubber.userData.finish='rubber'
 // Uses the existing west pump cube (brushed casing/scene surroundings), not a new light.
 rubber.userData.pumpProbe='diesel';rubber.userData.probeSkip=true;rubber.userData.pumpEnvIntensity=.69
 const cross=[
   [.183,.034],[.188,.057],[.202,.077],[.225,.088],[.251,.091],
   [.276,.085],[.307,.087],[.339,.081],[.359,.066],[.371,.048],
   [.375,.037],[.370,.031],[.369,.021],[.376,.015],[.377,.004],
   [.371,0],[.370,-.010],[.376,-.014],[.375,-.025],
   [.368,-.031],[.368,-.041],[.373,-.049],[.361,-.066],
   [.341,-.082],[.307,-.087],[.278,-.089],[.252,-.090],[.227,-.089],
   [.203,-.077],[.191,-.058],[.184,-.031],[.182,0],[.183,.034]
 ]
 const n=264
 const fract=x=>x-Math.floor(x)
 for(let k=0;k<2;k++){
  const position=[],color=[],uv=[],index=[]
  for(let j=0;j<cross.length;j++)for(let i=0;i<=n;i++){
   let [r,y]=cross[j]
   const u=i/n,a=u*Math.PI*2
   // Subtle sag on the bottom half and alternating tread channel/land blocks.
   if(j>=8&&j<=23){
    const a0=fract(u*44+(j<=15?j*.213:-j*.213)+k*.207)
    const chip=.0042*Math.exp(-Math.pow(Math.min(a0,1-a0)*10,2))
    r-=chip*(j>=9&&j<=22?1:.37)
   }
   const swell=.0015*Math.sin(a*16+k*2.1)+.0013*Math.sin(a*3+k*.79)
   const tone=.64+.21*Math.sin(a*7+k*.311)+.080*Math.cos(a*137+j*.9)
   const chalk=.13*Math.max(0,Math.cos(a*4+j*.37))*Math.exp(-Math.pow((j-4)*.82,2))
   position.push((r+swell)*Math.cos(a),y+swell*.31,(r+swell)*Math.sin(a))
   color.push(tone+chalk,tone+chalk*.94,tone+chalk*.81);uv.push(u,j/(cross.length-1))
   if(j&&i){const d=position.length/3-1,b=d-n-1;index.push(b-1,b,d,b-1,d,d-1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
  const norm=g.attributes.normal
  const u=new T.Vector3(),v=new T.Vector3()
  for(let j=0;j<cross.length;j++){
    const x=j*(n+1),z=x+n
    u.fromBufferAttribute(norm,x);v.fromBufferAttribute(norm,z);u.add(v).normalize()
    norm.setXYZ(x,u.x,u.y,u.z);norm.setXYZ(z,u.x,u.y,u.z)
  }
  const t=cyl(-7.95,.115+k*.211,-2.81,.324,.19,rubber)
  t.geometry.dispose();t.geometry=g;t.rotation.y=k*.14
  t.rotation.z=k*.015
 }
}

export function cautionCones({box,cyl,metal}){
 const vinyl=metal(0xffffff,.73,0);vinyl.vertexColors=true;vinyl.userData.finish='paper'
 const boot=metal(0x312d25,.92,0);boot.userData.finish='rubber'
 const sections=[
  [.052,.158,false],[.071,.157,false],[.103,.145,false],
  [.190,.127,false],[.206,.123,false],[.207,.123,true],[.284,.102,true],[.285,.102,false],
  [.348,.091,false],[.371,.084,false],[.372,.084,true],[.436,.068,true],[.437,.068,false],
  [.484,.060,false],[.555,.041,false],[.591,.036,false],[.596,.032,false],[.592,.022,false],[.572,.020,false]
 ]
 for(const [j,x] of [-8.783,6.13].entries()){
  box(x,.026,-1.88,.391,.05,.397,boot,.019)
  const pos=[],uv=[],color=[],idx=[],n=52
  for(let v=0;v<sections.length;v++)for(let i=0;i<=n;i++){
   const [y,r,band]=sections[v],p=i/n,a=2*Math.PI*p
   const wobble=1+.022*Math.cos(a*3+.4*j)+.015*Math.sin(a*7+.02*v)
   const shift=.021*Math.pow(Math.max(0,y-.11),1.5)/.33
   pos.push(x+r*wobble*Math.cos(a)+shift,y,-1.88+r*wobble*Math.sin(a)+shift*Math.sin(j*2.7-1))
   const mud=.58+.36*Math.min(1,y/.217)+.11*Math.sin(a*9+v*.89)
   const c=band?[.63,.565,.413]:[.42,.074,.029]
   color.push(...c.map(k=>k*mud))
   uv.push(p,y/.596)
   if(i&&v){const d=pos.length/3-1,b=d-n-1;idx.push(b-1,d,b,b-1,d-1,d)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const c=cyl(0,0,0,.127,.55,vinyl);c.geometry.dispose();c.geometry=g
 }
}

