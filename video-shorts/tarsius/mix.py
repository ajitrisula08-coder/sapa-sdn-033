"""Sound for Kok Bisa? #13 — Tarsius (adapted from the Lemo-Opuscar colored-pencil demo mix, MIT).

Layers, placed from the page's events (events.json):
  narration  the owner's ElevenLabs MP3 (narasi_bagas.mp3), when present, at 0 s; compressed and set ~10 dB over the bed;
             the music ducks under it and gives up 300 Hz – 4 kHz.
  ambience   a night wood: crickets and a soft breeze; quieter and closer inside the magnifier.
  foley      graphite writing and ruling, waxy colour-pencil hatching, a wooden "tock" for the magnifier,
             a soft swish for the head turn, a leap and a snap for the catch.
  score      96 bpm (a bar = 2.5 s), A minor pentatonic colours: kalimba + nylon guitar → near-silence before the magnifier →
             marimba and bowed vibraphone inside the head → pizzicato + kalimba for the turn and the hunt → the opening motif, stopping on the eyes.
Writes out/mix.wav (48 kHz stereo).   Run:  "$LIB/.venv/bin/python" mix.py
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ['LIB']
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
EV = D['ev']; FILM = float(D['dur'])
TL = next(e for e in EV if e['type'] == 'tl')
N = int(FILM * SR); tt = np.arange(N) / SR
rng = np.random.default_rng(7)
BEAT = 0.625; BAR = 2.5


def activity(kinds, k=0.9, smooth=0.03):
    a = np.zeros(N); pw = np.zeros(N)
    for e in EV:
        if e['type'] not in kinds: continue
        i0 = int(e['t'] * SR); i1 = min(N, int((e['t'] + max(e.get('d', 0.05), 0.03)) * SR))
        if i1 <= i0 or i0 < 0: continue
        n = i1 - i0; env = np.ones(n); r = min(n // 3, int(0.02 * SR))
        if r > 0: env[:r] = np.linspace(0, 1, r); env[-r:] = np.linspace(1, 0, r)
        a[i0:i1] += env; pw[i0:i1] += env * e.get('pan', 0)
    pan = np.where(a > 1e-6, pw / np.maximum(a, 1e-6), 0)
    level = 1 - np.exp(-a * k)
    ker = np.ones(int(smooth * SR)); ker /= ker.size
    return np.convolve(level, ker, 'same'), np.convolve(pan, ker, 'same')


def scratch(lo, hi, grain_hz, depth, seed):
    r = np.random.default_rng(seed)
    x = bp(r.standard_normal(N), lo, hi, 2)
    g = lp(np.abs(r.standard_normal(N)), grain_hz, 1); g = g / (np.percentile(g, 95) + 1e-9)
    return x * ((1 - depth) + depth * g)


def wobble(rate, seed, power=1.0):
    r = np.random.default_rng(seed)
    ph = np.cumsum(rate * (1 + 2.5 * lp(r.standard_normal(N), 3, 1)) / SR) * 2 * np.pi
    return (0.5 + 0.5 * np.abs(np.sin(ph))) ** power


def pan_st(x, pan):
    th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)], 1)


rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-12)

# ---------------- foley ----------------
fx = np.zeros((N, 2))
lv, pn = activity({'write'}); fx += pan_st(scratch(2000, 6500, 800, 0.9, 1) * wobble(10, 2, 1.5) * lv, pn * 0.6) * 0.15
lv, pn = activity({'line'}); fx += pan_st(scratch(1800, 5200, 500, 0.7, 3) * wobble(4, 4) * lv, pn * 0.6) * 0.12
lv, pn = activity({'color'}, k=0.7, smooth=0.08); fx += pan_st(scratch(600, 3200, 260, 0.75, 5) * wobble(7.5, 6, 2) * lv, pn * 0.7) * 0.18
for e in EV:
    p = e.get('pan', 0) * 0.6
    if e['type'] == 'tag': add(fx, lp(click(pitch=0.35, v=1.0), 2500) * 0.15, e['t'], 1.0, p)
    if e['type'] in ('write', 'line') and e.get('d', 0) > 0.1: add(fx, hp(click(pitch=0.6 + rng.random() * 0.2, v=1.0), 1500) * 0.04, e['t'], 1.0, p)
    if e['type'] == 'pop':
        add(fx, lp(click(pitch=0.22, v=1.0), 1800) * 0.35, e['t'], 1.0, p)
        add(fx, lp(whoosh(0.9, 1.0), 3000) * 0.10, e['t'] - 0.05, 1.0, 0)
    if e['type'] == 'turn': add(fx, bp(whoosh(0.6, 1.0), 900, 4500) * 0.12, e['t'], 1.0, p)
    if e['type'] == 'leap': add(fx, lp(whoosh(0.35, 1.0), 5000) * 0.2, e['t'], 1.0, p)
    if e['type'] == 'snap':
        add(fx, hp(click(pitch=1.4, v=1.0), 1200) * 0.18, e['t'], 1.0, p)
        n = int(0.18 * SR); x = bp(np.random.default_rng(4).standard_normal(n), 2500, 7000) * np.linspace(1, 0, n) ** 3
        add(fx, x * 0.05, e['t'] + 0.02, 1.0, p)

# ---------------- ambience: a night wood ----------------
cam = sorted([(e['t'], e.get('close', 0)) for e in EV if e['type'] == 'cam'])
cc = np.interp(tt, [c[0] for c in cam], [c[1] for c in cam])
breeze = lp(rng.standard_normal(N), 700, 2) * (0.6 + 0.4 * np.clip(lp(rng.standard_normal(N), 0.4, 1) * 30, -0.4, 0.4))
crick = np.zeros(N)
for k, (f, rate, ph) in enumerate([(4300, 6.5, 0.0), (4700, 5.2, 0.4), (3900, 7.4, 0.9)]):
    chirp = np.sin(2 * np.pi * f * tt) * (np.sin(2 * np.pi * 38 * tt) > 0.2)
    gate = (np.sin(2 * np.pi * rate * tt / 4 + ph * 6) > 0.55).astype(float)
    crick += chirp * lp(gate, 30, 1) * (0.7 - 0.15 * k)
night = breeze * 0.03 + crick * 0.008
night = night * (1 - 0.6 * cc) + lp(night, 500, 2) * 0.6 * cc
fx += np.stack([night, np.roll(night, 701)], 1)

# ---------------- score ----------------
ev = []
L = TL['ls']
def at(t): return t
def arp(t0, notes, v, n=8, inst='guitar_nylon', pan=-0.2, g=0.75, step=0.5):
    for i in range(n): ev.append((t0 + i * step * BEAT, inst, notes[i % len(notes)], 0.9, v + 0.05 * (i % 4 == 0), pan + 0.05 * (i % 3), g))
# A: the eyes, the night wood (0 → circle): kalimba motif over nylon guitar
MOTIF = [69, 72, 76, 74, 72, 69]
for i, p in enumerate(MOTIF): ev.append((0.05 + i * BEAT * 0.5, 'kalimba', p, 0.6, 0.42, 0.2, 0.55))
t = 0.0
while t < TL['circle'] - 0.6:
    arp(t, [45, 52, 57, 60, 64, 60, 57, 52], 0.34); t += BAR
for i, p in enumerate(MOTIF[:4]): ev.append((TL['s2'] + 0.3 + i * BEAT * 0.5, 'kalimba', p - 12 + 12, 0.6, 0.32, -0.2, 0.5))
# B: near-silence while the circle is drawn; the lens opens — a bell, then bowed vibraphone, marimba when the brain is drawn
ev.append((TL['pop'], 'glockenspiel', 88, 1.5, 0.4, 0.3, 0.45))
for p in [57, 64, 69, 72]: ev.append((TL['pop'] + 0.1, 'vibraphone_bowed', p, (TL['out'][0] - TL['pop']), 0.32, (p - 64) / 14, 0.45))
for i, p in enumerate([76, 79, 81]): ev.append((TL['eye'] + i * 0.3, 'glockenspiel', p, 0.6, 0.18, 0.3 - 0.2 * i, 0.3))
for i, p in enumerate([57, 60, 64, 67, 64, 60]): ev.append((TL['brain'] + i * BEAT * 0.5, 'marimba', p, 0.5, 0.32, -0.15, 0.5))
# C: out of the magnifier; the turn and the hunt: pizzicato + kalimba, rising to the leap
ev.append((TL['out'][1], 'harp', 69, 1.5, 0.35, 0.0, 0.55))
t = TL['out'][1]
k = 0
while t < TL['s6'] - 0.2:
    root = [45, 41, 43, 40][k % 4]
    ev.append((t, 'contrabass_pizz', root, 1.0, 0.48, 0.0, 0.8)); ev.append((t + 2 * BEAT, 'contrabass_pizz', root + 7, 1.0, 0.4, 0.0, 0.7))
    for i in range(4): ev.append((t + (i + 0.5) * BEAT, 'kalimba', [76, 72, 69, 72][i] + (2 if k % 2 else 0), 0.5, 0.3, 0.25, 0.5))
    t += BAR; k += 1
for i, p in enumerate([69, 72, 76, 81]): ev.append((TL['lunge'] - 0.3 + i * 0.07, 'harp', p, 1.0, 0.4, -0.2 + 0.15 * i, 0.55))
# D: the plate of the whole tree — the opening motif again, ending on the eyes
for i, p in enumerate(MOTIF): ev.append((TL['s6'] + 0.1 + i * BEAT * 0.5, 'kalimba', p, 0.6, 0.4, 0.2, 0.55))
arp(TL['s6'], [45, 52, 57, 60, 64, 60, 57, 52], 0.32)
for i, p in enumerate([45, 52, 57, 64, 69, 72]): ev.append((TL['ring'] + i * 0.05, 'harp', p, 2.5, 0.4, -0.3 + i * 0.1, 0.65))
ev.append((TL['open'], 'glockenspiel', 88, 1.2, 0.32, 0.2, 0.4))
S.seed(13)
music = S.render([e for e in ev if e[0] < FILM], dur=FILM + 4, master=False)[:N]
music = S.room(music, size=0.4, mix=0.22)
music *= (np.clip((FILM - tt) / 1.2, 0, 1) ** 1.3)[:, None]

# ---------------- narration (whole MP3 at 0 s; its lines are where voice.json says) ----------------
vo = np.zeros(N); voenv = np.zeros(N)
mp3 = os.path.join(HERE, 'narasi_bagas.mp3')
if os.path.exists(mp3) and os.path.exists(os.path.join(HERE, 'voice.json')):
    import subprocess
    wav = os.path.join(HERE, 'out', 'voice.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
    x, sr = sf.read(wav, dtype='float32')
    n = min(len(x), N); vo[:n] = x[:n]
    VJ = json.load(open(os.path.join(HERE, 'voice.json')))
    for a, b in VJ['spans']: voenv[int(a * SR):min(N, int(b * SR))] = 1
vo = compress(hp(vo, 90), thr=0.12, ratio=3.0)
ker = np.ones(int(0.25 * SR)); ker /= ker.size
duck = np.clip(np.convolve(voenv, ker, 'same') * 1.6, 0, 1)
mid = np.stack([bp(music[:, c], 300, 4000, 2) for c in range(2)], 1)
music = music - mid * (0.55 * duck)[:, None]
music *= (1 - 0.45 * duck)[:, None]
bed = music * 0.8 + fx
if voenv.any():
    on = voenv > 0
    vo *= (rms(bed[on].mean(1)) * 10 ** (10 / 20)) / rms(vo[on])
mix = bed + np.stack([vo, vo], 1)
mix = np.stack([compress(mix[:, 0], thr=0.3, ratio=2.5), compress(mix[:, 1], thr=0.3, ratio=2.5)], 1)
ceil = min(0.9, rms(mix) * 10 ** (11 / 20))
mix = np.stack([limit(mix[:, 0], ceil=ceil), limit(mix[:, 1], ceil=ceil)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
used = ['guitar_nylon', 'kalimba', 'glockenspiel', 'vibraphone_bowed', 'marimba', 'contrabass_pizz', 'harp']
cr = S.credits(used)
open(os.path.join(HERE, 'out', 'instruments.txt'), 'w').write('\n'.join(cr) if isinstance(cr, list) else str(cr))
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), 'voice', bool(voenv.any()))
