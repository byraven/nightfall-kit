#!/usr/bin/env python3
"""How much does a sound ring like a bell? Share of the 250–9000 Hz energy that sits in narrow lines which hold their pitch for 0.12 s or more.
usage: bell.py a.wav [b.wav…] [--at from to]"""
import sys,numpy as np
from scipy.io import wavfile
from scipy.ndimage import median_filter,minimum_filter1d,maximum_filter1d
def bell(x,sr,want=False):
    if x.ndim>1:x=x.mean(1)
    n=4096;h=1024;w=np.hanning(n)
    if len(x)<n*2:x=np.pad(x,(0,n*2-len(x)))
    X=np.array([np.abs(np.fft.rfft(x[i:i+n]*w))**2 for i in range(0,len(x)-n,h)]);f=np.fft.rfftfreq(n,1/sr);b=(f>250)&(f<9000);X=X[:,b]+1e-14
    base=median_filter(X,(1,41));line=X>base*14                       # 11.5 dB above its surroundings
    k=max(1,round(.12*sr/h));held=maximum_filter1d(minimum_filter1d(line.astype(np.uint8),k,0),k,0)>0
    e=np.where(held,X-base,0).sum(1);t=X.sum(1);s=e.sum()/t.sum()
    return (s,e/t,t) if want else s
if __name__=='__main__':
    a=sys.argv[1:];at=None
    if '--at' in a:i=a.index('--at');at=float(a[i+1]),float(a[i+2]);a=a[:i]
    for p in a:
        sr,x=wavfile.read(p);x=x.astype(np.float64)/(32768 if x.dtype==np.int16 else 1)
        if at:x=x[int(at[0]*sr):int(at[1]*sr)]
        print(f'{p.split("/")[-1]:24s} {bell(x,sr)*100:5.1f} %')
