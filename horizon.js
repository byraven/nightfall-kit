// Nightfall / Pass country. Sky radiance and existing conifer atlas only:
// no new scene nodes, lights, render targets or post passes. The station,
// road, camera, grade and reflection system stay under their own owners.
//
// Field contract: fixed sky bearing -> projected storm decks -> silver lining,
// angular watershed -> eroded ribs / windward snow / valley air, plus one much
// nearer bank of ground fog. All light and masks are evaluated in linear space.
// Repaint only forest.js's already allocated eight-crown atlas before first
// probe capture. Keep placements, UVs, footing, draw count and PRNG stream intact.
// Whorls grow round a trunk: head-on branchlets are short, weight bows the main
// bough down, their younger tips turn up. Avoid rows of straight parallel spikes.
export function firs(world){
 const leaders=[]
 const rows=world.children.filter(o=>{
  const m=o.material,t=m?.map
  return o.isMesh && m?.isMeshBasicMaterial && m.vertexColors &&
   m.alphaTest===.30 && t?.isCanvasTexture && t.image.width===2048 &&
   t.image.height===1024 && o.geometry.index?.count>1800
 })
 if(rows.length!==1)return
 const mat=rows[0].material, map=mat.map, c=map.image.getContext('2d')
 let seed=19382
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const sin=Math.sin,cos=Math.cos,tau=2*Math.PI
 // Height fraction of lower live bough; width; hanging load; lean; number
 // of whorls; silhouette damage. The last is an old, partially broken fir.
 const types=[
  [.88,183,.22,  9,21,.09],[.73,151,.37,-11,22,.14],
  [.85,212,.19,  6,20,.07],[.92,189,.22,-16,19,.16],
  [.78,215,.24, 13,18,.11],[.69,159,.39, -8,21,.09],
  [.92,215,.14,  5,23,.05],[.64,127,.46,-17,16,.29]
 ]
 c.clearRect(0,0,2048,1024)
 for(let k=0;k<8;k++){
  const [base,width,sag,lean,count,gap]=types[k]
  c.save();c.translate(256+k%4*512,(k>>2)*512)
  c.beginPath();c.rect(-250,7,500,498);c.clip()
  const trunk=t=>lean*Math.max(0,1-t)**1.18+3.7*sin(6*t+k)*(1-t)
  leaders.push(trunk(0))
  // A few deliberately exposed lower limbs give the stand scale.
  c.fillStyle='#3b3834';c.beginPath()
  for(let j=0;j<=24;j++)c.lineTo(trunk(j/24)-2.64-j*.131,13+20.3*j)
  for(let j=24;j>=0;j--)c.lineTo(trunk(j/24)+2.64+j*.131,13+20.3*j)
  c.closePath();c.fill()
  const batches=[[],[],[],[]]
  const twig=(j,x,y,u,v)=>batches[j].push(x,y,u,v), load_=[]
  // Connect the first whorls with a fine tapered spray. At distance a
  // bare subpixel stem would otherwise split into isolated dots in the mip.
  for(let u=0;u<29;u++){
   const t=.004+u*.0043,x=trunk(t),y=14+t*481
   const hand=u%2?1:-1
   const length=(1+Math.sqrt(t)*21)*(.77+.28*sin(u*9.29+k))
   twig(1,x,y,x+hand*length,y-2+.32*length*sin(u*2.9))
  }
  for(let row=0;row<count+4;row++){
   const t=.014+base*(row+.40*rand())/count,dead=row>=count
   const radius=width*(.025+.96*sin(t*1.77)**1.02)*(.72+.26*rand())
   const h=14+t*481, tx=trunk(t), turns=5+Math.floor(rand()*4)
   const phase=rand()*tau
   for(let limb=0;limb<turns;limb++){
    if(rand()<(dead ? .59 : gap))continue
    const a=phase+(limb+.37*rand())*tau/turns
    const side=Math.sign(cos(a)),len=radius*(dead ? .12 : .56+.54*rand())
    const horiz=len*cos(a)
    const end=len*(sag+.24*(rand()-.5)-.18*(1.-t)+sin(a)*.21)
    const load=len*(.08+.11*rand())
    const start=h+6*(rand()-.5),bow=side*(rand()-.5)*len*.10
    const swing=q=>tx+q*horiz+sin(q*3.142)*bow
    const drop=q=>start+q*end+q*(1-q)*load*3.9
    let ox=tx,oy=start
    for(let j=1;j<=5;j++){
     const x=swing(j*.2),y=drop(j*.2)
     twig(j<3?3:2,ox,oy,x,y);ox=x;oy=y
    }
    if(dead)continue
    // Settled snow rides the upper side of the bough in separate cushions; some have already slid off.
    if(rand()<.74){const n=4+Math.floor(len/13);for(let j=0;j<n;j++){const q=.10+.88*(j+rand()*.7)/n;if(rand()<.24)continue
     const w=(2.2+len*.040*Math.sin(3.1*Math.min(1,q+.12)))*(.55+.85*rand()),r=(len*.075+3)*(.6+.8*rand())
     load_.push(swing(q)-r,drop(q)-w*.35+r*.20,swing(q)+r*.2,drop(q)-w*.72,swing(q)+r,drop(q)-w*.2+r*.24,w)}}
    const forks=5+Math.floor(len*.095)
    for(let j=0;j<forks;j++){
     const q=.10+.9*(j+rand())/forks
     const x=swing(q),y=drop(q)
     const L=(.121*len+6)*(.57+rand())*(1.19-.54*q)*Math.min(1,.32+6.7*t)
     const branch=side*((.12+rand()*.7)+(j%2 ? .46 : -.43))
     const u=x+L*branch,v=y+L*(.29+rand()*.75-.75*q)
     twig(2,x,y,u,v)
     // Needles grouped into irregular sprays, thinning towards the leader.
     const leaves=5+Math.floor(L*.24)
     for(let g=0;g<leaves;g++){
      const w=(g+rand())/leaves
      const cx=x+(u-x)*w,cy=y+(v-y)*w
      const f=L*(.29+.45*rand())*(1.-w*.56)+1.3
      const s=side*f*((g%2 ? .54 : -.49)+.66*rand())
      const a=f*(.89*rand()+(q>.87 ? -.67 : .12))
      twig((g%3===1)?1:0,cx,cy,cx+s,cy+a)
     }
    }
   }
  }
  c.lineCap='round'
  for(const j of [3,2,1,0]){
   c.beginPath()
   const v=batches[j]
   for(let i=0;i<v.length;i+=4){c.moveTo(v[i],v[i+1]);c.lineTo(v[i+2],v[i+3])}
   c.lineWidth=[1.24,2.05,2.45,3.22][j]
   c.strokeStyle=['#4a5a52','#38463f','#2f3a35','#2d2a27'][j]
   c.stroke()
  }
  for(const [dy,ink,k] of [[1.6,'#8c9fb4',1.12],[0,'#dfe8f2',1],[-.9,'#ffffff',.62]])for(let i=0;i<load_.length;i+=7){
   c.beginPath();c.moveTo(load_[i],load_[i+1]+dy);c.quadraticCurveTo(load_[i+2],load_[i+3]+dy,load_[i+4],load_[i+5]+dy);c.lineWidth=load_[i+6]*k;c.strokeStyle=ink;c.stroke()}
  c.restore()
 }
 map.needsUpdate=true
 mat.alphaToCoverage=true
 alignLeaders(rows[0].geometry,leaders)
}

// forest.js gives each crossed tree two independently jittered cards. Project
// the painted leader of both onto the existing trunk intersection, not the
// centre of each card: otherwise some trees grow two conspicuous parallel tops.
function alignLeaders(g,leaders){
 const p=g.attributes.position,uv=g.attributes.uv
 const species=i=>Math.floor(uv.getX(i)*4)+(1-Math.floor(uv.getY(i)*2))*4
 const ht=i=>p.getY(i+2)-p.getY(i)
 for(let i=0;i+7<p.count;i+=4){
  const j=i+4,k=species(i)
  if(species(j)!==k||Math.abs(ht(i)*.99-ht(j))>1.e-5||p.getY(i)!==p.getY(j))continue
  const x=p.getX(i),z=p.getZ(i), ax=p.getX(i+1)-x, az=p.getZ(i+1)-z
  const dx=p.getX(j)-x,dz=p.getZ(j)-z
  const bx=p.getX(j+1)-p.getX(j), bz=p.getZ(j+1)-p.getZ(j)
  const det=ax*bz-az*bx
  if(Math.abs(det)<.01)continue
  const a=(dx*bz-dz*bx)/det,b=(dx*az-dz*ax)/det
  if(Math.min(a,b)<.31||Math.max(a,b)>.69)continue
  const cx=x+a*ax,cz=z+a*az
  for(const u of [i,j]){
   const flip=Math.sign(uv.getX(u+1)-uv.getX(u))
   for(let side=0;side<2;side++){
    const l=side?u+3:u,r=side?u+2:u+1
    const px=p.getX(r)-p.getX(l),pz=p.getZ(r)-p.getZ(l)
    const along=.5+(side?flip*leaders[k]/504:0)
    const aimX=cx+(side ? .0009*leaders[k]*ht(i) : 0),aimZ=cz
    p.setX(l,aimX-px*along);p.setZ(l,aimZ-pz*along)
    p.setX(r,aimX+px*(1-along));p.setZ(r,aimZ+pz*(1-along))
   }
  }
  i+=4
 }
 p.needsUpdate=true
 g.computeBoundingSphere()
}


