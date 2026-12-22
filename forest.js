import * as T from 'three'

export function landscape(world,rnd){
 // Local deterministic stream keeps set dressing after the landscape unchanged.
 let seed=3187
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const mix=(a,b,k)=>a+(b-a)*k
 const smooth=(a,b,v)=>{let k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)}
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024
 const c=atlas.getContext('2d')
 c.lineCap='round'
 // Needle clusters are painted as irregular, hanging fans, not an unbroken cone.
 // Vary the crown architecture (balsam, broad spruce, leaning fir, damaged snag).
 const species=[
  [ .07,.91,.13,.37,.03],[-.14,.71,.06,.34,.21],[ .04,1.16,.22,.58,.04],[ -.10,.91,.11,.50,.10],
  [.09,1.08,.23,.45,.02],[-.05,.91,.29,.29,.16],[.11,1.03,.16,.61,.08],[-.01,.61,.43,.40,.55]
 ]
 for(let k=0;k<species.length;k++){
  const [lean,spread,visible,drop,broken]=species[k]
  const x=256+k%4*512,y=Math.floor(k/4)*512
  const trunk=(t)=>x+lean*310*(1-t)**1.28+7*Math.sin((1-t)*4.2+k)*(1-t)
  c.save();c.beginPath();c.rect(x-253,y+3,506,506);c.clip()
  c.beginPath();c.moveTo(trunk(0),y+12)
  for(let i=1;i<=24;i++){const t=i/24;c.lineTo(trunk(t),y+12+485*t)}
  c.strokeStyle='#9aa49a';c.lineWidth=k===7?4.4:5.8;c.stroke()
  const batches=[[],[],[],[]]
  const add=(classId,a,b,d,e)=>batches[classId].push(a,b,d,e)
  for(let j=0;j<93;j++){
   const t=(j+.2+.6*rand())/93
   const X=trunk(t),Y=y+15+459*t
   const side=(j%2===0?1:-1)*(k&1?-1:1)
   const loss=(rand()<broken*.4||(k===7&&t>.46&&side===1))?.13:1
   const tier=.66+.34*Math.max(0,Math.cos(t*(36+k*4)+k+side*.54))
   const low=1-.86*smooth(1-visible,1.01,t)
   const L=side*248*spread*(.035+.965*Math.sin(t*2.28)**(.84-k*.033))*tier*low*loss*(.26+.74*rand())
   const D=Math.abs(L)*(drop+.35*rand())-7*rand()
   add(3,X,Y,X+L,Y+D)
   for(let b=0;b<14;b++){
    let s=(b+rand())/14,x1=X+s*L,y1=Y+D*s*s
    let reach=(Math.abs(L)*(.085+.19*rand())+2)*(1-s*.73)
    const x2=x1+side*reach*(.23+.36*rand()),y2=y1+reach*(.64+.45*rand())
    add(2,x1,y1,x2,y2)
    for(let n=0;n<4;n++){
     let v=.18+.74*rand(),a=mix(x1,x2,v),b=mix(y1,y2,v)
     add(rand()<.52?0:1,a,b,a+reach*(rand()-.27)*side,b+reach*(.2+.41*rand()))
    }
   }
  }
  const widths=[1,1.75,2.65,3],tints=['#b2c3b7','#d0ddcf','#e4ebe1','#9eab9d']
  for(let b=0;b<4;b++){const v=batches[b];c.beginPath();for(let i=0;i<v.length;i+=4){c.moveTo(v[i],v[i+1]);c.lineTo(v[i+2],v[i+3])}c.lineWidth=widths[b];c.strokeStyle=tints[b];c.stroke()}
  c.restore()
 }
 const trees=[],tone=[],uv=[],ix=[]
 function card(x,z,y,h,r,axis,k,f,base,clump,flip){
  const U=Math.cos(axis),V=Math.sin(axis),lean=(rand()-.5)*r*.31
  const l=r*(.73+.29*rand()),m=r*(.73+.35*rand()),i=trees.length/3
  trees.push(x-l*U,y,z-l*V,x+m*U,y,z+m*V,x+(m+lean)*U,y+h,z+(m+lean)*V,x+(lean-l)*U,y+h,z+(lean-l)*V)
  const a=k%4*.25+.002,b=a+.246,v=.5*(1-Math.floor(k/4))+.004,w=v+.492
  const u0=flip?b:a,u1=flip?a:b
  uv.push(u0,v,u1,v,u1,w,u0,w);ix.push(i,i+1,i+2,i,i+2,i+3)
  // Aerial colour comes from optical distance and height; near roots remain neutral dark.
  const cool=[.27,.32,.375],tree=[.31,.35,.395],lit=.66+.34*Math.abs(U*.42-V*.91)
  for(let j=0;j<4;j++){
   const crown=j>=2?.94:.72,tr=f*(j>=2?.71:1.19)*(1.08-.28*clump)
   for(let p=0;p<3;p++)tone.push(mix(tree[p]*lit*crown*base,cool[p],tr)*(j%3===0?.88:1.04))
  }
 }
 function tree(x,z,y,h,d,k,canopy,cross=false){
  const f=(1-Math.exp(-Math.max(0,d-15)*.012))*.87
  const axis=Math.atan2(-x,z),r=h*(k===7?.18:.25+.105*rand())*mix(.78,1.14,canopy),b=.62+.58*rand()
  card(x,z,y,h,r,axis+(rand()-.5)*.42,k,f,b,canopy,rand()>.5)
  if(cross)card(x,z,y,h*.99,r*.88,axis+1.43,k,f,b*.77,canopy,rand()>.5)
 }
 // Two depth fields in broken stands. Consume the historical global seed even when
 // this tree is rejected, so we do not move any subsequent station props.
 for(let j=0;j<1550;j++){
  const a=rnd()*5-2.3,d=32+85*rnd(),x=Math.sin(a)*d,z=-Math.cos(a)*d
  if(x>9&&x<21)continue
  const heightSeed=rnd()
  for(let i=0;i<44;i++){rnd();rnd();rnd();rnd();rnd()}
  const pocket=.55+.24*Math.sin(x*.087+z*.066)+.22*Math.cos(x*.073-z*.092)
  if(rand()>.32+.63*pocket)continue
  const y=-.32+2.6*Math.max(0,.72*Math.sin(d*.045+a*2.4)+.31*Math.cos(d*.12-a*3.8))*smooth(40,83,d)
  tree(x,z,y,Math.max(1.5,d*(.047+.05*pocket)*(.31+heightSeed**2*1.25)),d,Math.floor(rand()*8),pocket)
 }
 for(let j=0;j<1150;j++){
  const a=rand()*6.283,d=24+rand()*51,x=Math.sin(a)*d,z=Math.cos(a)*d
  if(x>9&&x<21)continue
  const pocket=.55+.28*Math.sin(x*.24+z*.17)+.17*Math.cos(x*.11-z*.33)
  if(rand()>.40+.62*pocket)continue
  tree(x,z,-.30+Math.max(0,pocket-.50)*smooth(31,64,d)*1.24,.7+rand()**2*(1.36+pocket*4.2),d,Math.floor(rand()*8),pocket,d<36)
 }
 const heroes=[[-15.2,5.9,5.5],[-16.4,1.8,8.4],[-19.8,-2.8,6.2],[-14.3,-5.2,5.6],[-15.1,-10.3,7.6],[-19.1,-14.8,6.6],[20.9,12.7,6.2],[23.8,6.5,8.4],[21.9,1.2,4.3],[29.7,-4.4,8.7],[26.7,-9.6,5.5],[22.8,-15.5,6.2],[23.7,-21.8,7.9]]
 for(let j=0;j<heroes.length;j++){
  const [x,z,h]=heroes[j]
  tree(x,z,-.32,h,Math.hypot(x,z),[4,2,7,0,3,6][j%6],.86,true)
 }
 const forest=new T.BufferGeometry()
 forest.setAttribute('position',new T.Float32BufferAttribute(trees,3))
 forest.setAttribute('color',new T.Float32BufferAttribute(tone,3))
 forest.setAttribute('uv',new T.Float32BufferAttribute(uv,2));forest.setIndex(ix)
 const map=new T.CanvasTexture(atlas);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 world.add(new T.Mesh(forest,new T.MeshBasicMaterial({map,alphaTest:.30,vertexColors:true,side:T.DoubleSide})))

 // Segmented sedge leaves are faceted in three dimensions and slip between the
 // concrete lip and gravel. One batch; no new lights or shadow maps.
 const p=[],colors=[]
 function blade(x,y,z,w,dx,h,dz,k){
  const theta=rand()*6.283,U=Math.cos(theta),V=Math.sin(theta)
  const b=[x-U*w,y,z-V*w],a=[x+U*w,y,z+V*w]
  const d=[x+dx*.45-U*w*.48,y+h*.71,z+dz*.45-V*w*.48],c=[x+dx*.45+U*w*.48,y+h*.71,z+dz*.45+V*w*.48]
  const tip=[x+dx,y+h,z+dz]
  p.push(...b,...a,...d,...a,...c,...d,...d,...c,...tip)
  const warm=Math.exp(-.39*Math.hypot(x-3.3,z-1))+.63*Math.exp(-.43*Math.hypot(x+3.8,z-.7))
  for(const h of [.24,.24,.86,.24,.80,.86,.86,.80,1.34]){
   colors.push(k*h*(.48+.78*warm),k*h*(.61+.39*warm),k*h*(.37+.08*warm))
  }
 }
 for(let i=0;i<870;i++){
  let x=rnd()*25-13,z=rnd()*20-8
  if((x>-8&&x<9.4&&Math.abs(z+3.67)>.32&&Math.abs(z)>.32)||x>10.9)continue
  if(x>-6&&x<9&&z>-1&&Math.min(Math.abs(x-3.55),Math.abs(x+2.5))>.5)continue
  let h=.025+rnd()**2*.33
  for(let j=0;j<14;j++)blade(x+.22*rnd(),.003,z+rnd()*.17,.004+rnd()*.01,.3*rnd()-.14,h*(.63+rnd()),rnd()*.16,.009+.038*rnd())
 }
 for(let i=0;i<160;i++){
  const road=i<110, z=road?-12+rand()*36:2.4+rand()*18
  const lane=i%3,x=road?(lane===0?19.36:lane===1?10.68:9.57)+(rand()-.5)*.64:-8.91+(rand()-.5)*2.08
  const bank=.43+.48*Math.sin(z*.75)+.18*Math.cos(z*1.3+lane*2)
  if(rand()>bank)continue
  const height=.08+rand()**1.65*.29
  for(let j=0;j<12;j++) {
   const t=rand()*6.283,d=rand()*.23
   blade(x+Math.sin(t)*d,.004,z+Math.cos(t)*d,.004+rand()*.013,Math.sin(t)*.20,height*(.55+.65*rand()),Math.cos(t)*.20,.015+.032*rand())
  }
 }
 const grass=new T.BufferGeometry()
 grass.setAttribute('position',new T.Float32BufferAttribute(p,3));grass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 world.add(new T.Mesh(grass,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}
