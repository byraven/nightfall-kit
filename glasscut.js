// A single pane has a finite boundary, not an animated discard threshold.
// UV Y measures the real window opening (0.761–2.864 m), not each remaining
// splinter's local height, so dirt, reflections and cracking register together.
import * as T from 'three'
const profiles = {
  1:[ [0,.988],[.061,.923],[.126,.862],[.135,.88],[.204,.608],[.28,.56],[.371,.548],[.417,.575],[.461,.472],[.487,.442],[.538,.491],[.59,.536],[.71,.541],[.76,.581],[.855,.768],[.896,.69],[.939,.813],[.953,1],[1,1] ],
  3:[ [0,1],[.068,1],[.102,.835],[.152,.796],[.166,.62],[.23,.665],[.306,.525],[.354,.497],[.367,.525],[.462,.402],[.502,.394],[.566,.448],[.595,.431],[.609,.502],[.691,.617],[.719,.595],[.831,.742],[.93,.793],[.979,.86],[1,.888] ],
  7:[ [0,.988],[.062,.922],[.08,.942],[.118,.795],[.206,.702],[.244,.580],[.275,.643],[.333,.518],[.375,.534],[.445,.463],[.495,.433],[.54,.46],[.599,.541],[.663,.536],[.746,.659],[.833,.606],[.889,.779],[.917,.713],[.956,.91],[1,.954] ]
}
export function annealedPane(id){
 const b=profiles[id]
 if(!b){
  const geo=new T.PlaneGeometry(1.305,2.103)
  geo.setAttribute('shEdge',new T.Float32BufferAttribute([2,2,2,2],1))
  return geo
 }
 const p=[],uv=[],edge=[],idx=[]
 let seed=121*id+63
 const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return(seed>>>0)/4294967296}
 function column(x,y){
  const i=p.length/3,w=(x-.5)*1.305
  p.push(w,-1.0515,0,w,(y-.5)*2.103,0);uv.push(x,0,x,y);edge.push(y,0)
  if(i)idx.push(i-2,i,i-1,i-1,i,i+1)
 }
 for(let i=1;i<b.length;i++){
   const [l,u]=b[i-1],[r,v]=b[i]
   column(l,u)
   // Shallow chips in each long facet. Edge strength comes from derivatives
   // in the fragment stage, for subpixel coverage at oblique viewpoints.
   if(r-l>.036 && (u<1||v<1)){
    const t=.32+.31*rand(), d=.004+.005*rand()
    column(l+(r-l)*t,u+(v-u)*t)
    column(l+(r-l)*(t+.078),u+(v-u)*(t+.078)-d)
    column(l+(r-l)*(t+.191),u+(v-u)*(t+.191)-d*.23)
   }
 }
 column(...b.at(-1))
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('shEdge',new T.Float32BufferAttribute(edge,1))
 geo.setIndex(idx)
 return geo
}
