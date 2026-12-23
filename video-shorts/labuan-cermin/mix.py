"""Sound for Kok Bisa? #18 — Danau Labuan Cermin. Adapted from the Lemo-Opuscar mixes (MIT).

Layers, placed from the page's events (events.json):
  narration  the owner's ElevenLabs MP3 (narasi_bagas.mp3) at 0 s, when present with voice.json; ~10 dB over the bed; music ducks.
  ambience   lapping water, forest birds and insects at the lake; muffled water and bubbles in the cutaway; a quiet kitchen for the glass.
  foley      a splash for the swimmer, a whoosh into the water, depth ticks, a chime at the salt layer, pouring water, a shimmer for the hazy line, pops for labels.
  score      96 bpm tuned percussion (marimba, kalimba, vibraphone, glockenspiel, contrabass pizzicato, harp): bright and curious, D major.
Writes out/mix.wav (48 kHz stereo).  Run:  "$LIB/.venv/bin/python" mix.py
"""
import json, os, sys, subprocess
import numpy as np, soundfile as sf
LIB = os.environ['LIB']
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, ding

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
EV = D['ev']; FILM = float(D['dur'])
TLE = next(e for e in EV if e['type'] == 'tl'); LS = TLE['ls']; LE = TLE['le']
N = int(FILM * SR); tt = np.arange(N) / SR
rng = np.random.default_rng(18)
BEAT = 60 / 96; BAR = BEAT * 4
rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def seg(t, a, b): return np.clip((t - a) / max(b - a, 1e-6), 0, 1)
def envw(a, b, fi=.3, fo=.3): return np.minimum(seg(tt, a, a + fi), 1 - seg(tt, b - fo, b))
first = lambda ty: next(e['t'] for e in EV if e['type'] == ty)

# ---------------- ambience ----------------
amb = np.zeros((N, 2))
cut = np.clip(envw(LS[4] + .5, LS[9], .3, .3) + envw(LS[12], LS[13], .3, .3), 0, 1)     # inside the slice
home = envw(LS[9], LS[11], .2, .3)                                                     # the kitchen
lake = np.clip(1 - cut - home, 0, 1)
noise = rng.standard_normal(N)
lap = bp(noise, 300, 1400, 2) * (.4 + .6 * np.sin(2 * np.pi * tt / 2.7) ** 6)
insects = bp(noise, 5500, 7500, 2) * (.6 + .4 * np.sin(2 * np.pi * tt * 7)) * .25
amb += ((lap * .05 + insects * .02) * lake)[:, None]
amb += (lp(rng.standard_normal(N), 350) * .08 * cut)[:, None]
amb += (lp(rng.standard_normal(N), 900) * .006 * home)[:, None]
def chirp(d, f0, f1):
    t = np.arange(int(d * SR)) / SR; f = np.linspace(f0, f1, len(t)); ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph) * np.sin(np.pi * t / d) ** 2
for t0 in np.arange(.3, FILM, 1.7):
    if lake[min(N - 1, int(t0 * SR))] > .5:
        for k in range(rng.integers(2, 4)): add(amb, chirp(.06 + rng.random() * .05, 2800 + rng.random() * 900, 4200 + rng.random() * 1200), t0 + k * .12 + rng.random() * .3, .03, rng.uniform(-.7, .7))
for t0 in np.arange(LS[4] + .5, FILM, .21):
    if cut[min(N - 1, int(t0 * SR))] > .5 and rng.random() < .55:
        d = .05 + rng.random() * .05; n = int(d * SR); f = np.linspace(500 + rng.random() * 600, 1400 + rng.random() * 800, n)
        add(amb, np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-np.linspace(0, 5, n)) * .02, t0, 1.0, rng.uniform(-.5, .5))

# ---------------- foley ----------------
fx = np.zeros((N, 2))
for e in EV:
    ty, t = e['type'], e['t']
    if ty == 'splash':
        for k in range(3):
            n = int(.35 * SR); add(fx, hp(lp(rng.standard_normal(n), 4000), 400) * np.exp(-np.linspace(0, 6, n)) * .07, t + k * .45, 1.0, rng.uniform(-.3, .3))
    if ty == 'dive': add(fx, lp(whoosh(1.2, 1.0), 2000) * (.06 if e.get('soft') else .12), t, 1.0, 0)
    if ty == 'under': add(fx, lp(rng.standard_normal(int(.8 * SR)), 500) * np.exp(-np.linspace(0, 4, int(.8 * SR))) * .1, t, 1.0, 0)
    if ty == 'surface': add(fx, hp(lp(rng.standard_normal(int(.5 * SR)), 3000), 300) * np.exp(-np.linspace(0, 6, int(.5 * SR))) * .05, t, 1.0, 0)
    if ty == 'tick': add(fx, hp(click(pitch=1.2, v=1.0), 2500) * .03, t, 1.0, -.2)
    if ty == 'ding': add(fx, ding(v=1.0) * .07, t, 1.0, .1)
    if ty == 'pour':
        n = int(e['d'] * SR); x = bp(rng.standard_normal(n), 700, 3500, 2) * (.7 + .3 * np.sin(np.linspace(0, 60, n))) * np.minimum(1, np.minimum(np.linspace(0, 8, n), np.linspace(8, 0, n)))
        add(fx, x * .05, t, 1.0, 0)
    if ty == 'shimmer':
        for k, p in enumerate([1.0, 1.26, 1.5, 2.0]): add(fx, ding(v=1.0) * .03, t + k * .09, 1.0, (k - 1.5) * .3)
    if ty == 'pop': add(fx, hp(click(pitch=1.6, v=1.0), 1500) * .025, t, 1.0, 0)

# ---------------- score ----------------
ev = []
def pulse(t0, t1, inst, notes, v, pan, step=.5, g=.6):
    t, i = t0, 0
    while t < t1 - 1e-6: ev.append((t, inst, notes[i % len(notes)], .5, v, pan, g)); t += step * BEAT; i += 1
D_MAJ = [62, 66, 69, 74, 73, 69, 66, 69]
pulse(0, LS[4], 'marimba', D_MAJ, .3, -.2)
pulse(LS[1], LS[4], 'kalimba', [78, 81, 85, 81], .2, .3, step=1)
# the slice: sparse vibraphone and harp, a low pizzicato under the salt layer
for i, b in enumerate(np.arange(LS[4], LS[9], BAR / 2)): ev.append((b, 'vibraphone', [62, 66, 69, 71][i % 4], 1.8, .24, 0, .5))
for b in np.arange(LS[4], LS[9], BAR): ev.append((b, 'contrabass_pizz', 50, 1.0, .4, 0, .8)); ev.append((b + BAR / 2, 'contrabass_pizz', 45, 1.0, .35, 0, .7))
pulse(LS[6], LS[9], 'kalimba', [74, 78, 81, 78], .2, .3, step=1)
# the glass: playful glockenspiel and harp
for i, b in enumerate(np.arange(LS[9], LS[11], BEAT)): ev.append((b, 'harp', [74, 78, 81, 86][i % 4], 1.2, .24, (i % 3 - 1) * .3, .5))
pulse(LS[9] + BAR, LS[11], 'glockenspiel', [86, 90, 93, 90], .14, .35, step=2)
# the landing, the answer, the end: full pulse and a closing chord
pulse(LS[11], FILM - 1.6, 'marimba', D_MAJ, .32, -.2)
pulse(LS[11], FILM - 1.6, 'kalimba', [78, 81, 85, 81], .2, .3, step=1)
pulse(LS[12], FILM - 1.6, 'glockenspiel', [86, 85, 81, 78, 81, 85], .18, .35, step=1)
for b in np.arange(LS[11], FILM - 1.6, BAR): ev.append((b, 'contrabass_pizz', 50, 1.0, .42, 0, .8))
for p in [50, 57, 62, 66, 69, 74]: ev.append((FILM - 2.4, 'harp', p, 2.5, .32, (p - 62) / 20, .6))
S.seed(18)
music = S.render([e for e in ev if e[0] < FILM], dur=FILM + 4, master=False)[:N]
music = S.room(music, size=.38, mix=.2)
music *= (np.clip((FILM - tt) / 1.5, 0, 1) ** 1.3)[:, None]

# ---------------- narration ----------------
vo = np.zeros(N); voenv = np.zeros(N)
mp3, vj = os.path.join(HERE, 'narasi_bagas.mp3'), os.path.join(HERE, 'voice.json')
if os.path.exists(mp3) and os.path.exists(vj):
    wav = os.path.join(HERE, 'out', 'voice.wav'); os.makedirs(os.path.dirname(wav), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
    x, _ = sf.read(wav, dtype='float32'); n = min(len(x), N); vo[:n] = x[:n]
    for a, b in json.load(open(vj))['spans']: voenv[int(a * SR):min(N, int(b * SR))] = 1
vo = compress(hp(vo, 90), thr=.12, ratio=3.0)
ker = np.ones(int(.25 * SR)); ker /= ker.size
duck = np.clip(np.convolve(voenv, ker, 'same') * 1.6, 0, 1)
mid = np.stack([bp(music[:, c], 300, 4000, 2) for c in range(2)], 1)
music = music - mid * (.5 * duck)[:, None]
music *= (1 - .55 * duck)[:, None]
bed = music * .85 + amb + fx
if voenv.any():
    on = voenv > 0; vo *= (rms(bed[on].mean(1)) * 10 ** (10 / 20)) / rms(vo[on])
mix = bed + np.stack([vo, vo], 1)
mix = np.stack([compress(mix[:, 0], thr=.3, ratio=2.5), compress(mix[:, 1], thr=.3, ratio=2.5)], 1)
ceil = min(.9, rms(mix) * 10 ** (11 / 20))
mix = np.stack([limit(mix[:, 0], ceil=ceil), limit(mix[:, 1], ceil=ceil)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
used = ['marimba', 'kalimba', 'vibraphone', 'glockenspiel', 'contrabass_pizz', 'harp']
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'voice', bool(voenv.any()))
