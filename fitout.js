import {goods} from './goods.js'
import {stockDeck,coolerCenters,coolerZ,freezer} from './market-layout.js'
import {dispensers} from './dispensers.js'
import * as T from 'three'
export function fit({meshes,box,cyl,art,label,metal,lit,tube,light,spot,rnd,col,iron,wood,cream,silver,black,red,lamp}){
 const brass=metal(0xbe9450,.28,.56),jade=metal(0x225458),paper=metal(0xb6a780),blue=metal(0x263755),green=metal(0x43532c),amber=metal(0xac5521),white=lit(.65,.61,.43)
 const hues=[jade,red,amber,cream,green,blue]
 function print(x,y,z,w,h,fn,bright=.42,finish="stock"){
  return art(x,y,z,w,h,(a)=>{
   a.scale(w/600,w/600)
   let H=600*h/w
   const rect=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(x,y,w,h)}
   const text=(s,x,y,size,color='#efe1bc',max=570,font='Helvetica Neue')=>{
    a.fillStyle=color;a.font='bold '+size+'px "'+font+'"';a.textAlign='center';a.fillText(s,x,y,max)}
   fn(rect,text,H,a)
   a.globalCompositeOperation='source-atop'
   // The nitrile-sealed instruments accumulate soft dust under the glass,
   // not the coarse rectilinear damage of the paper notices. Keep the
   // exact random draw sequence so distant stock and seedlings do not move.
   if(finish!=='stock'){
    const bezel=finish==='till'
    const ink=a.createLinearGradient(0,0,0,H)
    const stops=bezel?[[0,'#030301dc'],[.16,'#41291370'],[.58,'#160d0700'],[.92,'#0d090915'],[1,'#08070569']]:
      [[0,'#26130796'],[.15,'#391c0b1c'],[.42,'#eedfb409'],[.85,'#241a1200'],[1,'#351b0e52']]
    for(const [f,c] of stops)ink.addColorStop(f,c)
    rect(0,0,600,H,ink)
    if(bezel){
     const shade=a.createLinearGradient(0,0,600,0)
     for(const [u,c] of [[0,'#1a0b06a8'],[.044,'#260d0605'],[.93,'#20100300'],[1,'#29130678']])shade.addColorStop(u,c)
     rect(0,0,600,H,shade)
    }
    for(let i=0;i<H*7;i++){
     const x=rnd()*600,y=rnd()*H,s=rnd(),t=rnd(),v=rnd()
     const edge=Math.min(80,x,600-x,y,H-y)
     // Most deposits live within ~3 mm of the bezel or at the bottom lip.
     const focus=.12+.88*Math.exp(-.128*edge)
     const dust=.28+.74*s**3+.3*focus,lint=.14+t**5*1.68
     a.globalAlpha=focus*(.14+.49*s)
     a.fillStyle=v>.57?'#ffeec1':'#290f05'
     a.beginPath()
     a.ellipse(x,y,dust,lint,(s+t)*4,0,Math.PI*2)
     a.fill()
    }
    a.globalAlpha=1
   }else for(let i=0;i<H*7;i++)rect(rnd()*600,rnd()*H,rnd()**4*8,1+rnd()**5*18,rnd()>.5?'#160a0444':'#eeddb833')
  },col(bright,bright*.93,bright*.79),768)
 }
 function poster(x,y,z,w,h,title,sub,c){
  const p=print(x,y,z,w,h,(r,t,H,a)=>{
   r(0,0,600,H,'#e3cd9b');r(18,18,564,H-36,c);r(32,32,536,H-64,'#ebd7ac')
   t(title,300,H*.23,H*.19,c,500,'Georgia')
   r(32,H*.29,536,H*.45,'#d48d53')
   a.fillStyle='#ffdc91';a.beginPath();a.arc(360,H*.46,94,0,7);a.fill()
   for(let i=0;i<2;i++){a.beginPath();a.moveTo(32,H*.74);for(let j=0;j<60;j++)a.lineTo(32+536*j/59,H*(.54+.096*i+.06*Math.sin(j*.19+i*7)+rnd()*.04));a.lineTo(568,H*.74);a.fillStyle=i?'#182321':c;a.fill()}
   t(sub,300,H*.89,H*.109,c,496)
  },.34)
  p.material.side=T.FrontSide
  p.rotation.z=rnd()*.08-.04
  return p
 }
 dispensers({box,cyl,print,label,metal,tube,cream,iron,black,silver,brass,col,light,art,rnd})
 for(let x of [-3.35,2.35]){
  let s=x+.93
  box(s,2.34,.214,.312,.35,.045,iron,.021)
  label(s,2.36,.245,.235,.3,x>0?'2':'1',col(.58,.52,.31))
  for(let j=0;j<3;j++)cyl(s+.029+j*.034,1.4,.19,.012,2.3,silver)
  box(s+.08,1.02,.23,.155,.265,.1,jade,.016)
  for(let y of [.95,1.03,1.11])box(s+.08,y,.29,.089,.017,.03,iron)
  for(let z of [-.49,.49])box(x+.35,.153,z,2.3,.045,.06,amber)
  for(let dx of [-.73,1.43])for(let y of [.65,.75,.87])cyl(x+dx,y,.465,.072,.053,black)
 }
 // A stocked but abandoned general store
 const wraps=['Ridge','COLA','FIR','ORCHARD','SPRING','NORTH'].map((name,i)=>{
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192
  const a=canvas.getContext('2d')
  a.fillStyle=['#236759','#b72c19','#bf6a25','#c29c66','#3d5e29','#243852'][i]
  a.fillRect(0,0,768,192);a.fillStyle='#ffdf9a'
  for(let y of [5,14,174,183])a.fillRect(0,y,768,4)
  a.textAlign='center'
  for(let x of [192,576]){
   a.font='bold italic 64px Georgia';a.fillText(name,x,103,247)
   a.font='21px Georgia';a.fillText('★   MOUNTAIN   ★',x,46)
   a.font='18px Menlo';a.fillText('SMALL BATCH  •  12 FL OZ',x,146,240)
   for(let j=0;j<25;j++)a.fillRect(x+146+j*3,39,1+j%2,104)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.48})
 })
 // Glass bottles: one turned profile (base, body, shoulder, neck) instead of stacked cylinders, and a
 // dielectric with the liquid's colour, so pendants leave sharp highlights rather than painted metal
 const glassware=[0x173a2e,0x3d0f07,0x5c2a08,0x262d29,0x1c3517,0x131d44].map(color=>{
  const g=new T.MeshStandardMaterial({color,roughness:.07,metalness:0});g.userData.glass=true;return g})
 const bottleProfiles=[
  [[.94,.08],[.94,.59],[.93,.64],[.79,.69],[.5,.75],[.42,.84],[.42,.935]],
  [[.98,.09],[.91,.25],[.83,.37],[.97,.49],[.96,.61],[.70,.72],[.41,.835],[.41,.935]],
  [[1,.075],[1,.54],[.98,.595],[.87,.645],[.61,.717],[.41,.796],[.41,.935]],
  [[.92,.09],[.94,.55],[.9,.60],[.74,.64],[.49,.70],[.38,.77],[.38,.935]],
  [[1,.07],[1,.58],[.88,.65],[.54,.72],[.45,.77],[.45,.935]],
  [[.92,.08],[.93,.46],[.94,.60],[.86,.69],[.47,.78],[.4,.86],[.4,.935]],
 ]
 const turned=(profile,n)=>new T.LatheGeometry([[0,0],[.80,0],[.91,.02],...profile].map(([r,y])=>new T.Vector2(r,y)),n)
 const flask=bottleProfiles.map(p=>turned(p,16)),counterGlass=bottleProfiles.map(p=>turned(p,40))
 function capCrown(rad,height){
  // A folded 20-crimp crown in real relief; belly and rim retain the old envelope.
  const profile=[[0,-.50],[.953,-.50],[.997,-.43],[1.,-.27],[.986,.26],[.964,.41],[.867,.50],[.24,.50],[0,.50]]
  const n=profile.length,geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*rad,y*height)),40)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const j=i%n,y=profile[j][1],r=profile[j][0],slot=Math.floor(i/n),a=slot*Math.PI/20
   if(r<.001)continue
   const flute=1.-(1.+Math.cos(slot*Math.PI))*.5*(.011+.071*Math.max(0,.52-y))
   p.setX(i,rad*r*flute*Math.sin(a));p.setZ(i,rad*r*flute*Math.cos(a))
  }
  geo.computeVertexNormals()
  return geo
 }
 function bottle(x,y,z,h,m){
  let variant=hues.indexOf(m)
  m=glassware[variant]
  let r=h*.16
  const counter=Math.abs(y-1.255)<.001 && Math.abs(z+5.8)<.001 && x< -5.79
  const body=new T.Mesh((counter?counterGlass:flask)[variant].clone().scale(r,h,r),m)
  body.position.set(x,y,z);meshes.push(body)
  let cap=cyl(x,y+.962*h,z,r*.5,.058*h,brass)
  cap.geometry.dispose()
  cap.geometry=counter?capCrown(r*.5,.058*h):new T.CylinderGeometry(r*.5,r*.5,.058*h,10)
  let wrap=cyl(x,y+.34*h,z,r,h*.332,wraps[variant])
  const bot=[.954,.986,1.014,.94,1.014,.935][variant],top=[.959,.980,1.013,.953,1.015,.95][variant]
  const section=variant===1?[[bot,.174],[.92,.25],[.844,.37],[.986,.49],[top,.506]]:[[bot,.174],[top,.506]]
  wrap.geometry.dispose()
  wrap.geometry=new T.LatheGeometry(section.map(([v,t])=>new T.Vector2(r*v,h*(t-.34))),counter?40:16)
  body.rotation.y=wrap.rotation.y=-Math.PI/2+(rnd()-.5)*.64 // Wrap follows the same turning sectors.
 }
 // Painted retail labels use a single atlas: no stacked foam-block faces or additional draw calls.
 const variants=[
  ['RIDGE','WHEAT FLAKES','TOASTED CEREAL','#a87629','#e8ca91','#55331f',.123,.242,.137],
  ['SUMMIT','H O T  C O C O A','BREAKFAST BLEND','#873522','#e4c597','#432219',.109,.206,.125],
  ['NORTH','SALTINES','SODA CRACKERS','#234655','#e9d7b1','#202d2e',.128,.258,.118],
  ['PIONEER','PANCAKE FLOUR','STONE GROUND','#625238','#e7dbbc','#302923',.134,.288,.124],
  ['ORCHARD','APPLE JELLY','SMALL KETTLE','#496144','#e5ce99','#2d3330',.108,.175,.113],
  ['RED ROCK','MOTOR OIL','SAE 30 · ONE QUART','#783b31','#dbc8a0','#242723',.121,.223,.101],
 ]
 const cartonCanvas=document.createElement('canvas')
 cartonCanvas.width=1024;cartonCanvas.height=1024
 const atlas=cartonCanvas.getContext('2d'),X=256,Y=512
 for(const [id,[brand,name,tag,ink,stock,copy]] of variants.entries()){
  const x=id%4*X,y=Math.floor(id/4)*Y
  atlas.save();atlas.translate(x,y)
  const [main,edge,emph]=[
   ['#d9a347','#39493b','#8b4a28'],['#8d4130','#e1be8e','#582719'],
   ['#2b5a63','#e5d5ad','#abc5b2'],['#b3a187','#563b2a','#8a6334'],
   ['#5b6b3e','#dfcda1','#a76641'],['#832f24','#ebc795','#3b4c43'],
  ][id]
  const rect=(left,top,width,height,c)=>{atlas.fillStyle=c;atlas.fillRect(left,top,width,height)}
  const text=(label,p,s,c,font='Georgia',offset=128,max=214)=>{
    atlas.textAlign='center';atlas.fillStyle=c;atlas.font='bold '+s+'px '+font;atlas.fillText(label,offset,p,max)
  }
  const poly=(pts,c)=>{atlas.fillStyle=c;atlas.beginPath();for(const [u,v] of pts)atlas.lineTo(u,v);atlas.closePath();atlas.fill()}
  const circle=(u,v,r,c)=>{atlas.fillStyle=c;atlas.beginPath();atlas.arc(u,v,r,0,7);atlas.fill()}
  rect(0,0,256,512,main)
  const headline=[95,111,94,115,100,119][id],nameY=[153,193,158,179,187,173][id]
  if(id===0){
   rect(0,29,256,82,edge);rect(10,120,236,46,'#c4b17b')
   for(let j=0;j<5;j++){const u=61+j*35;poly([[u-3,221],[u+15,245],[u+9,337],[u,359],[u-10,338],[u-13,247]],emph)}
   poly([[46,329],[220,329],[204,375],[73,373]],edge);text('WITH COUNTRY HONEY',418,14,edge,'serif')
  }else if(id===1){
   rect(17,22,222,468,edge);rect(25,32,206,448,main);rect(33,70,190,2,edge)
   circle(126,309,69,emph)
   rect(81,278,90,56,edge);atlas.strokeStyle=edge;atlas.lineWidth=11;atlas.beginPath();atlas.arc(175,298,15,-1.5,1.48);atlas.stroke()
   atlas.strokeStyle=edge;atlas.lineWidth=2;for(let u of [104,125,146]){atlas.beginPath();atlas.moveTo(u,262);atlas.quadraticCurveTo(u-11,244,u+4,223);atlas.stroke()}
  }else if(id===2){
   poly([[0,0],[256,0],[256,218],[0,302]],edge)
   for(let k=0;k<4;k++){atlas.save();atlas.translate(58+k*39,293+k%2*37);atlas.rotate((k-1.5)*.16);rect(-26,-36,52,72,edge)
    for(let j=0;j<9;j++)circle(-17+j%3*17,-24+Math.floor(j/3)*24,2.2,main);atlas.restore()}
   rect(0,462,256,11,emph)
  }else if(id===3){
   rect(0,0,256,34,edge);rect(0,419,256,91,edge);rect(16,197,224,170,'#dac395')
   for(let k=4;k>=0;k--){atlas.fillStyle=k===0?'#a57c46':k%2?'#744e33':'#b79664';atlas.beginPath();atlas.ellipse(126,236+k*19,74,22,0,0,7);atlas.fill()}
   rect(116,223,29,16,'#c5a76b');poly([[114,233],[125,247],[156,242],[143,228]],'#a36d3d')
  }else if(id===4){
   rect(22,45,212,161,edge);rect(22,43,212,6,emph);rect(22,198,212,8,emph)
   for(const [u,v,r] of [[109,281,45],[141,281,48],[126,306,44]])circle(u,v,r,emph)
   poly([[119,258],[122,223],[131,215],[129,256]],edge);poly([[126,243],[151,215],[183,215],[165,241]],edge)
  }else{
   rect(0,56,256,142,edge);rect(0,193,256,13,emph)
   poly([[32,330],[86,245],[117,303],[152,232],[226,330]],edge)
   rect(25,351,206,64,emph);text('ONE U.S. QUART',392,17,edge,'monospace')
  }
  text(brand,headline,id===3?41:id===4?38:52,id===0?'#f3d18c':id>=4||id===2?main:edge)
  text(name,nameY,25,id===4||id===5||id===2?main:id===0?edge:edge,'serif')
  text(tag,id===5?458:451,13,id===3?main===edge?copy:'#e4c9a1':id===0?edge:'#e8d1a7','serif')
  rect(24,469,208,2,id===2||id===5?emph:edge)
  text(['12 OZ','8 OZ','18 OZ','1 LB','7.5 OZ','SERVICE GRADE'][id],488,15,id===0?edge:'#e8d1a7','monospace')
  // Abrasion originates at die-cut edges, while the actual ink stays intact elsewhere.
  for(let k=0;k<271;k++){
   const w=2+(k*13%17),u=k%3===0?(k*37%19):(k%3===1?237+k*11%15:k*191%253)
   const v=k%3===2?(k%2?1+k*61%30:480+k*47%27):k*139%509
   atlas.fillStyle=k%3?'#c8a16f60':'#502b1f39';atlas.fillRect(u,v,w,1+(k*19%3))
  }
  atlas.restore()
 }
 for(const id of [6,7]){
  const x=id%4*X,y=Y
  atlas.save();atlas.translate(x,y)
  atlas.fillStyle=id===6?'#aa9471':'#8c7252';atlas.fillRect(0,0,X,Y)
  atlas.fillStyle='#604735';atlas.fillRect(16,17,224,3);atlas.fillRect(16,490,224,3)
  if(id===6){atlas.fillRect(8,0,3,512);atlas.font='11px monospace';atlas.fillText('SELL BY · 04 79',37,77)
   for(let k=0;k<25;k++)atlas.fillRect(36,110+k*12,143+(k*29)%62,1+(k%5===0?2:0))
  }else{atlas.fillRect(125,0,4,512);atlas.fillRect(22,28,211,4);atlas.fillRect(22,477,211,4)}
  atlas.restore()
 }
 const cartonMap=new T.CanvasTexture(cartonCanvas);cartonMap.colorSpace=T.SRGBColorSpace;cartonMap.anisotropy=8
 const printedCard=new T.MeshStandardMaterial({map:cartonMap,roughness:.71,metalness:0})
 printedCard.userData.finish='paper'
 const still=(a,b,c)=>{const u=Math.sin(12.9898*a+78.233*b+32.939*c)*43758.5453;return u-Math.floor(u)}
 function carton(x,y,z,id,rot){
  const [, , , , , ,w,h,d]=variants[id]
  const p=box(x,y+h*.5,z,w,h,d,printedCard),uv=p.geometry.attributes.uv
  for(let k=0;k<uv.count;k++){
   const face=Math.floor(k/4),t=face===4?id:face===2||face===3?7:6
   uv.setXY(k,((t%4)*X+3+uv.getX(k)*(X-6))/1024,1-((t>>2)*Y+3+(1-uv.getY(k))*(Y-6))/1024)
  }
  p.rotation.y=rot
 }

 // Service wall: a shallow cabinet island existing entirely inside the back shelving footprint.
 // A real recessed sink and selective open shelves are visible through the shopfront.
 const oldFir=metal(0x45342b,.76,0), walnutEdge=metal(0x634331,.65,0)
 const mossEnamel=metal(0x2d4540,.51,0), darkBoard=metal(0x252621,.86,0)
 const workSteel=metal(0x8b8a78,.38,.48), wornBrass=metal(0x8b673b,.47,.47)
 const glazed=metal(0xa59f84,.31,0), workCloth=metal(0x685e45,.96,0)
 oldFir.userData.finish=walnutEdge.userData.finish='timber'
 mossEnamel.userData.finish='cabinet'; glazed.userData.finish='ceramic';workCloth.userData.finish='paper'
 const cx=-5.46, sink=-6.36, sz=-8.67, workY=1.142, zFace=-8.255
 box(cx,.30,-8.70,3.94,.19,.77,darkBoard,.008)
 box(-6.167,.61,-8.76,2.575,.72,.64,oldFir,.011)
 box(-3.837,.61,-8.76,.746,.72,.64,oldFir,.011)
 for(const [x,w] of [[-7.16,.53],[-6.56,.615],[-5.91,.63],[-5.23,.638],[-4.55,.637],[-3.86,.645]]){
  const open=x===-4.55
  if(open){
   box(x,.672,-8.67,w,.596,.029,darkBoard,.006)
   for(const q of [-1,1])box(x+q*w*.48,.672,-8.463,.043,.585,.422,oldFir,.005)
   box(x,.48,-8.347,w,.035,.24,oldFir)
   for(let i=0;i<3;i++)box(x-.115+i*.13,.54,-8.39,.108,.091,.18,workCloth,.011).rotation.y=(i-1)*.048
   continue
  }
  box(x,.695,zFace-.014,w,.545,.041,mossEnamel,.01)
  for(const s of [-1,1])box(x+s*(w*.5-.027),.699,zFace+.015,.019,.47,.02,oldFir,.003)
  box(x,.465,zFace+.013,w-.035,.025,.02,oldFir,.004)
  tube([[x-.077,.863,zFace+.009],[x-.061,.863,zFace+.049],[x+.061,.863,zFace+.049],[x+.077,.863,zFace+.009]],.009,wornBrass)
 }
 // Worktop interrupted by the actual sink; not an albedo-only rectangle.
 const left=-7.46, right=-3.46, sl=sink-.268,sr=sink+.268
 for(const [a,b] of [[left,sl],[sr,right]])
  box((a+b)/2,workY,-8.69,b-a,.049,.793,workSteel,.012)
 for(const z of [-8.94,-8.40])box(sink,workY,z,.54,.049,.222,workSteel,.011)
 box(sink,1.032,sz,.501,.024,.393,workSteel,.01)
 for(const s of [-1,1]){
  const cheek=box(sink+s*.246,1.084,sz,.017,.106,.45,workSteel,.004);cheek.rotation.z=s*.23
  const end=box(sink,1.084,sz+s*.2,.52,.106,.016,workSteel,.004);end.rotation.x=-s*.21
  box(sink+s*.272,1.163,sz,.024,.013,.45,silver,.004)
  box(sink,1.163,sz+s*.219,.55,.014,.024,silver,.005)
 }
 cyl(sink+.118,1.045,sz,.045,.006,black)
 for(let k=0;k<5;k++)cyl(sink+.118+Math.cos(k*1.257)*.029,1.05,sz+Math.sin(k*1.257)*.029,.004,.005,silver)
 cyl(sink,1.168,-8.967,.043,.024,wornBrass)
 tube([[sink,1.17,-8.967],[sink,1.32,-8.967],[sink,1.436,-8.899],[sink,1.438,-8.774],[sink,1.376,-8.726]],.012,silver)
 for(const s of [-1,1]){
  cyl(sink+s*.105,1.185,-8.967,.026,.054,wornBrass)
  box(sink+s*.105,1.216,-8.967,.081,.017,.023,silver,.005)
 }
 // Tiled splash zone behind the sink; thin boundary and marked drain board.
 box(-6.36,1.381,-9.088,1.255,.407,.026,darkBoard,.008)
 for(let j=0;j<3;j++)for(let i=0;i<9;i++){
  const colour=(i*13+j*7)%11>2?glazed:workSteel
  box(-6.912+i*.139,1.25+j*.128,-9.071,.132,.121,.012,colour,.005)
 }
 for(let i=0;i<8;i++)box(-6.01+i*.044,1.171,-8.65,.019,.01,.31,silver,.004)
 // Dark recessed hutch, distinct stock wells and a roll of clean shop towels.
 box(-5.46,2.176,-9.027,3.95,1.057,.11,oldFir)
 for(const x of [-7.408,-6.89,-5.77,-4.21,-3.505])box(x,2.184,-8.82,.081,1.117,.435,oldFir,.009)
 box(-5.46,2.726,-8.815,4.01,.07,.436,walnutEdge,.013)
 for(const [a,b,y] of [[-7.435,-6.89,1.88],[-7.435,-6.89,2.368],[-6.89,-5.77,2.184],[-5.77,-4.21,1.84],[-5.77,-4.21,2.24],[-4.21,-3.46,1.93],[-4.21,-3.46,2.388]]){
  box((a+b)*.5,y,-8.825,b-a,.045,.386,oldFir)
  box((a+b)*.5,y,-8.626,b-a,.06,.028,walnutEdge,.005)
 }
 const cups=metal(0xb19975,.87,0);cups.userData.finish='paper'
 for(const [x,h] of [[-7.32,.22],[-7.19,.16],[-7.06,.20]]){
  for(let j=0;j<3;j++){
   let k=cyl(x,1.902+h*.46+j*.012,-8.78,.042,h*.83,cups)
   k.geometry=new T.CylinderGeometry(.054,.038,h*.83,12,1,true)
  }
 }
 for(const [x,y,n] of [[-5.48,1.863,3],[-4.56,2.263,4],[-3.98,1.954,3]]){
  for(let k=0;k<n;k++){
   const w=.094+(k%2)*.024, h=.16+(k%3)*.047
   box(x+k*.135,y+h*.5,-8.817,w,h,.092,[darkBoard,walnutEdge,mossEnamel][k%3],.004).rotation.y=(k-1)*.07
   box(x+k*.135,y+.05,-8.766,w*.74,.049,.004,workCloth)
  }
 }
 for(let i=0;i<3;i++){
  const x=-4.98+i*.115
  cyl(x,2.282,-8.885,.041,.072,glazed)
  tube([[x+.038,2.305,-8.885],[x+.064,2.303,-8.885],[x+.067,2.276,-8.885],[x+.037,2.269,-8.885]],.006,glazed)
 }
 box(-3.827,1.188,-8.65,.32,.043,.41,darkBoard,.012).rotation.y=-.055
 for(let i=0;i<3;i++)box(-3.828,1.217+i*.011,-8.65,.295,.009,.341,workCloth,.009).rotation.y=-.13+i*.17
 for(let i=0;i<4;i++)box(-5.69+i*.27,1.696,-8.979,.061,.016,.034,wornBrass,.003)
 const slipClip=print(-4.66,1.526,-8.963,.244,.272,(r,t,H)=>{
  r(0,0,600,H,'#bfa989');r(28,22,544,4,'#62563c');t('BACK ROOM',300,99,59,'#26423c',490,'Georgia')
  t('SINK / STOCK / LOCK',300,189,42,'#4b3528',505,'Menlo')
  for(let i=0;i<4;i++){r(74,267+i*66,37,36,'#554c38');r(146,291+i*66,345-i*34,4,'#5e5742')}
 },.245)
 slipClip.rotation.z=.044
 box(-4.66,1.661,-8.956,.091,.023,.017,wornBrass,.003)

 // A separate note, below the clipped BACK ROOM sheet. Texture noise is local to the paper.
 const noteX=-4.69,noteZ=-8.50,noteW=.416,noteD=.267, noteY=workY+.0263
 const letter=art(noteX,noteY,noteZ,noteW,noteD,(a,w,h)=>{
  const W=920,H=W*h/w
  a.scale(w/W,w/W)
  const edge=new Path2D('M12 11 Q141 5 237 10 T421 10 T633 12 T905 12 L910 269 Q907 360 913 452 L902 571 Q792 574 692 578 T432 579 Q319 575 187 582 L11 573 Q6 476 11 363 L8 240 Z')
  a.save();a.clip(edge)
  const stock=a.createLinearGradient(0,0,920,H)
  stock.addColorStop(0,'#cfb788');stock.addColorStop(.21,'#e4d2a6')
  stock.addColorStop(.68,'#e5d1a2');stock.addColorStop(1,'#c2a879')
  a.fillStyle=stock;a.fillRect(0,0,W,H)
  let seed=4063
  function inkNoise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<2100;i++){
   const x=inkNoise()*W,y=inkNoise()*H
   a.fillStyle=i%3?'rgba(83,52,24,.065)':'rgba(255,244,207,.235)'
   a.fillRect(x,y,1+inkNoise()*6,.46+inkNoise()*1.05)
  }
  const fold=a.createLinearGradient(0,H*.78,0,H)
  fold.addColorStop(0,'rgba(118,83,49,0)');fold.addColorStop(.53,'rgba(116,86,49,.025)')
  fold.addColorStop(.57,'rgba(130,92,54,.16)');fold.addColorStop(.60,'rgba(252,235,191,.18)')
  fold.addColorStop(1,'rgba(231,209,162,0)')
  a.fillStyle=fold;a.fillRect(0,H*.78,W,H*.22)
  a.strokeStyle='rgba(100,70,42,.22)';a.lineWidth=6;a.stroke(edge)
  const upper={
   F:[38,'M4 61 Q5 32 8 5 L34 3 M7 29 Q17 27 27 28'],
   U:[43,'M5 4 Q4 22 3 37 Q2 59 17 59 Q32 60 35 39 L40 5'],
   C:[40,'M34 10 Q24 0 13 8 Q3 15 3 33 Q2 52 14 57 Q27 64 36 51'],
   K:[42,'M5 61 L8 4 M37 5 Q24 19 9 35 M18 25 Q25 38 40 58'],
   A:[46,'M2 62 Q15 32 21 5 Q23 1 25 7 L42 62 M10 41 Q24 39 35 39'],
   B:[43,'M6 61 Q7 33 7 5 Q30 0 35 12 Q41 26 13 31 Q43 28 40 46 Q40 61 13 60 L7 60'],
   S:[40,'M35 10 Q26 0 13 6 Q-5 16 12 28 L28 35 Q42 46 29 56 Q20 64 4 53'],
   T:[42,'M2 7 Q20 3 41 6 M21 7 Q18 35 19 60'],
   R:[43,'M6 60 Q7 32 7 7 Q29 1 36 13 Q43 25 13 33 M16 32 Q28 47 41 61'],
   ' ':[22,'']
  }
  const lower={
   '-':[24,'M3 43 Q12 42 21 42'],
   b:[36,'M7 53 Q5 25 10 7 Q23 0 16 24 L7 45 Q24 29 30 40 Q40 58 21 61 Q11 62 7 54'],
   y:[35,'M4 34 Q0 61 15 58 Q26 56 31 33 Q26 63 19 75 Q9 86 1 79'],
   r:[30,'M6 63 Q7 43 9 35 L10 49 Q15 30 26 34'],
   a:[35,'M28 36 Q12 29 5 45 Q-2 63 13 63 Q24 63 28 36 Q24 61 34 62'],
   v:[35,'M4 36 Q4 53 15 64 Q25 54 31 36'],
   e:[33,'M3 48 Q16 51 26 41 Q31 34 20 33 Q7 32 4 45 Q1 62 18 63 Q25 62 31 57'],
   n:[38,'M5 64 Q6 42 11 35 L10 57 Q18 30 29 36 Q35 40 30 55 Q30 64 36 62']
  }
  function write(text,glyphs,scale,y,thin){
   const span=[...text].reduce((s,c)=>s+glyphs[c][0]+6,0)
   a.save();a.translate((W-span*scale)*.5,y);a.scale(scale,scale)
   a.lineJoin='round';a.lineCap='round'
   for(const [i,c] of [...text].entries()){
    const [advance,path]=glyphs[c]
    if(path){
     a.save()
     a.translate(0,3.1*Math.sin(i*2.8));a.rotate(.047*Math.sin(i*2.07))
     a.strokeStyle=thin?'#332018':'#2c1912'
     a.lineWidth=(thin?4.0:5.1)+.62*Math.sin(i*1.84)
     const stroke=new Path2D(path);a.stroke(stroke)
     a.translate(.34,.63)
     a.strokeStyle='rgba(63,35,17,.31)';a.lineWidth*=.48;a.stroke(stroke)
     a.restore()
    }
    a.translate(advance+6,0)
   }
   a.restore()
  }
  write('FUCK ABSTRACT',upper,1.43,H*.328,false)
  write('-byraven-',lower,.93,H*.571,true)
  a.restore()
 },col(.40,.38,.32),1280)
 letter.geometry.dispose();letter.geometry=new T.PlaneGeometry(noteW,noteD,20,15)
 const pts=letter.geometry.attributes.position
 for(let i=0;i<pts.count;i++){
  const u=2*pts.getX(i)/noteW, v=2*pts.getY(i)/noteD, bend=Math.max(0,v-.57)
  pts.setZ(i,.00045*(1+Math.sin(7*u+4*v))+.035*bend*bend*(.74+.25*u))
 }
 letter.geometry.computeVertexNormals()
 letter.rotation.set(-Math.PI/2,0,-.123)
 for(let i=0;i<3;i++){
  let x=-3.38+i*1.08
  box(x,1.54,-8.29,.042,2.68,.06,silver)
  for(let j=0;j<5;j++){
   let y=.56+j*.44
   const lipStart=x+.28,lipEnd=Math.min(x+1.32,stockDeck.right-.004)
   box((lipStart+lipEnd)*.5,y,-8.34,lipEnd-lipStart,.058,.047,jade)
   box(x+.43,y,-8.308,.21,.048,.02,paper)
   for(let k=0;k<7;k++)if(rnd()>.33){
    const iv=still(i,j,k),xx=x+.13+k*.15+(iv-.5)*.018
    if(j%2)bottle(xx,y+.036,-8.425-iv*.076,.224+iv*.071,hues[(i+j+(k>6||iv>.92?1:0))%6])
    else if(!(i===2&&j===2&&k>=4&&k<=7) && !(i===4&&j===4&&k>=6)){
     const id=(i+j+(k<3?0:k<7?2:4))%variants.length
     carton(xx,y+.036,-8.48-iv*.075,id,(iv-.5)*.27)
     if(k%3===0&&iv>.29)carton(xx-.028,y+.036,-8.688,id,-.1)
    }
   }
  }
 }
 // Line of old drinks coolers across the back right: metal gasket and old amber-dark glass.
 const coolerGlass=new T.MeshStandardMaterial({color:0x647875,transparent:true,opacity:.098,depthWrite:false,roughness:.19,metalness:0})
 coolerGlass.userData.glass=true
 const gasket=metal(0x202722,.86,0);gasket.userData.finish='rubber' 
 for(const x of coolerCenters){
  box(x,1.47,coolerZ,1.17,2.54,.94,jade,.05)
  box(x,1.44,-6.98,1.04,2.09,.05,black)
  for(let k=0;k<5;k++){
   let y=.48+k*.39
   box(x,y,-6.84,1.05,.033,.28,silver)
   for(let j=0;j<7;j++)if(rnd()>.49)bottle(x-.426+j*.14,y+.02,-6.817,.25+.06*rnd(),hues[(k+j%2)%6])
  }
  for(let dx of [-.54,.54])box(x+dx,1.42,-6.71,.031,2.04,.035,silver)
  for(const d of [-1,1]){
   box(x+d*.513,1.429,-6.705,.026,2.04,.025,gasket)
   box(x,1.429+d*1.006,-6.703,1.038,.024,.025,gasket)
  }
  let glass=box(x,1.427,-6.698,1.01,1.983,.004,coolerGlass)
  glass.geometry.dispose();glass.geometry=new T.PlaneGeometry(1.01,1.983)
  for(const y of [1.217,1.629])box(x-.455,y,-6.668,.043,.041,.055,iron,.005)
  tube([[x-.455,1.184,-6.67],[x-.455,1.205,-6.627],[x-.455,1.632,-6.627],[x-.455,1.669,-6.67]],.013,cream)
  for(let j=0;j<6;j++)box(x,.25+.024*j,-6.94,.92,.01,.02,black)
  print(x,2.59,-6.689,1.07,.216,(r,t,H)=>{r(0,0,600,H,x<2?'#ac3016':'#165657');t(x<2?'Cola':x<3?'ICE COLD':'SODA',300,92,91)},x<3?.83:.29)
  if(x<3)box(x,2.43,-6.74,.99,.015,.033,white)
 }

 // A dead waist-height chest occupies the original right cooler's collision footprint.
 // Leaving space above it makes the open threshold look into the shop, not into a full-height display.
 const chestX=freezer.x, chestZ=freezer.z, chestCap=metal(0xb5aa8e,.58,0), kick=metal(0x313a37,.88,0)
 const chestSide=metal(0x344b46,.50,0), chestTrim=metal(0x817967,.48,.42)
 chestSide.userData.finish='cabinet';kick.userData.finish='rubber'
 for(const dx of [-.456,.456])for(const dz of [-.345,.345])cyl(chestX+dx,.238,chestZ+dz,.062,.078,kick)
 box(chestX,.614,chestZ,1.134,.694,.925,chestSide,.023)
 box(chestX,.315,chestZ,1.146,.102,.933,kick,.017)
 box(chestX,.987,chestZ,1.164,.096,.979,chestCap,.023)
 box(chestX,.952,chestZ,1.165,.022,.986,kick,.010)
 for(let i=0;i<10;i++)box(chestX+.218,.393+i*.023,chestZ+.466,.558,.009,.006,kick,.002)
 box(chestX-.337,.671,chestZ+.465,.301,.172,.009,iron,.009)
 print(chestX-.337,.67,chestZ+.471,.279,.151,(r,t,H)=>{
  r(0,0,600,H,'#687b65');r(12,12,576,H-24,'#30423a')
  t('DEEP FREEZE',300,H*.41,80,'#d6c5a1',520,'Georgia')
  t('STORE 2 / 115 VOLTS',300,H*.76,41,'#a5a38c',505,'Menlo')
 },.245)
 for(const s of [-1,1])box(chestX+s*.11,.981,chestZ+.476,.078,.039,.036,chestTrim,.007)
 tube([[chestX-.124,.975,chestZ+.482],[chestX-.105,.957,chestZ+.539],[chestX+.107,.957,chestZ+.539],[chestX+.124,.975,chestZ+.482]],.015,cream)
 for(const x of [chestX-.39,chestX+.38]){
  box(x,1.003,chestZ-.452,.122,.033,.049,chestTrim,.005)
  for(const dx of [-.033,.033])cyl(x+dx,1.023,chestZ-.456,.009,.005,iron)
 }

 // A small screwed breaker label in the deep bay, detailed mostly at walking distance.
 box(3.796,1.594,-9.756,.267,.267,.052,kick,.008)
 box(3.796,1.581,-9.725,.245,.238,.025,chestSide,.004)
 for(const x of [3.7,3.893])box(x,1.663,-9.708,.013,.013,.009,chestTrim,.002)
 print(3.796,1.586,-9.708,.176,.12,(r,t,H)=>{
  r(0,0,600,H,'#b2a182');r(14,15,573,3,'#8a5733')
  t('COLD STORAGE',300,H*.38,73,'#433b2d',525,'Georgia')
  t('BREAKER 03',300,H*.76,75,'#4a382c',527,'Menlo')
 },.22)
 tube([[3.913,1.603,-9.728],[3.983,1.6,-9.746],[4.007,1.53,-9.744],[4.007,1.058,-9.744]],.009,iron)
 light(2.21,1.94,-6.12,0x91daeb,1.58,3.6)
 for(let i=0;i<7;i++)bottle(-6.8+.16*i,1.255,-5.8,.19+rnd()*.21,hues[i%6])
 // Register, enamel coffee pots and lottery tickets

 const walnutPanel=metal(0x47352a,.63,0), thinTop=metal(0x3c3028,.4,0), deepPlinth=metal(0x211d19,.83,0), faceGreen=metal(0x2f4b45,.54,0)
 walnutPanel.userData.finish=thinTop.userData.finish='timber'
 faceGreen.userData.finish='cabinet'
 box(-5,1.228,-5.86,4.12,.054,.759,thinTop,.019)
 box(-5,1.206,-5.482,4.11,.032,.028,iron,.007)
 box(-5,1.217,-5.463,4.071,.007,.012,brass,.002)
 box(-5,.316,-5.94,4.03,.23,.57,deepPlinth,.011)
 box(-5,.442,-5.78,4.02,.055,.413,walnutPanel,.006)
 box(-5,.956,-5.83,4.045,.103,.528,walnutPanel,.009)
 box(-5,1.157,-5.78,4.04,.062,.443,walnutPanel,.007)
 for(const x of [-7.026,-6.04,-5.04,-4.057,-2.984]){
  box(x,.819,-5.77,.078,.77,.499,walnutPanel,.011)
  box(x,.811,-5.513,.073,.744,.024,iron,.006)
 }
 for(const [i,x] of [-6.535,-5.542,-4.55,-3.52].entries()){
  const body=box(x,.725,-5.584,.906,.533,.08,i===2?walnutPanel:faceGreen,.012)
  for(const d of [-1,1]){
   box(x+d*.426,.722,-5.529,.028,.49,.032,walnutPanel,.005)
   box(x,.725+d*.234,-5.523,.863,.024,.037,walnutPanel,.005)
  }
  if(i===2){
   for(let k=0;k<9;k++)box(x-.379+k*.094,.726,-5.519,.057,.438,.017,k%2?faceGreen:walnutPanel,.003)
  }else{
   tube([[x-.073,.881,-5.542],[x-.069,.875,-5.50],[x+.069,.875,-5.50],[x+.073,.881,-5.542]],.009,brass)
  }
 }
 for(const [i,x] of [-6.54,-5.53,-4.55,-3.52].entries()){
  box(x,1.075,-5.54,.916,.153,.051,i===2?faceGreen:walnutPanel,.008)
  box(x,1.069,-5.505,.124,.018,.028,brass,.006)
 }
 // End-cap with an open staff knee well under the far end; static collision still follows the counter.
 box(-2.958,.81,-5.902,.045,.701,.604,faceGreen,.009)
 box(-2.931,.877,-5.881,.013,.49,.457,walnutPanel,.005)
 for(const z of [-6.102,-5.668])box(-2.919,.877,z,.012,.515,.019,brass,.003)

 const registerStart=meshes.length
 box(-.47,1.33,-5.88,.66,.16,.48,black,.03)
 const registerIvory=metal(0xbba986,.57,0)
 registerIvory.userData.finish='ceramic'
 box(-.47,1.48,-5.98,.58,.22,.28,registerIvory,.03)
 box(-.47,1.62,-5.98,.48,.09,.22,black)
 for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(-.71+i*.067,1.423,-5.817+j*.061,.049,.028,.042,i===6?red:paper,.004)
 for(let x of [-1.88,-1.53]){
  const enamelPot=metal(x<-1.7?0x5e685a:0x746c59,.35,.08);enamelPot.userData.finish='ceramic'
  const body=cyl(x,1.255,-5.76,.145,.55,enamelPot)
  body.geometry=new T.LatheGeometry([[0,0],[.102,0],[.132,.011],[.139,.026],[.136,.397],[.128,.448],[.114,.478],[.106,.481]].map(([r,y])=>new T.Vector2(r,y)),24)
  cyl(x,1.704,-5.76,.133,.019,silver)
  const lid=cyl(x,1.735,-5.76,.117,.102,black)
  lid.geometry=new T.LatheGeometry([[0,0],[.117,0],[.124,.009],[.123,.021],[.096,.041],[.054,.055],[0,.061]].map(([r,y])=>new T.Vector2(r,y)),24)
  cyl(x,1.811,-5.76,.036,.039,wood)
  box(x+.132,1.568,-5.758,.036,.03,.051,silver)
  box(x+.135,1.305,-5.758,.036,.03,.048,silver)
  tube([[x+.145,1.559,-5.758],[x+.215,1.518,-5.758],[x+.206,1.355,-5.758],[x+.146,1.314,-5.758]],.017,black)
  const tap=cyl(x,1.375,-5.597,.027,.091,silver);tap.rotation.x=Math.PI/2
  box(x,1.407,-5.552,.027,.085,.034,black,.008)
  cyl(x,1.35,-5.55,.018,.029,brass)
  // Hairline sight glass with milk scale and a tired dark panel behind it.
  box(x-.06,1.496,-5.628,.03,.171,.016,iron,.006)
  box(x-.06,1.48,-5.617,.009,.132,.008,brass)
  box(x-.06,1.55,-5.617,.008,.022,.006,silver)
 }
 for(let part of meshes.slice(registerStart))part.position.x-=3.25
 // The original fuel sign is now an actual small inset enamel plaque, not a row of window posters.
 box(-5.55,.727,-5.497,.408,.197,.016,brass,.006)
 print(-5.55,.727,-5.485,.389,.177,(r,t,H)=>{
  r(0,0,600,H,'#c6ac7a');r(9,9,582,H-18,'#345148')
  t('NIGHTFALL',300,101,82,'#eddaa8',500,'Georgia')
  t('F U E L  •  S E R V I C E',300,196,36,'#e1c698')
 },.285)
 goods({box,cyl,art,label,print,metal,lit,tube,light,spot,rnd,col,iron,wood,cream,silver,black,red,brass,jade,paper,bottle,hues})
 const doorStart=meshes.length
 // Door and noticeboard
 box(3,1.51,-3.99,1.27,2.64,.104,jade)
 box(3,1.8,-3.91,1.12,1.82,.06,black)
 box(3,1.76,-3.865,1.04,1.73,.04,wood)
 const notices=[
 [2.89,2.28,.54,.21,'NO CREDIT','CASH ONLY','#8b2418','#e8c785'],
 [2.72,1.89,.34,.43,'LOST DOG','REWARD   $50','#3e3129','#eccf9c'],
 [3.16,1.88,.41,.36,'R O D E O','SAT • JUNE 14','#6e2017','#deb66c'],
 [2.73,1.43,.29,.34,'FOR SALE','1971 PICKUP','#232721','#d7cec0'],
 [3.12,1.4,.35,.48,'ELK PASS','TRAIL MAP','#142e31','#90b3a7'],
 [3.32,2.32,.19,.23,'CALL','555-0179','#373229','#c99562'],
 [2.92,1.08,.29,.18,'ROOMS','VACANCY','#62352d','#e3d6a6']]
 notices.forEach(([x,y,w,h,title,sub,ink,bg],i)=>{
  print(x,y,-3.819+i*.003,w,h,(r,t,H,a)=>{
   r(0,0,600,H,bg);r(9,9,582,H-18,ink);r(15,15,570,H-30,bg)
   t(title,300,Math.min(H*.45,110),Math.min(101,H*.4),ink,518,'Georgia')
   t(sub,300,H-41,Math.min(55,H*.235),ink,504)
   if(H>420){
    r(48,138,504,6,ink)
    if(i===4){
     for(let k=0;k<74;k++){
      a.strokeStyle='#554b3177';a.lineWidth=2;a.beginPath()
      for(let j=0;j<55;j++)a.lineTo(42+9.4*j,196+7*k+Math.sin(j*.22+k*.11)*28+Math.sin(k*.19)*17)
      a.stroke()
     }
     a.strokeStyle='#91351b';a.lineWidth=9;a.stroke(new Path2D('M52 614 Q75 292 293 477 T542 264'))
    }else{
     r(45,173,512,H*.38,ink)
     a.fillStyle=bg
     if(i===1)a.fill(new Path2D('M82 303 L121 218 210 294 348 290 433 221 489 314 453 360 420 320 395 389 325 432 240 432 169 390 151 322 119 359 Z M209 333h27v20h-27Z M325 333h27v20h-27Z M257 379h48v23h-48Z'),'evenodd')
     if(i===2)t('★  76  ★',300,312,112,bg,470,'Georgia')
     if(i===3){r(82,274,429,74,bg);r(279,220,113,61,bg);r(293,229,84,48,ink);for(let u of [156,415]){a.beginPath();a.arc(u,345,36,0,7);a.fillStyle=bg;a.fill()}}
     let lines=i===1?['Spotted near mile marker 18 on Sunday.','Answers to Finn. Red leather collar.','Please leave word at the station.']:i===2?['County Fairgrounds • Main arena']:['Runs well. Ask at the service desk.','One owner • New tires']
     lines.forEach((line,j)=>t(line,300,H*.38+219+j*30,23,ink,494,'Georgia'))
    }
   }
  },.215).rotation.z=rnd()*.22-.11
  box(x,y+h*.44,-3.79,.018,.018,.012,red)
 })
 box(2.48,1.37,-3.72,.032,.47,.092,silver)
 if(!(new URLSearchParams(location.search).has("capture")&&!new URLSearchParams(location.search).has("match")))for(const part of meshes.slice(doorStart))part.position.x-=.49
 poster(-1.17,1.54,-3.79,.62,.91,'WEST','GO FURTHER','#144447')
 poster(-5.2,1.62,-3.8,.71,1,'FRESH','HOT COFFEE','#802619')
 print(1.45,1.94,-3.768,.73,.233,(r,t,H)=>{r(0,0,600,H,'#dbc38e');r(9,9,582,H-18,'#701e10');t('CLOSED',300,139,121)},.41).rotation.z=-.12
 for(let x of [1.13,1.77])tube([[1.45,2.48,-3.79],[x,2.056,-3.77]],.004,black)
 // Crates, loose bottles, newspapers
 for(let [x,y,z] of [[1.74,.04,-3.2],[1.74,.33,-3.2],[.92,.04,-3.38],[-4,.04,-3.19],[-4.5,.04,-2.7]]){
  for(let j of [-1,1]){
   for(let i=0;i<3;i++){
    box(x,y+.054+i*.092,z+j*.226,.68,.068,.02,wood)
    box(x+j*.31,y+.054+i*.092,z,.023,.068,.45,wood)
   }
   for(let k of [-1,1])box(x+j*.286,y+.14,z+k*.2,.053,.28,.036,iron)
  }
  for(let i=0;i<4;i++)bottle(x-.22+.14*i,y,z,.33,green)
 }
 for(let i=0;i<24;i++){
  let x=rnd()*11-6,z=rnd()*2.6-3.74
  let o=box(x,.016+rnd()*.018,z,.13+rnd()*.18,.005,.21,rnd()<.76?paper:wood)
  o.rotation.y=rnd()*4;o.rotation.x=rnd()*.13
 }
 for(let i=0;i<4;i++){
  let x=4.54+i*.058
  cyl(x,1.59,-3.61,.025,3.17,iron)
 }
 box(4.52,1.7,-3.54,.19,.55,.36,jade)
}
