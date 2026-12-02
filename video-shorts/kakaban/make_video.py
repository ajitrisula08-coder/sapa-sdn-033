#!/usr/bin/env python3
"""Kok Bisa? #11 - Danau Kakaban: berenang bareng ubur-ubur yang tidak menyengat (2D, standar v2)

Fakta: Wikipedia EN "Kakaban" (Kep. Derawan, Kaltim; atol terangkat Pleistosen akhir-Holosen;
danau payau anchialine terhubung laut lewat batu berpori & retak + air hujan; 4 jenis ubur-ubur
Aurelia sp., Tripedalia cystophora, Mastigias cf. papua, Cassiopea ornata; sel penyengat tidak
mampu melukai manusia tapi tetap menyengat mangsa; danau serupa di Palau dan Siargao, Filipina),
Wikipedia ID "Pulau Kakaban" (Kec. Derawan, Kab. Berau), Wikipedia EN "Jellyfish Lake" &
"Mastigias" (ubur-ubur emas bersimbiosis dengan alga zooxanthellae yang berfotosintesis).

Pakai:  python3 make_video.py | --voice narasi.mp3 | --preview preview.png
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from kokbisa_engine import *  # noqa: E402,F401,F403

SCENES = [
    ("hook", "Berenang bareng ribuan [ubur-ubur]? Aman!"),
    ("name", "Kok bisa? Ini [Danau Kakaban], danau di tengah pulau, di Kepulauan Derawan, Berau."),
    ("brack", "Airnya [payau]: campuran air hujan dan air laut yang merembes lewat celah batu karang."),
    ("uplift", "Dulu pulau ini terumbu karang yang [terangkat], sehingga air laut terperangkap di dalamnya."),
    ("four", "Di danau ini hidup [empat jenis] ubur-ubur."),
    ("sting", "Mereka tetap punya sel penyengat, tapi terlalu [lemah] untuk melukai manusia."),
    ("algae", "Ubur-ubur emasnya bahkan membawa [alga] di tubuhnya, yang membuat makanan dari sinar matahari."),
    ("upside", "Ada juga ubur-ubur [terbalik], tentakelnya menghadap ke atas!"),
    ("rare", "Danau ubur-ubur seperti ini [langka]. Yang mirip ada di Palau dan Filipina."),
    ("end", "Mau berenang bareng ubur-ubur? Tulis di komentar, dan [subscribe] Kok Bisa Kaltim!"),
]
TITLE_CARD = ("KOK BISA UBUR-UBUR", "NGGAK MENYENGAT?")
# Waktu bicara tiap kalimat (detik) pada narasi ElevenLabs "Bagas" (narasi_bagas.mp3),
# diukur dari jeda/hening di file audio (ffmpeg silencedetect).
VOICE_SPANS = [
    (0.00, 2.94), (3.29, 9.01), (9.48, 14.44), (14.84, 19.53), (19.95, 22.38),
    (22.75, 26.67), (27.07, 32.10), (32.47, 35.90), (36.21, 40.60), (40.96, 45.28),
]

LAKE_TOP = hexc("#3fa89a")
LAKE_BOT = hexc("#0d3a40")
GOLD = hexc("#f2b33a")
GOLD_D = hexc("#b8761a")
MOON = hexc("#e8f2ff", 0.55)
SEA = hexc("#1f7ab8")


# ---------------------------------------------------------------- elemen --


def sky_grad(ctx, top, bot, y0=0, y1=H):
    g = cairo.LinearGradient(0, y0, 0, y1)
    g.add_color_stop_rgba(0, *top)
    g.add_color_stop_rgba(1, *bot)
    ctx.rectangle(0, y0, W, y1 - y0)
    ctx.set_source(g)
    ctx.fill()


def light_rays(ctx, x, y, t, k=1.0, col=(1.0, 0.95, 0.75)):
    ctx.save()
    ctx.translate(x, y)
    for i in range(9):
        a = 1.0 + i * 0.15 + 0.05 * math.sin(t * 0.6 + i)
        al = (0.06 + 0.04 * math.sin(t * 1.3 + i)) * k
        ctx.move_to(0, 0)
        ctx.line_to(2600 * math.cos(a - 0.04), 2600 * math.sin(a - 0.04))
        ctx.line_to(2600 * math.cos(a + 0.04), 2600 * math.sin(a + 0.04))
        ctx.close_path()
        setc(ctx, (col[0], col[1], col[2], max(0.0, al)))
        ctx.fill()
    ctx.restore()


def headline(ctx, s, y, size, col, k=1.0):
    if k <= 0:
        return
    sc = ease_out_back(k)
    ctx.save()
    ctx.translate(CAP_X, y)
    ctx.scale(sc, sc)
    while text_width(ctx, s, size) > CAP_MAXW:
        size -= 4
    text(ctx, s, 0, 0, size, col, stroke=BLACK, sw=18)
    ctx.restore()


def push(ctx, lt, d, amt=0.12, cx=W / 2, cy=900):
    z = 1 + amt * ease(lt / d)
    ctx.translate(cx, cy)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def underwater(ctx, t, warm=0.0):
    sky_grad(ctx, mix(LAKE_TOP, hexc("#6ac8a0"), warm), LAKE_BOT)
    light_rays(ctx, 600, -200, t, 1.3)
    # partikel melayang
    random.seed(3)
    for i in range(40):
        x = (random.uniform(0, W) + t * 8) % W
        y = (random.uniform(0, H) - t * 12 * random.uniform(0.5, 1.5)) % H
        circle(ctx, x, y, random.uniform(2, 5), hexc("#ffffff", 0.25))
    # dasar alga Halimeda
    random.seed(8)
    for i in range(26):
        x = random.uniform(-20, W + 20)
        base = 1500 + random.uniform(0, 120)
        for j in range(5):
            circle(ctx, x + 8 * math.sin(t * 1.2 + i + j), base - j * 34, 20 - j * 2, hexc("#3a8a4a", 0.8))


def golden(ctx, x, y, s, t, ph=0.0):
    """Ubur-ubur emas (Mastigias) dengan denyut."""
    pulse = 1 + 0.08 * math.sin(t * 4 + ph)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    # lengan mulut
    for i in range(8):
        dx = (i - 3.5) * 14
        ctx.move_to(dx, 20)
        L = 120 + 20 * (i % 3)
        ctx.curve_to(dx + 14 * math.sin(t * 3 + i + ph), 20 + L * 0.4, dx - 14 * math.sin(t * 3 + i + ph), 20 + L * 0.7, dx * 0.6, 20 + L)
        setc(ctx, hexc("#f5d080", 0.85))
        ctx.set_line_width(14)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()
    ctx.save()
    ctx.scale(pulse, 1 / pulse)
    ctx.move_to(-100, 30)
    ctx.curve_to(-110, -90, 110, -90, 100, 30)
    ctx.curve_to(60, 10, -60, 10, -100, 30)
    g = cairo.RadialGradient(-20, -40, 10, 0, -10, 120)
    g.add_color_stop_rgba(0, *hexc("#ffe7a0", 0.95))
    g.add_color_stop_rgba(1, *hexc("#e09a2a", 0.85))
    ctx.set_source(g)
    ctx.fill()
    ctx.restore()
    circle(ctx, -30, -40, 14, hexc("#ffffff", 0.45))
    ctx.restore()


def moonjelly(ctx, x, y, s, t, ph=0.0):
    """Ubur-ubur bulan (Aurelia), bening dengan 4 cincin."""
    pulse = 1 + 0.07 * math.sin(t * 3.2 + ph)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s * pulse, s / pulse)
    ctx.save()
    ctx.scale(1, 0.45)
    circle(ctx, 0, 0, 130, hexc("#e8f2ff", 0.38))
    ctx.arc(0, 0, 130, 0, 2 * math.pi)
    setc(ctx, hexc("#ffffff", 0.7))
    ctx.set_line_width(4)
    ctx.stroke()
    for i in range(4):
        a = i * math.pi / 2 + 0.6
        ctx.save()
        ctx.translate(42 * math.cos(a), 42 * math.sin(a))
        ctx.arc(0, 0, 26, 0, 2 * math.pi)
        setc(ctx, hexc("#c8a0e8", 0.8))
        ctx.set_line_width(9)
        ctx.stroke()
        ctx.restore()
    ctx.restore()
    for i in range(14):
        a = math.pi * i / 13
        ctx.move_to(-130 * math.cos(a), 0)
        ctx.line_to(-130 * math.cos(a) + 6 * math.sin(t * 3 + i), 40)
    setc(ctx, hexc("#ffffff", 0.5))
    ctx.set_line_width(2)
    ctx.stroke()
    ctx.restore()


def boxjelly(ctx, x, y, s, t):
    """Tripedalia: kecil seujung jari, bentuk kotak."""
    ctx.save()
    ctx.translate(x, y + 6 * math.sin(t * 5))
    ctx.scale(s, s)
    rrect(ctx, -30, -40, 60, 60, 14)
    setc(ctx, hexc("#dff4ff", 0.6))
    ctx.fill()
    for dx in (-26, -9, 9, 26):
        ctx.move_to(dx, 20)
        ctx.line_to(dx + 5 * math.sin(t * 6 + dx), 70)
    setc(ctx, hexc("#ffffff", 0.7))
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()


def upside(ctx, x, y, s, t):
    """Cassiopea: berbaring terbalik di dasar, tentakel ke atas."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.save()
    ctx.scale(1, 0.3)
    circle(ctx, 0, 0, 110, hexc("#9ab07a"))
    ctx.restore()
    for i in range(8):
        a = -math.pi + (i + 0.5) * math.pi / 8
        bx, by = 70 * math.cos(a), -10
        tx = 120 * math.cos(a) + 10 * math.sin(t * 2 + i)
        ty = -60 - 90 * abs(math.sin(a)) + 6 * math.sin(t * 3 + i)
        ctx.move_to(bx, by)
        ctx.curve_to(bx, ty * 0.5, tx, ty * 0.8, tx, ty)
        setc(ctx, hexc("#7a9a5a"))
        ctx.set_line_width(16)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()
        for j in range(3):
            circle(ctx, tx + (j - 1) * 14, ty - 6, 12, hexc("#c8e0a0"))
    ctx.restore()


def snorkeler(ctx, x, y, s, t):
    """Anak berenang (snorkel) dilihat dari samping."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    kick = math.sin(t * 6)
    # kaki + fin
    for side, ph in ((-1, 0), (1, math.pi)):
        k = math.sin(t * 6 + ph)
        ctx.move_to(-120, 0)
        ctx.line_to(-230, 10 + 25 * k)
        setc(ctx, SKIN)
        ctx.set_line_width(26)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()
        ctx.move_to(-230, 10 + 25 * k)
        ctx.line_to(-300, -10 + 40 * k)
        ctx.line_to(-300, 40 + 40 * k)
        ctx.close_path()
        setc(ctx, hexc("#ff7a3a"))
        ctx.fill()
    # badan
    rrect(ctx, -130, -36, 190, 72, 36)
    setc(ctx, SHIRT)
    ctx.fill()
    # lengan
    ctx.move_to(20, -10)
    ctx.line_to(130, 20 + 20 * kick)
    setc(ctx, SKIN)
    ctx.set_line_width(22)
    ctx.stroke()
    # kepala + masker + snorkel
    circle(ctx, 100, -14, 44, SKIN)
    ctx.arc(80, -40, 46, math.pi, 1.9 * math.pi)
    setc(ctx, hexc("#2a1a10"))
    ctx.fill()
    rrect(ctx, 110, -34, 46, 34, 10)
    setc(ctx, hexc("#8ad8ff", 0.9))
    ctx.fill()
    ctx.move_to(90, -50)
    ctx.line_to(90, -120)
    setc(ctx, hexc("#ffd23f"))
    ctx.set_line_width(12)
    ctx.stroke()
    ctx.restore()


def island_section(ctx, cx, top, w, t, lake_k=1.0, rise=0.0, cracks=0.0, rain=0.0):
    """Penampang pulau karang dengan danau di tengah. rise: 0 = karang di bawah laut, 1 = terangkat."""
    sea = 1000
    off = (1 - rise) * 330
    ctx.rectangle(0, sea, W, H - sea)
    g = cairo.LinearGradient(0, sea, 0, H)
    g.add_color_stop_rgba(0, *SEA)
    g.add_color_stop_rgba(1, *hexc("#0a2a4a"))
    ctx.set_source(g)
    ctx.fill()
    x0, x1 = cx - w / 2, cx + w / 2
    ly = top + 40 + off
    ctx.save()
    ctx.translate(0, off)
    ctx.move_to(x0 - 160, H)
    ctx.line_to(x0, top + 50)
    ctx.curve_to(x0 + 10, top + 10, x0 + 40, top, x0 + 80, top)
    ctx.line_to(x1 - 80, top)
    ctx.curve_to(x1 - 40, top, x1 - 10, top + 10, x1, top + 50)
    ctx.line_to(x1 + 160, H)
    ctx.close_path()
    g = cairo.LinearGradient(0, top, 0, H)
    g.add_color_stop_rgba(0, *hexc("#d9c49a"))
    g.add_color_stop_rgba(1, *hexc("#8a7450"))
    ctx.set_source(g)
    ctx.fill()
    # lubang-lubang batu karang berpori
    random.seed(4)
    for i in range(40):
        circle(ctx, random.uniform(x0 - 60, x1 + 60), random.uniform(top + 60, H), random.uniform(4, 10), hexc("#6a5a3a", 0.5))
    # cekungan danau
    bx0, bx1 = x0 + 150, x1 - 150
    ctx.move_to(bx0, top + 2)
    ctx.curve_to(bx0 + 40, top + 260, bx1 - 40, top + 260, bx1, top + 2)
    ctx.close_path()
    setc(ctx, hexc("#9a8460"))
    ctx.fill()
    for i in range(5):
        circle(ctx, x0 + 40 + i * 24, top - 14 - 8 * (i % 2), 34, hexc("#2f7a3a"))
        circle(ctx, x1 - 40 - i * 24, top - 14 - 8 * (i % 2), 34, hexc("#2f7a3a"))
    ctx.restore()
    if lake_k > 0:
        ctx.save()
        ctx.translate(0, off)
        ctx.move_to(bx0 + 4, top + 12)
        ctx.curve_to(bx0 + 44, top + 250, bx1 - 44, top + 250, bx1 - 4, top + 12)
        ctx.close_path()
        g = cairo.LinearGradient(0, top, 0, top + 220)
        g.add_color_stop_rgba(0, *hexc("#4fc0a8", 0.95 * lake_k))
        g.add_color_stop_rgba(1, *hexc("#1a6a6a", 0.95 * lake_k))
        ctx.set_source(g)
        ctx.fill()
        for i in range(5):
            golden(ctx, bx0 + 90 + i * 70, top + 90 + 20 * (i % 2), 0.18 * lake_k, t, i)
        ctx.restore()
    if cracks > 0:
        for side in (-1, 1):
            xs = cx + side * (w / 2 + 90)
            xe = cx + side * (w / 2 - 190)
            pts = [(xs, sea + 120), (cx + side * (w / 2 - 40), ly + 230), (xe, ly + 140)]
            ctx.move_to(*pts[0])
            for p in pts[1:]:
                ctx.line_to(*p)
            setc(ctx, hexc("#3a2a1a", 0.8))
            ctx.set_line_width(10)
            ctx.stroke()
            arrow_flow(ctx, pts, t, hexc("#7ad0ff", 0.95 * cracks), width=14, speed=1.0, dash=40)
    if rain > 0:
        for i in range(46):
            random.seed(i)
            x = random.uniform(bx0, bx1)
            ph = (t * 1.6 + random.uniform(0, 1)) % 1
            y = 480 + ph * (ly - 480)
            ctx.move_to(x, y)
            ctx.line_to(x - 6, y + 30)
            setc(ctx, hexc("#d9f1ff", 0.85 * rain))
            ctx.set_line_width(4)
            ctx.stroke()
    water(ctx, sea, t, 0, W, alpha=0.55)


# ----------------------------------------------------------------- adegan --


def swarm(ctx, t, n=16, seed=1, scale=1.0, y0=400, y1=1450):
    random.seed(seed)
    items = [(random.uniform(60, W - 60), random.uniform(y0, y1), random.uniform(0.35, 0.8) * scale,
              random.uniform(0, 6), random.random() < 0.7) for _ in range(n)]
    for x, y, s, ph, gold in sorted(items, key=lambda a: a[2]):
        yy = y - 30 * math.sin(t * 0.8 + ph)
        if gold:
            golden(ctx, x + 20 * math.sin(t * 0.3 + ph), yy, s, t, ph)
        else:
            moonjelly(ctx, x + 20 * math.sin(t * 0.3 + ph), yy, s, t, ph)


def sc_hook(ctx, lt, d, t):
    ctx.save()
    push(ctx, lt, d, 0.18, cy=760)
    underwater(ctx, t)
    swarm(ctx, t, n=18, seed=2)
    snorkeler(ctx, 470 + 30 * math.sin(t), 760, 1.1, t)
    golden(ctx, 760, 620, 1.1, t, 1.0)
    ctx.restore()
    headline(ctx, "UBUR-UBUR?!", 330, 108, YELLOW, k=clamp(lt / 0.25 + 0.6))
    check(ctx, 900, 470, 58, seg(lt, d * 0.55, d * 0.75), ok=True)


def sc_name(ctx, lt, d, t):
    ctx.save()
    push(ctx, lt, d, 0.1, cy=800)
    sky_grad(ctx, hexc("#4aa8e0"), hexc("#d9f1ff"), 0, 1000)
    sun(ctx, 860, 300, 70, t)
    island_section(ctx, 540, 780, 720, t, rise=1.0)
    ctx.restore()
    label_chip(ctx, "Danau Kakaban", CAP_X, 330, 60, hexc("#1a7a6a"), k=seg(lt, 0.1, 0.5))
    label_chip(ctx, "Kep. Derawan, Berau, Kaltim", CAP_X, 450, 40, hexc("#1f5a8a"), k=seg(lt, d * 0.5, d * 0.65))


def sc_brack(ctx, lt, d, t):
    sky_grad(ctx, hexc("#5a6a7a"), hexc("#b8c6d2"), 0, 1000)
    for i in range(3):
        cloud(ctx, 160 + i * 320 + 20 * math.sin(t * 0.4 + i), 560, 0.9, hexc("#e8edf2"))
    island_section(ctx, 540, 780, 720, t, rise=1.0, cracks=seg(lt, d * 0.35, d * 0.6), rain=seg(lt, 0.1, 0.4))
    label_chip(ctx, "Air hujan", 300, 300, 44, hexc("#3a8ac4"), k=seg(lt, 0.1, 0.4))
    label_chip(ctx, "+ air laut merembes", 760, 300, 40, SEA, k=seg(lt, d * 0.4, d * 0.6))
    headline(ctx, "= PAYAU", 450, 110, YELLOW, k=seg(lt, d * 0.7, d * 0.82))


def sc_uplift(ctx, lt, d, t):
    sky_grad(ctx, hexc("#4aa8e0"), hexc("#d9f1ff"), 0, 1000)
    r = ease(seg(lt, d * 0.1, d * 0.75))
    island_section(ctx, 540, 780, 720, t, rise=r, lake_k=seg(lt, d * 0.6, d * 0.85))
    if 0.05 < r < 0.95:
        for side in (-1, 1):
            arrowhead(ctx, 540 + side * 400, 600, -math.pi / 2, 60, YELLOW)
    label_chip(ctx, "Karang terangkat", CAP_X, 330, 52, hexc("#a87a3a"), k=seg(lt, 0.1, 0.5))
    label_chip(ctx, "air laut terperangkap", CAP_X, 450, 42, SEA, k=seg(lt, d * 0.65, d * 0.8))


def sc_four(ctx, lt, d, t):
    underwater(ctx, t)
    cards = [
        ("Ubur-ubur emas", "golden", 290, 560),
        ("Ubur-ubur bulan", "moon", 790, 560),
        ("Seujung jari", "box", 290, 900),
        ("Terbalik", "up", 790, 900),
    ]
    for i, (lbl, kind, x, y) in enumerate(cards):
        k = seg(lt, 0.15 + i * d * 0.15, 0.45 + i * d * 0.15)
        if k <= 0:
            continue
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(ease_out_back(k), ease_out_back(k))
        rrect(ctx, -220, -150, 440, 300, 36)
        setc(ctx, hexc("#000000", 0.28))
        ctx.fill()
        if kind == "golden":
            golden(ctx, 0, -40, 0.75, t)
        elif kind == "moon":
            moonjelly(ctx, 0, -20, 0.9, t)
        elif kind == "box":
            boxjelly(ctx, 0, -40, 1.1, t)
        else:
            upside(ctx, 0, 40, 0.75, t)
        text(ctx, lbl, 0, 112, 36, WHITE)
        ctx.restore()
    headline(ctx, "4 JENIS", 300, 110, YELLOW, k=seg(lt, 0.0, 0.4))


def sc_sting(ctx, lt, d, t):
    underwater(ctx, t)
    # zoom ke tentakel: sel penyengat kecil
    ctx.save()
    ctx.translate(540, 560)
    golden(ctx, 0, 0, 1.6, t)
    ctx.restore()
    k = seg(lt, d * 0.2, d * 0.5)
    random.seed(6)
    for i in range(10):
        x = 400 + random.uniform(0, 280)
        y = 760 + random.uniform(0, 160)
        circle(ctx, x, y, 12 * k, hexc("#ffffff", 0.8))
        if k > 0.5:
            ctx.move_to(x, y)
            ctx.line_to(x + 18 * math.sin(t * 8 + i), y + 18)
            setc(ctx, hexc("#ffffff", 0.7))
            ctx.set_line_width(2)
            ctx.stroke()
    label_chip(ctx, "Sel penyengat", CAP_X, 330, 48, hexc("#7a3fb0"), k=seg(lt, d * 0.15, d * 0.4))
    # meter kekuatan
    km = seg(lt, d * 0.5, d * 0.8)
    if km > 0:
        rrect(ctx, 200, 420, 680, 50, 25)
        setc(ctx, hexc("#000000", 0.4))
        ctx.fill()
        rrect(ctx, 200, 420, 680 * 0.12 * km + 30, 50, 25)
        setc(ctx, GREEN)
        ctx.fill()
        text(ctx, "terlalu lemah untuk manusia", 540, 445, 32, WHITE)


def sc_algae(ctx, lt, d, t):
    underwater(ctx, t, warm=0.4)
    light_rays(ctx, 540, -200, t, 2.2)
    sun(ctx, 860, 280, 60, t)
    ctx.save()
    z = 1.8 + 0.3 * ease(lt / d)
    ctx.translate(540, 720)
    ctx.scale(z, z)
    golden(ctx, 0, 0, 1.0, t)
    # sel alga di dalam payung
    k = seg(lt, d * 0.2, d * 0.5)
    random.seed(12)
    for i in range(24):
        a = random.uniform(math.pi * 1.05, math.pi * 1.95)
        r = random.uniform(20, 80)
        circle(ctx, r * math.cos(a), -10 + r * math.sin(a) * 0.7, 6 * k, hexc("#4a9a2a", 0.9))
    ctx.restore()
    # panah sinar -> makanan
    ks = seg(lt, d * 0.5, d * 0.75)
    if ks > 0:
        arrow_flow(ctx, [(830, 340), (650, 560)], t, hexc("#ffe08a", ks), width=14, dash=30)
    label_chip(ctx, "Alga di dalam tubuh", CAP_X, 1000 - 40, 44, hexc("#2f7a3a"), k=seg(lt, d * 0.3, d * 0.5))
    headline(ctx, "MATAHARI = MAKANAN", 300, 92, YELLOW, k=seg(lt, d * 0.6, d * 0.75))


def sc_upside(ctx, lt, d, t):
    underwater(ctx, t)
    ctx.save()
    push(ctx, lt, d, 0.2, cy=1300)
    # dasar dekat
    ctx.rectangle(0, 1300, W, H)
    setc(ctx, hexc("#b8a478"))
    ctx.fill()
    flip = seg(lt, 0.1, d * 0.5)
    ctx.save()
    ctx.translate(540, 1150)
    ctx.scale(1, 1 - 2 * ease(flip) if flip < 1 else -1)
    golden(ctx, 0, 0, 1.2, t) if flip < 0.5 else None
    ctx.restore()
    if flip >= 0.5:
        upside(ctx, 540, 1290, 1.9, t)
    ctx.restore()
    headline(ctx, "TERBALIK!", 330, 120, YELLOW, k=seg(lt, d * 0.4, d * 0.55))


def sc_rare(ctx, lt, d, t):
    sky_grad(ctx, hexc("#0e3a5a"), hexc("#1a6a8a"))
    # peta sederhana: titik-titik lokasi
    spots = [("Kakaban", 470, 760, hexc("#ffd23f")), ("Palau", 860, 560, hexc("#ffffff")),
             ("Filipina", 560, 470, hexc("#ffffff"))]
    # daratan stilistik
    for (cx, cy, rx, ry) in ((300, 820, 230, 260), (560, 430, 90, 160), (880, 560, 40, 40)):
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(rx, ry)
        ctx.arc(0, 0, 1, 0, 2 * math.pi)
        ctx.restore()
        setc(ctx, hexc("#3f8a2e", 0.85))
        ctx.fill()
    for i, (name, x, y, col) in enumerate(spots):
        k = seg(lt, 0.2 + i * d * 0.25, 0.5 + i * d * 0.25)
        if k <= 0:
            continue
        r = 22 + 10 * math.sin(t * 4 + i)
        circle(ctx, x, y, r * ease_out_back(k), col)
        ctx.arc(x, y, (r + 30) * k, 0, 2 * math.pi)
        setc(ctx, (col[0], col[1], col[2], 0.5))
        ctx.set_line_width(4)
        ctx.stroke()
        label_chip(ctx, name, x, y + (80 if i == 0 else -70), 40 if i else 46, hexc("#1a7a6a") if i == 0 else hexc("#1f5a8a"), k=k)
    headline(ctx, "LANGKA!", 300, 120, YELLOW, k=seg(lt, 0.0, 0.4))


def sc_end(ctx, lt, d, t):
    underwater(ctx, t)
    swarm(ctx, t, n=12, seed=9, y0=600, y1=1400)
    snorkeler(ctx, 540, 800, 1.0, t)
    kc = seg(lt, 0.2, 0.6)
    if kc > 0:
        ctx.save()
        ctx.translate(CAP_X, 380)
        ctx.scale(ease_out_back(kc), ease_out_back(kc))
        rrect(ctx, -390, -80, 780, 160, 48)
        setc(ctx, WHITE)
        ctx.fill()
        ctx.move_to(-80, 78)
        ctx.line_to(-110, 130)
        ctx.line_to(-30, 78)
        ctx.fill()
        text(ctx, "Berani berenang bareng?", 0, 0, 44, BLACK)
        ctx.restore()


SCENE_FNS = {n[3:]: f for n, f in dict(globals()).items()
             if n.startswith("sc_") and callable(f) and f.__module__ == __name__}

if __name__ == "__main__":
    run(Episode(11, SCENES, SCENE_FNS, HERE / "kakaban_shorts.mp4", voice_spans=VOICE_SPANS,
                music_key=1, style="v2", title_card=TITLE_CARD))
