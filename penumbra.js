// Fractionally exact 5×5 PCF tent. The shadow maps are static and each
// bilinear comparison filters four neighbouring visibility results. Integrate
// the 36 underlying comparisons with 9 paired fetches instead of a noisy
// per-pixel dither. This removes the moving stipple under a practical lamp.
// Convolution at any fractional texel: (1,3,4,3,1) shifted by (s,t).
import {ShaderChunk} from 'three'
export function calibratedPenumbra(){
 const chunk=ShaderChunk.shadowmap_pars_fragment
 const a=chunk.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;')
 const b=chunk.indexOf(') * 0.2;',a)
 if(a<0||b<a)return false
 const sample=[]
 for(const y of 'xyz')for(const x of 'xyz')
  sample.push('wx.'+x+'*wy.'+y+'*texture(shadowMap,vec3(px.'+x+',py.'+y+',shadowCoord.z))')
 const kernel=`
 vec2 texel=shadowCoord.xy*shadowMapSize-0.5;
 vec2 st=fract(texel), i0=floor(texel)+.5;
 vec2 left=4.0-3.0*st, right=1.0+3.0*st;
 vec3 wx=vec3(left.x,7.,right.x),wy=vec3(left.y,7.,right.y);
 vec2 p0=i0-2.0+(3.0-2.0*st)/left;
 vec2 p1=i0+(3.0+st)/7.;
 vec2 p2=i0+2.0+st/right;
 vec3 px=vec3(p0.x,p1.x,p2.x)/shadowMapSize.x;
 vec3 py=vec3(p0.y,p1.y,p2.y)/shadowMapSize.y;
 shadow=(${sample.join('+\n')})*(1.0/144.0);
 `
 ShaderChunk.shadowmap_pars_fragment=chunk.slice(0,a)+kernel+chunk.slice(b+8)
 return true
}
