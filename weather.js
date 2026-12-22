import * as T from 'three'
export function weather({world,rnd,box,art,metal,wood,iron,black,silver,cream,red,col,tube,cyl}){
 const foliage=[],colors=[],indices=[]
 function leaf(x,y,z,s,flat=false){
  // Preserve the existing seed and exact anchor. Lobes and a raised midrib
  // make the nearest leaves read like wet woodruff/ivy, not triangular confetti.
  const a=rnd()*6.28,u=Math.cos(a),v=Math.sin(a),density=.35+rnd()
  const dry=flat?Math.sin(a*8.67+x*2.41+z*.71)*.5+.5:0
  const c=flat?[.119+dry*.115,.056+dry*.066,.021+dry*.021]:
    [.046+.017*density,.073+.028*density,.024+.013*density]
  const root=foliage.length/3
  const point=(t,b,rib,bright)=>{
   const bend=flat ? (.003+.007*Math.pow(t-.39,2)+.006*Math.sin(Math.PI*t)*rib) :
     s*(-1.38*t+.15*Math.sin(t*4.2)*b+.057*rib)
   const extent=t*(flat?1.10:.72)
   foliage.push(x+s*(extent*u-b*v),y+bend,z+s*(extent*v+b*u))
   colors.push(...c.map(k=>k*density*bright))
  }
  const skew=.81+.29*Math.cos(a)
  point(0,0,0,.69)
  const profile=flat?[[.15,.171],[.36,.274],[.54,.234],[.77,.169]]:
    [[.13,.296],[.32,.446],[.54,.431],[.76,.211]]
  for(const [j,[t,b]] of profile.entries()){
   point(t,b*skew,0,.91+.18*Math.sin(1.1+j))
   point(t,.005*Math.sin(a*2),1,1.09+.11*Math.cos(j))
   point(t,-b*(2-skew),0,.79+.17*Math.sin(1.1+j))
  }
  point(1,0,.27,.81)
  indices.push(root,root+2,root+1,root,root+3,root+2)
  for(let j=0;j<3;j++){
   const a=root+1+j*3,b=a+3
   indices.push(a,a+1,b,b,a+1,b+1,a+1,a+2,b+1,b+1,a+2,b+2)
  }
  indices.push(root+10,root+11,root+13,root+11,root+12,root+13)
 }
 for(let [u,y,v,range,length] of [[-6.56,4.17,3.61,1.17,1.57],[5.9,4.08,3.59,1.61,1.46],[.67,3.78,-3.61,1.48,.67],[4,3.88,-3.67,1.2,1.41],[-2.98,3.8,-3.68,1.8,.83]]){
  for(let j=0;j<21;j++){
   let x=u+range*(rnd()-.5),h=(.19+rnd()**2*.91)*length,z=v+rnd()*.09
   let pts=[]
   for(let i=0;i<13;i++){
    let xx=x+.069*Math.sin(i*.52+j),yy=y-h*i/12
    if(i%3===0)pts.push([xx,yy,z])
    for(let m=0;m<3;m++)leaf(xx,yy,z,.035+rnd()*.09)
   }
   if(j%2===0)tube(pts,.008,wood)
  }
 }
 for(let j=0;j<730;j++){
  let x=rnd()*19-9,z=-3.5+rnd()**2*16
  if(z>1&&x>1&&x<9&&rnd()<.87)continue
  leaf(x,.008,z,.024+rnd()*.136,true)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(foliage,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 const vines=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54}));vines.castShadow=vines.receiveShadow=true;vines.userData.hang=1.9;world.add(vines)
 // Highway guard rail with reflectors
 for(let i=-21;i<14;i++){
  const z=i*3.8
  box(19.65,.39,z,.126,.78,.134,iron)
  for(let y of [.55,.68])box(19.55,y,z,.076,.129,3.8,silver).rotation.z=y>.6?-.29:.29
  box(19.46,.687,z,.088,.058,.127,red)
  if(i%2===0){
   box(19.68,.65,z,.085,1.3,.094,cream)
   box(19.68,1.15,z,.093,.174,.106,black)
   box(19.628,1.15,z,.014,.075,.071,new T.MeshBasicMaterial({color:col(.49,.16,.035)}))
  }
 }
 // Wind-blown drips beneath canopy seams
 const drops=[],seeds=[]
 for(let i=0;i<81;i++){
  const x=[-6.2,-1.6,4.59,6.7][i%4]+rnd()*.22
  seeds.push([x,rnd(),3.46+rnd()*.08])
  drops.push(x,0,0,x,0,0)
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(drops,3);geo.setAttribute('position',pos)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffe6be,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending}))
 // Surface shader uses these same deterministic drop tracks for its contact ripples.
 rain.userData.nfEaves=seeds
 rain.frustumCulled=false;world.add(rain)
 return t=>{seeds.forEach(([x,p,z],i)=>{
  let k=(p+t*(.41+p*.12))%1,y=3.57-20*k*k
  if(y<0)y=-6
  pos.setXYZ(i*2,x+.13*k,y,z);pos.setXYZ(i*2+1,x+.13*k,y+.22*k,z)
 });pos.needsUpdate=true}
}
