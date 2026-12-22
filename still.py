#!/usr/bin/env python3
"""Look before you render: single frames of the film, and one sheet of them all.
usage: still.py 11.5 20.1 36.6 [--pass clay|wire] [--w 1280 --h 720 --n 4] [--dir frames/still]      r1.2 = 1.2 s into the pull-back (clay, wire)"""
import argparse,functools,http.server,os,sys,threading,time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();A=P.add_argument;A('at',nargs='+');A('--pass',dest='pas',default='');A('--w',type=int,default=1280);A('--h',type=int,default=720);A('--n',type=int,default=4);A('--dir',default='frames/still');o=P.parse_args()
HERE=Path(__file__).resolve().parent;ROOT=HERE;D=HERE/o.dir;D.mkdir(parents=True,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def copyfile(self,f,w): # patient when the system runs out of socket buffers
        while b:=f.read(1<<16):
            v=memoryview(b)
            while v:
                try: v=v[self.connection.send(v):]
                except OSError as e:
                    if e.errno!=55: return
                    time.sleep(.02)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start();bad=[];made=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-gpu','--ignore-gpu-blocklist']+['--use-angle=metal']*(sys.platform=='darwin'));p=b.new_page(viewport={'width':o.w,'height':o.h});p.set_default_timeout(300000);p.on('pageerror',lambda e:bad.append(str(e)[:600]))
    p.goto(f'http://127.0.0.1:{srv.server_port}/index.html?capture&match&film&w={o.w}&h={o.h}'+(f'&pass={o.pas}' if o.pas else ''));p.wait_for_function('window.studioReady',timeout=300000)
    for s in o.at:
        if s[0]=='r': p.evaluate('([k,n])=>studio.reveal(k,n)',[float(s[1:]),o.n])
        else: p.evaluate('([t,n,c])=>{c?studio.bare(t,n,.32):studio.film(t,n,.32)}',[float(s),o.n,bool(o.pas)])
        f=D/f'{o.pas or "film"}_{s}.jpg';p.screenshot(path=str(f),type='jpeg',quality=95);made.append(f)
        if bad: print('PAGE ERROR',bad[0]);sys.stdout.flush();os._exit(1)
c=min(3,len(made));w=640;h=w*o.h//o.w;S=Image.new('RGB',(c*w,-(-len(made)//c)*h))
for i,f in enumerate(made): S.paste(Image.open(f).resize((w,h)),(i%c*w,i//c*h))
S.save(D/'sheet.jpg',quality=92);print('look at',(D/'sheet.jpg').relative_to(ROOT));sys.stdout.flush();os._exit(0)
