#!/usr/bin/env python3
"""Kok Bisa? #12 - Mitos atau Fakta: primata yang gigitannya berbisa? (format pendek ~25 detik)

Uji coba format baru: 1 fakta, 20-25 detik, "Mitos atau Fakta?".

Fakta: Wikipedia EN "Slow loris" (gigitan berbisa unik di antara primata; kelenjar brakial di
lengan dijilat, sekresi aktif saat bercampur ludah; gigitan menyebabkan bengkak yang menyakitkan),
"Nycticebus kayan" (kukang Kayan; sebaran sampai Sungai Mahakam, Kalimantan Timur),
"Bornean slow loris", Wikipedia ID "Kukang" (dilindungi sejak 1973, PP 7/1999, UU 5/1990:
dilarang diperdagangkan & dipelihara).

Pakai:  python3 make_video.py | --voice narasi.mp3 | --preview preview.png
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from kokbisa_engine import *  # noqa: E402,F401,F403

SCENES = [
    ("hook", "Ada primata yang gigitannya [berbisa]. Mitos atau fakta?"),
    ("think", "Jawab dulu di [komentar]!"),
    ("reveal", "[Fakta]! Namanya kukang, dan ada di hutan Kalimantan Timur."),
    ("gland", "Kukang menjilat [kelenjar] di sikunya. Cairannya bercampur ludah, lalu jadi bisa."),
    ("bite", "Gigitannya bikin [bengkak] dan sakit."),
    ("protect", "Jadi kukang bukan hewan peliharaan. Kukang [dilindungi] undang-undang!"),
    ("end", "[Subscribe] untuk tebakan berikutnya!"),
]
TITLE_CARD = ("MITOS ATAU FAKTA?", "PRIMATA BERBISA!")
# Waktu bicara tiap kalimat (detik) pada narasi ElevenLabs "Bagas" (narasi_bagas.mp3),
# diukur dari jeda/hening di file audio (ffmpeg silencedetect).
VOICE_SPANS = [
    (0.00, 3.76), (4.13, 5.21), (5.84, 9.92), (10.36, 15.41), (15.71, 18.03),
    (18.31, 22.47), (22.88, 24.71),
]

FUR = hexc("#c89a62")
FUR_D = hexc("#8a5f34")
FUR_L = hexc("#ecd2a8")
MASK = hexc("#4a2c16")
VENOM = hexc("#a64ad9")


# ---------------------------------------------------------------- elemen --


def sky_grad(ctx, top, bot, y0=0, y1=H):
    g = cairo.LinearGradient(0, y0, 0, y1)
    g.add_color_stop_rgba(0, *top)
    g.add_color_stop_rgba(1, *bot)
    ctx.rectangle(0, y0, W, y1 - y0)
    ctx.set_source(g)
    ctx.fill()


def headline(ctx, s, y, size, col, k=1.0):
    if k <= 0:
        return
    sc = ease_out_back(k)
    ctx.save()
    ctx.translate(CAP_X, y)
    ctx.scale(sc, sc)
    while text_width(ctx, s, size) > CAP_MAXW - 60:
        size -= 4
    text(ctx, s, 0, 0, size, col, stroke=BLACK, sw=18)
    ctx.restore()


def night_forest(ctx, t, glow=0.0):
    sky_grad(ctx, hexc("#06122a"), hexc("#1b3a3a"))
    circle(ctx, 820, 330, 70, hexc("#f4f0d0", 0.9))
    circle(ctx, 820, 330, 120, hexc("#f4f0d0", 0.08))
    random.seed(1)
    for i in range(40):
        circle(ctx, random.uniform(0, W), random.uniform(220, 700), 2.5,
               hexc("#ffffff", 0.3 + 0.3 * math.sin(t * 2 + i)))
    random.seed(5)
    for layer in range(3):
        c = mix(hexc("#0a1f1a"), hexc("#1e4a3a"), layer / 2)
        for i in range(8):
            circle(ctx, random.uniform(-80, W + 80), random.uniform(700, 1100) + layer * 120,
                   random.uniform(140, 220), c)
    # kunang-kunang
    for i in range(10):
        random.seed(40 + i)
        x = random.uniform(80, W - 80) + 40 * math.sin(t * 0.7 + i)
        y = random.uniform(500, 1400) + 30 * math.cos(t * 0.9 + i)
        circle(ctx, x, y, 14, hexc("#e8ff8a", 0.12))
        circle(ctx, x, y, 5, hexc("#e8ff8a", 0.7 + 0.3 * math.sin(t * 5 + i)))


def branch(ctx, y, t, x0=-40, x1=W + 40):
    ctx.move_to(x0, y + 30)
    ctx.curve_to(W * 0.3, y - 20, W * 0.6, y + 40, x1, y - 10)
    setc(ctx, hexc("#3a2414"))
    ctx.set_line_width(56)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()
    for i in range(5):
        leafx = 120 + i * 220
        ctx.save()
        ctx.translate(leafx, y - 10 + 8 * math.sin(t + i))
        ctx.rotate(-0.6 + 0.3 * (i % 2))
        ctx.scale(1, 0.4)
        circle(ctx, 60, 0, 60, hexc("#2f6b3a"))
        ctx.restore()


def kukang(ctx, x, y, s, t, mood="normal", arm_up=0.0, lick=0.0, mouth=0.0, blink=True, look=0.0):
    """Kukang duduk; (x, y) = titik dudukan di dahan."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    breathe = 1 + 0.015 * math.sin(t * 2)
    # badan
    ctx.save()
    ctx.scale(1, breathe)
    ctx.save()
    ctx.scale(1.0, 1.15)
    circle(ctx, 0, -150, 150, FUR)
    ctx.restore()
    ctx.save()
    ctx.scale(0.75, 0.9)
    circle(ctx, 0, -150, 120, FUR_L)
    ctx.restore()
    ctx.restore()
    # garis punggung
    ctx.move_to(0, -330)
    ctx.line_to(0, -250)
    setc(ctx, FUR_D)
    ctx.set_line_width(14)
    ctx.stroke()
    # kaki memegang dahan
    for side in (-1, 1):
        circle(ctx, side * 100, -10, 46, FUR_D)
        for j in range(3):
            circle(ctx, side * (80 + j * 22), 22, 14, hexc("#d9a6a0"))
    # lengan kiri (biasa)
    ctx.move_to(-110, -200)
    ctx.curve_to(-170, -130, -150, -60, -110, -20)
    setc(ctx, FUR_D)
    ctx.set_line_width(56)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()
    # lengan kanan (bisa diangkat ke atas kepala, siku dekat mulut)
    a = ease(arm_up)
    ex, ey = 150 + 20 * a, -150 - 140 * a        # siku (naik ke samping mulut)
    hx, hy = 130 - 10 * a, -40 - 520 * a         # tangan (di atas kepala)
    elbow = (ex, ey)

    def draw_arm():
        ctx.move_to(110, -220)
        ctx.line_to(ex, ey)
        ctx.line_to(hx, hy)
        ctx.set_line_width(56)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        setc(ctx, FUR_D)
        ctx.stroke()
        circle(ctx, hx, hy, 30, hexc("#d9a6a0"))
    if a < 0.3:
        draw_arm()
    # kepala
    hy0 = -380 + 6 * math.sin(t * 1.5)
    ctx.save()
    ctx.translate(look * 20, hy0)
    ctx.rotate(0.25 * lick)
    circle(ctx, 0, 0, 140, FUR)
    # telinga kecil
    for side in (-1, 1):
        circle(ctx, side * 112, -86, 30, FUR_D)
        circle(ctx, side * 112, -86, 16, hexc("#d9a6a0"))
    # topeng wajah: lingkar mata gelap + garis putih di tengah
    for side in (-1, 1):
        ctx.save()
        ctx.translate(side * 54, -10)
        ctx.rotate(side * 0.25)
        ctx.scale(1, 1.25)
        circle(ctx, 0, 0, 58, MASK)
        ctx.restore()
    ctx.move_to(-14, -140)
    ctx.line_to(14, -140)
    ctx.line_to(12, 30)
    ctx.line_to(-12, 30)
    ctx.close_path()
    setc(ctx, hexc("#f4ead8"))
    ctx.fill()
    # mata besar berkilau
    bl = 1.0
    if blink:
        ph = ((t + 1.5) % 3.7)
        if ph < 0.12:
            bl = 0.15
    for side in (-1, 1):
        ctx.save()
        ctx.translate(side * 54, -4)
        ctx.scale(1, bl)
        circle(ctx, 0, 0, 40, hexc("#2a1404"))
        circle(ctx, 0, 0, 34, hexc("#a86a1a") if mood != "angry" else hexc("#c0392b"))
        circle(ctx, 4 * look, 2, 22, BLACK)
        circle(ctx, -12, -14, 10, hexc("#ffffff", 0.9))
        circle(ctx, 10, 10, 5, hexc("#ffffff", 0.7))
        ctx.restore()
        if mood == "angry":
            ctx.move_to(side * 20, -58)
            ctx.line_to(side * 90, -78)
            setc(ctx, MASK)
            ctx.set_line_width(12)
            ctx.stroke()
    # hidung + mulut
    circle(ctx, 0, 52, 16, hexc("#3a2010"))
    if mouth > 0:
        ctx.save()
        ctx.translate(0, 88)
        ctx.scale(1, 0.6 + 0.6 * mouth)
        circle(ctx, 0, 0, 30, hexc("#5a1a1a"))
        ctx.restore()
        for side in (-1, 1):
            ctx.move_to(side * 14, 72)
            ctx.line_to(side * 8, 72 + 22 * mouth)
            ctx.line_to(side * 2, 72)
            setc(ctx, WHITE)
            ctx.fill()
    else:
        ctx.move_to(-20, 74)
        ctx.curve_to(-8, 86, 8, 86, 20, 74)
        setc(ctx, hexc("#3a2010"))
        ctx.set_line_width(5)
        ctx.stroke()
    if lick > 0:
        ctx.save()
        ctx.translate(16, 84)
        ctx.rotate(0.5)
        rrect(ctx, -14, 0, 28, 40 * lick, 14)
        setc(ctx, hexc("#e58a9a"))
        ctx.fill()
        ctx.restore()
    ctx.restore()
    if a >= 0.3:
        draw_arm()
    ctx.restore()
    return (x + elbow[0] * s, y + elbow[1] * s)


def answer_buttons(ctx, t, k, pick=None, y=520):
    if k <= 0:
        return
    for i, (lbl, col) in enumerate((("MITOS", RED), ("FAKTA", GREEN))):
        x = 300 + i * 360
        sc = ease_out_back(k) * (1 + 0.05 * math.sin(t * 6 + i * math.pi))
        dim = pick is not None and pick != lbl
        if pick == lbl:
            sc *= 1.2
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(sc, sc)
        rrect(ctx, -150, -60 + 10, 300, 120, 40)
        setc(ctx, hexc("#000000", 0.35))
        ctx.fill()
        rrect(ctx, -150, -60, 300, 120, 40)
        setc(ctx, mix(col, hexc("#333333"), 0.7) if dim else col)
        ctx.fill()
        text(ctx, lbl, 0, 0, 60, WHITE)
        ctx.restore()


def stamp(ctx, s, x, y, k, col, size=150, rot=-0.18):
    if k <= 0:
        return
    sc = 2.2 - 1.2 * ease(k)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(sc, sc)
    w = text_width(ctx, s, size) + 80
    rrect(ctx, -w / 2, -size * 0.75, w, size * 1.5, 30)
    setc(ctx, (col[0], col[1], col[2], 0.95 * min(1, k * 2)))
    ctx.set_line_width(16)
    ctx.stroke()
    text(ctx, s, 0, 0, size, (col[0], col[1], col[2], min(1, k * 2)))
    ctx.restore()


# ----------------------------------------------------------------- adegan --


def sc_hook(ctx, lt, d, t):
    ctx.save()
    z = 1.35 - 0.2 * ease(lt / d)
    ctx.translate(540, 760)
    ctx.scale(z, z)
    ctx.translate(-540, -760)
    night_forest(ctx, t)
    branch(ctx, 1160, t)
    kukang(ctx, 540, 1150, 0.85, t, look=math.sin(t * 1.2))
    ctx.restore()
    headline(ctx, "PRIMATA BERBISA?", 300, 110, YELLOW, k=clamp(lt / 0.25 + 0.6))
    answer_buttons(ctx, t, seg(lt, d * 0.45, d * 0.65), y=440)


def sc_think(ctx, lt, d, t):
    night_forest(ctx, t)
    branch(ctx, 1160, t)
    kukang(ctx, 540, 1150, 0.85, t, look=math.sin(t * 3))
    answer_buttons(ctx, t, 1.0, y=440)
    n = 3 - int(clamp(lt / d) * 3 - 1e-6)
    ph = (lt / d * 3) % 1
    ctx.save()
    ctx.translate(540, 600)
    ctx.scale(1.3 - 0.3 * ease(ph), 1.3 - 0.3 * ease(ph))
    circle(ctx, 0, 0, 80, hexc("#000000", 0.6))
    text(ctx, str(max(1, n)), 0, 0, 120, WHITE)
    ctx.restore()
    label_chip(ctx, "Tulis di komentar!", CAP_X, 300, 46, hexc("#1f5a8a"))


def sc_reveal(ctx, lt, d, t):
    night_forest(ctx, t)
    # kilat hijau
    k = seg(lt, 0, 0.35)
    if k < 1:
        ctx.rectangle(0, 0, W, H)
        setc(ctx, hexc("#2fb463", 0.5 * (1 - k)))
        ctx.fill()
    branch(ctx, 1160, t)
    kukang(ctx, 540, 1150, 0.85, t)
    answer_buttons(ctx, t, 1.0, pick="FAKTA", y=440)
    stamp(ctx, "FAKTA!", 540, 600, seg(lt, 0.05, 0.45), GREEN, size=100)
    label_chip(ctx, "Kukang • hutan Kalimantan Timur", CAP_X, 300, 42, hexc("#2f6b3a"), k=seg(lt, d * 0.4, d * 0.6))


def sc_gland(ctx, lt, d, t):
    night_forest(ctx, t)
    ctx.save()
    z = 1.25 + 0.15 * ease(lt / d)
    ctx.translate(540, 800)
    ctx.scale(z, z)
    ctx.translate(-540, -800)
    branch(ctx, 1160, t)
    up = seg(lt, 0.1, d * 0.35)
    lk = seg(lt, d * 0.3, d * 0.45) * (0.6 + 0.4 * math.sin(t * 10))
    ex, ey = kukang(ctx, 540, 1150, 0.9, t, arm_up=up, lick=lk)
    ctx.restore()
    # sorotan siku (koordinat layar)
    sx = 540 + (ex - 540) * z
    sy = 800 + (ey - 800) * z
    kg = seg(lt, d * 0.25, d * 0.4)
    if kg > 0:
        ctx.arc(sx, sy, 70 * ease_out_back(kg), 0, 2 * math.pi)
        setc(ctx, YELLOW)
        ctx.set_line_width(10)
        ctx.stroke()
        label_chip(ctx, "kelenjar siku", sx + 190, sy - 60, 40, hexc("#a86a1a"), k=kg)
    # rumus: kelenjar + ludah = bisa
    kf = seg(lt, d * 0.55, d * 0.8)
    if kf > 0:
        ctx.save()
        ctx.translate(CAP_X, 300)
        ctx.scale(ease_out_back(kf), ease_out_back(kf))
        rrect(ctx, -400, -70, 800, 140, 40)
        setc(ctx, hexc("#000000", 0.6))
        ctx.fill()
        circle(ctx, -300, 0, 40, hexc("#f2d08a"))
        text(ctx, "+", -210, 0, 70, WHITE)
        circle(ctx, -120, 0, 40, hexc("#9ad8ff"))
        text(ctx, "=", -30, 0, 70, WHITE)
        circle(ctx, 60, 0, 46 + 4 * math.sin(t * 8), VENOM)
        text(ctx, "BISA", 230, 0, 64, hexc("#e0b0ff"))
        ctx.restore()


def sc_bite(ctx, lt, d, t):
    night_forest(ctx, t)
    ctx.rectangle(0, 0, W, H)
    setc(ctx, hexc("#3a0a2a", 0.35))
    ctx.fill()
    ctx.save()
    z = 1.7
    ctx.translate(540, 700)
    ctx.scale(z, z)
    ctx.translate(-540, -700)
    kukang(ctx, 540, 1150, 0.85, t, mood="angry", mouth=seg(lt, 0.05, 0.35))
    ctx.restore()
    # kilau bisa di gigi
    for i in range(8):
        ph = (t * 1.2 + i / 8) % 1
        circle(ctx, 540 + 140 * math.sin(i * 2.3), 640 - 160 * ph, 10, hexc("#c070ff", 0.8 * (1 - ph)))
    k = seg(lt, d * 0.4, d * 0.65)
    label_chip(ctx, "Bengkak", 300, 300, 52, RED, k=k)
    label_chip(ctx, "Sakit", 760, 300, 52, RED, k=seg(lt, d * 0.55, d * 0.75))


def sc_protect(ctx, lt, d, t):
    half = d * 0.45
    if lt < half:
        sky_grad(ctx, hexc("#3a3a40"), hexc("#1a1a20"))
        kukang(ctx, 540, 1150, 0.85, t, blink=False)
        # kandang
        for i in range(9):
            x = 200 + i * 85
            ctx.move_to(x, 330)
            ctx.line_to(x, 1080)
        setc(ctx, hexc("#b0b0b8"))
        ctx.set_line_width(12)
        ctx.stroke()
        ctx.rectangle(180, 320, 720, 24)
        ctx.rectangle(180, 1070, 720, 24)
        ctx.fill()
        check(ctx, 540, 640, 140, seg(lt, 0.2, half * 0.8), ok=False)
        label_chip(ctx, "Bukan hewan peliharaan", CAP_X, 250 + 40, 46, RED, k=seg(lt, 0.15, 0.5))
    else:
        night_forest(ctx, t)
        branch(ctx, 1160, t)
        kukang(ctx, 540, 1150, 0.85, t)
        kk = seg(lt, half, half + 0.5)
        stamp(ctx, "DILINDUNGI", 540, 420, kk, YELLOW, size=78, rot=-0.06)
        label_chip(ctx, "UU No. 5 Tahun 1990", CAP_X, 580, 40, hexc("#1f5a8a"), k=seg(lt, half + 0.3, half + 0.7))


def sc_end(ctx, lt, d, t):
    night_forest(ctx, t)
    branch(ctx, 1160, t)
    kukang(ctx, 540, 1150, 0.85, t, arm_up=0.5 + 0.2 * math.sin(t * 6))
    answer_buttons(ctx, t, seg(lt, 0.1, 0.5), y=440)
    label_chip(ctx, "Tebakan berikutnya?", CAP_X, 300, 48, hexc("#7a3fb0"), k=seg(lt, 0.2, 0.6))


SCENE_FNS = {n[3:]: f for n, f in dict(globals()).items()
             if n.startswith("sc_") and callable(f) and f.__module__ == __name__}

if __name__ == "__main__":
    run(Episode(12, SCENES, SCENE_FNS, HERE / "kukang_shorts.mp4", voice_spans=VOICE_SPANS,
                music_key=3, style="v2", title_card=TITLE_CARD))
