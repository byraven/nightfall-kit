// Nightfall engine: turns a film's place.mjs into what the baker and the viewer both read. Node-safe.
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
export const hex=(h,i=1)=>[h>>16&255,h>>8&255,h&255].map(v=>lin(v/255)*i)
/* lamp: {p, color:0xrrggbb, power, aim?, angle?, pen?, range?, jitter?, group?, shadow?, air?}. group names what goes out together and is baked apart. */
export function prepare(P){
 const W=P.weather,g=P.ground,R=P.region??{x:g.lo[0],z:g.lo[1],size:Math.max(g.hi[0]-g.lo[0],g.hi[1]-g.lo[1])}
 const cover=W.settle.depth>.05?W.settle.color:(P.bareGround??[.10,.098,.092])
 const materials=[{name:'ground',albedo:cover,rough:1,texture:'concrete'},...(P.materials??[])],boxes=[{min:[g.lo[0],-.4,g.lo[1]],max:[g.hi[0],0,g.hi[1]],mat:0}]
 const named=n=>{const i=materials.findIndex(m=>m.name===n);if(i<0)throw Error('place.mjs: no material called '+n);return i}
 for(const b of P.boxes??[])boxes.push({min:b.lo,max:b.hi,mat:named(b.mat)})
 const occluders=(P.occluders??[]).map(b=>({min:b.lo,max:b.hi,mat:b.mat?named(b.mat):0}))
 const lamps=(P.lamps??[]).map(l=>({group:'lamps',air:1,shadow:false,...l,row:[...l.p,...hex(l.color,l.power),...(l.aim?l.aim.map((v,i)=>v-l.p[i]):[0,0,0]),l.aim?(l.angle??.9):0,l.aim?(l.pen??.7):0,l.range??10,...(l.jitter??[.08,.04,.08])]}))
 const groups=[...new Set(lamps.map(l=>l.group))]
 const step=P.probes?.step??.45,lo=P.probes?.lo??[g.lo[0]+2,.05,g.lo[1]+2],hi=P.probes?.hi??[g.hi[0]-2,6,g.hi[1]-2]
 return {...P,region:R,materials,boxes,occluders,lamps,groups,probes:{min:lo,step,dim:lo.map((v,i)=>Math.max(2,Math.ceil((hi[i]-v)/step)+1))},roofs:P.roofs??[],rooms:P.rooms??[],solids:P.solids??[],clear:P.clear??[],pools:P.pools??[],ruts:P.ruts??[],edges:P.edges??[]}
}
export function sceneText(S,share){
 const day=share==='day'?1:0,t=[`sun ${S.sun.dir.join(' ')} ${S.sun.color.map(c=>c*S.sun.power*day).join(' ')}`]
 const k=S.sky??{},w=S.weather.sky,up=k.up??w.low.map((v,i)=>v*1.45+w.high[i]*.6),side=k.side??w.low.map(v=>v*1.75),down=k.down??w.veil.map(v=>v*1.1)
 t.push(`sky ${[...up,...side,...down].map(v=>v*day).join(' ')}`)
 for(const m of S.materials)t.push('mat '+m.albedo.join(' '))
 for(const b of S.boxes)t.push(`box ${b.min.join(' ')} ${b.max.join(' ')} ${b.mat}`)
 for(const b of S.occluders)t.push(`occluder ${b.min.join(' ')} ${b.max.join(' ')} ${b.mat}`)
 if(!day)for(const l of S.lamps)if(l.group===share)t.push('lamp '+l.row.join(' '))
 t.push(`probes ${[...S.probes.min,S.probes.step,...S.probes.dim].join(' ')}`)
 return t.join('\n')+'\n'
}
