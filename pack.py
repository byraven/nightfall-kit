from pathlib import Path
import base64,gzip,json,re,os
os.chdir(Path(__file__).parent)
here=Path.cwd()
three=here/'node_modules/three'
if not (three/'build/three.module.js').is_file():raise SystemExit('run npm install first')
def b64(raw):return base64.b64encode(raw).decode()
def code(path):
 s=path.read_text()
 s=s.replace('./three.core.js','three-core')
 return re.sub(r"(['\"])\./([\w-]+)\.js\1",r"'nightfall-\2'",s)
modules={'three-core':code(three/'build/three.core.js'),'three':code(three/'build/three.module.js')}
for addon in ['geometries/RoundedBoxGeometry.js','utils/BufferGeometryUtils.js']:
 modules['three/addons/'+addon]=code(three/'examples/jsm'/addon)
FILM={'clay','film-script','relight','dressing','wreckage','arm','bursts','wagon','rigid','flights'} # loaded only by the film, never by the walk
for f in sorted(f for f in Path('.').glob('*.js') if f.stem not in FILM):modules['nightfall-'+f.stem]=code(f)
draft=os.getenv("NF_DEVELOPMENT")=='1'
for name,fn in [('horizon','horizon'),('afterhours','afterhours')]:
 if not 'nightfall-'+name in modules:
  if not draft:raise SystemExit('Missing '+name+'.js')
  print('Partial preview: '+name+' not yet available')
  modules['nightfall-'+name]='export function '+fn+'(){}'
s=code(Path('index.html'))
s=s[:s.index('<script type="importmap">')]+s[s.index('</head>'):]
s=s.replace('<link href="live.css" rel="stylesheet">','<style>'+Path('live.css').read_text()+'</style>')
for file in ['scene.json','lightmap.json','lightmap.bin','probes.json','probes.bin']:
 raw=Path(file).read_bytes()
 expr=('nfInflate("'+b64(gzip.compress(raw,compresslevel=7,mtime=0))+'")' if file.endswith('.bin')
       else 'fetch("data:application/octet-stream;base64,'+b64(raw)+'")')
 s=s.replace('fetch("'+file+'")',expr)
js="""<script>
async function nfInflate(data){
 if(typeof DecompressionStream!=='function'){
  const el=document.getElementById('loading');
  if(el)el.textContent=new URLSearchParams(location.search).get('lang')==='tr' ? 'Bu Nightfall dosyası için güncel bir tarayıcı gerekiyor.' : 'This copy of Nightfall needs a current browser.';
  throw new Error('Local gzip decoding not available');
 }
 const str=atob(data), bytes=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
}
const imports={}
for(const [name,data] of Object.entries(MODULES)){
 const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0))
 imports[name]=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
}
const map=document.createElement('script')
map.type='importmap'
map.textContent=JSON.stringify({imports})
document.head.append(map)
</script>""".replace("MODULES",json.dumps({k:b64(v.encode()) for k,v in modules.items()}))
s=s.replace('</head>',js+'</head>')
Path('First-Look.html' if draft else 'Nightfall.html').write_text(s+'\n<!-- '+(three/'LICENSE').read_text()+' -->')
