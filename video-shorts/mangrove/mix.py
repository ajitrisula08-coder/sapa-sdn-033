"""Sound for Kok Bisa? #16 — Pak Latif dan mangrove. Adapted from the Lemo-Opuscar mixes (MIT).

Layers, placed from the page's events (events.json):
  narration  the owner's ElevenLabs MP3 (narasi_bagas.mp3) at 0 s, when present with voice.json; ~10 dB over the bed; music ducks.
  ambience   small waves and coastal wind all through the delta shots; mangrove birds; muffled water in the cutaway.
  foley      time-lapse clicks, the dyke crumbling, mud squelches as the propagules go in, a whoosh into the water, a plop and a chime for the seed.
  score      90 bpm tuned percussion (marimba, kalimba, vibraphone, glockenspiel, contrabass pizzicato, harp): warm, uneasy during the clearing, lifting from the planting on.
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
rng = np.random.default_rng(16)
BEAT = 60 / 90; BAR = BEAT * 4
rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def seg(t, a, b): return np.clip((t - a) / max(b - a, 1e-6), 0, 1)
def envw(a, b, fi=.3, fo=.3): return np.minimum(seg(tt, a, a + fi), 1 - seg(tt, b - fo, b))
first = lambda ty: next(e['t'] for e in EV if e['type'] == ty)

# ---------------- ambience ----------------
amb = np.zeros((N, 2))
cut = envw(LS[6] + .8, LS[9], .3, .3)                 # inside the cutaway
delta = np.clip(1 - cut - envw(LS[9], LS[10], .2, .2), 0, 1)
noise = rng.standard_normal(N)
waves = lp(noise, 700) * (.45 + .55 * np.sin(2 * np.pi * tt / 4.2) ** 4)
wind = lp(np.cumsum(rng.standard_normal(N)) * .01, 300); wind = hp(wind, 30); wind /= np.abs(wind).max()
storm = envw(LS[4], LS[5], .4, .6)
amb += (waves * (.05 + .06 * storm) * delta + wind * .04 * delta)[:, None]
under = lp(rng.standard_normal(N), 350) * .08 * cut
amb += under[:, None]
def chirp(d, f0, f1):
    t = np.arange(int(d * SR)) / SR; f = np.linspace(f0, f1, len(t)); ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph) * np.sin(np.pi * t / d) ** 2
birds = np.maximum(envw(0, LS[2], .2, .4), np.maximum(envw(LS[9], LS[10], .3, .3), envw(LS[11], FILM, .4, 1)))
for t0 in np.arange(.4, FILM, 1.9):
    if birds[min(N - 1, int(t0 * SR))] > .5:
        for k in range(rng.integers(2, 4)): add(amb, chirp(.06 + rng.random() * .05, 3000 + rng.random() * 900, 4400 + rng.random() * 1200), t0 + k * .11 + rng.random() * .3, .035, rng.uniform(-.7, .7))
# bubbles in the cutaway
for t0 in np.arange(LS[6] + 1, LS[9], .23):
    if rng.random() < .55:
        d = .05 + rng.random() * .05; n = int(d * SR); f = np.linspace(500 + rng.random() * 600, 1400 + rng.random() * 800, n)
        add(amb, np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-np.linspace(0, 5, n)) * .02, t0, 1.0, rng.uniform(-.5, .5))

# ---------------- foley ----------------
fx = np.zeros((N, 2))
for e in EV:
    ty, t = e['type'], e['t']
    if ty == 'tick': add(fx, hp(click(pitch=1.0 + .2 * rng.random(), v=1.0), 2500) * (.02 if e.get('soft') else .03), t, 1.0, rng.uniform(-.5, .5))
    if ty == 'crumble':
        d = e['d']; n = int(d * SR); x = lp(rng.standard_normal(n), 900) * (rng.random(n) < .004).astype(float).cumsum() % 2
        x = lp(rng.standard_normal(n), 600) * np.clip(np.sin(np.linspace(0, 9 * np.pi, n)) ** 8 * 1.5, 0, 1)
        add(fx, x * .09, t, 1.0, 0)
        for k in range(5): add(fx, lp(whoosh(.5, 1.0), 900) * .08, t + k * d / 5 + rng.random() * .2, 1.0, rng.uniform(-.4, .4))
    if ty == 'plant':
        n = int(.18 * SR); x = lp(rng.standard_normal(n), 1200) * np.exp(-np.linspace(0, 6, n)) * np.sin(np.linspace(0, 40, n)) ** 2
        add(fx, x * .06, t, 1.0, rng.uniform(-.3, .3))
    if ty == 'dive': add(fx, lp(whoosh(1.4, 1.0), 2200) * .12, t, 1.0, 0)
    if ty == 'under': add(fx, lp(rng.standard_normal(int(.8 * SR)), 500) * np.exp(-np.linspace(0, 4, int(.8 * SR))) * .1, t, 1.0, 0)
    if ty == 'surface': add(fx, hp(lp(rng.standard_normal(int(.5 * SR)), 3000), 300) * np.exp(-np.linspace(0, 6, int(.5 * SR))) * .05, t, 1.0, 0)
    if ty == 'drop':
        n = int(.25 * SR); f = np.linspace(900, 220, n); x = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-np.linspace(0, 7, n))
        add(fx, x * .12 + lp(rng.standard_normal(n), 800) * np.exp(-np.linspace(0, 9, n)) * .05, t, 1.0, .1)
    if ty == 'sprout': add(fx, ding(v=1.0) * .05, t, 1.0, .2)
    if ty == 'pop': add(fx, hp(click(pitch=1.6, v=1.0), 1500) * .025, t, 1.0, 0)

# ---------------- score ----------------
ev = []
def pulse(t0, t1, inst, notes, v, pan, step=.5, g=.6):
    t, i = t0, 0
    while t < t1 - 1e-6: ev.append((t, inst, notes[i % len(notes)], .5, v, pan, g)); t += step * BEAT; i += 1
D_MAJ = [62, 66, 69, 74, 73, 69, 66, 69]
# A: the opening and Pak Latif — warm marimba and kalimba
pulse(0, LS[2], 'marimba', D_MAJ, .3, -.2)
pulse(LS[1], LS[2], 'kalimba', [78, 81, 85, 81], .22, .3, step=1)
# B: "dulu" — sparse vibraphone over the forest
for b in np.arange(LS[2], LS[3], BAR / 2): ev.append((b, 'vibraphone', [62, 66, 69, 66][int((b - LS[2]) / (BAR / 2)) % 4], 1.8, .24, 0, .5))
# C: the clearing and the erosion — minor, the pulse tightens, bass on each bar
B_MIN = [59, 62, 66, 67, 66, 62]
pulse(LS[3], LS[5], 'marimba', B_MIN, .32, -.2, step=.5)
for b in np.arange(LS[3], LS[5], BAR): ev.append((b, 'contrabass_pizz', 47, 1.0, .45, 0, .8)); ev.append((b + BAR / 2, 'contrabass_pizz', 43, 1.0, .4, 0, .7))
# D: the planting and the secret — back to major, kalimba and glockenspiel added one at a time
pulse(LS[5], LS[9], 'marimba', D_MAJ, .3, -.2)
pulse(LS[6], LS[9], 'kalimba', [74, 78, 81, 78], .22, .3, step=1)
pulse(LS[7] + BAR, LS[9], 'glockenspiel', [86, 90, 93, 90], .14, .35, step=2)
for b in np.arange(LS[5], LS[9], BAR): ev.append((b, 'contrabass_pizz', 50, 1.0, .4, 0, .8))
# E: the seed — harp and a soft vibraphone
for i, b in enumerate(np.arange(LS[9], LS[10], BEAT)): ev.append((b, 'harp', [74, 78, 81, 86][i % 4], 1.2, .26, (i % 3 - 1) * .3, .5))
# F: Indonesia, the replanting, the end — full pulse, glockenspiel theme, a closing harp chord
pulse(LS[10], FILM - 1.6, 'marimba', D_MAJ, .32, -.2)
pulse(LS[10], FILM - 1.6, 'kalimba', [78, 81, 85, 81], .2, .3, step=1)
pulse(LS[11], FILM - 1.6, 'glockenspiel', [86, 85, 81, 78, 81, 85], .2, .35, step=1)
for b in np.arange(LS[10], FILM - 1.6, BAR): ev.append((b, 'contrabass_pizz', 50, 1.0, .42, 0, .8))
for p in [50, 57, 62, 66, 69, 74]: ev.append((FILM - 2.4, 'harp', p, 2.5, .32, (p - 62) / 20, .6))
S.seed(16)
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
