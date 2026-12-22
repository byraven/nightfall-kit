import * as T from 'three'
import {displayIslands} from './market-layout.js'
import {spentTyres,cautionCones} from './west-shoulder.js'
export function goods({box,cyl,art,label,print,metal,lit,tube,light,spot,rnd,col,iron,wood,cream,silver,black,red,brass,jade,paper,bottle,hues}){
 const tile=[0xbfae8e,0x3f443f,0xb6a283,0x50463d].map(c=>{
  const m=metal(c,.39,0);m.userData.tile=true;m.bumpScale=.0007;return m
 })
 for(let i=0;i<25;i++)for(let j=0;j<11;j++){
  let x=-8.04+i*.5,z=-9.51+j*.5
  box(x,.2,z,.495,.02,.495,tile[(i+j)%2+(rnd()<.23?2:0)])
 }
 // Close stock: the same cans, now with different era-correct printed wraps and
 // actually stamped metal end profiles. No extra distributions or materials.
 const tinPrints=[
  ['SUMMIT','ROLLED OATS','SLOW COOK · 14 OZ','#125052','#ecdab0','#a57b49'],
  ['TOMATO','WHOLE PEELED','PACKED IN JUICE','#a83422','#eee1b9','#5d5c37'],
  ['PEACHES','YELLOW HALVES','IN LIGHT SYRUP','#ac651d','#f1d9a0','#764125'],
  ['CORN','SWEET KERNELS','CREAM STYLE','#947322','#f2dca3','#3a6762'],
  ['BEANS','PINTO BEANS','OPEN · RINSE · HEAT','#37543a','#e8dbba','#a79349'],
  ['COFFEE','NIGHTFALL BLEND','MEDIUM ROAST','#52281e','#e6ceb0','#a85c39']
 ]
 const tins=tinPrints.map(([title,sub,line,ink,stock,accent],i)=>{
  const c=document.createElement('canvas');c.width=768;c.height=256
  const a=c.getContext('2d')
  const rect=(x,y,w,h,k)=>{a.fillStyle=k;a.fillRect(x,y,w,h)}
  const circle=(x,y,r,k)=>{a.fillStyle=k;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill()}
  const poly=(p,k)=>{a.fillStyle=k;a.beginPath();for(let j=0;j<p.length;j++)a[j?'lineTo':'moveTo'](...p[j]);a.closePath();a.fill()}
  const text=(t,x,y,s,k,face='Georgia',max=284)=>{
   a.textAlign='center';a.textBaseline='alphabetic';a.fillStyle=k;a.font='bold '+s+'px '+face;a.fillText(t,x,y,max)
  }
  const emblem=()=>{
   switch(i){
    case 0:
     // Screen-printed ridgeline and the sun, precisely the local trader's graphic.
     circle(192,78,36,accent)
     poly([[108,126],[171,69],[195,104],[218,81],[273,126]],ink)
     poly([[157,87],[171,69],[186,91],[172,86]],stock)
    break
    case 1:
     for(const [x,y,r] of [[172,133,23],[207,137,28],[195,118,19]])circle(x,y,r,accent)
     poly([[164,120],[178,100],[205,109],[225,93],[216,119],[193,126]],ink)
    break
    case 2:
     circle(182,130,25,accent);circle(202,122,27,ink);circle(203,122,20,stock);circle(206,122,10,accent)
     poly([[223,121],[235,103],[251,99],[246,116]],accent)
    break
    case 3:
     for(let y=0;y<5;y++)for(let x=0;x<5-y*.5;x++)circle(172+x*9+y*2,106+y*8,4,ink)
     poly([[165,111],[163,147],[192,155],[218,146],[219,110],[203,134],[189,144]],accent)
    break
    case 4:
     for(let j=0;j<4;j++){
      const x=161+j*19,y=134+8*(j%2)
      a.beginPath();a.moveTo(x,y+9);a.bezierCurveTo(x-14,y+5,x-11,y-10,x+2,y-10)
      a.bezierCurveTo(x+16,y-11,x+14,y+9,x,y+9);a.fillStyle=j%3?accent:ink;a.fill()
     }
    break
    default:
     circle(192,141,12,accent);circle(192,141,8,stock);circle(192,141,5,ink)
     rect(151,140,26,3,ink);rect(207,140,26,3,ink)
   }
  }
  for(const ox of [0,384]){
   a.save();a.translate(ox,0)
   rect(0,0,384,256,ink)
   // Individual label identities without replacing the original palette.
   switch(i){
    case 0:
     rect(40,39,304,171,stock);rect(56,53,272,143,stock)
     emblem();text(title,192,159,32,ink,'Georgia')
     text(sub,192,183,14,ink,'system-ui')
    break
    case 1:
     rect(36,29,312,174,stock);rect(42,34,300,41,ink)
     text(title,192,65,32,stock,'Georgia')
     text(sub,192,100,17,ink,'system-ui')
     emblem();text('GARDEN SELECT',192,180,13,ink,'Georgia')
    break
    case 2:
     rect(29,28,326,178,stock);rect(40,41,304,153,ink)
     text(title,192,85,40,stock,'Georgia');emblem()
     rect(63,158,258,24,stock);text(sub,192,176,15,ink,'system-ui')
    break
    case 3:
     rect(36,29,312,180,stock);rect(42,34,297,35,accent)
     text('HILLSIDE',192,60,22,stock,'Georgia');text(title,192,105,36,ink,'Georgia');emblem()
     text(sub,192,181,14,ink,'system-ui')
    break
    case 4:
     a.beginPath();a.ellipse(192,121,144,84,0,0,7);a.fillStyle=stock;a.fill()
     text(title,192,107,41,ink,'Georgia');emblem()
     text(sub,192,176,14,ink,'system-ui')
    break
    default:
     rect(38,36,307,169,stock);rect(46,44,292,154,stock)
     text(sub,192,75,17,ink,'Georgia');text(title,192,121,43,ink,'Georgia');emblem()
     text('GROUND FOR PERCOLATORS',192,178,12,ink,'system-ui')
   }
   rect(0,17,384,3,stock);rect(0,227,384,3,stock)
   text(line,192,220,12,stock,'system-ui')
   text('NET WT 14 OZ',192,247,10,stock,'Menlo')
   for(let j=0;j<16;j++)rect(350+j*1.36,155,1+(j%3===1),33,stock)
   // Wear aligns to label edges, not the light.
   rect(374,2,4,254,'#140f0a4a');rect(378,3,2,250,'#d9c2a966')
   for(let j=0;j<310;j++){
     const x=(Math.sin(j*34.163+2.15*i)*.5+.5)*383
     const y=(Math.sin(j*17.751+3.81*i)*.5+.5)*255
     const side=Math.min(x,384-x,y,256-y)<24
     rect(x,y,.7+(j%13)*.32,.55+(j%7)*.39,side?'#f7e0bd55':'#392b1b19')
   }
   a.restore()
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:.56})
 })
 // Rolled, pressed top face with two ribs, a shallow recess and uninterrupted side seam.
 const tinEnds=(x,y,z,r)=>{
  const lid=cyl(x,y,z,r,.007,silver),old=lid.geometry
  const ring=[[0,.0006],[.555,.0006],[.576,.0013],[.645,.0015],[.701,.0007],
    [.816,.0007],[.853,.0014],[.919,.0018],[.945,.0035],[.966,.0044],
    [.986,.0042],[1.0,.0020],[1.0,-.0038]]
   .reverse().map(([d,v])=>new T.Vector2(d*r,v))
  lid.geometry=new T.LatheGeometry(ring,16);old.dispose()
 }
 const prices=['29¢','45¢','59¢','75¢','89¢','35¢'].map((price,i)=>{
  const c=document.createElement('canvas');c.width=384;c.height=120
  const a=c.getContext('2d')
  a.fillStyle='#e6cd93';a.fillRect(0,0,384,120)
  a.fillStyle='#872718';a.fillRect(0,0,113,120)
  a.fillStyle='#fbe3ad';a.font='bold 29px Georgia';a.fillText('SPECIAL',6,47,100)
  a.font='24px Menlo';a.fillText('No. 0'+(i+1),12,86)
  a.fillStyle='#301912';a.font='bold 92px Georgia';a.fillText(price,125,89)
  a.font='bold 27px Arial';a.fillText('EA.',323,85)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=16
  return new T.MeshStandardMaterial({map,roughness:.78})
 })
 // Tight, feathered shelf contacts. One atlas and one merged batch; these stay in the lit pass,
 // so there is no fake black polygon or unwanted repeated depth mark.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64
 const shadowCtx=shadowCanvas.getContext('2d'),shade=shadowCtx.createRadialGradient(32,32,0,32,32,32)
 for(const [t,opacity] of [[0,.43],[.55,.36],[.76,.20],[1,0]])
  shade.addColorStop(t,'rgba(15,10,6,'+opacity+')')
 shadowCtx.fillStyle=shade;shadowCtx.fillRect(0,0,64,64)
 const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
 contact.userData.batchTransparent=true
 function contactPatch(x,y,z,w,h){
  const o=box(x,y,z,w,.001,h,contact)
  o.geometry.dispose();o.geometry=new T.PlaneGeometry(w,h);o.rotation.x=-Math.PI*.5
 }

 // Repeated stock is split into three useful zones at distinct heights, leaving clear views from door.
 const display=metal(0x3a4b3c,.59,0), lip=metal(0xa49169,.51,.22)
 const packing=metal(0x958268,.83,0), pull=metal(0x74634b,.69,.24), tray=metal(0x262521,.76,0)
 display.userData.finish='cabinet';packing.userData.finish='paper'
 for (const [idx,{x,z,lengthScale:l}] of displayIslands.entries()){
  const levels=idx===0?[.40,.705,1.015,1.325,1.632]:idx===1?[.41,.73,1.047,1.367]:[.38,.68,.979]
  const top=levels[levels.length-1]+(idx===2?.088:.054)
  box(x,.288,z,.652,.157,1.58*l,display,.012)
  const spine=idx===2?.959:top // The shallow return counter has a continuous top, never a board through the forms.
  if(idx===0){
   // The end bay's top divider was removed for taller stock, an actual see-through
   // opening over the unchanged shelf deck. The two outside posts still carry the top.
   const lo=-.764*l,cut=.348*l,hi=.764*l
   box(x,(.394+spine)*.5,z+(lo+cut)*.5,.029,spine-.394,cut-lo,wood)
   const head=1.335
   box(x,(.394+head)*.5,z+(cut+hi)*.5,.029,head-.394,hi-cut,wood)
   box(x,head-.004,z+(cut+hi)*.5,.031,.012,hi-cut-.018,lip,.004)
  }else box(x,(.394+spine)*.5,z,.029,spine-.394,1.528*l,display)
  for(const dx of [-.306,.306])for(const dz of [-.751,.751])box(x+dx,(top+.24)*.5,z+dz*l,.033,top-.20,.037*l,iron)
  for(const [level,y] of levels.entries()){
   const isTop=level===levels.length-1, d=idx===1&&level>=2?.584:.65
   box(x,y,z,d,.041,1.569*l,wood,.004)
   for(const side of [-1,1]){
    let edge=x+side*d*.5
    box(edge,y+.004,z,.018,.052,1.566*l,display,.003)
    box(edge+side*.01,y+.032,z,.007,.008,1.547*l,lip,.001)
    for(const off of [-.523,.326]){
     const tag=box(edge+side*.015,y+.004,z+off*l,.118,.036,.002,prices[(idx+level+(off>0?1:0))%6])
     tag.rotation.y=side*Math.PI/2
    }
    if(idx===2&&isTop)continue // low endcap is a usable surface, not five more stacks of glass
    for(let j=0;j<8;j++){
     const s1=rnd(),s2=rnd(),s3=rnd(),s4=rnd()
     const density=idx===0?(isTop?.58:.75):idx===1?(isTop?.22:.48):.60
     if(s1>density||(idx===0&&isTop&&j>=5)||((j>=3&&j<=5)&&idx===1&&isTop)||((j===3||j===4)&&idx===2&&level===1))continue
     const shortRack=idx===2
     const slot=shortRack?[0,-1,1,2,-1,3,-1,4][j]:j
     // bottle() uses one seeded sample; skip material, not the RNG sequence of later fixtures.
     if(shortRack&&slot<0){rnd();continue}
     const u=x+side*(.169+s2*.054)
     const v=z+(shortRack?(-.618+slot*.30)*l:-.628+j*.165)+(s3-.5)*(shortRack?.026:.031)
     const bottled=idx===2 || (idx===1 && level===1 && j<4)
     if(bottled){
      contactPatch(u-.006,y+.0215,v,.124,.132)
      bottle(u,y+.022,v,.228+s3*.047,hues[(level+Math.floor(j/3))%hues.length])
     }else if(idx===1&&level!==0){
      // Paper goods and tape rolls, warming through scuffed lit edges instead of shiny glass.
      const h=.082+s2*.093,w=.122+s4*.035
      box(u,y+.021+h*.5,v,w,h,.126,j%4===0?display:packing,.005).rotation.y=(s4-.5)*.105
      const a=(s4-.5)*.105,dx=side*Math.cos(a),dz=-side*Math.sin(a),ty=y+.047+h*.36
      box(u+dx*(w*.5+.003),ty,v+dz*(w*.5+.003),.006,.026,.083,lip,.003).rotation.y=a
      ;(lip.userData.roadLabels??=[]).push([u+dx*(w*.5+.0064),ty,v+dz*(w*.5+.0064),a+side*Math.PI/2,(j+level)%3])
     }else{
      const base=y+.022, radius=.052+s2*.013,height=.129+s3*.064, m=tins[(idx+level+(j>=4?1:0))%tins.length]
      contactPatch(u-.006,y+.0215,v,.161,.159)
      cyl(u,base+height*.5,v,radius,height,m).rotation.y=(s4-.5)*(idx===0&&j===4?.96:.53)
      tinEnds(u,base+height,v,radius+.001)
      cyl(u,base,v,radius+.001,.005,silver)
      if(idx===0&&j%3===0){
       cyl(u-side*.122,base+height*.5,v-.018,radius,height,m)
       tinEnds(u-side*.122,base+height,v-.018,radius+.001)
      }
     }
    }
   }
  }
  // An end-frame rather than a floating sign; subdivision supports the actual usable shelf.
  for(const side of [-1,1]){
   box(x+side*.247,(top+.32)*.5,z+.763*l,.055,top-.32,.062*l,wood,.007)
   box(x+side*.247,.337,z+.792*l,.051,.052,.02*l,iron,.006)
  }
  print(x,top-.044,z+.794*l,.385,.080,(r,t,H)=>{
   r(0,0,600,H,'#2c4339');r(14,9,572,2,'#b8a982');t(['PANTRY','ROAD KIT','REFILLS'][idx],300,81,65,'#e4d5a7')
  },.30)
  if(idx===2){
   // Returned soda crate and a folded refill card: a low silhouette frames the view from the door.
   box(x,.999,z-.416*l,.491,.04,.563*l,tray,.009)
   for(const dz of [-.685,-.147])box(x,1.049,z+dz*l,.491,.084,.027*l,display,.005)
   for(const dx of [-.232,.232])box(x+dx,1.049,z-.416*l,.026,.084,.551*l,display,.005)
   for(const [dx,dz,h,m] of [[-.139,-.575,.226,0],[-.02,-.596,.245,3],[.128,-.57,.224,2],[.105,-.413,.221,1]])
    bottle(x+dx,1.017,z+dz*l,h,hues[m])
   box(x-.064,1.008,z+.184*l,.285,.021,.398*l,packing,.005).rotation.y=-.092
   box(x-.06,1.021,z+.164*l,.266,.007,.38*l,paper,.004).rotation.y=.147
   box(x-.0735,1.0275,z+.164*l-.093,.074,.006,.014,pull,.002).rotation.y=.147
  }
 }
 // Cash drawer, curved key bed, hand crank
 box(-3.72,1.61,-5.845,.421,.126,.061,black,.011)
 const readout=print(-3.72,1.61,-5.809,.382,.09,(r,t,H,a)=>{
   r(0,0,600,H,'#1c1916')
   // Five mechanical leaf windows behind a single polished cover.
   const x=[85,174,246,317,389,453,526],w=[62,69,69,68,52,69,69]
   const stock=a.createLinearGradient(0,0,0,H)
   for(const [h,c] of [[0,'#080502'],[.18,'#1a1814'],[.48,'#25221c'],[.81,'#181715'],[1,'#0e0f0d']])stock.addColorStop(h,c)
   Array.from('$024.49').forEach((digit,i)=>{
    const px=x[i]-w[i]*.5,dy=[.3,0,-.6,.9,-.3,0,.4][i]
    r(px,4,w[i],H-8,'#100e0b');r(px+1.7,8,w[i]-3.4,H-12,stock)
    r(px+1.5,6,1.4,H-14,'#67452c91')
    t(digit,x[i],108+dy,78,'#ffe6ab',56)
   })
 },.57,'till')
 readout.material.userData.glass=true
 readout.material.roughness=.26
 readout.material.userData.nfShopEnv=.71
 // Cast brass drawer pull: a shallow bow with a real gap for the fingers.
 {
  const mounted=metal(0xffffff,.414,.6);mounted.vertexColors=true
  const origin=box(-3.72,1.324,-5.631,.330,.022,.056,mounted)
  const cols=25,rows=15,v=[],uv=[],c=[],idx=[]
  const old=new T.Color(0x795233),warm=new T.Color(0xb18d57)
  for(let j=0;j<=cols;j++){
   const u=j/cols, k=Math.sin(Math.PI*u),x=.33*(u-.5)
   const curve=.031*k**1.28
   const tip=(j===0||j===cols)?.12:1,rz=(.011+.0026*k)*tip,ry=(.0105+.0039*k)*tip
   for(let i=0;i<=rows;i++){
    const f=i/rows,t=f*Math.PI*2
    const p=Math.sin(t),b=Math.cos(t)
    v.push(x,p*ry,curve+b*rz)
    uv.push(u,f)
    const finger=(Math.max(0,k-.32)/.68)**1.32*Math.max(.1,.45+.55*b)
    const hairline=.052*(.5+.5*Math.sin(47*u+17*f))**8
    const cloth=old.clone().lerp(warm,Math.min(1,.08+.83*finger+hairline))
    c.push(cloth.r,cloth.g,cloth.b)
    if(j<cols&&i<rows){
     const z=j*(rows+1)+i
     idx.push(z,z+rows+1,z+1,z+1,z+rows+1,z+rows+2)
    }
   }
  }
  const pull=new T.BufferGeometry()
  pull.setAttribute('position',new T.Float32BufferAttribute(v,3))
  pull.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  pull.setAttribute('color',new T.Float32BufferAttribute(c,3))
  pull.setIndex(idx);pull.computeVertexNormals()
  origin.geometry.dispose();origin.geometry=pull
 }
 tube([[-3.43,1.48,-5.92],[-3.34,1.48,-5.92],[-3.32,1.55,-6.04],[-3.23,1.55,-6.04]],.017,brass)
 for(let i=0;i<7;i++)rnd() // preserve the seeded prop sequence
 for(let x of [-6.3,-3.84]){
  cyl(x,.88,-6.68,.255,.112,red)
  cyl(x,.813,-6.68,.259,.036,silver)
  for(let k=0;k<4;k++){
   let a=k*1.57
   tube([[x+.207*Math.cos(a),.213,-6.68+.207*Math.sin(a)],[x+.177*Math.cos(a),.46,-6.68+.177*Math.sin(a)],[x+.151*Math.cos(a),.801,-6.68+.151*Math.sin(a)]],.019,iron)
  }
 }
 // Small traces of the shift: an uncollected receipt, a cold diner mug and worn key tops.
 const keycaps=art(-3.7255,1.4377,-5.756,.531,.181,(a,w,h)=>{
  a.textAlign='center';a.textBaseline='middle';a.font='bold .024px Menlo'
  for(let row=0;row<3;row++)for(let i=0;i<8;i++){
   a.fillStyle=i===6?'#ffdf9f':'#35261e'
   a.fillText([['7','8','9','10','20','50','C','%'],['4','5','6','00','1','5','R','+'],['1','2','3','0','.','–','T','=']][row][i],w/2+(i-3.5)*.067,h/2+(row-1)*.061,.044)
  }
 },col(.34,.31,.25),768)
 keycaps.rotation.x=-Math.PI/2
 const slip=art(-3.212,1.2594,-5.599,.158,.326,(a,w,h)=>{
  a.scale(w/360,w/360)
  a.fillStyle='#cdbf9b';a.fillRect(0,0,360,742)
  a.fillStyle='#2b231c';a.textAlign='center';a.font='bold 43px Georgia';a.fillText('Nightfall',180,69)
  a.font='19px Menlo';a.fillText('R O A D S I D E   S U P P L Y',180,106,320)
  a.textAlign='left';a.font='22px Menlo'
  ;['No. 004063    11:48 PM','-----------------------','PUMP 02    UNLEADED','QTY         13.61 GAL','','TOTAL          $ 24.49','CASH           $ 25.00','CHANGE         $  0.51','-----------------------','THANK YOU · DRIVE SAFE'].forEach((v,i)=>a.fillText(v,22,173+i*43,316))
  a.fillStyle='#755b3d44';a.fillRect(0,452,360,3)
  for(let k=0;k<55;k++)a.fillRect(32+k*5,617,1+k%3,41)
 },col(.4,.39,.33),384)
 slip.geometry.dispose();slip.geometry=new T.PlaneGeometry(.158,.326,5,28)
 const paperPos=slip.geometry.attributes.position
 for(let i=0;i<paperPos.count;i++){
  const X=paperPos.getX(i),Y=paperPos.getY(i),d=Math.max(0,-Y-.128),a=d/.019
  paperPos.setY(i,Y+d-.019*Math.sin(a));paperPos.setZ(i,.0008*Math.sin(X*52+Y*23)+.019*(Math.cos(a)-1))
 }
 slip.geometry.computeVertexNormals()
 slip.rotation.x=-Math.PI/2;slip.rotation.z=-.043
 const mug=metal(0xd5c39e,.28,0);mug.userData.finish='ceramic';mug.bumpScale=.00038
 const coffee=metal(0x25150b,.17,0);coffee.userData.finish='ceramic'
 const mugX=-3.225,mugZ=-5.929
 const body=cyl(mugX,1.254,mugZ,.071,.15,mug)
 body.geometry=new T.LatheGeometry([[0,0],[.048,0],[.058,.003],[.066,.02],[.071,.119],[.07,.134],[.067,.137],[.062,.136],[.061,.132],[.057,.034],[.047,.024],[0,.024]].map(([x,y])=>new T.Vector2(x,y)),32)
 cyl(mugX,1.344,mugZ,.0605,.002,coffee)
 for(let dy of [.103,.114])cyl(mugX,1.254+dy,mugZ,.0711,.004,jade).geometry=new T.CylinderGeometry(.0711,.0711,.004,32,1,true)
 tube([[mugX+.063,1.363,mugZ],[mugX+.105,1.359,mugZ],[mugX+.118,1.324,mugZ],[mugX+.092,1.294,mugZ],[mugX+.061,1.293,mugZ]],.010,mug)
 // Opening mat with bound edge and a salt-stained pile. Ends are slightly frayed, not a new rug.
 const mat=metal(0x43362a,.9,0),bound=metal(0x232520,.86,0),matGrit=metal(0x796957,.96,0)
 for(const m of [mat,bound,matGrit])m.userData.finish='rubber'
 box(3.787,.217,-4.465,.804,.014,.424,mat,.006)
 for(let sign of [-1,1]){
  box(3.787,.225,-4.465+sign*.207,.802,.006,.022,bound,.004)
  box(3.787+sign*.393,.225,-4.465,.021,.006,.415,bound,.004)
 }
 for(let i=0;i<26;i++){
  let shift=Math.sin(i*4.864),len=.352+Math.sin(i*8.071)*.017
  box(3.416+i*.029,.2255,-4.468+.011*shift,.006,.002,len,i%9===0?matGrit:bound).rotation.y=.004*shift
 }
 for(const [cx,cz] of [[3.55,-4.588],[3.798,-4.52],[3.926,-4.309]]){
  for(let i=0;i<9;i++){
   const u=cx+Math.sin(9.1*i)*.074,v=cz+Math.cos(7.1*i)*.04
   box(u,.2267,v,.012+(i%3)*.008,.002,.008,matGrit).rotation.y=i*.83
  }
 }
 // Register shift card in a pocket-sized, hard-backed ledger.
 box(-4.338,1.259,-5.818,.373,.010,.449,jade,.006).rotation.y=-.028
 const log=art(-4.33,1.265,-5.824,.342,.405,(a,w,h)=>{
  a.scale(w/402,w/402);a.fillStyle='#dac8a3';a.fillRect(0,0,402,477)
  a.fillStyle='#2a4a49';a.font='bold 27px Georgia';a.fillText('C L O S I N G  R E C O R D',23,48,360)
  a.strokeStyle='#59635770';a.lineWidth=2
  for(let i=0;i<7;i++){a.beginPath();a.moveTo(21,86+i*54);a.lineTo(381,86+i*54);a.stroke()}
  a.fillStyle='#344243';a.font='italic 23px Georgia'
  for(const [i,line] of ['11:30  LAST SHIFT','11:48  PUMP 2 / CASH','Restock shelf B','Lock latch after dusk'].entries()){
   a.save();a.translate(27+i*3,118+i*54);a.rotate((i%3-1)*.021);a.fillText(line,0,0,340);a.restore()
  }
  a.strokeStyle='#944326';a.lineWidth=4;a.beginPath();a.ellipse(159,206,137,19,-.018,0,7);a.stroke()
 },col(.29,.288,.265),768)
 log.rotation.set(-Math.PI/2,0,.031)
 // Service aisle lamps with tapered shades
 for(let x of [-6,-2,.9]){
  cyl(x,3.165,-7.28,.013,.84,black)
  let shade=cyl(x,2.74,-7.28,.31,.22,jade);shade.geometry=new T.CylinderGeometry(.093,.342,.213,32)
  cyl(x,2.625,-7.28,.334,.022,brass);cyl(x,2.607,-7.28,.302,.026,lit(3.3,1.94,.7))
  spot(x,2.56,-7.28,0xffc280,12,1.1,.75,true)
 }
 // Freestanding ice chest and a newspaper stand
 box(-2.02,.474,-3.237,1.59,.915,.91,cream,.066)
 box(-2.02,.925,-3.25,1.613,.081,.882,iron,.034)
 for(let dx of [-.388,.388]){
  box(-2.02+dx,.971,-3.27,.729,.04,.742,jade,.018)
  box(-2.02+dx,1.007,-3.01,.244,.031,.044,silver)
 }
 print(-2.02,.537,-2.774,1.328,.504,(r,t,H)=>{r(0,0,600,H,'#ddd4af');t('I C E',300,168,157,'#952616')},.42)
 let x=-.745
 for(let side of [-1,1])for(let z of [-3.44,-3.02])cyl(x+side*.357,.655,z,.018,1.31,iron)
 for(let i=0;i<3;i++){
  let y=.129+i*.388
  box(x,y,-3.21,.77,.035,.45,iron)
  print(x,y+.205,-3.163,.687,.354,(r,t,H)=>{
   r(0,0,600,H,'#cbbc97');t(['County News','The Journal','The Post'][i],300,72,66,'#27201a',570,'Georgia')
   r(28,87,547,6,'#241915');r(30,116,224,163,'#4f5147')
   for(let k=0;k<12;k++)r(271,120+k*14,275+rnd()*27,6,'#474036')
  },.39).rotation.x=-.42
  box(x,y+.117,-3.003,.733,.023,.019,silver)
 }
 // Hand-lettered wall advert, battered parcels and a disused tire
 const wallAd=print(-8.24,1.81,-6.22,2.6,1.25,(r,t,H)=>{
  r(0,0,600,H,'#d7ba87');r(8,8,584,H-16,'#164448')
  t('N I G H T F A L L',300,60,34);t('Motor Oil',300,174,110,'#e8c48a',544,'Georgia')
  t('KEEP THE WEST MOVING',300,236,27)
 },.234);wallAd.rotation.y=Math.PI/2
 for(let [x,y,z] of [[-7.8,.438,-5.3],[-7.8,.893,-5.3],[-7.51,.438,-4.76],[-5.01,.232,-3.21],[-5.7,.232,-3.32]]){
  box(x,y,z,.593,.447,.465,wood,.009)
  box(x,y,z+.238,.077,.445,.009,paper)
  box(x,y+.226,z,.077,.011,.468,paper)
  print(x-.147,y+.04,z+.239,.157,.106,(r,t,H)=>{r(0,0,600,H,'#ccb381');t('HANDLE',300,144,108,'#331918');t('WITH CARE',300,314,95,'#331918')},.23)
 }
 spentTyres({cyl,metal})
 cautionCones({box,cyl,metal})
 // Exterior siding, flashing, utility housing on rear
 // Service wall plating and physical drip edges are now in service.js (outfall).
 for(let i=0;i<66;i++)box(-8.37+i*.195,1.888,-10.024,.049,3.365,.043,iron)
 box(-2,3.813,-10.409,13.56,.23,.091,red)
 box(-2,.214,-10.074,13.03,.382,.111,iron)
 box(-4.85,1.178,-10.098,1.31,2.36,.062,jade)
 box(-4.85,2.416,-10.15,1.46,.103,.27,iron)
 box(-5.33,1.159,-10.181,.181,.041,.08,brass)
 for(let i=0;i<2;i++){
  let x=-2.4+4.87*i
  box(x,1.99,-10.32,1.2,.731,.619,cream,.04)
  for(let k=0;k<16;k++)box(x,1.707+k*.037,-10.641,1.05,.023,.029,iron)
  tube([[x,1.677,-10.242],[x-.123,1.23,-10.241],[x-.67,.93,-10.24],[x-.71,.036,-10.24]],.037,iron)
 }
 for(let i=0;i<6;i++)box(.2,.081+i*.123,-10.87,1.22,.085,.94,wood)
}
