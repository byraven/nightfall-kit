#!/usr/bin/env python3
"""The walker's arm: a worn leather glove (anatomy as a distance field, leatherwork as fine relief) in a parka sleeve
whose folds come from a cloth simulation (blender/sleeve.py). Local metres: +x fingertips, +y back of the hand,
+z thumb side, wrist at the origin; a left hand, mirrored for the right.
Writes build/film/arm-<pose>.bin [u32 verts, u32 tris | pos f32x3 | nrm i8x4 | ink u8x4 (ao, wear, kind, crease) |
seam f32x2 (distance to the nearest seam, distance along it) | bone u8x4 | weight u8x4 | idx u32] and arm.json (bones)."""
import numpy as np, struct, os, json, sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','build','film')
rng=np.random.default_rng(7)
LAT=[gaussian_filter(rng.standard_normal((48,48,48)),.9,mode='wrap') for _ in range(5)]; LAT=[(l-l.mean())/l.std() for l in LAT]
def noise(P,f,k=0):
    f=np.broadcast_to(np.asarray(f,float),(3,)); return map_coordinates(LAT[k],[(P[...,i]*f[i]+k*7.3)%48 for i in range(3)],order=1,mode='grid-wrap')
def ridge(n,w=.55): return np.clip(1-np.abs(n)/w,0,1)**1.5        # 1 along the zero lines of a field: crease lines
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
unit=lambda v:v/np.linalg.norm(v)

# --- skeleton. Knuckles in an arch; index, middle, ring, little: phalanx lengths, base and tip radius
KN=np.array([(.0930,.0010,.0325),(.0965,.0040,.0105),(.0915,.0020,-.0118),(.0825,-.0040,-.0325)])
LEN=[(.046,.027,.0235),(.050,.031,.0245),(.047,.029,.0240),(.037,.0215,.0215)]
RAD=[(.0122,.0104),(.0126,.0106),(.0121,.0102),(.0109,.0093)]
POSES={ # curl per joint, spread, thumb: base direction then two bends
 'shield':dict(curl=[(9,20,14),(16,27,17),(23,32,19),(29,36,22)],spread=(5,1.2,-3.0,-8.5),thumb=[(.62,-.34,.71),(.86,-.38,.34),(.94,-.33,.05)]),
 'brace': dict(curl=[(-4,13,9),(-1,15,10),(2,17,11),(3,20,14)],spread=(11,3,-5,-15),thumb=[(.52,-.20,.83),(.74,-.22,.64),(.84,-.10,.53)])}
CMC=np.array([.0180,-.0075,.0270]); TL=(.044,.035,.0285); TR=(.0170,.0148,.0128,.0112)
def skeleton(p):
    F=[]
    for k in range(4):
        a=0.; s=np.radians(p['spread'][k]); q=KN[k].copy(); seg=[]
        for i,l in enumerate(LEN[k]):
            a+=np.radians(p['curl'][k][i]); ax=np.array([np.cos(a)*np.cos(s),-np.sin(a),np.cos(a)*np.sin(s)]); up=np.array([np.sin(a)*np.cos(s),np.cos(a),np.sin(a)*np.sin(s)])
            r0=RAD[k][0]+(RAD[k][1]-RAD[k][0])*i/3; r1=RAD[k][0]+(RAD[k][1]-RAD[k][0])*(i+1)/3
            seg.append((q.copy(),ax,up,np.cross(ax,up),l,r0,r1)); q=q+ax*l
        F.append(seg)
    q=CMC.copy(); T=[]
    for i,(d,l) in enumerate(zip(p['thumb'],TL)):
        ax=unit(np.array(d,float)); up=unit(np.array([0,.35,.94])-ax*(ax@np.array([0,.35,.94]))); T.append((q.copy(),ax,up,np.cross(ax,up),l,TR[i],TR[i+1])); q=q+ax*l
    return F,T
def seg(P,g,p=2.5,flat=1.):
    J,ax,up,sd,l,r0,r1=g; q=P-J; s=q@ax; u=q@up; v=(q@sd)*flat; h=np.clip(s,0,l); o=s-h
    rr=(np.abs(u)**p+np.abs(v)**p)**(1/p); return np.sqrt(rr*rr+o*o)-(r0+(r1-r0)*h/l),s,u,v
def field(P,SK):
    F,T=SK; wr=np.array([.004,0,0])
    d=np.full(P.shape[:-1],9.)
    for k in range(4): # metacarpals under one skin
        b=KN[k]-np.array([.004,.0055,0]); a=np.array([.006,-.001,KN[k][2]*.60]); g=(a,unit(b-a),np.array([0,1.,0]),np.array([0,0,1.]),np.linalg.norm(b-a),.0170,.0148)
        d=smin(d,seg(P,g,2.2)[0],.013)
    d=smin(d,np.linalg.norm((P-np.array([.040,-.012,.021]))*np.array([.62,1,.9]),axis=-1)-.0205,.012)     # ball of the thumb
    d=smin(d,np.linalg.norm((P-np.array([.034,-.012,-.021]))*np.array([.55,1,1.]),axis=-1)-.0165,.012)    # heel
    d=smin(d,seg(P,(np.array([-.150,0,0]),np.array([1.,0,0]),np.array([0,1.,0]),np.array([0,0,1.]),.160,.0335,.0305),2.2,.86)[0],.016)   # wrist
    f=np.full(P.shape[:-1],9.)
    for sg in F:
        c=np.full(P.shape[:-1],9.)
        for i,g in enumerate(sg):
            e,s,u,v=seg(P,g); c=smin(c,e,.0030)
            if i: # the palm side folds in on itself at every joint
                c=c+.0026*np.exp(-(s/.0021)**2)*np.clip(-u/g[5],0,1)*(np.abs(v)<g[5]*1.3)*(np.abs(u)<g[5]*1.5)
        kn=np.linalg.norm((P-(sg[0][0]+np.array([-.003,.0040,0])))*np.array([.75,1,.95]),axis=-1)-.0112; c=smin(c,kn,.006)
        f=smin(f,c,.0016)
    d=smin(d,f,.0062)
    t=np.full(P.shape[:-1],9.)
    for i,g in enumerate(T): t=smin(t,seg(P,g)[0],.0045)
    d=smin(d,t,.0105)
    A=T[0][0]+T[0][1]*T[0][4]*.80; B=KN[0]-np.array([.020,.0055,.004]); web=seg(P,(A,unit(B-A),np.array([0,1.,0]),np.cross(unit(B-A),[0,1.,0]),np.linalg.norm(B-A),.0070,.0070))[0]; d=smin(d,web,.014)
    # glove ends in a bound hem over a knit cuff
    x=P[...,0]; hem=np.maximum(np.maximum(d-.0042,x-.012),-.040-x); d=np.where(x<-.040,d,np.minimum(d,smin(d,hem,.003)))
    return d
def relief(P,SK):
    """Leatherwork: height in metres, kind, seam distance and position, crease darkness."""
    F,T=SK; n=len(P); H=np.zeros(n); sd=np.full(n,.05); sa=np.zeros(n); cr=np.zeros(n); dk=np.full((n,5),9.); loc=[]
    for k,sg in enumerate(F+[T]):
        best=np.full(n,9.); S=np.zeros(n); U=np.zeros(n); Vv=np.zeros(n); R=np.full(n,.012); L=0.
        for i,g in enumerate(sg):
            e,s,u,v=seg(P,g); m=e<best; best=np.where(m,e,best); S=np.where(m,L+np.clip(s,-.03,g[4]+.02),S); U=np.where(m,u,U); Vv=np.where(m,v,Vv); R=np.where(m,g[5],R); L+=g[4]
        dk[:,k]=best; loc.append((S,U,Vv,R,[0,sg[0][4],sg[0][4]+sg[1][4]]))
    near=dk.argmin(1); wob=noise(P,60,1)
    fing=np.zeros(n)
    for k,(S,U,Vv,R,J) in enumerate(loc):
        m=(near==k)&(dk[:,k]<.0045)&(S>-.004); an=np.arctan2(Vv,U); fing=np.maximum(fing,m*np.clip((S+.004)/.012,0,1))
        for i,j in enumerate(J):
            if i==0 and k<4: continue
            q=S-j; up=np.clip(np.cos(an),0,1); lo=np.clip(-np.cos(an),0,1); sidew=np.sin(an)**2
            w=m*(np.exp(-(q/.0085)**2)*(.35*up+.9*sidew)+np.exp(-(q/.013)**2)*1.1*lo)
            t=ridge(np.sin((q+.0030*wob)*2*np.pi/(.0068+.0012*np.sin(j*400+k))+1.1*np.sin(an*2+k)),.8)*np.clip(.62+.55*noise(np.stack([S*90,an*1.3+k*2,S*0+j*50],-1),1.,3),0,1.2); H-=.00095*w*t; cr=np.maximum(cr,w*t*.9)
        # long soft buckles between the joints
        b=ridge(noise(np.stack([S*70,an*.9+k*3,R*0+k],-1),1.,2),.5); H-=.00055*m*b; cr=np.maximum(cr,.45*m*b)
        # welted seams either side of the back of the finger
        a0=np.radians(62); q=(np.abs(an)-a0)*R; ok=m&(S>.002)&(S<J[2]+.016); c=ok&(np.abs(q)<np.abs(sd)); sd=np.where(c,q,sd); sa=np.where(c,S+k*.013,sa); H+=.0010*ok*np.exp(-(q/.00115)**2); H-=.0007*ok*np.exp(-((np.abs(q)-.0021)/.0009)**2)
    back=(P[:,1]>.004)*np.clip((.092-P[:,0])/.012,0,1)*np.clip((P[:,0]-.016)/.01,0,1)*(1-fing)
    for k in range(3): # three pointed tucks on the back of the hand
        z1=(KN[k][2]+KN[k+1][2])/2; a=np.array([.080,z1]); b=np.array([.030,z1*.62]); ab=b-a; q=P[:,[0,2]]-a; h=np.clip((q@ab)/(ab@ab),0,1); r=q-h[:,None]*ab; e=np.linalg.norm(r,axis=1)*np.sign(r[:,1]+1e-9)
        ok=(P[:,1]>.002); H+=.0015*ok*np.exp(-(e/.0014)**2)*np.clip((1-h)*8,0,1); H-=.0008*ok*np.exp(-((np.abs(e)-.0028)/.0012)**2); c=ok&(np.abs(e)<np.abs(sd)); sd=np.where(c,e,sd); sa=np.where(c,h*np.linalg.norm(ab),sa)
    body=(1-fing)*np.clip((P[:,0]+.004)/.02,0,1)
    W=P+.0035*np.stack([noise(P,35,1),noise(P,35,2),noise(P,35,3)],-1)
    c1=ridge(noise(W,(20,55,48),0),.34); c2=ridge(noise(W,(62,50,34),3),.30); c3=ridge(noise(W,(120,120,120),4),.45)
    H-=body*(.00125*c1+.00085*c2)+(.00028+.0002*body)*c3; cr=np.maximum(cr,body*np.maximum(c1*.85,c2*.7)); cr=np.maximum(cr,.3*c3)
    # gathered wrist, strap, bound hem
    x=P[:,0]; an=np.arctan2(P[:,2],P[:,1]); g=np.exp(-((x-.006)/.010)**2); t=ridge(np.sin(an*21+2.2*noise(P,40,2)),.9); H-=.0016*g*t; cr=np.maximum(cr,g*t)
    st=x+.014+.06*P[:,1]*0; on=np.clip((.0072-np.abs(st))/.0012,0,1); on=on*on*(3-2*on); H=H*(1-on)+.0026*on; e=np.abs(st)-.0050; c=(on>.6)&(np.abs(e)<np.abs(sd)); sd=np.where(c,e,sd); sa=np.where(c,an*.036,sa); cr=np.where(on>.9,cr*.25,cr)
    sn=np.hypot(st,an*.037-.004); snap=np.clip((.0052-sn)/.0012,0,1); H+=.0024*np.sqrt(snap)
    he=np.exp(-((x+.036)/.0030)**2); H+=.0011*he; e=x+.0312; c=np.abs(e)<np.abs(sd); sd=np.where(c,e,sd); sa=np.where(c,an*.036,sa)
    knit=x<-.0398; H=np.where(knit,-.0014+.0011*np.abs(np.sin(an*30)),H)
    kind=np.where(knit,.5,np.where(snap>.3,.25,np.where(on>.5,.75,1.)))
    return H,kind,np.where(knit|(snap>.3),.05,sd),sa,np.where(knit,.4,cr),dk,loc
def skin(P,SK,dk,loc):
    """bone 0 forearm, 1 hand, 2+3k finger joints, 14.. thumb"""
    n=len(P); W=np.zeros((n,17)); w=np.exp(-(dk-dk.min(1,keepdims=True))/.0022); w/=w.sum(1,keepdims=True)
    for k,(S,U,Vv,R,J) in enumerate(loc):
        b=2+3*k; s0=np.clip((S+.007)/.014,0,1); s0=s0*s0*(3-2*s0)
        if k==4: s0=np.clip((S-.004)/.030,0,1)
        s1=np.clip((S-J[1]+.006)/.012,0,1); s2=np.clip((S-J[2]+.006)/.012,0,1)
        W[:,b]+=w[:,k]*s0*(1-s1); W[:,b+1]+=w[:,k]*s0*s1*(1-s2); W[:,b+2]+=w[:,k]*s0*s1*s2; W[:,1]+=w[:,k]*(1-s0)
    f=np.clip((P[:,0]+.050)/.052,0,1); f=f*f*(3-2*f); W*=f[:,None]; W[:,0]+=1-f
    I=np.argsort(-W,1)[:,:4]; V=np.take_along_axis(W,I,1); return I,V/V.sum(1,keepdims=True)
def vnormals(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for i in range(3): np.add.at(n,F[:,i],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def hand(p,s):
    SK=skeleton(p); J=np.concatenate([[g[0],g[0]+g[1]*g[4]] for sg in SK[0]+[SK[1]] for g in sg]); lo=np.minimum(J.min(0)-.020,[-.135,-.052,-.056]); hi=np.maximum(J.max(0)+.020,[0,.052,.056])
    n=((hi-lo)/s).astype(int); c=6; nc=n//c+2; G=np.stack(np.meshgrid(*[lo[i]+np.arange(nc[i])*s*c for i in range(3)],indexing='ij'),-1); C=field(G,SK)
    D=zoom(C,c,order=1,grid_mode=False)[:n[0],:n[1],:n[2]] if False else map_coordinates(C,np.meshgrid(*[np.arange(n[i])/c for i in range(3)],indexing='ij'),order=1)
    m=np.abs(D)<s*c*1.3; I=np.argwhere(m); D[m]=np.concatenate([field(lo+I[a:a+400000]*s,SK) for a in range(0,len(I),400000)]); D=gaussian_filter(D,.6)
    v,F,_,_=marching_cubes(D,0,spacing=(s,)*3); u=(v/s).T; g=[np.gradient(D,s,axis=a) for a in range(3)]; N=np.stack([map_coordinates(q,u,order=1) for q in g],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    if np.einsum('ij,ij->i',np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]),N[F[:,0]]).mean()<0: F=F[:,::-1]
    keep=(v+lo)[:,0][F].min(1)>-.131; F=F[keep]; used=np.unique(F); mp=np.full(len(v),-1); mp[used]=np.arange(len(used)); F=mp[F]; v=v[used]; N=N[used]
    P=v+lo; H,kind,sd,sa,cr,dk,loc=relief(P,SK); ao=np.ones(len(P))
    for d in (.003,.007,.014,.026): ao*=np.clip(.30+.70*map_coordinates(D,((v+N*d)/s).T,order=1,mode='nearest')/d,.18,1)**.8
    I,W=skin(P,SK,dk,loc); Q=P+N*H[:,None]; NN=vnormals(Q,F); wear=np.clip(.5+H/.0022,0,1)
    return Q,NN,np.stack([ao,wear,kind,np.clip(cr,0,1)],1),np.stack([sd,sa],1),I,W,F,SK
def sleeve(pose):
    R=np.load(os.path.join(OUT,f'sleeve-{pose}.npy')); n,A,_=R.shape; R=R[:-6]; n=len(R); kA,kN=5,4
    W=np.concatenate([R[:,-8:],R,R[:,:8]],1); ii=np.linspace(0,n-1,(n-1)*kN+1); aa=8+np.arange(A*kA)/kA; g=np.meshgrid(ii,aa,indexing='ij')
    V=np.stack([map_coordinates(W[...,c],g,order=3,mode='nearest') for c in range(3)],-1); n,A=V.shape[:2]
    L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(V,axis=0),axis=2).mean(1))]); per=np.linalg.norm(np.diff(V[4*5],axis=0),axis=1).sum(); al=np.repeat(L[:,None],A,1); ar=np.arange(A)[None]/A*per+al*0
    idx=np.arange(n*A).reshape(n,A); nx=np.roll(idx,-1,1); F=np.concatenate([np.stack([idx[:-1],nx[:-1],nx[1:]],-1).reshape(-1,3),np.stack([idx[:-1],nx[1:],idx[1:]],-1).reshape(-1,3)])
    N=vnormals(V.reshape(-1,3),F); C=V.mean(1,keepdims=True); 
    if (N.reshape(n,A,3)*(V-C)).sum(-1).mean()<0: F=F[:,::-1]; N=-N
    N=N.reshape(n,A,3); H=np.zeros((n,A)); V=V+np.array([.024,0,0])
    tri=lambda x,a,b,w:np.clip((x-a)/w,0,1)*np.clip((b-x)/w,0,1)
    tab=tri(al,.014,.043,.0012)*tri(ar/per,.02,.34,.004); H+=.0030*tab                           # wrist tab
    H+=.0016*np.exp(-(al/.0030)**2)                                                            # turned hem
    seam=(ar-per*.62); H+=.0010*np.exp(-(seam/.0020)**2)-.0007*np.exp(-((np.abs(seam)-.0042)/.0018)**2)
    H+=.00050*noise(np.stack([al*1.,ar*1.,al*0+3.],-1),(75,75,1),1)*np.clip(al/.05,.2,1)
    V=V+N*H[...,None]
    sm=np.stack([gaussian_filter(V[...,c],(7,7),mode=['nearest','wrap']) for c in range(3)],-1); hgt=((V-sm)*N).sum(-1); wear=np.clip(.5+hgt/.0060,0,1)
    ao=np.clip(1+np.minimum(hgt,0)/.0050,.25,1)*np.clip(.55+al/.03,0,1)
    # seams: hem rows, long seam, tab outline
    sd=al-.0085; sa=ar.copy(); 
    for e,a in ((al-.0125,ar),(np.abs(seam)-.0030,al),(np.where((ar/per>.01)&(ar/per<.35)&(al>.012)&(al<.045),np.minimum(np.minimum(al-.0165,.0405-al),np.minimum(ar-per*.027,per*.333-ar)),.05),al+ar)): c=np.abs(e)<np.abs(sd); sd=np.where(c,e,sd); sa=np.where(c,a,sa)
    ink=np.stack([ao,wear,np.where(tab>.5,.12,0.),np.clip(-hgt/.003,0,1)],-1)
    # the inside of the cuff, dark
    k=10; lin=[]; r0=V[0]; c0=r0.mean(0)
    for j in range(1,k): lin.append(c0+(r0-c0)*(1-.05*min(j,2)-.012*j)+np.array([-.006*j,0,0]))
    lin=np.stack(lin); b=n*A; V2=np.concatenate([V.reshape(-1,3),lin.reshape(-1,3)]); q=np.concatenate([idx[:1],(b+np.arange((k-1)*A)).reshape(k-1,A)]); qx=np.roll(q,-1,1)
    F2=np.concatenate([np.stack([q[:-1],q[1:],qx[1:]],-1).reshape(-1,3),np.stack([q[:-1],qx[1:],qx[:-1]],-1).reshape(-1,3)]); 
    if np.cross(V2[F[0,1]]-V2[F[0,0]],V2[F[0,2]]-V2[F[0,0]])@N.reshape(-1,3)[F[0,0]]<0: F=F[:,::-1]
    Fa=np.concatenate([F,F2]); NN=vnormals(V2,F); NN[b:]=np.repeat((c0-lin).reshape(-1,3)*np.array([0,1,1]),1,0); NN[b:]/=np.linalg.norm(NN[b:],axis=1,keepdims=True)+1e-9
    ink=np.concatenate([ink.reshape(-1,4),np.tile([.10,.4,0,.5],(len(lin)*A,1))]); st=np.concatenate([np.stack([sd,sa],-1).reshape(-1,2),np.tile([.05,0],(len(lin)*A,1))]); z=len(V2)
    uv=np.concatenate([np.stack([al,ar],-1).reshape(-1,2),np.zeros((len(lin)*A,2))]); return V2,NN,ink,st,np.zeros((z,4),int),np.tile([1.,0,0,0],(z,1)),Fa
def save(name,parts):
    o=0; c=[[] for _ in range(7)]
    for V,N,K,Q,I,W,F in parts:
        for l,a in zip(c,(V,N,K,Q,I,W,F+o)): l.append(a)
        o+=len(V)
    V,N,K,Q,I,W,F=map(np.concatenate,c); n4=np.zeros((len(V),4),np.int8); n4[:,:3]=np.round(N*127); w=np.round(W*255); w[:,0]+=255-w.sum(1)
    with open(os.path.join(OUT,name),'wb') as h:
        h.write(struct.pack('<II',len(V),len(F))); [h.write(a) for a in (V.astype('<f4').tobytes(),n4.tobytes(),(np.clip(K,0,1)*255).astype(np.uint8).tobytes(),Q.astype('<f4').tobytes(),I.astype(np.uint8).tobytes(),w.astype(np.uint8).tobytes(),F.astype('<u4').tobytes())]
    print(name,len(V),'verts',len(F),'tris')
if __name__=='__main__':
    s=float(os.environ.get('VOX','.0009')); meta={}
    for name in (sys.argv[1:] or POSES):
        *H,SK=hand(POSES[name],s); SL=sleeve(name); save(f'arm-{name}.bin',[tuple(H),SL]); b=[[[-.045,0,0],[0,0,1],-1],[[-.002,0,0],[0,0,1],0]]
        for k,sg in enumerate(SK[0]+[SK[1]]):
            for i,g in enumerate(sg): b.append([g[0].round(5).tolist(),(-g[3]).round(4).tolist(),1 if i==0 else len(b)-1])
        meta[name]=b; np.savez(os.path.join(OUT,f'look-{name}.npz'),V=H[0],F=H[6]); 
    np.savez(os.path.join(OUT,'look-sleeve.npz'),V=SL[0],F=SL[6]); json.dump(meta,open(os.path.join(OUT,'arm.json'),'w'))
