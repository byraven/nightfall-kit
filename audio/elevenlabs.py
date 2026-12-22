"""ElevenLabs through curl; the key goes in on stdin (never in argv, never printed)."""
import os,json,subprocess
def key(): return [l.split('=',1)[1].strip().strip('"\'') for l in open(os.path.expanduser('~/.elevenlabs.env')) if l.startswith('ELEVENLABS_API_KEY')][0]
def call(path,body=None,out=None,hdr=None):
    cfg=f'header = "xi-api-key: {key()}"\n';a=['curl','-sS','-m','120','-K','-','-w','%{http_code}','https://api.elevenlabs.io'+path]
    if body is not None:a+=['-H','Content-Type: application/json','-d',json.dumps(body)]
    if hdr:a+=['-D',hdr]
    if out:a+=['-o',out]
    r=subprocess.run(a,input=cfg,capture_output=True,text=True);return r.stdout.replace(key(),'***'),r.stderr.replace(key(),'***')
def balance():
    o,e=call('/v1/user/subscription')
    try:d=json.loads(o[:-3]);return {k:d.get(k) for k in('tier','character_count','character_limit','status')}
    except Exception:return o[-600:],e
if __name__=='__main__':print(balance())
