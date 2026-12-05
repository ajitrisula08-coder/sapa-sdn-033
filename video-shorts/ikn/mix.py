"""Sound for Kok Bisa? #14 — IKN (Tilt-Shift Miniature). Adapted from the Lemo-Opuscar mixes (MIT).

Layers, placed from the page's events (events.json):
  narration  the owner's ElevenLabs MP3 (narasi_bagas.mp3) at 0 s, when present with voice.json; compressed, ~10 dB over the bed; music ducks ~8 dB.
  ambience   forest (birds, wind) on the hills; a sped-up city hiss and waves at the coast; wind on the rises;
             at the drop to real time: wind, a crowd's hush, the flag halyard.
  foley      relay clicks on the 8 Hz time-lapse steps while the city grows; a chime for each building phase; the outline drawn.
  score      100 bpm minimalist tuned percussion (marimba pulse, glockenspiel, vibraphone, kalimba, woodblock), voices added one at a time,
             a tape-stop into silence before the ceremony, one bell when the flag starts up, the theme on a glockenspiel at the end.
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
rng = np.random.default_rng(14)
BEAT = 0.6; BAR = 2.4
rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def seg(t, a, b): return np.clip((t - a) / max(b - a, 1e-6), 0, 1)
def envw(a, b, fi=.3, fo=.3): return np.minimum(seg(tt, a, a + fi), 1 - seg(tt, b - fo, b))
first = lambda ty: next(e['t'] for e in EV if e['type'] == ty)
T_DROP, T_REAL, T_REL = first('drop'), first('real'), first('release')

# ---------------- ambience ----------------
amb = np.zeros((N, 2))
wind = lp(np.cumsum(rng.standard_normal(N)) * .01, 400); wind = hp(wind, 30); wind /= np.abs(wind).max()
def chirp(d, f0, f1):
    t = np.arange(int(d * SR)) / SR; f = np.linspace(f0, f1, len(t)); ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph) * np.sin(np.pi * t / d) ** 2
forest = np.maximum(envw(0, LS[2], .3, .4), np.maximum(envw(LS[4] + 1.5, LS[10] - .7, .6, .3), envw(T_REL, FILM, .6, 1.0)))
amb += (wind * .05 * forest)[:, None]
for t0 in np.arange(.3, FILM, 1.7):
    if forest[min(N - 1, int(t0 * SR))] > .5:
        for k in range(rng.integers(2, 4)): add(amb, chirp(.06 + rng.random() * .05, 3600 + rng.random() * 900, 5000 + rng.random() * 1200), t0 + k * .1 + rng.random() * .3, .04, rng.uniform(-.7, .7))
coast = envw(LS[2], LS[3] + .5, .3, .6)
hiss = bp(rng.standard_normal(N), 700, 5000) * (.55 + .45 * np.sin(2 * np.pi * 12 * tt) ** 2)
waves = lp(rng.standard_normal(N), 500) * (.5 + .5 * np.sin(2 * np.pi * tt / 3.1) ** 2)
amb += (hiss * .035 * coast + waves * .05 * coast)[:, None]
for a, b in [(LS[3], LS[4] + 1.5), (T_REL, LS[12])]:
    sw = envw(a, b, .4, .6) * seg(tt, a, b); amb += (hp(wind, 200) * .09 * sw)[:, None]
real = envw(T_REAL, T_REL, .3, .4)
crowd = bp(rng.standard_normal(N), 200, 1400) * (.6 + .4 * lp(np.abs(rng.standard_normal(N)), 2, 1) * 20).clip(0, 1.5)
amb += (wind * .07 * real + crowd * .012 * real)[:, None]

# ---------------- foley ----------------
fx = np.zeros((N, 2))
for e in EV:
    if e['type'] == 'tick': add(fx, hp(click(pitch=1.1 + .2 * rng.random(), v=1.0), 2500) * .035, e['t'], 1.0, rng.uniform(-.5, .5))
    if e['type'] == 'phase': add(fx, ding(v=1.0) * .05, e['t'], 1.0, -.4 + .2 * e['k'])
    if e['type'] in ('outline', 'square'):
        d = 1.3 if e['type'] == 'outline' else .7; n = int(d * SR)
        x = bp(np.random.default_rng(3).standard_normal(n), 1800, 5200) * (.6 + .4 * np.sin(np.linspace(0, 40, n)) ** 2)
        add(fx, x * .03, e['t'], 1.0, 0)
    if e['type'] in ('rise', 'fall'): add(fx, lp(whoosh(1.2, 1.0), 2500) * .12, e['t'], 1.0, 0)
    if e['type'] == 'flag':
        n = int(e['d'] * SR); squeak = np.sin(2 * np.pi * np.cumsum(np.full(n, 900) + 200 * np.sin(np.linspace(0, 30, n))) / SR) * (np.sin(np.linspace(0, 60, n)) > .6)
        add(fx, bp(squeak, 600, 3000) * .012, e['t'], 1.0, .1)

# ---------------- score ----------------
ev = []
A = [57, 64, 69, 71, 72, 71, 69, 64]                       # A minor pentatonic-ish pulse
def pulse(t0, t1, inst, notes, v, pan, step=.5, g=.6):
    t, i = t0, 0
    while t < t1 - 1e-6: ev.append((t, inst, notes[i % len(notes)], .5, v, pan, g)); t += step * BEAT; i += 1
# A: the hills (marimba pulse, thin)
pulse(0, LS[2], 'marimba', A, .32, -.2)
# B: the coastal city — voices added one at a time, a little tense (woodblock, vibraphone)
pulse(LS[2], LS[4], 'marimba', [57, 60, 64, 65, 64, 60], .34, -.2)
pulse(LS[2] + BAR, LS[4], 'woodblock', [72], .22, .3, step=1)
for b in np.arange(LS[2], LS[4], BAR): ev.append((b, 'vibraphone', 53, 2.2, .26, 0, .5))
# C: the choice (kalimba + glockenspiel, bright)
pulse(LS[4], LS[7] - .3, 'marimba', A, .32, -.2)
pulse(LS[4] + BAR, LS[7] - .3, 'kalimba', [76, 79, 81, 79], .28, .25, step=1)
for b in np.arange(LS[5], LS[7] - .3, BAR): ev.append((b, 'glockenspiel', 88, .8, .2, .3, .35))
# D: the city grows — full pulse, a phased second marimba, the bass on each bar
pulse(LS[7] - .3, T_DROP, 'marimba', A, .36, -.25)
pulse(LS[7] - .3 + BEAT * .25, T_DROP, 'marimba', A[::-1], .26, .25)
for b in np.arange(LS[7] - .3, T_DROP, BAR): ev.append((b, 'contrabass_pizz', 45, 1.0, .45, 0, .8)); ev.append((b + BAR / 2, 'contrabass_pizz', 52, 1.0, .38, 0, .7))
pulse(LS[8], T_DROP, 'glockenspiel', [81, 84, 88, 84], .18, .35, step=1)
# (silence at the drop; one bell as the flag starts up)
ev.append((T_REAL + .4, 'tubular_bells', 69, 3.0, .35, 0, .6))
# F: after the ceremony — the theme on a music box, then a closing chord
pulse(T_REL + .2, FILM - 1.5, 'glockenspiel', [81, 76, 72, 69, 72, 76], .3, .1, step=1)
for p in [45, 52, 57, 64, 69]: ev.append((FILM - 2.2, 'harp', p, 2.5, .35, (p - 57) / 20, .6))
S.seed(14)
music = S.render([e for e in ev if e[0] < FILM], dur=FILM + 4, master=False)[:N]
music = S.room(music, size=.38, mix=.2)
# the tape-stop: in the last 0.6 s before the drop the music slows and fades into true silence until the bell
k0, k1 = int((T_DROP - .6) * SR), int(T_DROP * SR)
if k1 > k0:
    seg_ = music[k0:k1].copy(); n = k1 - k0; sp = np.linspace(1, .25, n); idx = np.clip(np.cumsum(sp).astype(int), 0, n - 1)
    music[k0:k1] = seg_[idx] * np.linspace(1, 0, n)[:, None] ** 1.5
music[k1:int((T_REAL + .4) * SR)] = 0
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
used = ['marimba', 'woodblock', 'vibraphone', 'kalimba', 'glockenspiel', 'contrabass_pizz', 'tubular_bells', 'harp']
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'voice', bool(voenv.any()))
