// Nightfall • In-room luminaires, not extra lights.
// Replace shallow disks exactly at the existing fixture coordinates. Baked lighting, clocks
// and light positions stay registered. Battery or bulb housings never touch the walk space.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const meter = [
 // X, emitting face Y, Z, outer shade radius, original diffuser radius
 [-6.5,2.536,-5.25,.214,.17013],[-3.5,2.536,-5.25,.284,.22578],
 [-.5,2.536,-5.25,.207,.164565],[2.5,2.536,-5.25,.182,.14469],
 [-6,2.607,-7.28,.334,.302],[-2,2.607,-7.28,.334,.302],[.9,2.607,-7.28,.334,.302]
]
const TAU=Math.PI*2
const lathe=(p,s=40)=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),s)

export function pendants(world){
 contactSurfaces(world)
 const parts=[], lenses=[], bounds=new Map()
 const lamps=world.children.filter(o=>o.isMesh && o.material?.isMeshBasicMaterial &&
   Math.max(o.material.color.r,o.material.color.g,o.material.color.b)>.96)
 for(const o of lamps){
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  bounds.set(o,g.boundingBox)
 }
 const fixtures=[]
 for(const [k,[x,y,z,radius,globe]] of meter.entries()){
  const old=lamps.find(o=>{
   const {min,max}=bounds.get(o)
   return Math.abs((min.x+max.x)*.5-x)<.001 &&
    Math.abs((min.y+max.y)*.5-y)<.001 &&
    Math.abs((min.z+max.z)*.5-z)<.001 &&
    Math.abs((max.x-min.x)*.5-globe)<.001
  })
  if(!old)continue
  const ev=old.material.color
  const scale=k<4?1:.83
  // Prismatic glass: curved skirt tucks inside the original brass ring; flatter central
  // face passes lamp light. Each surface samples the same tinted radiance as the old bulb.
  const lens=lathe([[0,-.023],[.185,-.0227],[.38,-.0216],[.61,-.0188],
    [.79,-.014],[.92,-.008],[.973,-.002],[.992,.009],[.991,.016]]
   .map(([r,d])=>[r*globe,d*scale]),48)
  const n=lens.attributes.position.count,color=new Float32Array(n*3)
  for(let i=0;i<n;i++){
   const q=lens.attributes.position
   const u=q.getX(i)/globe,v=q.getZ(i)/globe,r=Math.hypot(u,v)
   const taper=Math.min(1,Math.max(0,(r-.48)/.512)), rim=taper*taper*(3-2*taper)
   const f=Math.atan2(u,v),scatter=Math.exp(-6.7*((u-.06*Math.sin(k*2.81+.63))**2+(v-.049*Math.cos(k*1.78))**2))
   const prismatic=.024*Math.cos(r*42.) + rim*.11*Math.cos(f*18+.21*k)
   const weight=1.016-.402*rim+.37*scatter+prismatic
   color.set([ev.r*weight,ev.g*weight,ev.b*weight*(1-.092*rim)],i*3)
  }
  lens.setAttribute('color',new T.BufferAttribute(color,3))
  lens.translate(x,y,z)
  lenses.push(lens)
  fixtures.push({k,x,y,z,radius,globe})
  // Do not remove unrelated bright surfaces. Each match is validated by bounding box.
  world.remove(old)
  old.geometry.dispose()
 }
 if(!lenses.length)return
 const glass=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 glass.name='Pressed opal • same fixture radiance and positions'
 const cap=new T.Mesh(mergeGeometries(lenses),glass)
 cap.name='Seven fitted opal diffusers'
 world.add(cap)
 for(const g of lenses)g.dispose()

 const trim=new T.MeshStandardMaterial({roughness:.43,metalness:.57,vertexColors:true})
 trim.userData.nfShopMetal=true
 trim.userData.nfShopEnv=.92
 function add(g,c,x,y,z,rx=0,ry=0){
  g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z)
  const n=g.attributes.position.count,a=new Float32Array(n*3), color=c?.isColor?c:new T.Color(c)
  for(let i=0;i<n;i++)color.toArray(a,3*i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  parts.push(g)
 }
 for(const {k,x,y,z,globe,radius} of fixtures){
  // Rolled inner painted lip and three retaining clips. The glass is supported at
  // its perimeter, complete even in side view, and broad luminaire size is unchanged.
  const gem=[0x83784f,0x9c8861,0x7e8269,0x827859,0x998261,0x8c9175,0x8e774d][k]
  add(lathe([[globe*.97,-.002],[globe*.989,-.005],[globe*1.018,-.004],
    [globe*1.039,.003],[globe*1.053,.011],[radius*.928,.014]].sort((a,b)=>a[1]-b[1]),40),gem,x,y,z)
  if(k<4)add(new T.CylinderGeometry(.012,.014,.010,14),0x4e422f,x,y-.023,z)
  for(let q=0;q<3;q++){
   const a=q*TAU/3+.29*k
   add(new T.BoxGeometry(.010,.011,.023),0x372820,
     x+Math.sin(a)*globe*1.026,y-.003,z+Math.cos(a)*globe*1.026,0,a)
  }
  // Inspectable canopy screwed flush into ceiling, no floating wire ends.
  const rr=k<4?.073:.066
  add(lathe([[0,-.039],[rr*.57,-.039],[rr*.76,-.025],[rr*.95,-.015],[rr,0]],24),0x554638,x,3.589,z)
  for(const a of [.61,Math.PI+.61])
   add(new T.CylinderGeometry(.0048,.0048,.0035,8),0x676053,x+Math.sin(a)*rr*.84,3.572,z+Math.cos(a)*rr*.84)
  if(k<4)add(new T.CylinderGeometry(.018,.017,.042,12),0x452b1c,x,3.539,z)
 }
 const completed=new T.Mesh(mergeGeometries(parts),trim)
 completed.name='Pendant retaining rings and ceiling canopies'
 completed.receiveShadow=true
 // Keep the original outer shades as the occluders; clips below the light seats would
 // fragment their shadow maps while contributing no resolvable area.
 world.add(completed)
 for(const g of parts)g.dispose()
 return lenses.length
}

// Handover traces on the existing sink top; nothing encroaches on the note or path.
export function sinkStation({add,rod,block}){
 const crock=0xc3b69b, band=0x355f5c, soap=0xbda275
 const x=-5.911,z=-8.640,y=1.284
 const cup=lathe([[0,0],[.028,0],[.042,.003],[.052,.018],[.061,.093],[.061,.104],[.058,.108],
     [.053,.107],[.051,.102],[.044,.032],[.034,.013],[0,.013]],32)
 add('matte',cup,crock,x,y,z,[0,0,Math.PI])
 // Thin drip-dry glaze. Handle cross-section and finger opening are modelled, not cut into albedo.
 const grip=new T.TubeGeometry(new T.CatmullRomCurve3([
  [.051,.024,0],[.075,.019,0],[.088,.037,0],[.089,.055,0],[.074,.075,0],[.055,.075,0]
 ].map(v=>new T.Vector3(...v))),18,.008,8,false)
 add('matte',grip,crock,x,y,z,[0,-2.32,Math.PI])
 const mark=new T.CylinderGeometry(.0617,.0615,.006,32,1,true,.05,TAU-.11);mark.translate(0,.088,0)
 add('matte',mark,band,x,y,z,[0,0,Math.PI])
 // Old bar of soap, a stamped open drain tray and one collapsed blue towel.
 block('alloy',0xb3a68c,-6.06,1.173,-8.898,.134,.014,.097,.006,[0,-.18,0])
 for(const t of [[-.046,0],[.046,0],[0,.034],[0,-.034]])
  block('alloy',0x8a816e,-6.06+t[0],1.184,-8.898+t[1],
    t[0]!==0?.008:.079,.014,t[0]!==0?.073:.008,.004,[0,-.16,0])
 block('matte',soap,-6.066,1.193,-8.900,.073,.023,.048,.009,[.03,-.20,.04])

 const px=-6.91,pz=-8.622, h0=1.168, rotation=.26
 // Deterministic draped fabric in metres. Local wrinkles follow the fold; never a decal.
 const f=17,s=15, pos=[],uv=[],index=[]
 const top=(u,v)=>.0088+.010*Math.exp(-Math.pow((u-.21)*6.5,2))*Math.sin(Math.PI*(v+.03))
  +.0044*Math.cos(u*11+v*6.1)*Math.sin(Math.PI*v)
  +.0068*u**1.4*Math.max(0,(v-.63)*2.5)
  +.0023*Math.sin(u*37.3+v*4.3)*Math.sin(v*Math.PI)
 const edge=(u,v)=>{
   const a=(u-.5)*(.238+.013*Math.sin(5.1*v+.21))+.008*Math.sin(v*6.4)
   const b=(v-.5)*(.161+.019*Math.cos(4.1*u+.29))+.007*Math.cos(u*9.3)
   return [a*Math.cos(rotation)+b*Math.sin(rotation),b*Math.cos(rotation)-a*Math.sin(rotation)]
 }
 for(let j=0;j<s;j++)for(let i=0;i<f;i++){
  const u=i/(f-1),v=j/(s-1),[X,Z]=edge(u,v)
  pos.push(X,top(u,v),Z);uv.push(u,v)
  if(j<s-1&&i<f-1){const p=j*f+i;index.push(p,p+f,p+1,p+1,p+f,p+f+1)}
 }
 // Hem returned to the work surface; avoid bright fringes on every edge.
 const perimeter=[]
 for(let i=0;i<f;i++)perimeter.push(i)
 for(let j=1;j<s;j++)perimeter.push(f*j+f-1)
 for(let i=f-2;i>=0;i--)perimeter.push(f*(s-1)+i)
 for(let j=s-2;j>0;j--)perimeter.push(f*j)
 let j0=f*s
 for(const i of perimeter){pos.push(pos[i*3],-.0006,pos[i*3+2]);uv.push(uv[i*2],uv[i*2+1])}
 for(let p=0;p<perimeter.length;p++){
  let q=(p+1)%perimeter.length,a=perimeter[p],b=perimeter[q]
  index.push(a,b,j0+p,b,j0+q,j0+p)
 }
 const towel=new T.BufferGeometry()
 towel.setAttribute('position',new T.Float32BufferAttribute(pos,3));towel.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 towel.setIndex(index);towel.computeVertexNormals()
 add('matte',towel,0x758375,px,h0,pz)
 for(const u of [.073,.091,.895,.917])for(let k=0;k<12;k++){
  if((k+Math.round(u*50))%7===0)continue
  const v=k/12,v2=v+.067,[X,Z]=edge(u,v),[X2,Z2]=edge(u,v2)
  rod('matte',u<.5?0xa9aa92:0x9fa48c,[px+X,h0+top(u,v)+.0007,pz+Z],
     [px+X2,h0+top(u,v2)+.0007,pz+Z2],.00056,.00052,5)
 }
}

// Two high-contact loci in the checkout. Colour only describes missing varnish;
// the existing camera, floor/lens passes and real lights still supply all radiance.
function contactSurfaces(world){
 const brush=document.createElement('canvas')
 brush.width=768;brush.height=176
 const g=brush.getContext('2d'),w=768,h=176
 let seed=1948213
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const fade=x=>Math.sin(Math.PI*Math.max(0,Math.min(1,x/w)))**2
 // Grain lies parallel to the counter's top/back edge. Localised old key dents
 // have no synthetic specular highlights baked into the print.
 for(let i=0;i<1110;i++){
  const u=rand(),v=rand(),x=u*w,y=v*h
  const along=fade(x)*Math.max(0,1-((y-h*.64)/(.39*h))**2)
  if(along<.03)continue
  const pr=rand(),len=4+rand()**2*148
  g.globalAlpha=(.06+.25*rand())*along
  g.fillStyle=pr<.73?'#a97a4d':pr<.96?'#452b21':'#bd986a'
  g.fillRect(x-len*.5,y,len,.5+rand()*.82)
 }
 for(let i=0;i<24;i++){
  const x=55+rand()*(w-110),y=31+rand()*98
  g.save();g.translate(x,y);g.rotate((rand()-.5)*1.03)
  const z=fade(x)*(.20+.43*rand())
  g.globalAlpha=z;g.fillStyle='#3c291e'
  g.beginPath();g.ellipse(0,0,.3+rand()*4.3,.36+rand()*1.6,0,0,TAU);g.fill()
  g.globalAlpha=z*.54;g.fillStyle='#b99261'
  g.fillRect(-1,1,2+rand()*3,.5)
  g.restore()
 }
 // Feather the print into the actual quarter-round (do not overlay a plane over a bend).
 g.globalAlpha=1;g.globalCompositeOperation='destination-in'
 const taper=g.createLinearGradient(0,0,w,0)
 for(const [u,k] of [[0,0],[.09,.74],[.36,1],[.68,1],[.94,.58],[1,0]])taper.addColorStop(u,'rgba(255,255,255,'+k+')')
 g.fillStyle=taper;g.fillRect(0,0,w,h)
 const alongMap=new T.CanvasTexture(brush);alongMap.colorSpace=T.SRGBColorSpace;alongMap.anisotropy=8
 const alongWorn=new T.MeshStandardMaterial({map:alongMap,roughness:.71,metalness:0,transparent:true,
     depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1})
 alongWorn.userData.decal=true
 const strips=[]
 for(const [a,b,tilt] of [[-4.30,-3.59,0],[-5.88,-5.35,1]]){
  const pos=[],uv=[],idx=[],S=14,A=12
  for(let j=0;j<=S;j++)for(let i=0;i<=A;i++){
   const s=j/S,t=i/A
   const theta=(.077+t*1.406)+.012*Math.sin(s*4.7+tilt)
   const radius=.01972, yc=1.236,zc=-5.49950
   pos.push(a+(b-a)*s,yc+radius*Math.sin(theta),zc+radius*Math.cos(theta))
   uv.push(tilt?1-s:s,t)
   if(j<S&&i<A){
    const z=j*(A+1)+i
    idx.push(z,z+A+1,z+1,z+1,z+A+1,z+A+2)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  strips.push(geo)
 }
 const rail=new T.Mesh(mergeGeometries(strips),alongWorn)
 rail.name='Drawer and coffee side • old laminate contact wear'
 rail.receiveShadow=true;world.add(rail)
 for(const geo of strips)geo.dispose()

 const stock=document.createElement('canvas')
 stock.width=stock.height=256
 const c=stock.getContext('2d')
 for(let i=0;i<520;i++){
  const a=rand()*TAU, q=rand()
  // Part of the glass ring was already wiped away. Low-contrast brown tannin,
  // not a noisy black decal; one outer arc is much more evident than the rest.
  const open=Math.cos(a+.42)*.48+Math.sin(a*3.+.9)*.23+.57
  if(q>open)continue
  const spread=(rand()-.5)*(i%3===0?13:5), r=87.5+spread+1.5*Math.sin(a*4.23)+2.1*Math.sin(a*2.0+.79)
  c.fillStyle=rand()<.84?'#553222':'#9b6742'
  c.globalAlpha=(.035+.14*rand())*Math.max(0,open)
  c.beginPath();c.ellipse(128+r*Math.sin(a),128+r*Math.cos(a),.75+rand()*2.35,.7+rand()*2.61,a,0,TAU);c.fill()
 }
 const tannin=new T.CanvasTexture(stock);tannin.colorSpace=T.SRGBColorSpace;tannin.anisotropy=8
 const cups=new T.MeshStandardMaterial({map:tannin,roughness:.66,metalness:0,transparent:true,
     depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 cups.userData.decal=true
 const dabs=[]
 for(const [x,z,s,a] of [[-4.11,-5.602,.148,1.9],[-5.71,-5.603,.177,-1.2]]){
  const plane=new T.PlaneGeometry(s,s)
  plane.rotateZ(a);plane.rotateX(-Math.PI/2);plane.translate(x,1.25577,z);dabs.push(plane)
 }
 const rings=new T.Mesh(mergeGeometries(dabs),cups);rings.name='Dry coffee rings in old walnut';rings.receiveShadow=true
 world.add(rings)
 for(const p of dabs)p.dispose()
}
