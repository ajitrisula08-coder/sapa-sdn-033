"""Sound for Kok Bisa? #17 — Sumur Mathilda. Adapted from the Lemo-Opuscar mixes (MIT).

Layers, placed from the page's events (events.json):
  narration  the owner's ElevenLabs MP3 (narasi_bagas.mp3) at 0 s, when present with voice.json; ~10 dB over the bed; music ducks.
  ambience   small waves and birds by the old village; a low earth hum in the cutaway; a city murmur today; a dark drone for the war and the spill.
  foley      a steamboat horn, the cable-tool drill thumping, a rumble as the layers settle, the drill and the oil gush, time-lapse clicks, war booms, fireworks.
  score      96 bpm tuned percussion (marimba, kalimba, vibraphone, glockenspiel, contrabass pizzicato, harp): bright today, warm in the past, minor for the war.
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
rng = np.random.default_rng(17)
BEAT = 60 / 96; BAR = BEAT * 4
rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def seg(t, a, b): return np.clip((t - a) / max(b - a, 1e-6), 0, 1)
def envw(a, b, fi=.3, fo=.3): return np.minimum(seg(tt, a, a + fi), 1 - seg(tt, b - fo, b))
first = lambda ty: next(e['t'] for e in EV if e['type'] == ty)

# ---------------- ambience ----------------
WAR1 = TLE['war1']
amb = np.zeros((N, 2))
noise = rng.standard_normal(N)
past = envw(LS[2], LS[6], .4, .4)
cut = envw(LS[6] + .6, LS[9], .3, .4)
today = np.clip(envw(0, LS[2], .1, .5) + envw(LS[12], FILM, .4, 1), 0, 1)
war = envw(LS[11], WAR1, .3, .6)
spill = envw(LS[13], LS[14], .4, .6)
waves = lp(noise, 700) * (.45 + .55 * np.sin(2 * np.pi * tt / 4.6) ** 4)
amb += (waves * (.06 * past + .03 * today + .03 * spill))[:, None]
hum = lp(rng.standard_normal(N), 120); hum /= np.abs(hum).max()
amb += (hum * (.12 * cut + .1 * war))[:, None]
city = bp(rng.standard_normal(N), 250, 1800, 2); city /= np.abs(city).max()
amb += (city * .025 * today)[:, None]
drone = sum(np.sin(2 * np.pi * f * tt) for f in (55, 82.4, 110.3)) / 3
amb += (drone * .05 * (spill + .6 * war))[:, None]
def chirp(d, f0, f1):
    t = np.arange(int(d * SR)) / SR; f = np.linspace(f0, f1, len(t)); ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph) * np.sin(np.pi * t / d) ** 2
for t0 in np.arange(.4, FILM, 1.7):
    if past[min(N - 1, int(t0 * SR))] > .5:
        for k in range(rng.integers(2, 4)): add(amb, chirp(.06 + rng.random() * .05, 2800 + rng.random() * 900, 4200 + rng.random() * 1200), t0 + k * .11 + rng.random() * .3, .035, rng.uniform(-.7, .7))

# ---------------- foley ----------------
fx = np.zeros((N, 2))
def tone(d, fs, decay=3, amp=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * t) for f in fs) / len(fs) * np.minimum(1, t / .05) * np.exp(-decay * t) * amp
for e in EV:
    ty, t = e['type'], e['t']
    if ty == 'tick': add(fx, hp(click(pitch=1.0 + .2 * rng.random(), v=1.0), 2500) * (.02 if e.get('soft') else .03), t, 1.0, rng.uniform(-.5, .5))
    if ty == 'horn': add(fx, lp(tone(1.6, [196, 247, 294], 1.2), 1800) * .12, t, 1.0, -.2)
    if ty == 'thump':
        n = int(.3 * SR); f = np.linspace(110, 45, n); x = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-np.linspace(0, 9, n))
        add(fx, x * .16, t, 1.0, .1); add(fx, hp(click(pitch=.6, v=1.0), 800) * .03, t, 1.0, .1)
    if ty == 'rise': add(fx, lp(whoosh(1.2, 1.0), 1500) * .06, t, 1.0, 0)
    if ty == 'dive': add(fx, lp(whoosh(1.4, 1.0), 1400) * .12, t, 1.0, 0)
    if ty == 'settle':
        d = e['d']; n = int(d * SR); x = lp(rng.standard_normal(n), 200) * np.sin(np.linspace(0, np.pi, n)) ** 2
        add(fx, x * .08, t, 1.0, 0)
    if ty == 'drill':
        d = e['d']; n = int(d * SR); tt2 = np.arange(n) / SR
        x = (np.sin(2 * np.pi * 70 * tt2) * (.6 + .4 * np.sin(2 * np.pi * 9 * tt2)) + .3 * lp(rng.standard_normal(n), 900)) * np.minimum(1, tt2 / .1)
        add(fx, x * .07, t, 1.0, 0)
    if ty == 'gush':
        n = int(1.8 * SR); x = bp(rng.standard_normal(n), 120, 1400, 2) * np.minimum(1, np.arange(n) / (.08 * SR)) * np.exp(-np.linspace(0, 2.2, n))
        add(fx, x * .22, t, 1.0, 0); add(fx, ding(v=1.0) * .05, t + .3, 1.0, .2)
    if ty == 'surface': add(fx, lp(whoosh(.8, 1.0), 2500) * .06, t, 1.0, 0)
    if ty == 'boom':
        n = int(1.4 * SR); x = lp(rng.standard_normal(n), 180) * np.exp(-np.linspace(0, 5, n)) + np.sin(np.cumsum(2 * np.pi * np.linspace(60, 30, n) / SR)) * np.exp(-np.linspace(0, 4, n)) * .6
        add(fx, x * .2, t, 1.0, rng.uniform(-.5, .5))
    if ty == 'firework':
        add(fx, hp(lp(rng.standard_normal(int(.25 * SR)), 2500), 200) * np.exp(-np.linspace(0, 8, int(.25 * SR))) * .06, t, 1.0, rng.uniform(-.6, .6))
        for k in range(10): add(fx, hp(click(pitch=1.4 + rng.random(), v=1.0), 3000) * .012, t + .15 + rng.random() * .6, 1.0, rng.uniform(-.7, .7))
    if ty == 'slick': add(fx, lp(tone(3.0, [58, 61.7], .8), 300) * .1, t, 1.0, 0)
    if ty == 'pop': add(fx, hp(click(pitch=1.6, v=1.0), 1500) * .025, t, 1.0, 0)

# ---------------- score ----------------
ev = []
def pulse(t0, t1, inst, notes, v, pan, step=.5, g=.6):
    t, i = t0, 0
    while t < t1 - 1e-6: ev.append((t, inst, notes[i % len(notes)], .5, v, pan, g)); t += step * BEAT; i += 1
A_MAJ = [69, 73, 76, 81, 80, 76, 73, 76]
F_MIN = [66, 69, 73, 74, 73, 69]
# A: today, the birthday — bright marimba, glockenspiel sparkle
pulse(0, LS[2], 'marimba', A_MAJ, .3, -.2)
pulse(0, LS[2], 'glockenspiel', [88, 85, 81, 85], .16, .35, step=1)
# B: the past — kalimba and soft vibraphone, the drill keeps time
pulse(LS[2], LS[6], 'kalimba', [69, 73, 76, 73], .24, .2, step=1)
for b in np.arange(LS[2], LS[6], BAR / 2): ev.append((b, 'vibraphone', [57, 61, 64, 61][int((b - LS[2]) / (BAR / 2)) % 4], 1.8, .22, 0, .5))
for b in np.arange(LS[4], LS[6], BAR): ev.append((b, 'contrabass_pizz', 45, 1.0, .4, 0, .8))
# C: under the ground — slow harp arpeggios and bass
for i, b in enumerate(np.arange(LS[6], LS[9], BEAT)): ev.append((b, 'harp', [57, 61, 64, 69, 64, 61][i % 6], 1.4, .24, (i % 3 - 1) * .3, .5))
for b in np.arange(LS[6], LS[9], BAR): ev.append((b, 'contrabass_pizz', 45, 1.0, .42, 0, .8))
pulse(LS[8] + (LE[8] - LS[8]) * .72, LS[9], 'glockenspiel', [81, 85, 88, 93], .2, .35, step=.5)
# D: the town grows — full pulse
pulse(LS[9], LS[11], 'marimba', A_MAJ, .3, -.2)
pulse(LS[9], LS[11], 'kalimba', [76, 81, 85, 81], .2, .3, step=1)
for b in np.arange(LS[9], LS[11], BAR): ev.append((b, 'contrabass_pizz', 45, 1.0, .4, 0, .8)); ev.append((b + BAR / 2, 'contrabass_pizz', 52, 1.0, .35, 0, .7))
# E: the war — minor, sparse; then rebuilding back in major
for b in np.arange(LS[11], WAR1, BAR / 2): ev.append((b, 'vibraphone', [54, 57, 61, 57][int((b - LS[11]) / (BAR / 2)) % 4], 1.8, .26, 0, .5)); ev.append((b, 'contrabass_pizz', 42, 1.0, .45, 0, .8))
pulse(WAR1, LS[12], 'marimba', A_MAJ, .3, -.2)
# F: the birthday again, the spill (minor), the end
pulse(LS[12], LS[13], 'marimba', A_MAJ, .32, -.2); pulse(LS[12], LS[13], 'glockenspiel', [88, 85, 81, 85], .18, .35, step=1)
for b in np.arange(LS[13], LS[14], BAR / 2): ev.append((b, 'vibraphone', [54, 57, 61, 57][int((b - LS[13]) / (BAR / 2)) % 4], 1.8, .24, 0, .5))
pulse(LS[14], FILM - 1.6, 'marimba', A_MAJ, .3, -.2); pulse(LS[14], FILM - 1.6, 'kalimba', [76, 81, 85, 81], .2, .3, step=1)
for b in np.arange(LS[14], FILM - 1.6, BAR): ev.append((b, 'contrabass_pizz', 45, 1.0, .42, 0, .8))
for p in [45, 52, 57, 61, 64, 69]: ev.append((FILM - 2.4, 'harp', p, 2.5, .32, (p - 57) / 20, .6))
S.seed(17)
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
