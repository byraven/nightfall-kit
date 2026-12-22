#!/usr/bin/env python3
"""Soundtrack of the take, computed from the same clock as the picture (build/film/timeline.json).
Wind, funnel and breath are painted noise; everything that tears, breaks, lands or is walked on is a recording-like take from audio/sfx (see sfx.py).
Nothing rings: no damped modes, no sine tones above the neon hum. bell.py measures that. 48 kHz stereo.
usage: film-sound.py out.wav [--stems DIR]"""
import json,sys,os,subprocess
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
HERE=os.path.dirname(os.path.abspath(__file__));J=json.load(open(os.path.join(HERE,'..','build','film','timeline.json')))
SR=48000;LEN=39.6;N=int(SR*LEN);T=np.arange(N)/SR;K=J['keys'];EV=json.load(open(os.path.join(HERE,'..','build','film','blows.json')));D=np.array(J['rows']);C=J['cue'];TC=np.arange(len(D))/J['rate']
def key(k,t=T): return np.interp(t,TC,D[:,K.index(k)])
ss=lambda a,b,v:(lambda u:u*u*(3-2*u))(np.clip((v-a)/(b-a),0,1))
def smooth_rand(seed,rate,n=N,sr=SR):
    r=np.random.default_rng(seed);k=int(n/sr*rate)+6;x=np.arange(k)/rate;y=gaussian_filter1d(r.standard_normal(k),.8);y/=y.std()+1e-9
    from scipy.interpolate import CubicSpline
    return CubicSpline(x,y)(np.arange(n)/sr)
# ---- spectrogram painting
NF,HOP=4096,1024;FR=np.fft.rfftfreq(NF,1/SR);NT=N//HOP+5;TT=np.arange(NT)*HOP/SR-NF/2/SR
WIN=np.sqrt(np.hanning(NF+1)[:NF])
def paint(mag,seed):
    r=np.random.default_rng(seed);out=np.zeros(NT*HOP+NF)
    for i in range(NT):
        X=(r.standard_normal(len(FR))+1j*r.standard_normal(len(FR)))*mag[i];out[i*HOP:i*HOP+NF]+=np.fft.irfft(X)*WIN*NF**.5
    return out[NF//2:NF//2+N]*.5
lg=np.log2(np.maximum(FR,8))
bump=lambda f,w:np.exp(-((lg[None,:]-np.log2(np.asarray(f))[...,None])/w)**2/2) if np.ndim(f) else np.exp(-((lg-np.log2(f))/w)**2/2)[None,:]
def stereo(mag,seed,corr=.35):
    m,a,b=paint(mag,seed),paint(mag,seed+1),paint(mag,seed+2);c,s=corr**.5,(1-corr)**.5;return np.stack([c*m+s*a,c*m+s*b])
def pan(x,p,w=1.): # p -1 left .. 1 right, constant power, tiny delay ignored
    a=(np.clip(p*w,-1,1)+1)*np.pi/4;return np.stack([x*np.cos(a),x*np.sin(a)])*1.2
def bearing(x,z,t=T):
    dx,dz=x-key('x',t),z-key('z',t);yaw=np.radians(key('yaw',t));r=np.hypot(dx,dz)+.3;return (dx*np.cos(yaw)+dz*np.sin(yaw))/r,(dx*np.sin(yaw)-dz*np.cos(yaw))/r,r
def put(dst,x,t0,g=1.,p=0.):
    i=int(t0*SR);x=np.atleast_2d(x)
    if x.shape[0]==1:x=pan(x[0],p)
    a=max(0,-i);n=min(x.shape[1]-a,N-max(i,0))
    if n>0:dst[:,max(i,0):max(i,0)+n]+=g*x[:,a:a+n]
def lp(x,f,o=2):return sosfilt(butter(o,f/(SR/2),output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
def bp(x,a,b,o=2):return sosfilt(butter(o,[a/(SR/2),b/(SR/2)],'band',output='sos'),x)
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def norm(x):return x/(np.abs(x).max()+1e-9)
# ---- takes
TAKES={}
def take(n):
    if n not in TAKES and not os.path.exists(f'{HERE}/sfx/{n}.mp3'):print('silent, no recording:',n,file=sys.stderr);TAKES[n]=np.zeros(16*SR)
    if n not in TAKES:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{HERE}/sfx/{n}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);TAKES[n]=x/np.abs(x).max()
    return TAKES[n]
def cut(n,a=0,b=None,rate=1.,hi=None,lo=None,fi=.002,fo=.09):
    """a slice of a take; rate < 1 is slower and lower, i.e. heavier"""
    x=take(n)[int(a*SR):int(b*SR) if b else None]
    if rate!=1:x=np.interp(np.arange(int(len(x)/rate))*rate,np.arange(len(x)),x)
    if hi:x=lp(x,hi)
    if lo:x=hp(x,lo)
    m=len(x);i,o=max(2,int(fi*SR)),min(m//2,int(fo*SR));x=norm(x).copy();x[:i]*=np.linspace(0,1,i);x[-o:]*=np.linspace(1,0,o)**1.5;return x
PLANK=[(1.13,1.34),(1.35,1.46),(1.45,1.75),(.41,.54),(.55,.75),(1.01,1.12)];FLAP=[(.74,1.2),(1.22,1.5),(1.49,1.8),(1.8,2.3),(2.6,2.93),(2.93,3.2),(3.85,4.4)];STEP=[.01,.69,1.32,1.94,2.56,3.21,3.82,4.41,5.58,6.18,6.78,7.33]
def plank(r,**k):return cut('planks',*PLANK[r.integers(6)],rate=r.uniform(.7,1.15),**k)
def flap(r,**k):return cut('flap',*FLAP[r.integers(7)],rate=r.uniform(.72,1.12),**k)
crackT=lambda rate=1.,**k:cut('timber2',1.98,2.4,rate,**k)      # the beam breaking
snap=lambda rate=1.,**k:cut('signoff2',1.975,2.7,rate,**k)       # steel letting go
screech=lambda rate=1.,**k:cut('signoff2',0,.95,rate,fi=.05,**k) # sheet metal tearing; loudest .39/rate in
rip=lambda rate=1.,**k:cut('ripoff',.22,.95,rate,**k)            # loudest .27/rate in
strain=lambda a,b,rate,hi=1500:cut('strain',a,b,rate,hi=hi,fi=.25,fo=.3)
arc=lambda a,b,**k:cut('blast',a,b,lo=700,fi=.004,**k)           # the short circuit, without its mains tone
fly=lambda rate=1.,**k:cut('flyby2',0,1.1,rate,fi=.05,fo=.3,**k) # loudest .38/rate in
def boom(dur,f0,f1,seed,dirt=.6):
    r=np.random.default_rng(seed);n=int(dur*SR);t=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-t/.11);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(dur*.24))
    return norm(x+dirt*lp(r.standard_normal(n),190,3)*4*np.exp(-t/(dur*.18)))*np.minimum(1,t/.003)
def crack(seed,dec=.03,lo=500):
    r=np.random.default_rng(seed);n=int(.5*SR);t=np.arange(n)/SR;return norm(hp(r.standard_normal(n),lo)*(np.exp(-t/dec)+.18*np.exp(-t/(dec*5))))
def sparks(dur,rate,seed):
    r=np.random.default_rng(seed);n=int(dur*SR);x=np.zeros(n);t=0
    while t<dur:
        u=t/dur;i=int(t*SR);m=min(n-i,int(r.uniform(.0015,.009)*SR));x[i:i+m]+=r.standard_normal(m)*np.exp(-np.arange(m)/(m*.3))*r.random()**2;t+=r.exponential(1/(rate*(1-u)**1.4+2))
    return norm(hp(x,1900))
def room(x,dec,seed,lpf,wet):
    r=np.random.default_rng(seed);n=int(dec*5*SR);t=np.arange(n)/SR;o=[]
    for c in range(2):
        ir=lp(r.standard_normal(n),lpf)*np.exp(-t/dec)*np.minimum(1,t/.012);ir/=np.sqrt((ir**2).sum());o.append(fftconvolve(x[c],ir)[:x.shape[1]])
    return x+wet*np.stack(o)

S={} # stems
g=key('gust');gc=np.interp(TT,T,g);G=np.clip((gc-.6)/1.7,0,1.2);inn=ss(-3.55,-5.0,key('z'))*ss(30.8,31.6,T);out=1-inn
# ---- weather: slow to paint and rarely changed, so it is kept in build/film (keyed by its own source)
def weather():
    S={}
    # ---- wind: bed, rush, driven snow
    q=.78+.22*np.interp(TT,T,smooth_rand(3,2.6));q2=.8+.2*np.interp(TT,T,smooth_rand(4,5.5));fr=430+520*G+130*np.interp(TT,T,smooth_rand(5,1.3))
    bed=(.55+.6*G)[:,None]*(80/np.maximum(FR,45))[None,:]**.72*np.exp(-(FR/5200)**2)[None,:]*.50+(q*(.18+.95*G**1.3))[:,None]*bump(np.maximum(150,fr),.62)*.40+(q2*(.05+.40*G**2))[:,None]*bump(6200,.75)*.115
    S['wind']=stereo(bed,11,.30)*1.0
    x=take('blizzard');n=len(x);L=np.tile(x,4);g_=(.30+.85*np.clip((g-.6)/1.7,0,1.2));a,b,c=(L[int(o*SR):int(o*SR)+N] for o in (0,5.2,9.7));S['gale']=np.stack([.6*a+.8*b,.6*a+.8*c])*g_
    # buffeting on the hood: short low thuds of air
    r=np.random.default_rng(21);x=np.zeros(N);t=.2
    while t<37.6:
        k=float(np.interp(t,T,g));d=r.uniform(.12,.42);n=int(d*SR);y=lp(r.standard_normal(n),r.uniform(60,150),3)*np.hanning(n);i=int(t*SR);m=min(n,N-i);x[i:i+m]+=y[:m]*k**2*r.uniform(.4,1.2);t+=r.exponential(.34/k)
    S['buffet']=np.stack([x,np.roll(x,int(.011*SR))])*1.9*out
    # wires, lattice, canopy edge: it sings, and the pitch leans with the gust
    howl=np.zeros((NT,len(FR)))
    for i,(f0,k,a) in enumerate([(318,150,1.),(476,235,.7)]):
        f=f0+k*G+22*np.interp(TT,T,smooth_rand(30+i,.9));am=np.clip(.30+.85*np.interp(TT,T,smooth_rand(40+i,.55)),0,1.6)*np.clip(G+.04,0,1)**1.1;howl+=a*am[:,None]*bump(f,.07+.02*i)
    S['howl']=stereo(howl,51,.55)*.82
    # ---- the funnel: a freight train that never passes
    s,c,d=bearing(key('fx'),key('fz'));fk=key('fk')*ss(8.0,13,T);near=(30/(d+9))**1.35;near=np.minimum(near,2.1);nt_=np.interp(TT,T,near*fk);rot=np.interp(TT,T,1+.28*np.sin(2*np.pi*np.cumsum(.9+.6*np.minimum(1.2,near))/SR)+.16*smooth_rand(61,8));cl=np.clip(nt_,0,1.6)
    low=(rot*nt_)[:,None]*(bump(46,.42)*1.5+bump(92,.40)*1.0+bump(180,.5)*.42)+(rot*nt_**1.35)[:,None]*(bump(390,.62)*.24+bump(980,.7)*.085+bump(2600,.8)*.022)
    f=stereo(low,71,.7)*1.25;pn=np.clip(s,-1,1)*.55;S['funnel']=f*np.stack([np.sqrt(np.clip(1-pn,0,2)),np.sqrt(np.clip(1+pn,0,2))])
    return {k:v.astype(np.float32) for k,v in S.items()}
import inspect,hashlib
W_=os.path.join(HERE,'..','build','film','weather-'+hashlib.sha1((inspect.getsource(weather)+json.dumps(J)).encode()).hexdigest()[:10]+'.npz')
if not os.path.exists(W_):np.savez(W_,**weather())
S.update({k:v.astype(float) for k,v in np.load(W_).items()})
# ---- feet: crust, then packed grains; tile and glass grit indoors
x=np.zeros((2,N));r=np.random.default_rng(81)
for i,st in enumerate(J['steps']):
    if st['t']>37:continue
    ind=st['z']<-4.05;p=.22*(1 if i%2 else -1)
    if not ind:
        v=.75+.25*r.random();put(x,norm(lp(r.standard_normal(int(.16*SR))*env(int(.16*SR),.006,.035),170,3)),st['t'],.42*v,p);a=STEP[(i*5+i//12)%12];put(x,cut('steps',a,a+.46,r.uniform(.88,1.02)),st['t']-.012,.95*v,p)
    else:
        put(x,norm(lp(r.standard_normal(int(.09*SR))*env(int(.09*SR),.002,.018),260,3)),st['t'],.60,p);put(x,cut('neon',.80,1.15,r.uniform(.7,.95),hi=5200),st['t']+.01,.16,p);put(x,crack(700+i,.008,1400),st['t'],.10,p)
S['feet']=x
# ---- breath in a scarf
x=np.zeros(N);r=np.random.default_rng(91);t=.35;k=0
def breath(d,inhale,hard,seed):
    r=np.random.default_rng(seed);n=int(d*SR);e=np.sin(np.pi*np.linspace(0,1,n)**(.62 if not inhale else 1.35))**1.3;y=r.standard_normal(n+400);F=[(720,.9),(1650,.7),(2900,.42)] if inhale else [(520,1.),(1180,.72),(2350,.30)];o=sum(a*bp(y,f*.80,f*1.25)[400:] for f,a in F);return o*e*hard
GASP={13.72:1.5,19.7:1.3,26.02:1.5,31.95:1.2,35.5:1.2,37.12:1.7}
while t<37.3:
    gp=[b for b in GASP if t-.55<b<t+.35]
    if gp and k%2==0:t=gp[0];y=breath(.30,True,1.5*GASP[gp[0]],100+k);d=.34
    else:
        P=np.interp(t,[0,9,14,20,28,31,33,35,37],[1.05,1.15,.72,.92,.70,.62,.95,.70,.55]);inh=k%2==0;d=P*(.82 if inh else 1.05);y=breath(d*.86,inh,(.72 if inh else 1.)*np.interp(t,[0,14,28,32,33,36],[.8,1.05,1.25,1.4,1.5,1.4])*r.uniform(.85,1.1),100+k)
    i=int(t*SR);m=min(len(y),N-i);x[i:i+m]+=y[:m];t+=d;k+=1
S['breath']=np.stack([x,x])*.60*(1+.5*inn)
# sleeves, hood, straps: nylon talking with every move of the arm and head
x=np.zeros((2,N));r=np.random.default_rng(95);yv=np.abs(np.gradient(key('yaw'),1/SR));pv=np.abs(np.gradient(key('pitch'),1/SR));mv=gaussian_filter1d(np.clip((yv+pv)/70,0,1.4),1500);fl=np.maximum(0,np.sin(2*np.pi*np.cumsum(9+5*g)/SR+2*smooth_rand(96,4)))**3
rust=hp(r.standard_normal(N),2100)*.05;x+=np.stack([rust*mv,rust*mv])*1.2
for a,b in [(-1,3.4),(13.7,15.6),(19.6,21.0),(25.85,27.4),(36.8,37.7)]:
    e=ss(a,a+.25,T)*(1-ss(b-.5,b,T));x+=pan(bp(r.standard_normal(N),180,1500)*fl*e*.30*(g/1.4),.3 if a!=25.85 else -.3)
S['cloth']=x
# ---- the station: neon hum, tin, cables, fire
x=np.zeros((2,N));s1,_,d1=bearing(-1.1,3.7);hum=(np.sin(2*np.pi*120*T)*.5+.22*np.sin(2*np.pi*240*T+1)+.14*np.sin(2*np.pi*360*T)+.04*np.sign(np.sin(2*np.pi*120*T)));x+=pan(hum*key('name')*key('power')*.20/(1+(d1/5)**2),s1,.6)
s2,_,d2=bearing(9.3,-1.8);x+=pan(np.roll(hum,90)*key('gas')*key('power')*.16/(1+(d2/4.5)**2),s2,.6)
s3,_,d3=bearing(5.9,2.5)
for a,b,w,sd in [(9.6,13.4,.30,1),(15.6,21.4,.75,2),(21.8,27.4,1.05,3),(28.2,31.6,.8,4)]:
    y=np.concatenate([cut('flap',.6,4.6,q_) for q_ in (.86+.05*sd,1.04-.06*sd)]);n=int((b-a)*SR);y=y[:n]*np.hanning(n)**.35*np.clip(.55+.45*smooth_rand(210+sd,1.6,n),0,1.6);i=int(a*SR);x[:,i:i+n]+=pan(y,s3[i:i+n],.7)*w*(5/(d3[i:i+n]+3))*.62
s4,_,d4=bearing(6.9,1.6);r=np.random.default_rng(97);fire=bp(r.standard_normal(N),180,900)*.16*(.6+.4*np.clip(smooth_rand(98,7),-1,1.5));pops=np.zeros(N)
for t in np.cumsum(r.exponential(.11,360)):
    if t<LEN-.1:i=int(t*SR);m=int(r.uniform(.002,.01)*SR);pops[i:i+m]+=r.standard_normal(m)*np.exp(-np.arange(m)/(m*.25))*r.random()**3
x+=pan((fire+hp(pops,900)*.9)*.9/(1+(d4/2.4)**2),s4,.7)
S['station']=x
# ---- what happens
E=np.zeros((2,N));P=lambda x_,z_,t:float(bearing(np.array([x_]),np.array([z_]),np.array([t]))[0][0]);A=lambda x_,z_,t:float(4.5/(3+bearing(np.array([x_]),np.array([z_]),np.array([t]))[2][0]))
Rr=lambda x_,z_,t:float(bearing(np.array([x_]),np.array([z_]),np.array([t]))[2][0]);air=lambda x,d:lp(x,min(16000,17000/(1+(d/13)**1.3)),1)
rg=np.random.default_rng(300);tb=C['blast'];p=P(8.2,8.0,tb)
put(E,crack(301,.05,250),tb,.9,p);put(E,cut('blast2',0,2.4),tb,1.9,p*.6);put(E,boom(2.6,120,34,302),tb,1.6,p*.4);y=arc(0,2.7);put(E,y*np.exp(-np.arange(len(y))/SR/.9),tb+.06,.75,p);put(E,sparks(2.2,240,304),tb+.05,.5,p);put(E,cut('neon',0,.5,.9),tb+.30,.22,p)
put(E,arc(.4,.8),20.4,.25,P(8.2,8.0,20.4));put(E,sparks(.6,120,307),20.4,.2,P(8.2,8.0,20.4))
# three sheets of the canopy skin
for i,t in enumerate(C['tear']):
    xx,zz=[(2.7,3.0),(4.6,2.6),(.6,2.9)][i];p=P(xx,zz,t);a=A(xx,zz,t);q=[.84,.96,1.08][i]
    put(E,strain(.9,2.1,.8+.1*i),t-1.3,.30*a,p);put(E,plank(rg),t-.34,.45*a,p);put(E,plank(rg),t-.16,.6*a,p);put(E,rip(q),t-.27/q,1.35*a,p);put(E,screech(q*1.1,hi=5000),t-.36/q,.45*a,p)
    for k in range(4):put(E,flap(rg),t+.12+.21*k+.05*rg.random(),(.9-.17*k)*a,p+.12*k)
    put(E,fly(.9),t-.05,.7*a,p+.3)
t=C['gas'];p=P(9.3,-1.8,t);a=A(9.3,-1.8,t);put(E,strain(.3,2.4,.8),t-2.5,.42*a,p);put(E,crackT(.8),t-.5,.9*a,p);put(E,screech(.85,hi=6000),t-.62,.9*a,p);put(E,snap(.82),t,1.6*a,p);put(E,arc(.3,1.1),t-.35,.45*a,p);put(E,sparks(1.4,200,335),t-.3,.7*a,p);put(E,boom(1.3,95,42,336),t+.02,1.0*a,p);put(E,cut('neon',0,.75,.92),t+.05,.55*a,p);put(E,fly(.7),t+.1,1.0*a,p+.2)
# the name lets go of the roof, swings over us on its last fixing, breaks its back on the pole
t=C['sign'];p=P(-1.2,3.6,t);a=A(1.5,3.6,t);put(E,strain(0,2.2,.78),t-2.8,.55*a,p);put(E,cut('timber2',0,.95,.75,hi=3500,fi=.1),t-1.3,.6*a,p);put(E,plank(rg),t-.62,.7*a,p);put(E,plank(rg),t-.41,.8*a,p);put(E,crackT(.85),t-.24,1.1*a,p);put(E,screech(.8,hi=6000),t-.55,1.0*a,p);put(E,snap(.9),t,1.6*a,p);put(E,arc(.5,1.5),t-.3,.5*a,p);put(E,sparks(1.0,260,349),t-.3,.7*a,p);put(E,cut('neon',.0,.5),t+.04,.35*a,p)
put(E,rip(.8),19.60-.30,.85,0);put(E,plank(rg),19.60,.6,0);put(E,flap(rg),19.68,.6,.1)
put(E,fly(.72),19.92-.53,1.4,.15) # over our heads
HIT=max((b for b in EV['blows'] if b[0]=='sign'),key=lambda b:b[5]);t=HIT[1];p=P(HIT[2],HIT[4],t)
put(E,cut('pole',0,2.3,.92),t-.004,2.3,p*.7);put(E,boom(2.4,104,30,355),t,1.9,p*.4);put(E,cut('wreck',0,2.2,.80,hi=4200),t+.02,1.1,p*.8);put(E,crackT(.7),t+.015,1.2,p);put(E,cut('neon',0,1.6,.95),t+.02,.85,p);put(E,arc(.2,1.1),t+.03,.40,p);put(E,sparks(1.7,300,359),t+.02,.7,p);put(E,cut('collapse',.6,2.1,.9),t+.22,.55,p)
for k in range(5):put(E,plank(rg),t+.10+.55*rg.random(),rg.uniform(.3,.8),p+rg.uniform(-.2,.2))
# everything that passes close to the head
for n,(name,d,t,x_,z_,v) in enumerate(EV['near']):
    k=min(1.5,(3.2/(d+.7)))*min(1.3,.35+v/16);big=name in('sign','nameL','nameR','gas','tip','bay','bay2');q=rg.uniform(.62,.75) if big else rg.uniform(1.0,1.3);put(E,fly(q),t-.38/q,1.15*k,P(x_,z_,t))
    if name[:5]=='sheet':put(E,flap(rg),t-.16,.5*k,P(x_,z_,t));put(E,flap(rg),t+.10,.35*k,P(x_,z_,t+.1))
# and every blow, from the contacts of the flights themselves
last={}
for n,(name,t,x_,y_,z_,j_,sol) in enumerate(sorted(EV['blows'],key=lambda b:b[1])):
    if name=='sign' and abs(t-HIT[1])<.05 or t-last.get(name,-9)<.12 or t>37.5:continue
    d=Rr(x_,z_,t);again=t-last.get(name,-9)<.8;last[name]=t;k=min(1.,(j_/6)**.6)*A(x_,z_,t)*1.25;p=P(x_,z_,t);snow=sol<0
    if k<.05:continue
    r=np.random.default_rng(900+n);sd=1000+n*7;q=r.uniform(.78,1.02);U=lambda y:air(y,d)
    if name in('sign','signL','signR','gas','price'):
        put(E,boom(1.0,92,40,sd+1),t,1.0*k,p*.5)
        if snow:put(E,U(cut('wreck',0,.6 if again else 1.4,q*.85,hi=1500)),t,1.1*k,p);put(E,U(cut('steps',STEP[n%12],STEP[n%12]+.5,.55)),t,.8*k,p)
        else:put(E,U(cut('wreck',0,.8 if again else 2.2,q)),t,1.5*k,p);put(E,sparks(.6,170,sd+3),t,.45*k,p)
        if name!='price':put(E,U(cut('neon',0 if n%2 else .78,1.15,q)),t+.01,.45*k,p)
    elif name[:5]=='sheet':put(E,U(flap(r,hi=1900 if snow else None)),t,1.1*k,p);put(E,U(flap(r,hi=1400 if snow else 5000)),t+r.uniform(.09,.16),.5*k,p)
    elif name in('tip','bay','bay2'):put(E,boom(1.6,84,32,sd),t,1.3*k,p*.5);put(E,U(cut('collapse',0,.9 if again else 2.6,q*.88)),t,1.6*k,p);put(E,U(crackT(q)),t+.04,.8*k,p);put(E,plank(r),t+.13,.6*k,p)
    elif name in('drumA','drumB','barrel'):put(E,U(cut('drum',0,.75,q*1.2,fo=.4)),t,1.1*k,p);put(E,crack(sd+1,.012,700),t,.3*k,p)
    elif name=='booth':put(E,U(cut('booth',0,.4 if again else 1.2,q)),t,1.1*k,p);put(E,boom(.9,120,50,sd+1),t,.7*k,p)
    elif name in('crate','chair'):put(E,U(plank(r)),t,.9*k,p);put(E,U(plank(r)),t+.05,.6*k,p)
    else:put(E,norm(lp(r.standard_normal(int(.2*SR))*env(int(.2*SR),.003,.04),420,3)),t,.7*k,p)
# the roof goes
L=C['lift'];r=np.random.default_rng(360)
put(E,strain(0,2.7,.62,1100),L-3.4,.80,.1);put(E,strain(.4,2.0,.9),L-1.5,.45,-.2)
for k in range(3):put(E,cut('timber2',0,.95,.62+.1*k,hi=3200,fi=.08),L-2.2+.8*k,.7,-.3+.3*k)
for k in range(18):t=L-1.3+3.8*r.random()**.8;put(E,plank(r) if k%3 else crackT(r.uniform(.7,1.1)),t,r.uniform(.4,1.1),r.uniform(-.5,.5))
for m,(t,w) in enumerate([(L-.1,1.2),(L+.75,1.6),(L+2.0,1.4),(L+4.6,1.1)]):
    p=P(5,0,t);q=[.80,.68,.75,.62][m];put(E,cut('collapse',0,3.0,q),t-.02,1.25*w,p);put(E,crackT(.62+.08*m),t-.06,.9*w,p);put(E,boom(2.4,88,29,int(t*100)+1),t,1.05*w,p*.4);put(E,rip(.7+.1*m),t-.35,.75*w,p);put(E,fly(.45),t-.2,.9*w,p+.2)
put(E,cut('flap',.7,4.5,.9),L+.9,.8,.3);put(E,cut('flap',.7,4.5,.74),L+2.6,.7,.2);put(E,strain(1.0,2.4,.85),L+3.0,.35,0)
p=P(8,-4.4,28.4);put(E,strain(1.4,2.2,1.05,2200),27.75,.3,p);put(E,snap(1.1),28.38,.6,p);put(E,cut('booth',.18,1.0),28.42,.5,p);put(E,fly(.95),28.35,.6,.6)
r=np.random.default_rng(398)
for k in range(46):t=15+16*r.random()**.75;put(E,[lambda:plank(r,hi=6000),lambda:crack(800+k,.012,900),lambda:flap(r,hi=2600)][k%3](),t,r.uniform(.06,.30)*(t/24)**1.5,r.uniform(-.9,.9))   # small stuff, everywhere
for t,sd in [(16.0,1),(23.3,2),(26.3,3),(30.2,4),(34.75,5)]:put(E,boom(3.2,70,26,400+sd,1.4),t+.35,.8,0)
S['events']=E
# ---- the shop: a door slammed on the weather that will not close. Compressor, clock, bottles, panes.
I=np.zeros((2,N));e=ss(31.4,32.5,T);I+=pan((np.sin(2*np.pi*58.7*T)*.5+.22*np.sin(2*np.pi*117.4*T)+.08*np.sin(2*np.pi*176*T))*.16*e*(1-ss(33.0,33.15,T)),-.2)
for t,q,v in [(31.42,.92,.42),(33.55,1.0,.55),(35.35,.86,.8),(36.35,1.1,1.0)]:put(I,cut('door',.95,3.4,q),t,v,-.35 if v<.6 else .3)
r=np.random.default_rng(420)
for k in range(12):t=31.8+5.7*r.random()**.7;put(I,flap(r,hi=1500),t,.10+.03*(t-31.8),r.uniform(-1,1))   # the roof above us
put(I,norm(lp(np.sin(2*np.pi*34*T[:int(.9*SR)])*env(int(.9*SR),.02,.16),90)),33.12,.5,0)
S['shop']=room(I,.16,432,3800,.5)
# ---- the pickup
B=np.zeros((2,N));t0=C['truck'];z=N
put(B,cut('truckdrag',0,3.6,1.0,fi=.2,fo=.4),t0-.6,1.25,-.25);put(B,cut('truckdrag',1.1,3.4,.72,fi=.2,fo=.5),t0+1.2,.9,-.1);put(B,cut('wreck',0,1.2,.8),t0+.75,.9,-.3);put(B,boom(1.1,80,40,442),t0+.75,.9,-.3);put(B,cut('neon',0,.8),t0+1.9,.4,-.2)
put(B,fly(.8),t0+1.9,.8,-.2);put(B,fly(.42),C['black']-.95,1.9,0);put(B,cut('truckcrash',.2,.70,.9),C['glass']-.05,.8,.1);put(B,cut('booth',.0,.9),C['glass'],.5,.2)
S['truck']=B
# ---- impact, then nothing but the room ringing
H=np.zeros((2,N));tb=C['black']-.012
put(H,cut('truckcrash',.722,3.0,.94,fo=.5),tb,2.4,0);put(H,cut('wreck',0,2.2,.7),tb+.01,1.3,-.15);put(H,cut('collapse',0,2.2,.8),tb+.03,1.0,.15);put(H,boom(1.9,110,27,461,.8),tb,2.2,0);put(H,crack(460,.06,120),tb,.8,0)
S['impact']=room(H,.22,465,2600,.5)
# ---- score: hardly there. A low fifth that arrives with the funnel, a bowed edge that climbs toward the door.
def pad(freqs,seed,cut):
    y=np.zeros((2,N))
    for i,f in enumerate(freqs):
        for c in range(2):
            ph=2*np.pi*np.cumsum(f*(1+.0016*smooth_rand(seed+i*3+c,.7)))/SR;y[c]+=sum(np.sin(ph*h+i+h)/h**1.25 for h in range(1,7))/len(freqs)
    return np.stack([lp(v,cut,2) for v in y])
lowp=pad([36.71,55.0,73.42],500,330)*(ss(7.6,10.5,T)*(.75+.5*ss(24,34,T))*(1-.55*ss(31.6,32.3,T)*(1-ss(33.6,35,T))))
mid=pad([146.83,174.61,220.0],520,900)*(ss(9,13,T)*(1-ss(15,18,T))*.6+ss(26,30,T)*.8*(1-ss(31.3,32.2,T))+ss(34,37,T))
S['score']=lowp*.42+mid*.07
# ---- mix: the weather goes through the wall when we do; everything stops at the black
# breaking things must cut through the roar: lift everything above the booms
for k,g_ in (('events',.45),('truck',.35),('impact',.25)):S[k]=S[k]+g_*np.stack([hp(v,420,1) for v in S[k]])
# level = dB rms of the loud part of each stem (its 90th percentile over 0.4 s windows), before the wall and the leveller
DB={'wind':-21.5,'gale':-19.5,'buffet':-24,'howl':-31,'funnel':-15.5,'feet':-27,'breath':-28,'cloth':-31,'station':-26.5,'events':-13.5,'shop':-27,'truck':-12.5,'impact':-7,'score':-25}
OUT={'wind','gale','howl','funnel','station','events','truck'}
def muffle(x,k): # crossfade between dry and two duller copies
    a,b=np.stack([lp(v,1500,2) for v in x]),np.stack([lp(v,420,2) for v in x]);k1=np.clip(k*2,0,1);k2=np.clip(k*2-1,0,1);return (x*(1-k1)+a*k1)*(1-k2)+b*k2*1.05
# quiet blows are lifted toward the loud ones, and the storm steps back a little for each of them
def follow(x,up,down): # peak follower: fast up, slow down
    h=240;p=np.abs(x).reshape(2,-1,h).max((0,2)) if x.shape[1]%h==0 else np.array([np.abs(c).max() for c in np.array_split(x,x.shape[1]//h,1)]);y=np.empty(len(p));v=0
    for i,q_ in enumerate(p):v=q_ if q_>v else v+(q_-v)*down;y[i]=v
    return np.interp(np.arange(x.shape[1]),np.arange(len(y))*h+h/2,gaussian_filter1d(y,up))
DUCK=np.zeros(N)
for k in('events','truck'):
    e=follow(S[k],1.0,.045);top=np.percentile(e[e>e.max()*.02],92);S[k]=S[k]*np.clip((top/np.maximum(e,top*.03))**.50,1,3.4)
    f=np.stack([bp(v,350,6000) for v in S[k]]);e=follow(f,1.5,.06);DUCK=np.maximum(DUCK,np.clip(e/np.percentile(e[e>e.max()*.02],92),0,1.2))
DUCK=1-.42*np.clip(DUCK,0,1)
def loud(x):
    w=int(.4*SR);p=(x**2).mean(0);p=np.sqrt(np.add.reduceat(p,np.arange(0,len(p),w))/w);p=p[p>1e-5];return np.percentile(p,90) if len(p) else 1
L_={k:10**(DB[k]/20)/loud(S[k]) for k in S}
UNDER={'wind','gale','howl','station'}
cut=1-ss(C['black']-.004,C['black']+.012,T);dip=1-.55*ss(37.12,37.5,T);wet=np.clip(inn*1.02,0,1)
mix=np.zeros((2,N));stems={}
for k,x in S.items():
    y=x*L_[k]*(DUCK if k in UNDER else 1)
    if k in OUT:
        y=muffle(y,wet*(.94 if k!='truck' else .35))*(1-.62*wet)*(1 if k=='truck' else dip)
        if k=='events':y=room(y,.42,470,1500,.26)
    if k not in('impact',):y=y*cut
    stems[k]=y;mix+=y
# the storm, heard from under the snow
tail=np.stack([lp(v,170,3) for v in S['funnel']+S['wind']*.6+S['gale']*L_['gale']*.5])*.55*ss(C['black']+.15,C['black']+.8,T)*(1-ss(38.7,39.5,T));mix+=tail
fade=ss(0,.7,T)*(1-ss(39.2,39.58,T));mix*=fade
# glue: slow leveller, then a soft ceiling
e=np.sqrt(gaussian_filter1d((mix**2).mean(0),int(.10*SR)))+1e-6;gain=np.minimum(1,(.22/e)**.45);mix*=gaussian_filter1d(gain,int(.02*SR));mix=np.where(np.abs(mix)<.5,mix,np.sign(mix)*(.5+.45*np.tanh((np.abs(mix)-.5)/.45)))
o=sys.argv[1];wavfile.write(o,SR,(np.clip(mix,-1,1)*32767).astype(np.int16).T)
if '--stems' in sys.argv:
    q=sys.argv[sys.argv.index('--stems')+1];os.makedirs(q,exist_ok=True)
    for k,x in stems.items():wavfile.write(f'{q}/{k}.wav',SR,(np.clip(x,-1,1)*32767).astype(np.int16).T)
rms=lambda x,a,b:20*np.log10(np.sqrt((x[:,int(a*SR):int(b*SR)]**2).mean())+1e-9)
print('dB rms per stem:');W=[(0,6),(8,13),(13.6,15),(17,21),(24,27),(27,31),(32.2,33.2),(34.5,37),(37.7,39)]
print(f"{'':9}"+''.join(f'{a:>6}-{b:<5}' for a,b in W))
for k,x in {**stems,'MIX':mix}.items():print(f'{k:9}'+''.join(f'{rms(x,a,b):11.1f} ' for a,b in W))
