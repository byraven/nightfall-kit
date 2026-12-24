// Nightfall engine: the big things that march through the air pass. FUNNEL is the white funnel of the first film. A real density field marched inside the air pass: a hollow, sheared wall
// of driven snow, a skirt of ripped-up ground cover, and the wall cloud it hangs from. Lit by sky, veiled sun, flash.
export const FUNNEL=`
uniform vec3 bodyCol; uniform vec4 vortex; uniform float spin;
float puffs(vec3 q){return texture(puff,q).r*.46+texture(puff,q*2.43+.31).g*.32+texture(puff,q*5.9+.17).r*.22;}
vec2 funnelAxis(float h){return vortex.xy+vec2(sin(h*.043+time*.52)+.4*sin(h*.11-time*.9),cos(h*.036-time*.41))*(.5+h*.062)+vec2(-.16,-.10)*h;}
float funnelR(float h){return vortex.w*(.60+.60*exp(-h/6.)+pow(h/50.,2.1)*2.1);}
float twister(vec3 p){
 float h=max(p.y,0.); vec2 d=p.xz-funnelAxis(h); float r=length(d)+.0001,w=vortex.w,R=funnelR(h),u=r/R;
 if(r>105.)return 0.;
 vec2 e=d/r; float a=spin-h*.055*9./w+.35/u,b=spin*.62-h*.02; vec2 k=mat2(cos(a),sin(a),-sin(a),cos(a))*e,k2=mat2(cos(b),sin(b),-sin(b),cos(b))*e;
 float dens=0.;
 if(u<2.4){
  // Coarse lobes, then two sets of striations wound at different pitches: the thread that makes a funnel read as turning.
  float s1=a-h*.085,s2=a*1.16-h*.15; vec2 q1=mat2(cos(s1),sin(s1),-sin(s1),cos(s1))*e,q2=mat2(cos(s2),sin(s2),-sin(s2),cos(s2))*e;
  float big=texture(puff,vec3(k*.17+.5,h*.0085-time*.012)).r, mid=texture(puff,vec3(k*.46+.2,h*.020+.07*u-time*.03)).g,
   fine=texture(puff,vec3(q1*1.45,h*.021+.30*u-time*.05)).g, thread=texture(puff,vec3(q2*3.3,h*.034+.55*u-time*.09)).r;
  float n=.27*big+.27*mid+.27*fine+.19*thread;
  float edge=1.+.62*(big-.5)+.42*(mid-.5);
  float shell=exp(-pow((u-.80*edge)/.24,2.)),fill=.42*smoothstep(1.05,.7,u/edge);
  float close=clamp(17./R,1.,3.2); // a narrow column still has to stop the light behind it
  dens=close*(shell+fill*1.5)*(.16+1.75*smoothstep(.435,.575,n));
  dens+=.55*exp(-pow((u-1.32)/.36,2.))*smoothstep(.52,.62,.24*big+.24*mid+.30*fine+.22*thread);
 }
 // Loose snow torn off the wall: no hard rim against a bright sky.
 if(u<4.6){float v=puffs(vec3(k2*(.20+.05*u),h*.013-time*.018));dens+=.34*exp(-max(0.,u-.85)*.95)*smoothstep(.37,.60,v)*smoothstep(4.6,3.,u);}
 float s=r/w;
 if(h<22.&&s<3.7){float m=puffs(vec3(k2*.30*(.6+.2*s),h*.022+.09*s-time*.03)),lift=1.7+4.6*smoothstep(3.,1.,s);
  dens+=2.6*exp(-h/lift)*smoothstep(3.6,1.2,s)*smoothstep(.43,.58,m);}
 if(h>36.){float sp=b*.55+1.5*log(r+6.); vec2 k3=mat2(cos(sp),sin(sp),-sin(sp),cos(sp))*e; float m=puffs(vec3(k3*(.10+r*.0052),h*.012+time*.004)),top=smoothstep(40.,64.,h+46.*(m-.5));
  dens+=.60*top*smoothstep(100.,40.,r)*smoothstep(.41,.57,m);}
 return dens*vortex.z*smoothstep(104.,78.,h);
}
// Returns in-scattered light and leaves transmittance and mean depth behind.
vec3 marchBody(vec3 ro,vec3 rd,float limit,float j,out float T,out float at){
 T=1.;at=1e5;vec3 V=vec3(0.);if(vortex.z<.002)return V;
 vec2 o=ro.xz-vortex.xy; float q=max(dot(rd.xz,rd.xz),1e-4),tc=-dot(o,rd.xz)/q,side=length(o+rd.xz*tc),half_=sqrt(max(0.,104.*104.-side*side)/q);
 if(half_<=0.)return V; float a=max(0.,tc-half_),b=min(limit,tc+half_); if(rd.y>1e-3)b=min(b,(104.-ro.y)/rd.y); if(b<=a)return V;
 // Steps crowd around the axis, where the wall is thin and sharp.
 const int N=NSTEP; float span=vortex.w*3.4,wt=0.,dsum=0.;
 float ua=atan((a-tc)/span),ub=atan((b-tc)/span),prev=a;
 vec3 S=normalize(vec3(sunDir.x,.34,sunDir.z)); float mu=dot(rd,S),ph=.35+1.9*pow(max(mu,0.),4.);
 for(int i=0;i<N;i++){
  float next=tc+span*tan(mix(ua,ub,(float(i)+1.)/float(N))),t=mix(prev,next,j),dt=next-prev;prev=next;
  vec3 p=ro+rd*t; if(p.y<0.)break; float d=twister(p); if(d<.004)continue;
  float R=clamp(funnelR(p.y),4.,16.),od=(twister(p+S*R*.22)*.35+twister(p+S*R*.75)*.7+twister(p+S*R*1.7)*.9)*R*TEXT,up=twister(p+vec3(0.,R*.4,0.))*R*TEXT*.6;
  float k=1.-exp(-d*TEXT*dt);
  vec3 amb=airCol*(.16+.36*exp(-up*.9)+.40*exp(-od*.9)),
       c=amb+sunRad*clear*(.003+.15*ph*exp(-od*1.3))+glowCol*.26*exp(-od*1.1)+flash*vec3(.55,.68,.95)*(.35+.65*exp(-up));
  // Ground scour carries grit as well as snow: dirtier toward the foot.
  c*=bodyCol*mix(vec3(1.),vec3(.70,.69,.68),exp(-p.y/9.)*.7);
  V+=T*k*c; wt+=T*k; dsum+=T*k*t; T*=1.-k; if(T<.015){T=0.;break;}
 }
 at=wt>0.?dsum/wt:1e5; return V;
}`

/* WALL: the front of a storm crossing the land (dust, snow, ash, smoke). wall = [front, height, strength, churn]:
   the front stands where dot(xz, wind direction) = front and comes with the wind. */
export const WALL=`
uniform vec4 wall; uniform vec3 bodyCol; uniform vec2 wdir;
float bulge(vec3 q){return texture(puff,q).r*.60+texture(puff,q*2.31+.31).g*.27+texture(puff,q*5.3+.17).r*.13;}
float front(vec3 p){
 float h=max(p.y,0.),s=dot(p.xz,wdir),a=dot(p.xz,vec2(-wdir.y,wdir.x)),H=wall.y*(.78+.5*texture(puff,vec3(a*.0042,.3,.7)).r);
 float in_=wall.x-s; if(in_<-46.||h>H*1.5)return 0.;
 vec3 q=vec3(a,h*1.12-wall.w*.55,s-wall.x+wall.w*.25);
 // Cauliflower: rounded towers rolling up and over the nose, thin at the crown, dragging a skirt along the ground.
 float n1=1.-abs(2.*texture(puff,q*.0092).r-1.),n2=1.-abs(2.*texture(puff,q*.024+.21).g-1.),n3=bulge(q*.055);
 float nose=9.*exp(-pow((h/H-.22)/.26,2.))-26.*smoothstep(.45,1.15,h/H);
 float d=in_+34.*(n1-.62)+15.*(n2-.62)+10.*(n3-.5)+nose;
 float body=smoothstep(0.,7.,d)*smoothstep(H*1.16,H*.72,h+26.*(n1-.6)+9.*(n3-.5));
 float skirt=exp(-h/3.2)*smoothstep(-34.,2.,in_+14.*(n3-.5))*smoothstep(.42,.62,n3)*.35;
 return (body*(.55+.9*n3)+skirt)*wall.z;
}
vec3 marchBody(vec3 ro,vec3 rd,float limit,float j,out float T,out float at){
 T=1.;at=1e5;vec3 V=vec3(0.);if(wall.z<.002)return V;
 float s0=dot(ro.xz,wdir)-(wall.x+46.),sr=dot(rd.xz,wdir),a=0.,b=min(limit,900.);
 if(s0>0.){if(sr>-1e-3)return V;a=s0/-sr;}
 if(rd.y>1e-3)b=min(b,(wall.y*1.6-ro.y)/rd.y); b=min(b,a+300.); if(b<=a)return V;
 const int N=NSTEP; float prev=a,wt=0.,dsum=0.; vec3 S=normalize(vec3(sunDir.x,max(sunDir.y,.30),sunDir.z)); float mu=dot(rd,S),ph=.40+1.7*pow(max(mu,0.),5.);
 for(int i=0;i<N;i++){
  float u=(float(i)+1.)/float(N),next=a+(b-a)*u*(.35+.65*u),t=mix(prev,next,j),dt=next-prev;prev=next; vec3 p=ro+rd*t;if(p.y<-.5)break; float d=front(p);if(d<.004)continue;
  float od=(front(p+S*4.)*4.+front(p+S*13.)*9.+front(p+S*30.)*17.)*TEXT*.55,up=(front(p+vec3(0.,5.,0.))*5.+front(p+vec3(0.,18.,0.))*13.)*TEXT*.55,k=1.-exp(-d*TEXT*dt);
  vec3 c=airCol*(.20+.62*exp(-up*.8)+.30*exp(-od*.8))+sunRad*clear*(.006+.20*ph*exp(-od*1.1))+glowCol*.30*exp(-od)*pow(max(mu,0.),3.)+flash*vec3(.55,.62,.75)*(.3+.7*exp(-up));
  c*=bodyCol*mix(1.,.62,exp(-p.y/8.));V+=T*k*c;wt+=T*k;dsum+=T*k*t;T*=1.-k;if(T<.012){T=0.;break;}
 }
 at=wt>0.?dsum/wt:1e5;return V;}`
