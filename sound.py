"""Soundtrack of any Nightfall film, from the picture's own clock (events.json, written by `nf.py sound`).

Wind, the big event, rain and fire are painted noise. Everything that tears, breaks, lands or is walked on is a take:
a recording from audio/sfx/ if there is one, otherwise a noise version made here. Nothing rings: no sine tones anywhere,
because synthetic metal hits sound like church bells."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfilt

SR = 48000
SFX = Path(__file__).resolve().parent / 'audio/sfx'
WEATHER_HISS = {'sand': .075, 'snow': .040, 'ash': .018, 'dust': .022, 'rain': .105}


def band(x, f, kind='band', order=2):
    return sosfilt(butter(order, np.atleast_1d(f) / (SR / 2) if kind == 'band' else f / (SR / 2), kind, output='sos'), x)


# ---------- takes ----------
def grit(r, seconds, rate, length=(.001, .006)):
    """Many tiny noise bursts, `rate` per second: tearing, crunching, splintering."""
    x = np.zeros(int(seconds * SR))
    for t in np.cumsum(r.exponential(1 / rate, int(seconds * rate * 1.5) + 4)):
        n, i = int(SR * r.uniform(*length)), int(t * SR)
        if i + n < len(x): x[i:i + n] += r.standard_normal(n) * np.hanning(n) * r.random() ** 1.5
    return x


def thud(r, seconds, lo, hi, attack=.003):
    t = np.arange(int(seconds * SR)) / SR
    return band(r.standard_normal(len(t)), [lo, hi]) * np.minimum(1, t / attack) * np.exp(-t * 5 / seconds)


def mix(*parts):
    x = np.zeros(max(int(at * SR) + len(p) for at, _, p in parts))
    for at, gain, p in parts: x[int(at * SR):int(at * SR) + len(p)] += gain * p / (np.abs(p).max() + 1e-9)
    return x


PAINTED = {
    'flap': lambda r: mix((0, 1, thud(r, .22, 90, 700)), (.035 + .03 * r.random(), .6, thud(r, .18, 200, 1900))),
    'tear': lambda r: mix((0, .8, thud(r, .5, 60, 320)), (0, 1, band(grit(r, 1.1, 260), [350, 5200]) * np.linspace(1, .05, int(1.1 * SR)) ** 1.4)),
    'strain': lambda r: band(grit(r, 1., 45, (.003, .012)), [180, 1300]) * np.linspace(.2, 1, SR),
    'timber': lambda r: mix((0, 1, thud(r, .10, 500, 6500, .0005)), (.03, .8, thud(r, .08, 700, 5000, .0005)), (0, .9, thud(r, .45, 80, 420)), (.05, .5, band(grit(r, .5, 90), [600, 6000]) * np.linspace(1, 0, SR // 2))),
    'steel': lambda r: mix((0, 1, thud(r, .9, 45, 260)), (0, .6, thud(r, .35, 250, 1500)), (.12, .35, band(grit(r, .7, 60, (.004, .015)), [200, 1800]) * np.linspace(1, 0, int(.7 * SR)))),
    'drum': lambda r: mix((0, 1, thud(r, .42, 60, 380)), (0, .4, thud(r, .12, 380, 1700))),
    'plank': lambda r: mix((0, 1, thud(r, .16, 110, 800)), (0, .5, thud(r, .04, 900, 5000, .0005))),
    'step': lambda r: mix((0, 1, band(grit(r, .26, 520, (.002, .008)), [180, 2600]) * np.hanning(int(.26 * SR))), (0, .5, thud(r, .14, 60, 260, .012))),
}
LONGEST = {'strain': 1.0, 'drum': .8, 'step': .45, 'flap': .5, 'plank': .4}


class Takes:
    def __init__(self):
        self.r = np.random.default_rng(7)
        self.files = {k: sorted(f for f in SFX.glob(k + '*') if f.suffix.lower() in ('.wav', '.mp3', '.flac', '.ogg', '.m4a', '.aif', '.aiff')) for k in PAINTED}
        self.read = {}
        print('recordings:', ', '.join(k for k, v in self.files.items() if v) or 'none', '| painted:', ', '.join(k for k, v in self.files.items() if not v) or 'none')

    def __call__(self, kind, rate=1., top=None):
        """One take. rate below 1 is slower and lower, so heavier. top: low-pass, Hz."""
        if self.files[kind]:
            f = self.files[kind][self.r.integers(len(self.files[kind]))]
            if f not in self.read:
                raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
                self.read[f] = np.frombuffer(raw, np.float32).astype(float)
            x = self.read[f][:int(LONGEST.get(kind, 4) * SR)]
        else: x = PAINTED[kind](self.r)
        if rate != 1: x = np.interp(np.arange(int(len(x) / rate)) * rate, np.arange(len(x)), x)
        if top: x = band(x, top, 'low')
        x = x / (np.abs(x).max() + 1e-9)
        n = min(len(x) // 2, int(.09 * SR))
        x[:96] *= np.linspace(0, 1, 96); x[-n:] *= np.linspace(1, 0, n) ** 1.5
        return x


# ---------- the mix ----------
def build(events):
    seconds, N = events['seconds'], int(SR * events['seconds'])
    T, rows, keys = np.arange(N) / SR, np.array(events['rows'], float), events['keys']
    clock, out, r, take = np.arange(len(rows)) / events['rate'], np.zeros((2, N)), np.random.default_rng(7), Takes()
    key = lambda k, t=T: np.interp(t, clock, rows[:, keys.index(k)])

    def slow(rate, seed):  # a wandering level
        q = np.random.default_rng(seed); n = int(seconds * rate) + 6; y = gaussian_filter1d(q.standard_normal(n), 1.)
        return np.interp(T, np.arange(n) / rate - 1, y / (y.std() + 1e-9))

    def bed(lo, hi, level, seed, same=.35):  # a stereo band of noise under a moving level
        q = np.random.default_rng(seed); m = q.standard_normal(N)
        return np.stack([band(m * same ** .5 + q.standard_normal(N) * (1 - same) ** .5, [lo, hi]) * level for _ in 'lr'])

    gust, open_, big, weather = key('gust'), 1 - .72 * np.clip(key('room'), 0, 1), np.clip(key('event'), 0, 1), events['weather']
    moan, tear = np.exp(.30 * slow(1.3, 3)), np.exp(.42 * slow(5, 4))
    out += bed(38, 150, .55 * gust ** 1.5 * open_, 11, .6) + bed(150, 520, .34 * gust ** 1.8 * moan * open_, 12) + bed(520, 1700, .13 * gust ** 2.2 * tear * open_ ** 2, 13)
    out += bed(1700, 6500, WEATHER_HISS.get(weather, .03) * gust ** 1.6 * np.exp(.25 * slow(9, 5)) * open_ ** 2, 14, .1)
    out += bed(24, 95, 1.7 * big ** 3, 15, .8) + bed(90, 380, .55 * big ** 4 * moan, 16, .6)

    def hear(p, t):  # where something is for the walker's ears: left/right, distance
        dx, dz = p[0] - key('x', t), p[2] - key('z', t); d = np.hypot(dx, dz) + .4; y = np.radians(key('yaw', t))
        return (dx * np.cos(y) + dz * np.sin(y)) / d, d

    def put(x, t, gain, pan=0.):
        i = int(t * SR); cut = max(0, -i); i = max(0, i); a = (np.clip(pan * .85, -1, 1) + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)])[:, cut:cut + max(0, N - i)] * 1.2
        out[:, i:i + x.shape[1]] += gain * x

    last = {}
    for e in sorted(events['events'], key=lambda e: e['t']):
        t, s = e['t'], e['sound']
        if t > seconds: continue
        pan, d = hear(e['p'], t); near = min(1., 3.2 / d); air = float(np.clip(17000 / (1 + d / 7), 900, 17000))
        if e['kind'] == 'break':
            if s == 'sheet':  # it flaps before it tears
                for q in np.arange(t - .95, t - .05, .17): put(take('flap', r.uniform(.75, 1.1), air), q + r.uniform(-.04, .04), .30 * near * (.4 + .6 * (q - t + .95)), pan)
                put(take('tear', r.uniform(.85, 1.1), air), t - .12, .62 * near, pan)
            elif s == 'timber':
                put(take('strain', r.uniform(.8, 1), air), t - .75, .22 * near, pan)
                put(take('timber', r.uniform(.85, 1.1), air), t - .03, .80 * near, pan)
            else: put(take('steel' if s == 'steel' else 'drum', .8, air), t - .03, .75 * near, pan)
        elif e['j'] > .45 and t - last.get(s, -9) > .07:
            last[s] = t; v = min(1., .22 + .16 * e['j']) * near
            if s == 'sheet': put(take('flap', r.uniform(.55, .8), air * .6), t, .62 * v, pan)
            elif s in ('drum', 'steel'): put(take('drum', r.uniform(.7, 1), 5000), t, .7 * v, pan)
            else: put(take('plank', r.uniform(.6, .95), air), t, .85 * v, pan)
    for i, s in enumerate(events['steps']):
        put(take('step', r.uniform(.86, 1.), None if weather == 'snow' else 7000), s['t'] - .05, .20 * min(1.4, .5 + .6 * s['v']), (-1) ** i * .16)
    for f in events['fires']:
        pan, d = np.median(hear(f, T)[0]), hear(f, T)[1]
        put(band(r.standard_normal(N), [90, 620]) * .16 * np.minimum(1., (2.4 / d) ** 1.4) * np.exp(.4 * slow(7, 8)), 0, 1., pan)
        for t in np.cumsum(r.exponential(.085, int(seconds / .085) * 2)):
            if t < seconds - .1:
                n = int(SR * r.uniform(.002, .012))
                put(r.standard_normal(n) * np.exp(-np.arange(n) / (n * .22)), t, .17 * r.random() ** 2.5 * min(1., 3.2 / max(1.5, np.interp(t, T, d))), pan)
    out *= np.minimum(1, T / .25) * np.minimum(1, (seconds - T) / .35)
    return (out * .9 / np.abs(out).max()).T.astype(np.float32)


def loudness(f):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1].split()
    return float(s[s.index('I:') + 1]), float(s[s.index('Peak:') + 1])


def make(film, video=None):
    wav = film / 'build/sound.wav'
    wavfile.write(wav, SR, build(json.loads((film / 'build/events.json').read_text())))
    print(wav)
    if not video: return print('There is no render of the whole film to put it on yet: python3 nf.py film ' + film.name)
    out = film / 'final' / video.name
    out.parent.mkdir(exist_ok=True)
    # one fixed gain and a true-peak limiter: the storm keeps its quiet and loud moments
    chain = f'volume={-14.5 - loudness(wav)[0]:.2f}dB,aresample=192000,alimiter=limit=0.76:attack=2:release=80:level=false,aresample=48000'
    if subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(video), '-i', str(wav), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', chain, '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', str(out)]).returncode:
        sys.exit('Could not join picture and sound.')
    print(out, '  %.1f LUFS, peak %.1f dB' % loudness(out))
