import * as T from 'three'
// Twin pressed-metal cabinets, rounded shoulder and serviceable meter housing.
export function dispensers({box,cyl,print,label,metal,tube,cream,iron:baseIron,black:baseBlack,silver,brass:baseBrass,col,light,art,rnd}){

  const digitsCanvas=document.createElement('canvas')
  digitsCanvas.width=1280;digitsCanvas.height=168
  const d=digitsCanvas.getContext('2d')
  for(let j=0;j<10;j++){
   const X=j*128,grad=d.createLinearGradient(0,0,0,168)
   for(const [pos,c] of [[0,'#17140f'],[.27,'#2c281e'],[.51,'#3d392d'],[1,'#100e0b']])grad.addColorStop(pos,c)
   d.fillStyle=grad;d.fillRect(X,0,128,168)
   d.textAlign='center';d.textBaseline='middle';d.font='bold 120px Menlo'
   d.fillStyle='#877660';d.fillText(String(j),X+62,95,90)
   d.fillStyle='#e9d4a3';d.fillText(String(j),X+61,93,89)
   d.fillStyle='#a48f5350';d.fillRect(X+8,9,1,150);d.fillRect(X+119,15,1,143)
   for(let i=0;i<72;i++){
    d.fillStyle=i%2?'#231e163f':'#a88c5726'
    d.beginPath();d.ellipse(X+3+(i*57+j*37)%122,(i*117+j*17)%167,.38+(i%6)*.094,.41+(i%4)*.24,i*31+j*7,0,6.2832);d.fill()
   }
  }
  const digits=new T.CanvasTexture(digitsCanvas);digits.colorSpace=T.SRGBColorSpace;digits.anisotropy=12
 const disc=(x,y,z,r,m,d=.012)=>{const o=cyl(x,y,z,r,d,m);o.rotation.x=Math.PI/2;return o}
 for(let x of [-3.35,2.35]){
  const diesel=x<0, probeID=diesel?'diesel':'unleaded'
  const owned=m=>{m.userData.pumpProbe=probeID;m.userData.probeSkip=true;return m}
  const iron=owned(baseIron.clone()),black=owned(baseBlack.clone())
  const silver=owned(metal(0x9b988a,.30,.65)),brass=owned(baseBrass.clone())
  const marked=(...args)=>{const o=print(...args);owned(o.material);return o}
  const shell=(c,r=.34)=>{let m=owned(metal(c,r,.34));m.userData.enamel=true;m.bumpScale=.003;return m}
  const ivory=shell(0xfce4b9),trim=owned(metal(0x69513d,.51,.46)),graphite=owned(metal(0x242526,.58,0))
  const nickel=owned(metal(0xada990,.24,.71)),warmMetal=owned(metal(0x977a49,.42,.56))
  const neoprene=owned(metal(0x1e211f,.78,0)),rubber=owned(metal(0x171919,.72,0))
  const paint=shell(diesel?0x29516b:0xba3121,diesel?.39:.331)
  const nozzlePaint=owned(metal(diesel?0x315166:0x983325,.56,.23))
  box(x,.225,0,1.014,.12,.754,iron,.04)
  box(x,.286,0,.973,.028,.71,silver,.012)
  box(x,.698,0,.942,.85,.682,paint,.065)
  box(x,1.55,0,.943,.931,.681,ivory,.08)
  box(x,1.974,0,.974,.309,.704,paint,.123)
  box(x,1.91,0,.98,.046,.715,silver,.021)
  box(x,1.109,0,.962,.038,.694,trim,.015)
  for(let side of [-1,1]){
   box(x+side*.428,1.092,0,.104,1.64,.688,paint,.041)
   box(x+side*.389,.714,.336,.014,.739,.016,brass,.004)
   for(let y of [.333,1.04,1.172,1.832])disc(x+side*.357,y,.353,.011,silver)
  }

  // Casings retain the silhouette and base. Finite moulding, real folds and exposed service rebates
  // break highlights where installers would handle a pump, rather than scattering generic scratches.
  box(x,.353,0,.933,.046,.671,neoprene,.012)
  box(x,.371,.344,.905,.018,.022,trim,.004)
  for(const q of [-1,1]){
   box(x+q*.449,.722,.329,.033,.648,.055,paint,.007)
   box(x+q*.429,.718,.363,.009,.609,.013,trim,.002)
   for(const y of [.382,1.093])disc(x+q*.414,y,.369,.008,nickel,.006)
   box(x+q*.453,1.98,.299,.018,.119,.077,paint,.007)
   box(x+q*.487,1.910,0,.018,.016,.597,nickel,.003)
  }
  box(x,1.934,.347,.836,.021,.022,neoprene,.004)
  box(x,1.948,.356,.823,.008,.017,nickel,.003)
  for(const q of [-1,1]){
   box(x+q*.335,.293,.362,.091,.026,.045,nickel,.006)
   const bolt=cyl(x+q*.335,.312,.364,.016,.012,warmMetal)
   bolt.geometry.dispose();bolt.geometry=new T.CylinderGeometry(.016,.016,.012,6)
  }

  // Cast bezel and recessed instrument well. A curved acrylic face physically stands in front of
  // separately curved number drums instead of baking the whole meter and its highlights on a decal.
  box(x,1.518,.340,.804,.641,.074,trim,.03)
  box(x,1.518,.375,.722,.581,.018,graphite,.015)
  for(const s of [-1,1]){
   box(x+s*.372,1.518,.388,.039,.60,.046,silver,.007)
   box(x,1.518+s*.289,.388,.746,.037,.048,silver,.008)
   box(x+s*.344,1.518,.402,.019,.562,.018,neoprene,.005)
   box(x,1.518+s*.271,.402,.698,.017,.019,neoprene,.004)
   box(x+s*.382,1.518,.413,.005,.561,.008,nickel,.001)
   box(x,1.518+s*.301,.407,.676,.006,.009,nickel,.001)
  }
  const drumInk=owned(new T.MeshStandardMaterial({map:digits,roughness:.61,
     emissive:0xffdfae,emissiveMap:digits,emissiveIntensity:.53,metalness:0}))
  drumInk.userData.finish='paper'
  for(const [row,readY,titleY] of [[0,1.612,1.723],[1,1.387,1.498]]){
   const value=(diesel?['00545','00341']:['02449','01361'])[row]
   box(x,readY,.380,.568,.156,.013,neoprene,.009)
   box(x,readY+.062,.392,.547,.012,.017,graphite,.004)
   box(x,readY-.061,.393,.547,.014,.015,graphite,.004)
   for(let j=0;j<5;j++){
    const u=x+(j-2)*.095, radius=.048, w=.087,h=.099
    const roller=box(u,readY,.387,w,h,.001,drumInk)
    roller.geometry.dispose()
    roller.geometry=new T.PlaneGeometry(w,h,1,12)
    const p=roller.geometry.attributes.position,uv=roller.geometry.attributes.uv
    const tile=Number(value[j])
    for(let k=0;k<p.count;k++){
     const s=p.getY(k)/h*2
     p.setZ(k,.0104*(1-s*s))
     uv.setX(k,(tile*128+6+uv.getX(k)*116)/1280)
    }
    roller.geometry.computeVertexNormals()
    for(const s of [-1,1])box(u+s*radius,readY,.397,.007,.105,.007,graphite,.002)
    for(let k=0;k<4;k++)box(u+.034,readY-.033+k*.022,.394,.005,.002,.003,trim)
   }
   // A small vitreous inlay in the brass bezel. Sale digits read as 024.49,
   // matching the register; no electronic emission on a mechanical meter.
   disc(x+.0475,readY-.028,.402,.0094,warmMetal,.003)
   disc(x+.0475,readY-.028,.404,.0074,ivory,.002)
   box(x,titleY,.381,.579,.062,.019,ivory,.008)
   marked(x,titleY,.394,.559,.051,(r,t,H)=>{
    r(0,0,600,H,'#cfa674');t(row?'GALLONS':'SALE',300,H*.82,H*.73,'#33281d',432,'Menlo')
    t(row?'US':'$',78,H*.77,H*.48,'#64513c',100,'Menlo')
   },.81,'meter')
  }
  box(x,1.548,.401,.651,.009,.014,neoprene,.002)
  box(x,1.279,.389,.633,.025,.012,trim,.004)
  marked(x,1.279,.397,.606,.023,(r,t,H)=>{
   r(0,0,600,H,'#44372b')
   t('CERTIFIED   •   NET VOLUME AT 60°F',300,H*.78,H*.69,'#d9bf91',575,'Menlo')
  },.49,'meter')
  for(const sign of [-1,1])for(const y of [1.258,1.773]){
   disc(x+sign*.355,y,.419,.012,warmMetal,.008)
   box(x+sign*.355,y,.423,.013,.002,.004,graphite)
  }
  const glazing=owned(new T.MeshPhysicalMaterial({color:0xaea78e,transparent:true,opacity:.09,
     metalness:0,roughness:.15,ior:1.46,depthWrite:false,forceSinglePass:true}))
  glazing.userData.glass=true
  glazing.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 nfMeterUV;\n'+s.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\nnfMeterUV=uv;')
   s.fragmentShader='varying vec2 nfMeterUV;\n'+s.fragmentShader
     .replace('#include <opaque_fragment>',[
      'vec2 meterRim=min(nfMeterUV,1.-nfMeterUV);',
      'float meterEdge=1.-smoothstep(.006,.078,min(meterRim.x,meterRim.y));',
      'float meterF=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);',
      'float meterDust=pow(.5+.5*sin(dot(nfMeterUV,vec2(163.2,194.1))),9.)*.018;',
      'diffuseColor.a=clamp(.048+.19*meterEdge+.34*meterF+meterDust,.046,.48);',
      '#include <opaque_fragment>'].join('\n'))
  }
  const pane=box(x,1.520,.412,.704,.553,.001,glazing)
  pane.geometry.dispose();pane.geometry=new T.PlaneGeometry(.704,.553,10,11)
  const panePos=pane.geometry.attributes.position
  for(let k=0;k<panePos.count;k++){
   const u=panePos.getX(k)/.352,v=panePos.getY(k)/.2765
   panePos.setZ(k,.0094*(1-u*u)*(1-v*v)+.0019*(v+1))
  }
  pane.geometry.computeVertexNormals()
  if(diesel){
   const chip=owned(new T.MeshStandardMaterial({color:0x778279,roughness:.74,transparent:true,
    opacity:.20,depthWrite:false,forceSinglePass:true}))
   for(let i=0;i<4;i++){
    const x0=x-.277,y0=1.330
    tube([[x0,y0,.418],[x0+.021+i*.007,y0+.028,.421],[x0+.038+i*.019,y0+.052-i*.003,.423]],.0013,chip)
   }
  }
  // The global station PRNG also lays out the shop stock, trees, and road wetness after this.
  // Retire exactly the old meter texture's random budget before the unchanged body labels.
  const inkNoise=(w,h)=>5*Math.ceil(600*h/w*7)
  const oldMeter=inkNoise(.691,.534)+10+650*3+(diesel?60:0)
  const nowMeter=2*inkNoise(.559,.051)+inkNoise(.606,.023)
  for(let n=nowMeter;n<oldMeter;n++)rnd()
  marked(x,1.98,.36,.45,.081,(r,t,H)=>{r(0,0,600,H,'#322620');t('N I G H T F A L L',300,76,56)},.51)
  marked(x,.859,.343,.708,.222,(r,t,H,a)=>{
   a.strokeStyle='#f4dbab';a.lineWidth=6;a.beginPath();a.roundRect(8,7,584,H-14,21);a.stroke()
   t(diesel?'DIESEL':'UNLEADED',300,H*.71,122,'#ffe4bc',537,'Arial Narrow')
  },.56)
  marked(x,.565,.344,.261,.258,(r,t,H,a)=>{
   a.strokeStyle='#ebcc94';a.lineWidth=16;a.beginPath();a.arc(300,300,269,0,7);a.stroke()
   if(diesel){for(let j=0;j<3;j++){a.fillStyle='#ffe2ac';a.beginPath();a.moveTo(64+j*105,374+j*32);a.lineTo(314+j*105,131+j*32);a.lineTo(362+j*105,157+j*32);a.lineTo(112+j*105,407+j*32);a.fill()}}
   else t('★',300,458,456,'#ffdfac',512,'Arial')
  },.39)
  marked(x+.216,.381,.345,.231,.065,(r,t,H)=>{r(0,0,600,H,'#382c25');t('BYRAVEN',300,83,78,'#b6a88b');t('MODEL 71  /  No. 4063',300,134,32)},.29)
  disc(x+.19,1.16,.35,.045,brass)
  disc(x+.19,1.16,.359,.021,graphite)
  box(x+.19,1.15,.367,.012,.031,.007,black)
  // Service hinge knuckles, mechanical reset spindle and inspection seal
  for(let y of [.437,.962]){
   box(x-.394,y,.354,.059,.109,.011,trim,.005)
   for(let k=-1;k<=1;k++)cyl(x-.409,y+k*.042,.366,.016,.039,k?silver:brass)
   for(let dy of [-.034,.034])disc(x-.378,y+dy,.365,.006,silver)
  }
  disc(x-.236,1.161,.351,.038,trim)
  disc(x-.236,1.161,.376,.025,silver,.04)
  box(x-.201,1.161,.398,.096,.02,.019,brass,.008)
  disc(x-.156,1.161,.415,.014,black,.052)
  marked(x-.228,.425,.346,.142,.109,(r,t,H)=>{
   r(0,0,600,H,'#ddbd80');r(19,20,562,137,'#22493e')
   t('INSPECTED',300,125,102);t('WEIGHTS & MEASURES',300,223,55,'#342826')
   t('OCT   1978',300,353,108,'#732419');r(40,387,520,6,'#342826')
  },.38)
  // Rear louvers, lock, service panel
  box(x,.69,-.351,.604,.53,.022,trim,.01)
  box(x,.69,-.367,.569,.497,.012,paint)
  for(let j=0;j<9;j++)box(x+.17,.562+j*.029,-.382,.142,.016,.025,iron).rotation.x=.44
  for(let j=0;j<5;j++)for(let dx of [-.164,.164]){
   box(x+dx,1.528+j*.05,-.346,.257,.027,.016,black)
   box(x+dx,1.545+j*.05,-.367,.268,.016,.046,paint,.006).rotation.x=.36
  }

  for(let side of [-1,1]){
   const u=d=>x+side*d
   const hand=(d,y,z)=>[u(d),y,z]
   const axis=new T.Vector3(0,1,0)
   function coupling(a,b,ra,rb,m,facets=16){
    const va=new T.Vector3(...a), vb=new T.Vector3(...b), dir=vb.clone().sub(va)
    const obj=cyl(0,0,0,ra,1,m)
    obj.geometry.dispose();obj.geometry=new T.CylinderGeometry(rb,ra,dir.length(),facets)
    obj.position.copy(va).lerp(vb,.5);obj.quaternion.setFromUnitVectors(axis,dir.normalize())
    return obj
   }
   // A pressed pocket surprisingly dark behind the open trigger, with a stamped retaining lip.
   box(u(.486),1.443,.012,.027,.672,.338,trim,.014)
   box(u(.504),1.443,.012,.025,.637,.30,neoprene,.009)
   box(u(.522),1.426,.016,.023,.592,.273,graphite,.007)
   for(const z of [-.104,.133])box(u(.535),1.456,z,.019,.545,.012,trim,.004)
   for(const y of [1.193,1.705])box(u(.533),y,.012,.034,.015,.257,nickel,.005)
   for(const [y,z] of [[1.725,-.105],[1.725,.131],[1.181,-.123],[1.185,.142]]){
    coupling(hand(.526,y,z),hand(.545,y,z),.009,.009,nickel,8)
   }
   box(u(.534),1.261,.028,.049,.145,.133,iron,.019)
   box(u(.568),1.298,.027,.051,.042,.121,trim,.007)
   coupling(hand(.527,1.671,.018),hand(.572,1.671,.023),.037,.038,graphite,12)
   tube([hand(.547,1.672,.019),hand(.584,1.66,.046),hand(.612,1.627,.074),hand(.65,1.598,.112)],.026,nickel)
   coupling(hand(.634,1.608,.112),hand(.669,1.581,.125),.039,.027,trim,10)
   // The colour-coded body is a beveled cast profile with a separate trigger and guard.
   const profile=[[.626,1.615],[.681,1.617],[.716,1.594],[.735,1.558],[.736,1.499],
    [.715,1.450],[.718,1.418],[.745,1.368],[.768,1.286],[.753,1.232],[.709,1.217],
    [.672,1.255],[.651,1.336],[.623,1.405],[.593,1.457],[.598,1.527],[.611,1.576]]
   const profileShape=new T.Shape()
   const mid=([d,y],[e,v])=>[u((d+e)*.5),(y+v)*.5]
   profileShape.moveTo(...mid(profile[profile.length-1],profile[0]))
   for(const [i,[d,y]] of profile.entries())profileShape.quadraticCurveTo(u(d),y,...mid(profile[i],profile[(i+1)%profile.length]))
   profileShape.closePath()
   const grip=box(0,0,0,.01,.01,.01,nozzlePaint)
   grip.geometry.dispose()
   grip.geometry=new T.ExtrudeGeometry(profileShape,{depth:.072,bevelEnabled:true,
    bevelSize:.010,bevelThickness:.007,bevelSegments:3,steps:1,curveSegments:9})
   grip.position.z=.096
   tube([hand(.642,1.46,.135),hand(.588,1.422,.140),hand(.542,1.339,.144),
    hand(.556,1.274,.148),hand(.622,1.248,.151),hand(.722,1.255,.152)],.017,trim)
   tube([hand(.664,1.446,.142),hand(.639,1.405,.145),hand(.616,1.343,.147),
    hand(.632,1.306,.153)],.009,nickel)
   // Cast ridges around the pivot and the worn rubber saddle where the fingers close.
   const cap=disc(u(.671),1.516,.176,.046,nozzlePaint,.015)
   cap.geometry.dispose();cap.geometry=new T.CylinderGeometry(.039,.049,.015,22)
   disc(u(.671),1.516,.186,.021,trim,.006)
   disc(u(.671),1.516,.190,.013,graphite,.002)
   box(u(.671),1.517,.193,.017,.002,.003,nickel)
   tube([hand(.703,1.574,.176),hand(.719,1.543,.179),hand(.716,1.506,.182),
    hand(.698,1.462,.182)],.004,warmMetal)
   const grips=[[.700,1.435],[.705,1.406],[.717,1.376],[.727,1.347],[.735,1.319]]
   for(const [i,[qx,qy]] of grips.entries()){
    const ridge=box(u(qx),qy,.176,.047,.025,.015,neoprene,.008)
    ridge.rotation.z=side*(.13+i*.031)
    if(i===0||i===4)box(u(qx-.007),qy+.001,.187,.021,.003,.003,trim,.001)
   }
   const H=hand(.728,1.217,.146), L=hand(.753,1.094,.159)
   coupling(H,hand(.739,1.173,.151),.035,.037,nickel,8)
   coupling(hand(.739,1.173,.151),hand(.745,1.144,.154),.034,.032,warmMetal,8)
   coupling(hand(.745,1.144,.154),L,.031,.031,neoprene,12)
   for(let j=0;j<3;j++)coupling(hand(.745+j*.002,1.139-j*.017,.154+j*.001),
      hand(.747+j*.002,1.131-j*.017,.155+j*.001),.035,.034,rubber,12)
   tube([L,hand(.765,.869,.212),hand(.763,.456,.302),hand(.732,.268,.305),
    hand(.668,.211,.301),hand(.588,.241,.268),hand(.542,.421,.199),
    hand(.517,.763,.102),hand(.524,1.051,.011)],.029,rubber)
   coupling(hand(.495,1.100,.003),hand(.523,1.091,.011),.033,.037,trim,6)
   coupling(hand(.523,1.091,.011),hand(.528,1.051,.011),.034,.03,nickel,8)
   for(let j=0;j<5;j++)box(u(.476),.399+j*.050,-.074,.028,.027,.277,iron,.009)
  }
 }
}
