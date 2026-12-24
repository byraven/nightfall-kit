// Nightfall / whiteout: the last two clean-ups. HAZE takes the ordered dither out of the marched air without
// letting it cross a silhouette; EDGE smooths what is left after tone mapping, where a dark pole meets bright snow.
export const HAZE=`varying vec2 vUv;uniform sampler2D src,depthTex;uniform vec2 texel;
float metres(float z){return 20.0/(400.0-z*399.95);}
void main(){
 float d=metres(texture2D(depthTex,vUv).r);vec4 s=vec4(0.);float w=0.;
 for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){vec2 q=vUv+vec2(float(x),float(y))*texel;
  float k=exp(-abs(metres(texture2D(depthTex,q).r)-d)/(.05+.045*d))+1e-4;s+=k*texture2D(src,q);w+=k;}
 gl_FragColor=s/w;}`
export const EDGE=`varying vec2 vUv;uniform sampler2D src;uniform vec2 px;uniform float grain,frame;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float L(vec2 p){return dot(textureLod(src,p,0.).rgb,vec3(.299,.587,.114));}
vec3 smoothed(vec2 p){
 vec3 c=textureLod(src,p,0.).rgb;float m=dot(c,vec3(.299,.587,.114));
 float n=L(p+vec2(0.,px.y)),s=L(p-vec2(0.,px.y)),e=L(p+vec2(px.x,0.)),w=L(p-vec2(px.x,0.));
 float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),range=hi-lo;
 if(range<max(.035,hi*.11))return c;
 float ne=L(p+px),sw=L(p-px),nw=L(p+vec2(-px.x,px.y)),se=L(p+vec2(px.x,-px.y));
 float sub=smoothstep(0.,1.,clamp(abs((2.*(n+s+e+w)+ne+sw+nw+se)/12.-m)/range,0.,1.));sub=sub*sub*.60;
 bool across=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e)>=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);
 float a=across?s:w,b=across?n:e,step_=across?px.y:px.x,ga=abs(a-m),gb=abs(b-m),mean;
 if(ga>=gb){step_=-step_;mean=.5*(a+m);}else mean=.5*(b+m);
 float g=.25*max(ga,gb);vec2 along=across?vec2(px.x,0.):vec2(0.,px.y),q=p+(across?vec2(0.,step_*.5):vec2(step_*.5,0.));
 vec2 p1=q-along,p2=q+along;float l1=L(p1)-mean,l2=L(p2)-mean;bool d1=abs(l1)>=g,d2=abs(l2)>=g;
 for(int i=0;i<9&&!(d1&&d2);i++){float k=i<4?1.:i<7?2.:4.;if(!d1){p1-=along*k;l1=L(p1)-mean;d1=abs(l1)>=g;}if(!d2){p2+=along*k;l2=L(p2)-mean;d2=abs(l2)>=g;}}
 float r1=across?p.x-p1.x:p.y-p1.y,r2=across?p2.x-p.x:p2.y-p.y,near=min(r1,r2);
 float shift=((r1<r2?l1:l2)<0.)!=(m-mean<0.)?.5-near/(r1+r2):0.;
 shift=max(shift,sub);
 return textureLod(src,p+(across?vec2(0.,shift*step_):vec2(shift*step_,0.)),0.).rgb;
}
void main(){vec3 c=smoothed(vUv);c+=(hash(gl_FragCoord.xy+frame*.0)-.5)*grain;gl_FragColor=vec4(c,1.);}`
