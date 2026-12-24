// Nightfall • compact cylindrical anamorphic light response.
// Invoked before bloom's additive upsample. Only the actually visible,
// depth-tested scene feeds this pass (no hand-placed screen flares).
export function makeLens({THREE:T,pass,rt,draw,W,H,finalMat,LOOK}){
  // Limit high-DPI work, then halve width only at each scatter stage.
  // Grid stays fixed during the walker's temporary HDR-resolution change.
  const seed=rt(1,1), bands=Array.from({length:6},()=>rt(1,1)), optical=rt(1,1)
  const size=new T.Vector2(), step=new T.Vector2()
  function resize(w,h){
    const k=Math.min(.5,480/Math.max(1,h),1696/Math.max(1,w))
    const a=Math.max(4,Math.ceil(.5*w*k)), b=Math.max(4,Math.ceil(h*k))
    size.set(1/a,1/b)
    seed.setSize(a,b);optical.setSize(a,b)
    bands.forEach((r,i)=>r.setSize(Math.max(2,Math.ceil(a/(2<<i))),b))
  }
  resize(W,H)
  const gate=pass(`
    varying vec2 vUv;
    uniform sampler2D visibleHDR,area;
    uniform vec2 cell;
    // Threshold per tap, not on averaged RGB. Red neon is bright but
    // carries much less cyan coating response than a broad-spectrum tube.
    vec3 source(vec2 uv){
      vec3 e=max(texture2D(visibleHDR,uv).rgb,vec3(0.));
      float l=dot(e,vec3(.215,.715,.070));
      // Filaments, tubes, the arc and the sun flare; snow under a lamp is only bright, so it must not.
      float f=smoothstep(1.8,3.3,.5*(l+max(e.r,max(e.g,e.b))));
      float hot=min(l,2.0)*f;
      vec3 spectrum=e/max(l,.001);
      vec3 primary=pow(min(spectrum,vec3(4.5)),vec3(.78));
      vec3 coat=vec3(.55,.81,1.40)*min(1.,spectrum.b*2.);
      float dye = smoothstep(.13,.51,spectrum.b);
      return mix(.72,1.38,dye)*hot*(.73*primary+.27*coat);
    }
    void main(){
      vec2 d=cell*vec2(.245,.54);
      vec2 e=min(vUv,1.-vUv);
      // Clamped out-of-frame samples must not become infinitely long rays.
      float feather=smoothstep(.001,.028,e.x)*smoothstep(.001,.016,e.y);
      vec3 h=source(vUv+vec2(d.x,0.))+source(vUv-vec2(d.x,0.));
      vec3 v=source(vUv+d)+source(vUv-d)+source(vUv+vec2(-d.x,d.y))+source(vUv+vec2(d.x,-d.y));
      // Large, already luminous patches should read as bloom, not hard bars.
      float footprint=dot(texture2D(area,vUv).rgb,vec3(.215,.715,.070));
      float areaK=1./(1.+.72*footprint);
      gl_FragColor=vec4(areaK*feather*(.25*h+.125*v),1.);
    }`,{area:{value:null},visibleHDR:{value:null},cell:{value:size}})
  const spread=pass(`
    varying vec2 vUv;
    uniform sampler2D prev;
    uniform vec2 stride;
    // Cylindrical core with softening wings. No clamped off-frame light.
    vec3 tap(float x,float y){
      vec2 at=vUv+stride*vec2(x,y);
      return texture2D(prev,at).rgb*smoothstep(0.,1.,min(at.x,1.-at.x)/stride.x+.5);
    }
    void main(){
      vec3 w=.412*(tap(-.398,0.)+tap(.398,0.));
      w+=.044*(tap(-2.23,-.6)+tap(2.23,-.6)+tap(-2.23,.6)+tap(2.23,.6));
      gl_FragColor=vec4(w,1.);
    }`,{prev:{value:null},stride:{value:step}})
  const mixMat=pass(`
    varying vec2 vUv;
    uniform sampler2D s0,s1,s2,s3,s4,s5,low;
    uniform vec2 cell;
    vec3 ghost(vec2 uv){
      vec2 e=min(uv,1.-uv);
      float cover=smoothstep(.0,.084,min(e.x,e.y));
      vec2 t=1./vec2(textureSize(low,0));
      vec3 c=texture2D(low,uv).rgb*.36;
      vec2 d=t*vec2(.62,.82);
      c+=.16*(texture2D(low,uv+d).rgb+texture2D(low,uv-d).rgb+
              texture2D(low,uv+vec2(d.x,-d.y)).rgb+texture2D(low,uv-vec2(d.x,-d.y)).rgb);
      float energy=dot(c,vec3(.2126,.7152,.0722));
      return smoothstep(.015,.09,energy)*min(mix(c,vec3(energy),.72),vec3(.62))*cover*vec3(.42,.86,1.02);
    }
    void main(){
      vec2 v=vec2(0.,cell.y*.82);
      vec3 shoulder=texture2D(s0,vUv).rgb*.049+texture2D(s1,vUv).rgb*.118;
      vec3 aura=texture2D(s2,vUv).rgb*.130+texture2D(s3,vUv).rgb*.19+texture2D(s4,vUv).rgb*.29;
      aura+=.30*texture2D(s5,vUv).rgb;
      aura+=.035*(texture2D(s3,vUv+v).rgb+texture2D(s3,vUv-v).rgb);
      vec3 rays=shoulder*vec3(1.,.93,.81)+aura*vec3(.385,.82,1.75);
      // Broad, off-axis, weak secondary reflection of the element groups.
      // No sharp upside-down duplicate of the lettering on the road.
      vec2 d=vUv-.5;
      vec3 field=ghost(.5-d*vec2(1.52,1.32))*(.35+.65*smoothstep(.0,.28,length(d)));
      gl_FragColor=vec4(rays*.225+field*.0048,1.);
    }`,{s0:{value:bands[0].texture},s1:{value:bands[1].texture},s2:{value:bands[2].texture},s3:{value:bands[3].texture},s4:{value:bands[4].texture},s5:{value:bands[5].texture},cell:{value:size},low:{value:null}})
  // One final sample in linear light immediately BEFORE the existing
  // exposure/ACES/sRGB transform. Disable without drawing the eight passes.
  const power={value:0}
  Object.assign(finalMat.uniforms,{nfLens:{value:optical.texture},nfOptics:power})
  const anchor='c=max(vec3(0.),c*exposure);'
  if(!finalMat.fragmentShader.includes(anchor))throw new Error('Nightfall: linear lens insertion point missing')
  finalMat.fragmentShader='uniform sampler2D nfLens; uniform float nfOptics;\n'+
    finalMat.fragmentShader.replace(anchor,'if(nfOptics>0.) c+=texture2D(nfLens,st).rgb*nfOptics;\n    '+anchor)
  function render({scn,blooms}){
    power.value=Math.max(0,Math.min(2,LOOK.lens??1))
    if(power.value===0)return
    gate.uniforms.visibleHDR.value=scn.texture
    gate.uniforms.area.value=blooms[3].texture
    draw(gate,seed)
    let prev=seed
    for(const level of bands){
      step.set(1/prev.width,size.y)
      spread.uniforms.prev.value=prev.texture
      draw(spread,level)
      prev=level
    }
    mixMat.uniforms.low.value=blooms[4].texture
    draw(mixMat,optical)
  }
  return {render,resize}
}
