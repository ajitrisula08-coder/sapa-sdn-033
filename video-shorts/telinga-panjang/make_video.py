#!/usr/bin/env python3
"""Kok Bisa? #15 - Telingaan Aruu, tradisi telinga panjang Dayak Kenyah (~40 detik).

Fakta (lihat NASKAH_DAN_PANDUAN_UPLOAD.md untuk daftar sumber):
- Telingaan aruu: tradisi memanjangkan daun telinga, dikenal pada Dayak Kenyah dan beberapa
  kelompok Dayak lain (Kayan, Bahau, Punan, dll.) di pedalaman Kalimantan.
- Dimulai sejak bayi (penindikan, lalu benang), pemberat cincin tembaga "belaong" (bahasa Kenyah)
  ditambah sedikit demi sedikit.
- Perempuan boleh sampai dada, laki-laki tidak melewati bahu.
- Makna: kecantikan, tanda bangsawan, latihan kesabaran. Kini makin jarang, terutama pada generasi tua.

Gambar: sosok bergaya umum, digambar dengan hormat; tidak meniru orang nyata dan tidak memakai
motif atau atribut khusus kelompok tertentu selain anting belaong.

Pakai:  python3 make_video.py | --voice narasi_bagas.mp3 | --preview preview.png
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from kokbisa_engine import *  # noqa: E402,F401,F403

SCENES = [
    ("hook", "Dulu, [telinga panjang] adalah tanda kecantikan."),
    ("intro", "Kok bisa? Ini tradisi [telingaan aruu] dari Dayak Kenyah di Kalimantan Timur, yang juga dikenal di beberapa kelompok Dayak lain."),
    ("pierce", "Telinga ditindik sejak [bayi], lalu digantungi anting tembaga bernama [belaong]."),
    ("grow", "Antingnya ditambah sedikit demi sedikit, sampai telinga [memanjang]."),
    ("rule", "Ada aturannya: perempuan boleh sampai [dada], laki-laki tidak melewati [bahu]."),
    ("meaning", "Maknanya: [kecantikan], tanda [bangsawan], dan latihan [kesabaran]."),
    ("now", "Kini tradisi ini makin jarang, tinggal dijaga para [tetua]."),
    ("end", "Kamu pernah lihat langsung? Tulis di [komentar], dan [subscribe] Kok Bisa Kaltim!"),
]
TITLE_CARD = ("TELINGA PANJANG", "TANDA CANTIK!")
# Waktu bicara tiap kalimat pada narasi_bagas.mp3 (ffmpeg silencedetect -35 dB, 0,12 s).
VOICE_SPANS = [
    (0.00, 3.03), (3.50, 10.88), (11.34, 16.26), (16.70, 20.63),
    (21.09, 26.16), (26.61, 31.05), (31.52, 34.85), (35.35, 39.61),
]

SKN = hexc("#b47a52")
SKN_D = hexc("#8a5636")
SKN_L = hexc("#cf9a6e")
HAIR_G = hexc("#d8d4cc")
HAIR_D = hexc("#3a3330")
BRASS = hexc("#d1a03a")
BRASS_D = hexc("#8f6618")
CLOTH = hexc("#26466e")
CLOTH2 = hexc("#7a2f2a")
TRIM = hexc("#f0c75a")


# ---------------------------------------------------------------- elemen --


def bg_warm(ctx, t, dim=0.0):
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgba(0, *mix(hexc("#f6c27a"), hexc("#6d6a63"), dim))
    g.add_color_stop_rgba(0.55, *mix(hexc("#f7dfae"), hexc("#a8a49a"), dim))
    g.add_color_stop_rgba(1, *mix(hexc("#5f8a4a"), hexc("#5a5a52"), dim))
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(g)
    ctx.fill()
    circle(ctx, 800, 420, 150, hexc("#fff3c8", 0.35 * (1 - dim)))
    # bukit hutan di kejauhan
    for layer, (y0, c) in enumerate([(1180, "#7da35a"), (1300, "#5f8a44"), (1420, "#456f32")]):
        col = mix(hexc(c), hexc("#77756c"), dim)
        ctx.move_to(0, H)
        for x in range(0, W + 41, 40):
            ctx.line_to(x, y0 - 50 * math.sin(x / (150 + 40 * layer) + layer) - 20 * math.sin(x / 47 + t * 0.1))
        ctx.line_to(W, H)
        ctx.close_path()
        setc(ctx, col)
        ctx.fill()
    random.seed(9)
    for i in range(7):
        x = random.uniform(-40, W + 40)
        jungle_tree(ctx, x, 1360 + random.uniform(0, 80), random.uniform(0.9, 1.4))


def ear(ctx, side, L, rings, t, s=1.0):
    """Daun telinga yang memanjang + cincin belaong. Titik (0,0) = pangkal telinga."""
    ctx.save()
    ctx.rotate(0.04 * math.sin(t * 2.2 + side))
    ctx.save()
    ctx.scale(1, 1.5)
    circle(ctx, side * 6, -14, 24, SKN)
    circle(ctx, side * 6, -14, 12, SKN_D)
    ctx.restore()
    if L > 8:
        w = 34
        rrect(ctx, side * 6 - w / 2, 6, w, L, w / 2)
        setc(ctx, SKN)
        ctx.set_line_width(12)
        ctx.stroke()
    # cincin tembaga di ujung lobus
    for i in range(int(rings)):
        cy = 6 + L + 4 + i * 9
        cx = side * 6 + (5 if i % 2 else -5)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(1, 0.95)
        ctx.arc(0, 0, 26, 0, 2 * math.pi)
        setc(ctx, BRASS_D)
        ctx.set_line_width(9)
        ctx.stroke()
        ctx.arc(-1, -1, 26, 0, 2 * math.pi)
        setc(ctx, BRASS)
        ctx.set_line_width(6)
        ctx.stroke()
        ctx.restore()
    ctx.restore()


def person(ctx, x, y, s, t, L=280, rings=7, man=False, old=True, smile=1.0, gray=0.0):
    """Sosok setengah badan. (x, y) = pusat kepala."""
    ctx.save()
    ctx.translate(x, y + 4 * math.sin(t * 1.6))
    ctx.scale(s, s)
    # badan & baju
    cl = CLOTH2 if man else CLOTH
    ctx.move_to(-70, 90)
    ctx.line_to(70, 90)
    ctx.curve_to(210, 140, 230, 200, 240, 700)
    ctx.line_to(-240, 700)
    ctx.curve_to(-230, 200, -210, 140, -70, 90)
    ctx.close_path()
    setc(ctx, mix(cl, hexc("#777777"), gray))
    ctx.fill()
    ctx.rectangle(-240, 470, 480, 18)
    ctx.rectangle(-240, 510, 480, 8)
    setc(ctx, mix(TRIM, hexc("#aaaaaa"), gray))
    ctx.fill()
    # leher
    ctx.rectangle(-42, 70, 84, 60)
    setc(ctx, SKN_D)
    ctx.fill()
    # rambut belakang
    if man:
        circle(ctx, 0, -20, 118, HAIR_D if not old else hexc("#8c8680"))
    else:
        circle(ctx, 0, -18, 122, HAIR_G if old else HAIR_D)
        circle(ctx, 0, -138, 56, HAIR_G if old else HAIR_D)
    # telinga
    for side in (-1, 1):
        ctx.save()
        ctx.translate(side * 106, 8)
        ear(ctx, side, L, rings, t)
        ctx.restore()
    # kepala
    circle(ctx, 0, 0, 108, SKN)
    ctx.save()
    ctx.translate(0, -100)
    ctx.scale(1, 0.45)
    circle(ctx, 0, 0, 104, (HAIR_G if old else HAIR_D) if not man else (hexc("#8c8680") if old else HAIR_D))
    ctx.restore()
    # wajah ramah
    blink = 0.12 if ((t + 0.7) % 3.9) < 0.12 else 1.0
    for side in (-1, 1):
        if smile > 0.5:
            ctx.arc(side * 40, 2, 16, math.pi * 1.1, math.pi * 1.9)
            setc(ctx, hexc("#3a2418"))
            ctx.set_line_width(7)
            ctx.stroke()
        else:
            ctx.save()
            ctx.translate(side * 40, 0)
            ctx.scale(1, blink)
            circle(ctx, 0, 0, 11, hexc("#3a2418"))
            circle(ctx, -3, -4, 3.5, hexc("#ffffff", 0.8))
            ctx.restore()
        circle(ctx, side * 58, 38, 18, hexc("#e07a6a", 0.35))
        if old:
            for k in range(2):
                ctx.move_to(side * 62, -6 + k * 10)
                ctx.line_to(side * 76, -10 + k * 14)
            setc(ctx, SKN_D)
            ctx.set_line_width(3)
            ctx.stroke()
    ctx.arc(0, 40, 26, math.pi * 0.15, math.pi * 0.85)
    setc(ctx, hexc("#5a2a1e"))
    ctx.set_line_width(7)
    ctx.stroke()
    circle(ctx, 0, 22, 9, SKN_D)
    ctx.restore()


def baby(ctx, x, y, s, t, thread=1.0):
    ctx.save()
    ctx.translate(x, y + 3 * math.sin(t * 2))
    ctx.scale(s, s)
    # kain gendongan
    ctx.save()
    ctx.scale(1.0, 0.8)
    circle(ctx, 0, 190, 110, hexc("#e9e2cf"))
    ctx.restore()
    for side in (-1, 1):
        circle(ctx, side * 72, 4, 20, SKN)
        if thread > 0:
            ctx.arc(side * 74, 30, 9, 0, 2 * math.pi * thread)
            setc(ctx, hexc("#ffffff"))
            ctx.set_line_width(3.5)
            ctx.stroke()
    circle(ctx, 0, 0, 75, SKN_L)
    circle(ctx, 0, -62, 18, HAIR_D)
    for side in (-1, 1):
        ctx.arc(side * 26, 0, 9, math.pi * 1.1, math.pi * 1.9)
        setc(ctx, hexc("#3a2418"))
        ctx.set_line_width(5)
        ctx.stroke()
        circle(ctx, side * 40, 22, 12, hexc("#e07a6a", 0.35))
    ctx.arc(0, 24, 12, math.pi * 0.2, math.pi * 0.8)
    setc(ctx, hexc("#5a2a1e"))
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.restore()


def headline(ctx, s, y, size, col, k=1.0):
    if k <= 0:
        return
    sc = ease_out_back(k)
    ctx.save()
    ctx.translate(CAP_X, y)
    ctx.scale(sc, sc)
    while text_width(ctx, s, size) > CAP_MAXW - 40:
        size -= 4
    text(ctx, s, 0, 0, size, col, stroke=BLACK, sw=18)
    ctx.restore()


def ring_icon(ctx, x, y, r, k, t):
    if k <= 0:
        return
    sc = ease_out_back(k)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sc, sc)
    ctx.rotate(0.1 * math.sin(t * 2))
    circle(ctx, 0, 0, r + 30, hexc("#000000", 0.35))
    ctx.arc(0, 0, r, 0, 2 * math.pi)
    setc(ctx, BRASS_D)
    ctx.set_line_width(r * 0.34)
    ctx.stroke()
    ctx.arc(-3, -3, r, 0, 2 * math.pi)
    setc(ctx, BRASS)
    ctx.set_line_width(r * 0.24)
    ctx.stroke()
    ctx.arc(-3, -3, r, math.pi * 1.1, math.pi * 1.5)
    setc(ctx, hexc("#fff0b0", 0.8))
    ctx.set_line_width(r * 0.08)
    ctx.stroke()
    ctx.restore()


def dashed(ctx, x0, x1, y, col, k=1.0):
    if k <= 0:
        return
    ctx.save()
    ctx.set_dash([26, 16])
    ctx.move_to(x0, y)
    ctx.line_to(x0 + (x1 - x0) * ease(k), y)
    setc(ctx, col)
    ctx.set_line_width(8)
    ctx.stroke()
    ctx.restore()


def meaning_card(ctx, x, y, label, kind, k, t):
    if k <= 0:
        return
    sc = ease_out_back(k)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sc, sc)
    rrect(ctx, -135, -150 + 10, 270, 300, 40)
    setc(ctx, hexc("#000000", 0.3))
    ctx.fill()
    rrect(ctx, -135, -150, 270, 300, 40)
    setc(ctx, hexc("#fff8ea"))
    ctx.fill()
    ctx.save()
    ctx.translate(0, -40)
    if kind == "cantik":   # bunga
        for i in range(6):
            a = i * math.pi / 3 + t * 0.4
            circle(ctx, 42 * math.cos(a), 42 * math.sin(a), 34, hexc("#ef7aa0"))
        circle(ctx, 0, 0, 30, YELLOW)
    elif kind == "bangsawan":   # bintang
        ctx.save()
        ctx.rotate(0.05 * math.sin(t * 3))
        for i in range(10):
            r = 78 if i % 2 == 0 else 34
            a = -math.pi / 2 + i * math.pi / 5
            (ctx.move_to if i == 0 else ctx.line_to)(r * math.cos(a), r * math.sin(a))
        ctx.close_path()
        setc(ctx, BRASS)
        ctx.fill()
        ctx.restore()
    else:   # jam pasir
        ctx.save()
        ctx.rotate(0.15 * math.sin(t * 1.5))
        ctx.move_to(-48, -70)
        ctx.line_to(48, -70)
        ctx.line_to(6, 0)
        ctx.line_to(48, 70)
        ctx.line_to(-48, 70)
        ctx.line_to(-6, 0)
        ctx.close_path()
        setc(ctx, hexc("#9ad1e8"))
        ctx.fill()
        ph = (t * 0.3) % 1
        ctx.move_to(-40 * (1 - ph), -62 + 60 * ph)
        ctx.line_to(40 * (1 - ph), -62 + 60 * ph)
        ctx.line_to(4, -4)
        ctx.line_to(-4, -4)
        ctx.close_path()
        ctx.move_to(-40 * ph - 4, 62 - 50 * ph)
        ctx.line_to(40 * ph + 4, 62 - 50 * ph)
        ctx.line_to(48, 66)
        ctx.line_to(-48, 66)
        ctx.close_path()
        setc(ctx, hexc("#d9a64a"))
        ctx.fill()
        for yy in (-74, 74):
            rrect(ctx, -60, yy - 8, 120, 16, 8)
            setc(ctx, WOOD_D)
            ctx.fill()
        ctx.restore()
    ctx.restore()
    s = 40
    while text_width(ctx, label, s) > 240:
        s -= 2
    text(ctx, label, 0, 100, s, hexc("#3a2418"))
    ctx.restore()


# ----------------------------------------------------------------- adegan --


def sc_hook(ctx, lt, d, t):
    bg_warm(ctx, t)
    z = 1.08 - 0.06 * ease(lt / d)
    ctx.save()
    ctx.translate(540, 700)
    ctx.scale(z, z)
    ctx.translate(-540, -700)
    person(ctx, 540, 690, 1.1, t, L=255, rings=8)
    ctx.restore()
    headline(ctx, "TELINGA PANJANG", 270, 104, WHITE, k=1.0)
    headline(ctx, "= CANTIK?", 380, 116, YELLOW, k=1.0)


def sc_intro(ctx, lt, d, t):
    bg_warm(ctx, t)
    person(ctx, 540, 700, 1.05, t, L=300, rings=8)
    label_chip(ctx, "Telingaan Aruu", CAP_X, 290, 60, hexc("#7a2f2a"), k=seg(lt, 0.6, 1.1))
    label_chip(ctx, "Dayak Kenyah • Kalimantan Timur", CAP_X, 400, 40, hexc("#2f6b3a"), k=seg(lt, d * 0.3, d * 0.42))
    label_chip(ctx, "+ beberapa kelompok Dayak lain", CAP_X, 480, 34, hexc("#1f5a8a"), k=seg(lt, d * 0.72, d * 0.84))


def sc_pierce(ctx, lt, d, t):
    bg_warm(ctx, t)
    half = d * 0.42
    if lt < half:
        ctx.save()
        z = 1.0 + 0.15 * ease(lt / half)
        ctx.translate(540, 720)
        ctx.scale(z, z)
        ctx.translate(-540, -720)
        baby(ctx, 540, 700, 2.4, t, thread=seg(lt, 0.4, 1.2))
        ctx.restore()
        label_chip(ctx, "Sejak bayi", CAP_X, 300, 60, hexc("#7a2f2a"), k=seg(lt, 0.1, 0.5))
        label_chip(ctx, "ditindik, lalu diberi benang", CAP_X, 410, 36, hexc("#1f5a8a"), k=seg(lt, 0.5, 0.9))
    else:
        l2 = lt - half
        ring_icon(ctx, 540, 720, 170, seg(l2, 0, 0.45), t)
        label_chip(ctx, "Belaong", CAP_X, 300, 64, hexc("#8f6618"), k=seg(l2, 0.25, 0.6))
        label_chip(ctx, "anting tembaga", CAP_X, 410, 40, hexc("#3a2418"), k=seg(l2, 0.5, 0.85))


def sc_grow(ctx, lt, d, t):
    bg_warm(ctx, t)
    k = ease(seg(lt, 0.2, d * 0.85))
    n = 1 + int(7 * k)
    L = 40 + 260 * k
    ctx.save()
    ctx.translate(540, 520)
    ctx.scale(1.35, 1.35)
    ctx.translate(-540, -520)
    person(ctx, 540, 470, 1.0, t, L=L, rings=n)
    ctx.restore()
    # penggaris di samping telinga kanan
    x0 = 540 + 1.35 * 120 + 70
    y0 = 520 + 1.35 * (470 - 520 + 14)
    yl = y0 + 1.35 * (L + 30 + n * 9)
    ctx.move_to(x0, y0)
    ctx.line_to(x0, yl)
    setc(ctx, WHITE)
    ctx.set_line_width(8)
    ctx.stroke()
    for yy in (y0, yl):
        ctx.move_to(x0 - 20, yy)
        ctx.line_to(x0 + 20, yy)
        ctx.stroke()
    label_chip(ctx, f"+{n} anting", 260, 300, 50, hexc("#8f6618"))


def sc_rule(ctx, lt, d, t):
    bg_warm(ctx, t)
    s = 0.78
    # perempuan (kiri) dan laki-laki (kanan)
    yh = 560
    person(ctx, 290, yh, s, t, L=290, rings=8)
    person(ctx, 790, yh, s, t, L=110, rings=4, man=True, smile=0.0)
    chest = yh + s * 330
    shoulder = yh + s * 135
    kf = seg(lt, d * 0.2, d * 0.4)
    km = seg(lt, d * 0.62, d * 0.8)
    dashed(ctx, 60, 520, chest, YELLOW, kf)
    dashed(ctx, 560, 1020, shoulder, hexc("#9ad1ff"), km)
    label_chip(ctx, "Perempuan: sampai dada", 290, 300, 36, hexc("#26466e"), k=kf)
    label_chip(ctx, "Laki-laki: tak lewat bahu", 790, 390, 36, hexc("#7a2f2a"), k=km)


def sc_meaning(ctx, lt, d, t):
    bg_warm(ctx, t)
    person(ctx, 540, 760, 0.8, t, L=290, rings=8)
    meaning_card(ctx, 220, 420, "Kecantikan", "cantik", seg(lt, d * 0.12, d * 0.3), t)
    meaning_card(ctx, 540, 380, "Bangsawan", "bangsawan", seg(lt, d * 0.38, d * 0.55), t)
    meaning_card(ctx, 860, 420, "Kesabaran", "sabar", seg(lt, d * 0.7, d * 0.86), t)


def sc_now(ctx, lt, d, t):
    dim = 0.55 * ease(seg(lt, 0, d * 0.5))
    bg_warm(ctx, t, dim=dim)
    person(ctx, 540, 700, 1.05, t, L=300, rings=8)
    # cahaya hangat di sekitar tetua
    g = cairo.RadialGradient(540, 700, 80, 540, 700, 520)
    g.add_color_stop_rgba(0, 1, 0.85, 0.5, 0.25 * dim / 0.55)
    g.add_color_stop_rgba(1, 1, 0.85, 0.5, 0)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(g)
    ctx.fill()
    label_chip(ctx, "Kini makin jarang", CAP_X, 300, 54, hexc("#555048"), k=seg(lt, 0.2, 0.6))
    label_chip(ctx, "dijaga para tetua", CAP_X, 400, 44, hexc("#8f6618"), k=seg(lt, d * 0.5, d * 0.7))


def sc_end(ctx, lt, d, t):
    bg_warm(ctx, t)
    person(ctx, 540, 700, 1.05, t, L=300, rings=8)
    label_chip(ctx, "Pernah lihat langsung?", CAP_X, 300, 50, hexc("#7a3fb0"), k=seg(lt, 0.1, 0.5))
    label_chip(ctx, "Tulis di komentar!", CAP_X, 410, 42, hexc("#1f5a8a"), k=seg(lt, d * 0.4, d * 0.6))


SCENE_FNS = {n[3:]: f for n, f in dict(globals()).items()
             if n.startswith("sc_") and callable(f) and f.__module__ == __name__}

if __name__ == "__main__":
    run(Episode(15, SCENES, SCENE_FNS, HERE / "telinga_panjang_shorts.mp4", voice_spans=VOICE_SPANS,
                music_key=5, style="v2", title_card=TITLE_CARD))
