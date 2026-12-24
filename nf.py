#!/usr/bin/env python3
"""Nightfall engine, command line. A film is a folder in films/ with three files: place.mjs, script.mjs, set.js.

  nf.py new   my-film                      start a film: copies films/starter to films/my-film
  nf.py bake  my-film [--quick]            compute the bounced light; again whenever place.mjs changes
  nf.py live  my-film                      play it in your browser (space, arrow keys)
  nf.py still my-film 0.5 2.4 4.1          single frames and one contact sheet
  nf.py film  my-film [--final]            draft 960x540 at 24 fps, or final 1920x1080 at 60 fps
  nf.py sound my-film                      build the soundtrack from the film's own events, put it on the newest render

  look tests:  --weather snow|sand|rain|ash|dust    --pass clay|wire
The same second always gives the same picture. A render that stops continues when you run the same command again."""
import argparse, functools, hashlib, http.server, json, os, platform, shutil, subprocess, sys, threading, time, webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILMS = ROOT / 'films'


def stop(message):
    print(message, file=sys.stderr)
    sys.stdout.flush()
    os._exit(1)


def options():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a = p.add_argument
    a('command', choices=['new', 'bake', 'live', 'still', 'film', 'sound'])
    a('name', help='folder in films/')
    a('times', nargs='*', type=float, help='seconds, for still')
    a('--quick', action='store_true', help='bake: noisy light in a few seconds')
    a('--final', action='store_true', help='film: 1920x1080, 60 fps, 8 exposures per frame')
    a('--w', type=int); a('--h', type=int); a('--fps', type=int)
    a('--n', type=int, help='exposures per frame (motion blur)')
    a('--shutter', type=float, default=.5, help='share of the frame the shutter stays open')
    a('--from', dest='start', type=float, default=0); a('--to', dest='end', type=float)
    a('--weather', default='', choices=['', 'snow', 'sand', 'rain', 'ash', 'dust'])
    a('--pass', dest='look', default='', choices=['', 'clay', 'wire'])
    a('--out', help='film: file to write instead of the next renders/vNN.mp4')
    a('--keep-frames', action='store_true')
    return p.parse_args()


# ---------- light ----------
def compiler_output():
    """engine/bake, compiled when it is missing or older than its source."""
    source = ROOT / 'engine/bake.cpp'
    program = ROOT / ('engine/bake.exe' if os.name == 'nt' else 'engine/bake')
    if program.exists() and program.stat().st_mtime > source.stat().st_mtime:
        return program
    compiler = next((c for c in (os.environ.get('CXX'), 'clang++', 'g++', 'c++') if c and shutil.which(c)), None)
    if not compiler:
        stop('The light baker needs a C++ compiler (clang++ or g++).')
    native = '-mcpu=native' if platform.machine().lower() in ('arm64', 'aarch64') else '-march=native'
    for extra in ([native], []):
        if subprocess.run([compiler, '-std=c++20', '-O3', '-ffast-math', '-pthread', *extra, str(source), '-o', str(program)]).returncode == 0:
            return program
    stop('The light baker did not compile.')


def bake(film, quick):
    program = compiler_output()
    made = subprocess.run(['node', str(ROOT / 'engine/export.mjs'), str(film)], capture_output=True, text=True)
    if made.returncode:
        stop(made.stderr)
    for share in made.stdout.split():  # daylight once, then every lamp group on its own, so the film can put any of them out
        print(share, flush=True)
        rays, probe_rays = ('48', '32') if quick else ('256', '128')
        if subprocess.run([str(program), 'scene.txt', '--spp', rays, '--bounces', '4', '--probe-spp', probe_rays], cwd=film / 'build' / share).returncode:
            stop('Baking failed.')


# ---------- the page ----------
class Files(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript'}

    def log_message(self, *a): pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def copyfile(self, source, target):  # patient when macOS runs out of socket buffers
        while block := source.read(1 << 16):
            view = memoryview(block)
            while view:
                try:
                    view = view[self.connection.send(view):]
                except OSError as e:
                    if e.errno != 55: return
                    time.sleep(.02)


def serve(port=0):
    """Only this computer can reach it, and only while the command runs."""
    server = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Files, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_port


def address(film, port, o, w=None, h=None):
    q = f'film={film.name}' + (f'&weather={o.weather}' if o.weather else '') + (f'&pass={o.look}' if o.look else '')
    return f'http://127.0.0.1:{port}/index.html?{q}' + (f'&capture&w={w}&h={h}' if w else '')


class Page:
    def __init__(self, play, film, o, w, h):
        for f in ('place.mjs', 'script.mjs', 'set.js'):  # the browser does not say where a typing mistake is, node does
            checked = subprocess.run(['node', '--check', str(film / f)], capture_output=True, text=True)
            if checked.returncode: stop(checked.stderr)
        flags = ['--enable-gpu', '--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else [])
        self.errors, started = [], time.time()
        self.page = play.chromium.launch(args=flags).new_page(viewport={'width': w, 'height': h})
        self.page.set_default_timeout(300000)
        self.page.on('pageerror', lambda e: self.errors.append((e.stack or str(e))[:1200]))
        self.page.on('console', lambda m: m.type == 'error' and '404' not in m.text and self.errors.append(m.text[:2500]))
        self.page.goto(address(film, serve(), o, w, h))
        while not self.page.evaluate('!!window.studioReady'):
            self.check()
            if time.time() - started > 300: stop('The film did not load in five minutes.')
            time.sleep(.2)
        gpu = self.page.evaluate("(g=>{const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})(studio.renderer.getContext())")
        print(f'loaded in {time.time() - started:.0f} s on {gpu}', flush=True)
        if 'SwiftShader' in gpu or 'llvmpipe' in gpu: print('Warning: no graphics card in use, this will be very slow.')

    def check(self):
        if self.errors: stop('The film stopped with an error:\n' + self.errors[0])

    def shot(self, t, path, exposures, shutter, fps, quality):
        self.page.evaluate('([t,n,s])=>{studio.film(t,n,s)}', [t, exposures, shutter * 24 / fps])
        self.page.screenshot(path=str(path), type='jpeg', quality=quality)
        self.check()


# ---------- pictures ----------
def still(page, film, o, w, h):
    from PIL import Image
    folder = film / 'frames/still'
    folder.mkdir(parents=True, exist_ok=True)
    made = []
    for t in o.times or [0]:
        made.append(folder / f'{"-".join(x for x in (o.look, o.weather) if x) or "film"}_{t:g}.jpg')
        page.shot(t, made[-1], o.n or 4, o.shutter, 24, 95)
    across = min(3 if len(made) > 4 else 2, len(made)); sw = 1920 // across; sh = sw * h // w
    sheet = Image.new('RGB', (across * sw, -(-len(made) // across) * sh))
    for i, f in enumerate(made):
        sheet.paste(Image.open(f).resize((sw, sh)), (i % across * sw, i // across * sh))
    sheet.save(folder / 'sheet.jpg', quality=92)
    print(folder / 'sheet.jpg')


def fingerprint(film, *settings):
    """Frames are only reused for exactly the same film, light and settings."""
    d = hashlib.sha1(repr(settings).encode())
    for f in sorted([*film.glob('*.*js'), *(ROOT / 'engine').glob('*.*js'), ROOT / 'index.html']): d.update(f.read_bytes())
    for f in sorted(film.glob('build/*/*.bin')): d.update(f'{f.name}{f.stat().st_mtime_ns}'.encode())
    return d.hexdigest()[:8]


def next_version(film, look):
    n, tag = 1, '-' + look if look else ''
    while (film / f'renders/v{n:02d}{tag}.mp4').exists(): n += 1
    return film / f'renders/v{n:02d}{tag}.mp4'


def movie(page, film, o, w, h, fps, exposures):
    out = Path(o.out) if o.out else next_version(film, o.look)
    if out.exists(): stop(f'{out} exists. Give a new file name.')
    end = o.end or page.page.evaluate('studio.seconds')
    todo = range(round(o.start * fps), round(end * fps))
    folder = film / 'frames' / f'{out.stem}-{fingerprint(film, w, h, fps, exposures, o.shutter, o.weather, o.look)}'
    folder.mkdir(parents=True, exist_ok=True)
    begun, done = time.time(), 0
    for i in todo:
        frame, unfinished = folder / f'{i:05d}.jpg', folder / f'.{i:05d}.jpg'
        if frame.exists(): continue
        page.shot(i / fps, unfinished, exposures, o.shutter, fps, 100)
        os.replace(unfinished, frame)
        done += 1
        if done % 60 == 0:
            each = (time.time() - begun) / done
            print(f'{i + 1}/{todo[-1] + 1}   {each:.2f} s per frame, {each * (todo[-1] - i) / 60:.0f} min left', flush=True)
    out.parent.mkdir(parents=True, exist_ok=True)
    bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-',
                           '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-maxrate', '45M', '-bufsize', '60M', *bt709, '-movflags', '+faststart', str(out)], stdin=subprocess.PIPE)
    for i in todo: ff.stdin.write((folder / f'{i:05d}.jpg').read_bytes())
    ff.stdin.close()
    if ff.wait(): stop(f'Encoding failed. The frames are safe in {folder}')
    if not o.keep_frames: shutil.rmtree(folder)
    print(f'{out}   {len(todo)} frames, {time.time() - begun:.0f} s')


def soundtrack(page, film):
    import sound
    (film / 'build/events.json').write_text(json.dumps(page.page.evaluate('studio.events()')))
    length = lambda f: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout or 0)
    whole = [f for f in film.glob('renders/v*.mp4') if f.stem[1:].isdigit() and abs(length(f) - page.page.evaluate('studio.seconds')) < .1]  # not the parts made with --from and --to
    video = max(whole, default=None, key=lambda f: f.stat().st_mtime)
    sound.make(film, video)


def main():
    o = options()
    film = FILMS / o.name
    if Path(o.name).name != o.name or not o.name.replace('-', '').replace('_', '').isalnum(): stop('Use letters, digits and - for a film name.')
    if o.command == 'new':
        if film.exists(): stop(f'films/{o.name} is already there.')
        shutil.copytree(FILMS / 'starter', film, ignore=shutil.ignore_patterns('build', 'frames', 'renders', 'final'))
        print(f'films/{o.name}/  place.mjs  script.mjs  set.js\nnext: python3 nf.py bake {o.name} --quick')
        return
    if not (film / 'place.mjs').exists():
        stop(f'There is no films/{o.name}. Films here: ' + ', '.join(sorted(p.parent.name for p in FILMS.glob('*/place.mjs'))))
    if o.command == 'bake': return bake(film, o.quick)
    if not (ROOT / 'node_modules/three').exists(): stop('three.js is missing. Run: npm install')
    light = film / 'build/day/lightmap.json'
    if not light.exists(): stop(f'This film has no baked light yet. Run: python3 nf.py bake {o.name} --quick')
    if light.stat().st_mtime < (film / 'place.mjs').stat().st_mtime: print(f'Note: place.mjs is newer than its light. If walls, lamps or sun moved, run: python3 nf.py bake {o.name}')
    if o.command == 'live':
        url = address(film, serve(), o)
        print(url + '\nspace: stop and go   arrows: one frame   shift + arrows: one second   Ctrl+C here: quit')
        webbrowser.open(url)
        try: threading.Event().wait()
        except KeyboardInterrupt: return
    if o.command != 'still' and not shutil.which('ffmpeg'): stop('ffmpeg is missing.')
    w = o.w or (1920 if o.final else 960 if o.command == 'film' else 1280); w -= w % 2
    h = o.h or w * 9 // 16; h -= h % 2
    from playwright.sync_api import sync_playwright
    with sync_playwright() as play:
        page = Page(play, film, o, w, h)
        if o.command == 'still': still(page, film, o, w, h)
        if o.command == 'film': movie(page, film, o, w, h, o.fps or (60 if o.final else 24), o.n or (8 if o.final else 4))
        if o.command == 'sound': soundtrack(page, film)
        sys.stdout.flush()
        os._exit(0)  # closing a page this heavy can take longer than the work itself


if __name__ == '__main__':
    main()
