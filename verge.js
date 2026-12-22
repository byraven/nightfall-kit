// The weather-bleached verge: hand-weighted strips instead of single bright
// triangles. The original location seed is retained; no change to shop stock.
import * as T from 'three'
export function verge(rnd,mesh) {
 const pos=[],color=[],uv=[],idx=[]
 function point(x,y,z,r,g,b,t){
  pos.push(x,y,z);color.push(r,g,b);uv.push(x*.283,t)
 }
 function shoot(x,z,w,h,a,lx,lz,dry,near,tuft){
  const n=pos.length/3
  const X=Math.sin(a)*w, Z=Math.cos(a)*w
  const r=.063+dry*.235,g=.092+dry*.121,b=.037+dry*.040
  const up=(x1,y,z1,t,f)=>point(x1,y,z1,r*f,g*f,b*f,t)
  const bx=x+lx*.34,bz=z+lz*.34
  up(x-X*.85,-.007,z-Z*.85,0,.23)
  up(x+X*.85,-.007,z+Z*.85,0,.25)
  if(near){
   up(bx-X*.62,h*.657,bz-Z*.62,.657,.87)
   up(bx+X*.62,h*.657,bz+Z*.62,.657,.66)
   idx.push(n,n+1,n+3,n,n+3,n+2,n+2,n+3,n+4)
  }else idx.push(n,n+1,n+2)
  up(x+lx,h,z+lz,1,1.09)
  if(tuft) {
   const k=pos.length/3
   for(let i=0;i<4;i++){
    const s=i%2?1:-1, dx=s*Z*2.8, dz=-s*X*2.8, k0=k+i*3
    const x0=x+lx*(1+i*.031),y0=h+i*.011,z0=z+lz*(1+i*.031)
    up(x0,y0,z0,1,.67);up(x0+dx,y0+.026,z0+dz,1,1.28);up(x0+dx*.36,y0+.022,z0+dz*.36,1,.82)
    idx.push(k0,k0+1,k0+2)
   }
  }
 }
 for(let i=0;i<2600;i++){
  const x=rnd()*62-28,z=rnd()*53-28
  if(z>-10&&x>-9&&x<19&&!(x>9.4&&x<10.6)&&!(z<-3&&z>-4&&x<3))continue
  const h=(.08+rnd()**2*.61)*(x>9.4&&x<10.9&&z>1?.31:1.)
  const near=x>-15&&x<22&&z>-16&&z<24
  for(let j=0;j<6;j++){
   const u=rnd(),b=rnd(),k=rnd(),a=(b+j*.38)*6.283185
   const height=h*(.25+.76*k),w=(near?.007:.012)+.005*u
   const drying=Math.pow(.5+.5*Math.cos(i*12.81+u*1.2),1.3)
   const lean=height*(.16+.48*b)
   shoot(x+u*.267,z+.116*Math.cos(u*12.75),w,height,a,Math.cos(a)*lean+.097*height,Math.sin(a)*lean,drying,near,near&&k>.766&&height>.245&&b>.61)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.92,side:T.DoubleSide})
 m.userData.finish='reed'
 mesh(geo,m,0,0,0)
}
