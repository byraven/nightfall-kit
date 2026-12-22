#!/usr/bin/env python3
"""Sound of the clay breakdown (breakdown.py): the film's own track under its own pictures, thickening when time does.
usage: breakdown-sound.py FILM.wav OUT.wav"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,sosfilt
SR=48000;FPS=60;src=wavfile.read(sys.argv[1])[1].astype(np.float32).T/32768;LEN=896/FPS;N=round(LEN*SR);out=np.zeros((2,N),np.float32);r=np.random.default_rng(7)
f=lambda x,kind,*hz:sosfilt(butter(2,[h/(SR/2) for h in hz] if len(hz)>1 else hz[0]/(SR/2),kind,output='sos'),x)
ss=lambda a,b,v:(lambda u:u*u*(3-2*u))(np.clip((v-a)/(b-a),0,1))
def put(x,at,g=1.):
    i=round(at*SR);n=min(x.shape[1],N-i);out[:,i:i+n]+=g*x[:,:n]
def seg(a,b,fi=.02,fo=.05): # film seconds
    x=src[:,round(a*SR):round(b*SR)].copy();n=x.shape[1];t=np.arange(n)/SR;return x*np.minimum(1,t/fi)*np.minimum(1,(n/SR-t)/fo)
# --- the two shots, then the door of the third. The storm is a little further away while the picture is only a mesh.
A,B,C0=595/FPS,2090/FPS,(1314-107)/FPS;a,b,black=252/FPS,167/FPS,25/FPS;c=a+b+black;hold=c+107/FPS
def veil(x,k): # k 0 clear .. 1 behind a wall
    d=f(x,'low',700);return x*(1-k)+d*k*1.15
x=seg(A,A+a,.25,.03);t=np.arange(x.shape[1])/SR;put(veil(x,.50*(1-ss(1.3,3.0,t)))*(1.6-.6*ss(1.6,3.2,t)),0)
x=seg(B,B+b+.9,.02,.75);t=np.arange(x.shape[1])/SR;k=.75*ss(1.0,2.0,t)*(1-ss(b-.02,b,t))+.85*ss(b,b+.05,t);x=veil(x,k)*(1-.62*ss(b,b+.08,t));put(x,a) # cut to black: the wreck still rolls, muffled
x=seg(C0,C0+107/FPS+.32,.12,.30);put(x,c)
# --- time thickens: the same second of film, read ever slower, with what a slowed roar keeps: the low end
n=N-round(hold*SR);k=np.arange(n)/SR;rate=np.where(k<.4,1-1.95*k,.22)          # the ear is kinder than the eye: a fifth, not a twentieth
pos=1314/FPS+np.cumsum(rate)/SR;i=pos*SR;j=i.astype(int);w=(i-j).astype(np.float32);y=src[:,j]*(1-w)+src[:,j+1]*w
y=f(y,'low',900);y=y*ss(.0,.35,k)*(1-.45*ss(.5,3.5,k));put(y,hold,1.25)
air=f(src[:,round(2*SR):round(2*SR)+n],'low',1400);put(air*ss(.3,1.8,k),hold,.55)   # far wind, from the walk up
# --- a breath of air as each line crosses: noise that opens and closes, left to right with the line
def sweep(at,dur,g,side=1):
    n=round((dur+.5)*SR);t=np.arange(n)/SR;z=r.standard_normal(n).astype(np.float32);e=np.sin(np.pi*np.clip(t/(dur+.5),0,1))**2.2
    z=f(z,'band',320,1500)*.6*e+f(z,'band',1500,5200)*.35*e**2;p=(np.clip(side*(2*t/(dur+.5)-1),-1,1)*.75+1)*np.pi/4;put(np.stack([z*np.cos(p),z*np.sin(p)]),max(0,at-.2),g)
for at,d in((1.10,.50),(2.60,.45),(a+.62,.48),(a+1.58,.44),(hold+3.95,.75)):sweep(at,d,.21)
# the pull out of the head: a low push of air
n=round(1.5*SR);t=np.arange(n)/SR;z=f(r.standard_normal((2,n)).astype(np.float32),'band',45,210)*np.sin(np.pi*t/1.5)**1.6;put(z,hold+.28,.55)
T=np.arange(N)/SR;out*=1-ss(LEN-1.1,LEN-.03,T);p=np.abs(out).max();out*=min(1,.97/p)
wavfile.write(sys.argv[2],SR,(out*32767).astype(np.int16).T)
rms=lambda a,b:round(20*np.log10(np.sqrt((out[:,round(a*SR):round(b*SR)]**2).mean())+1e-9),1)
print('len',N/SR,'peak',round(float(p),2),{f'{u:.1f}-{v:.1f}':rms(u,v) for u,v in((0,1.1),(1.1,2.6),(2.6,a),(a,a+1.1),(a+1.1,a+b),(a+b,c),(c,hold),(hold,hold+1),(hold+1,hold+3.9),(hold+3.9,LEN))})
