#!/usr/bin/env python3
"""The clay breakdown: wire -> clay -> film, film -> clay -> wire, and a last pull-back out of the walker's head.
usage: breakdown.py render wire|clay|film [--w 1920 --h 1080 --n 8 --dir frames/clay-v01.noindex]    breakdown.py cut OUT.mp4 [--dir …]
Finished frames come from the film itself (frames/film-*.noindex, 60 fps); only the slowed ones are rendered again. Resumable."""
import argparse,functools,http.server,json,os,subprocess,sys,threading,time
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE;FPS=60
P=argparse.ArgumentParser();A=P.add_argument;A('job');A('what');A('--w',type=int,default=1920);A('--h',type=int,default=1080);A('--n',type=int,default=8);A('--dir',default='frames/clay-v01.noindex');A('--crf',default='15');A('--film',help='folder of the finished 60 fps frames; default: the newest frames/film-*');o=P.parse_args();MASTER=HERE/o.film if o.film else max(HERE.glob('frames/film-*.noindex'),default=HERE/'frames');D=HERE/o.dir;S=o.h/1080
# One row per output frame: list of (pass, source) left to right and the place of the wipe between them. Source: film frame number or 'k…' (reveal seconds)
ease=lambda u:(lambda x:x*x*(3-2*x))(min(1,max(0,u)))
def shot(first,n,stops): # stops: [(pass, from, to)] seconds; neighbours overlap while the line crosses
    out=[]
    for i in range(n):
        t=i/FPS;L=[(p,a,b) for p,a,b in stops if a-1e-6<=t<b-1e-6]
        out.append(([(L[0][0],first+i)],0) if len(L)==1 else ([(L[1][0],first+i),(L[0][0],first+i)],ease((t-L[1][1])/(L[0][2]-L[1][1]))))
    return out
def reveal(pre,after,wire):
    out=[([('film',1314-pre+i)],0) for i in range(pre)];stop=.54 # the line rests past the middle: half mesh, half clay
    for i in range(round(after*FPS)):
        k=i/FPS;s=f'k{k:.4f}';w=stop*ease((k-wire)/.75)
        out.append(([('film',s)],0) if k<.30 else ([('clay',s)],0) if w<=0 else ([('wire',s),('clay',s)],w))
    return out
TL=shot(595,252,[('wire',0,1.60),('clay',1.10,3.05),('film',2.60,99)])+shot(2090,167,[('film',0,1.10),('clay',.62,2.02),('wire',1.58,99)])+[([('black',0)],0)]*25+reveal(107,5.75,3.95)
SH=.8*24/FPS # clay.js counts the shutter in 24ths
name=lambda s:s if isinstance(s,str) else f'{s:05d}'
if o.job=='render':
    from playwright.sync_api import sync_playwright
    todo=sorted({s for L,_ in TL for p,s in L if p==o.what and (p!='film' or isinstance(s,str))}|({s for L,_ in TL for p,s in L if p=='clay' and isinstance(s,str)} if o.what=='film' else set()),key=lambda s:(isinstance(s,str),s))
    out=D/o.what;out.mkdir(parents=True,exist_ok=True);todo=[s for s in todo if not (out/f'{name(s)}.jpg').exists()];print(o.what,len(todo),'frames',flush=True)
    need=o.what=='clay' and not (D/'views.json').exists()
    if not todo and not need:sys.exit()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
        def copyfile(self,f,w):
            while b:=f.read(1<<16):
                v=memoryview(b)
                while v:
                    try: v=v[self.connection.send(v):]
                    except OSError as e:
                        if e.errno!=55: return
                        time.sleep(.02)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start();bad=[];rel='/'+str(D.relative_to(ROOT))
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--enable-gpu','--ignore-gpu-blocklist']+['--use-angle=metal']*(sys.platform=='darwin'));p=b.new_page(viewport={'width':o.w,'height':o.h});p.set_default_timeout(300000);p.on('pageerror',lambda e:bad.append(str(e)[:400]))
        # 'film' also goes through clay.js for its slowed clock, with neither pass switched on
        p.goto(f'http://127.0.0.1:{srv.server_port}/index.html?capture&match&film&w={o.w}&h={o.h}&pass={o.what}');p.wait_for_function('window.studioReady',timeout=300000);t0=time.time()
        if need: # where the camera and the walker's eye are in every frame of the reveal, for the colour of the hanging picture
            (D/'views.json').write_text(json.dumps(p.evaluate('''async names=>{const [C,F]=await Promise.all(['clay.js','film-script.js'].map(f=>import(new URL(f,location.href).href))),v=q=>[q.x,q.y,q.z,q.yaw,q.pitch,q.roll||0,q.fov];
              return Object.fromEntries(names.map(n=>{const k=+n.slice(1);return [n,[v(C.outside(k,studio.groundAt)),v(F.pose(C.slow(k),studio.groundAt))]]}))}''',sorted({s for L,_ in TL for q,s in L if q=='clay' and isinstance(s,str)}))))
        for i,s in enumerate(todo):
            if isinstance(s,str) and o.what!='film':p.evaluate('([k,n,u,h])=>studio.reveal(k,n,u,h)',[float(s[1:]),o.n,f'{rel}/film/{name(s)}.jpg',SH])
            elif isinstance(s,str):p.evaluate('([k,n,h])=>{studio.film(studio.slow(k),n,h*(k<.4?1-2.375*k:.05))}',[float(s[1:]),o.n,SH])
            else:p.evaluate('([t,n,h])=>{studio.bare(t,n,h)}',[s/FPS,o.n,SH])
            q=out/f'.{name(s)}.jpg';p.screenshot(path=str(q),type='jpeg',quality=97);os.replace(q,out/f'{name(s)}.jpg')
            if bad:print('PAGE ERROR',bad[0]);sys.exit(1)
            if i%24==23:print(f'{i+1}/{len(todo)} {(time.time()-t0)/(i+1):.2f} s/frame',flush=True)
    print('done',o.what,round(time.time()-t0),'s',flush=True);os._exit(0)
import numpy as np;from PIL import Image,ImageDraw
from concurrent.futures import ThreadPoolExecutor
W,H=o.w,o.h;SL=np.tan(np.radians(11.5));yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
VIEWS=json.loads((D/'views.json').read_text())
def turn(yaw,pitch,roll): # three.js Euler YXZ
    a,b,c=np.radians([-yaw,pitch,roll]);ca,sa,cb,sb,cc,sc=np.cos(a),np.sin(a),np.cos(b),np.sin(b),np.cos(c),np.sin(c)
    return np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,cb,-sb],[0,sb,cb]])@np.array([[cc,-sc,0],[sc,cc,0],[0,0,1]])
def hung(s): # 1 inside the picture that hangs before the walker's eye (same numbers as clay.js)
    c,e=VIEWS[s];d=.62;h=d*np.tan(np.radians(31.5))+.0036;w=h*16/9;q=(np.array([[-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d]])@turn(*e[3:6]).T+e[:3]-np.array(c[:3]))@turn(*c[3:6]);f=H/2/np.tan(np.radians(c[6]/2))
    m=Image.new('L',(W*2,H*2));ImageDraw.Draw(m).polygon([(2*(W/2-f*x/z),2*(H/2+f*y/z)) for x,y,z in q],fill=255);return np.asarray(m.resize((W,H),Image.BOX),np.float32)/255
def load(p,s):
    if p=='black':return np.zeros((H,W,3),np.float32)
    f=(MASTER if p=='film' and not isinstance(s,str) else D/p)/f'{name(s)}.jpg';im=Image.open(f).convert('RGB');im=im if im.size==(W,H) else im.resize((W,H),Image.LANCZOS);x=np.asarray(im,np.float32)/255
    if p=='clay': # grey is the point: lamps, fire and the blue coat keep their colour, the rest gives most of it up
        m=x.max(-1);l=x@np.array([.2126,.7152,.0722],np.float32);blue=np.clip((x[...,2]-1.45*x[...,0]-.05)/.10,0,1);sat=np.clip((m-l)/np.maximum(m,.05),0,1);hot=np.clip((m-.72)/.22,0,1)*np.clip((sat-.18)/.2,0,1)
        k=np.maximum(.20,np.maximum(hot,blue*.0 if isinstance(s,int) else np.maximum(blue,hung(s))))[...,None];x=l[...,None]*(1-k)+x*k
    return x
def frame(i):
    L,w=TL[i];x=load(*L[0])
    if len(L)==2:
        y=load(*L[1]);span=W+SL*H;d=(xx-(w*(span+12*S)-6*S-SL*yy))      # < 0: the new picture, already uncovered
        m=np.clip(.5-d,0,1)[...,None];x=x*m+y*(1-m);line=np.clip(1.6*S-np.abs(d)+.5,0,1)[...,None]*.92;x=x*(1-line)+line
    return (np.clip(x,0,1)*255+.5).astype(np.uint8).tobytes()
Path(HERE/o.what).exists() and sys.exit(f'{o.what} exists; pick a new version')
ff=subprocess.Popen(['ffmpeg','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','slow','-crf',o.crf,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(HERE/o.what)],stdin=subprocess.PIPE)
with ThreadPoolExecutor(3) as ex:
    for a in range(0,len(TL),12):
        for b in ex.map(frame,range(a,min(a+12,len(TL)))):ff.stdin.write(b)
ff.stdin.close();ff.wait();print('done',o.what,len(TL),'frames',round(len(TL)/FPS,2),'s')
