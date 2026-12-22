#!/usr/bin/env python3
"""Render the take: film.py OUT.mp4 [--w 1920 --h 1080 --n 16 --from 0 --to 38.5 --png --keep DIR --query '&fogk=1']
Frames go to disk first (resumable), then one H.264 file. Same t always gives the same picture."""
import argparse,functools,http.server,os,subprocess,sys,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();A=P.add_argument;A('out');A('--w',type=int,default=960);A('--h',type=int,default=540);A('--n',type=int,default=4);A('--from',dest='a',type=float,default=0);A('--to',dest='b',type=float,default=39.5)
A('--step',type=int,default=1);A('--png',action='store_true');A('--keep');A('--query',default='');A('--crf',default='16');A('--black',type=float,default=37.62);A('--port',type=int,default=0);A('--fps',type=int,default=60);A('--shutter',type=float,default=.8,help='share of the frame the shutter stays open');A('--events',action='store_true',help='only write build/film/blows.json: every contact, for the soundtrack');o=P.parse_args()
HERE=Path(__file__).resolve().parent;ROOT=HERE;FPS=o.fps;D=Path(o.keep or HERE/'frames'/(Path(o.out).stem+'.noindex'));o.events or D.mkdir(parents=True,exist_ok=True);ext='png' if o.png else 'jpg'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def copyfile(self,f,w): # small pieces, patient when the system runs out of socket buffers (ENOBUFS)
        while b:=f.read(1<<16):
            v=memoryview(b)
            while v:
                try: v=v[self.connection.send(v):]
                except OSError as e:
                    if e.errno!=55: return
                    time.sleep(.02)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',o.port),functools.partial(Q,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
todo=[i for i in range(round(o.a*FPS),round(o.b*FPS),o.step)];bad=[]
def boot(pw):
    b=pw.chromium.launch(args=['--enable-gpu','--ignore-gpu-blocklist']+['--use-angle=metal']*(sys.platform=='darwin'));p=b.new_page(viewport={'width':o.w,'height':o.h});p.set_default_timeout(180000)
    p.on('pageerror',lambda e:bad.append(str(e)[:400]));p.goto(f'http://127.0.0.1:{srv.server_port}/index.html?capture&match&film&w={o.w}&h={o.h}{o.query}{'&prof' if o.events else ''}');p.wait_for_function('window.studioReady',timeout=180000);return b,p
with sync_playwright() as pw:
    b,p=boot(pw);t0=time.time();done=0
    if o.events: # [name, t, x,y,z, impulse, solid (<0 ground)]
        (HERE/'build/film/blows.json').write_text(p.evaluate("""()=>{const f=__dbg.flying,N=['crate','can','barrel','tarp'];return JSON.stringify({blows:[...f.blows,...f.load.flatMap((l,i)=>l.hits.map(h=>[N[i],h.t,...h.p,h.j,h.s]))].map(b=>b.map(v=>typeof v==='number'?+v.toFixed(3):v)),near:(()=>{const F=f.F,L=[['sign',F.sign,19,20.36],['nameL',F.nameL??null,20.4,24],['nameR',F.nameR??null,20.4,24],['gas',F.gas,21,25],...F.sheets.map((s,i)=>['sheet'+i,s,15,31]),['tip',F.tip,26,32],['bay',F.bay,26,32],['bay2',F.bay2,26,32],['chair',F.loose.chair,22.6,30],['tyre',F.loose.tyre,19,30]],O=[];
          for(const [n,g,a,b] of L){if(!g)continue;let best=[99],prev=null;for(let t=a;t<b;t+=1/48){const q=g(t).p,e=__dbg.script.pose(t,studio.groundAt),d=Math.hypot(q[0]-e.x,q[1]-e.y,q[2]-e.z);if(d<best[0])best=[d,t,q[0],q[2],prev?Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2])*48:0];prev=q}if(best[0]<7)O.push([n,...best])}return O.map(r=>r.map(v=>typeof v==='number'?+v.toFixed(2):v))})(),truck:Array.from({length:100},(_,i)=>f.truckAt(33.4+i*.05).slice(0,3).map(v=>+v.toFixed(2)))})}"""));print('events written');os._exit(0)
    for i in todo:
        f=D/f'{i:05d}.{ext}'
        if f.exists() and f.stat().st_size>500: continue
        if i/FPS>=o.black-1e-6: p.evaluate("()=>{if(!window.__blk){const d=window.__blk=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#000;z-index:99999';document.body.append(d)}}")
        else: p.evaluate('([t,n,s])=>{studio.film(t,n,s)}',[i/FPS,o.n,o.shutter*24/FPS])
        tmp=D/f'.{i:05d}.{ext}';p.screenshot(path=str(tmp),type='png' if o.png else 'jpeg',**({} if o.png else {'quality':100}));os.replace(tmp,f);done+=1
        if done%60==0: print(f'{i}/{todo[-1]}  {(time.time()-t0)/done:.2f} s/frame',flush=True)
        if bad: print('PAGE ERROR',bad[0]);sys.exit(1)
    b.close()
Path(o.out).parent.mkdir(parents=True,exist_ok=True)
if Path(o.out).exists(): sys.exit(f'{o.out} exists; pick a new version')
ff=subprocess.Popen(['ffmpeg','-v','error','-f','image2pipe','-c:v','png' if o.png else 'mjpeg','-framerate',str(FPS/o.step),'-i','-','-vf',f"{'fade=in:st=0:d=0.375,' if o.a==0 else ''}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",'-c:v','libx264','-preset','medium','-crf',o.crf,'-maxrate','45M','-bufsize','60M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',o.out],stdin=subprocess.PIPE)
for i in todo: ff.stdin.write((D/f'{i:05d}.{ext}').read_bytes())
ff.stdin.close()
if ff.wait(): sys.exit('encode failed; the frames are safe in '+str(D))
print('done',o.out,f'{time.time()-t0:.0f} s',flush=True);os._exit(0)
