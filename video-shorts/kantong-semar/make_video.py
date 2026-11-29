#!/usr/bin/env python3
"""Kok Bisa? #10 - Kantong semar: tanaman yang makan serangga (2D sinematik, standar v2)

Fakta: Wikipedia ID "Kantong semar" (insektivora; ujung daun -> sulur -> kantong berisi cairan;
tanah miskin hara seperti gambut, kerangas; spesies terbanyak di Kalimantan & Sumatra;
simbiosis kelelawar Kerivoula), Wikipedia EN "Nepenthes" (peristome licin, serangga
"aquaplaning" saat basah; lapisan lilin; kelenjar menyerap nitrogen & fosfor; toilet tupai
N. lowii, N. rajah, N. macrophylla), "Nepenthes hemsleyana" (endemik Borneo; kelelawar
Kerivoula hardwickii tidur di kantong; ±33,8% nitrogen daun dari kotoran kelelawar).

Pakai:  python3 make_video.py | --voice narasi.mp3 | --preview preview.png
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from kokbisa_engine import *  # noqa: E402,F401,F403

SCENES = [
    ("hook", "Tanaman ini [makan serangga]!"),
    ("name", "Kok bisa? Namanya [kantong semar]. Ujung daunnya berubah jadi kantong berisi cairan."),
    ("slip", "Bibir kantongnya sangat [licin], apalagi saat basah."),
    ("drown", "Semut yang hinggap langsung tergelincir, lalu [tenggelam] di dalamnya."),
    ("digest", "Cairan itu [mencerna] mangsanya, untuk diambil nitrogen dan fosfornya."),
    ("soil", "Soalnya, tanah tempat tumbuhnya, seperti gambut, [miskin hara]."),
    ("borneo", "Pulau Kalimantan termasuk rumah kantong semar dengan jenis [terbanyak] di dunia."),
    ("bat", "Uniknya, ada kantong semar yang jadi [hotel kelelawar]. Kotorannya jadi pupuk!"),
    ("shrew", "Ada juga yang jadi [toilet tupai] di pegunungan Pulau Kalimantan!"),
    ("end", "Kamu pernah lihat kantong semar? Cerita di komentar, dan [subscribe] Kok Bisa Kaltim!"),
]
TITLE_CARD = ("KOK BISA TANAMAN", "MAKAN SERANGGA?")
# Waktu bicara tiap kalimat (detik) pada narasi ElevenLabs "Bagas" (narasi_bagas.mp3),
# diukur dari jeda/hening di file audio (ffmpeg silencedetect).
VOICE_SPANS = [
    (0.00, 1.71), (2.12, 8.04), (8.43, 11.47), (11.84, 15.60), (15.97, 20.04),
    (20.42, 24.10), (24.51, 28.74), (29.13, 33.84), (34.27, 37.42), (37.80, 42.36),
]

P_GREEN = hexc("#7fb236")
P_GREEN_D = hexc("#4f7a1e")
P_RED = hexc("#b3283a")
P_RED_D = hexc("#6e1424")
RIM = hexc("#d9384a")
RIM_D = hexc("#8a1a2a")
FLUID = hexc("#d8c060", 0.85)
LEAF = hexc("#3f8a2e")


# ---------------------------------------------------------------- elemen --


def sky_grad(ctx, top, bot, h=H):
    g = cairo.LinearGradient(0, 0, 0, h)
    g.add_color_stop_rgba(0, *top)
    g.add_color_stop_rgba(1, *bot)
    ctx.rectangle(0, 0, W, h)
    ctx.set_source(g)
    ctx.fill()


def light_rays(ctx, x, y, t, k=1.0, col=(1.0, 0.93, 0.7)):
    ctx.save()
    ctx.translate(x, y)
    for i in range(8):
        a = 1.05 + i * 0.16 + 0.04 * math.sin(t * 0.6 + i)
        al = (0.05 + 0.03 * math.sin(t * 1.4 + i)) * k
        ctx.move_to(0, 0)
        ctx.line_to(2400 * math.cos(a - 0.035), 2400 * math.sin(a - 0.035))
        ctx.line_to(2400 * math.cos(a + 0.035), 2400 * math.sin(a + 0.035))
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


def jungle_bg(ctx, t, night=0.0):
    sky_grad(ctx, mix(hexc("#1f4a3a"), hexc("#070b1e"), night), mix(hexc("#a8dcb0"), hexc("#1a2a4a"), night))
    if night < 0.5:
        light_rays(ctx, 820, -40, t, 1.0)
    random.seed(7)
    for layer in range(3):
        c = mix(mix(hexc("#1e4a2e"), hexc("#4a8a52"), layer / 2), hexc("#0a1420"), night * 0.7)
        for i in range(9):
            x = random.uniform(-80, W + 80)
            y = random.uniform(300, 900) + layer * 120
            circle(ctx, x + 6 * math.sin(t * 0.7 + i), y, random.uniform(120, 220), c)
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0, 0, 0, 0.35)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(g)
    ctx.fill()


def leaf(ctx, x, y, ang, L, col=LEAF):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.move_to(0, 0)
    ctx.curve_to(L * 0.3, -L * 0.18, L * 0.75, -L * 0.14, L, 0)
    ctx.curve_to(L * 0.75, L * 0.14, L * 0.3, L * 0.18, 0, 0)
    setc(ctx, col)
    ctx.fill()
    ctx.move_to(0, 0)
    ctx.line_to(L, 0)
    setc(ctx, mix(col, WHITE, 0.3))
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()


def pitcher(ctx, x, y, s, t, body=P_GREEN, body_d=P_GREEN_D, lid=0.0, wet=0.0, cut=False,
            fluid=0.45, grow=1.0):
    """Kantong dengan dasar di (x, y). lid = sudut tutup tambahan, wet = kilau air di bibir."""
    if grow <= 0:
        return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s * grow, s * grow)
    hw, hh = 150, 420
    # badan kantong
    ctx.move_to(-70, -hh)
    ctx.curve_to(-110, -hh * 0.65, -hw * 1.25, -140, -hw, -40)
    ctx.curve_to(-hw * 0.9, 10, -40, 20, 0, 20)
    ctx.curve_to(40, 20, hw * 0.9, 10, hw, -40)
    ctx.curve_to(hw * 1.25, -140, 110, -hh * 0.65, 70, -hh)
    ctx.close_path()
    g = cairo.LinearGradient(-hw, 0, hw, 0)
    g.add_color_stop_rgba(0, *body_d)
    g.add_color_stop_rgba(0.45, *body)
    g.add_color_stop_rgba(1, *body_d)
    ctx.set_source(g)
    ctx.fill_preserve()
    if cut:
        # potongan melintang: dinding dalam, zona lilin, cairan, kelenjar
        ctx.save()
        ctx.clip()
        ctx.rectangle(-hw * 1.3, -hh, hw * 2.6, hh + 40)
        setc(ctx, hexc("#f2e6b0"))
        ctx.fill()
        ctx.rectangle(-hw * 1.3, -hh, hw * 2.6, hh * 0.45)
        setc(ctx, hexc("#e3ecf2"))
        ctx.fill()
        fy = -hh * fluid
        ctx.rectangle(-hw * 1.3, fy, hw * 2.6, hh)
        setc(ctx, FLUID)
        ctx.fill()
        for i in range(14):
            gx = -110 + i * 17
            circle(ctx, gx, -20 - 30 * (i % 3), 6, hexc("#b5651d", 0.6))
        ctx.restore()
        ctx.new_path()
        # dinding
        ctx.move_to(-70, -hh)
        ctx.curve_to(-110, -hh * 0.65, -hw * 1.25, -140, -hw, -40)
        ctx.curve_to(-hw * 0.9, 10, -40, 20, 0, 20)
        ctx.curve_to(40, 20, hw * 0.9, 10, hw, -40)
        ctx.curve_to(hw * 1.25, -140, 110, -hh * 0.65, 70, -hh)
        setc(ctx, body_d)
        ctx.set_line_width(16)
        ctx.stroke()
    else:
        ctx.new_path()
        # bercak
        random.seed(11)
        for i in range(12):
            circle(ctx, random.uniform(-110, 110), random.uniform(-330, -40), random.uniform(8, 18),
                   hexc("#6e1424", 0.35))
        # sayap depan
        ctx.move_to(0, -hh + 30)
        ctx.line_to(0, 0)
        setc(ctx, body_d)
        ctx.set_line_width(8)
        ctx.stroke()
    # bibir (peristome) bergerigi
    ctx.save()
    ctx.translate(0, -hh)
    ctx.scale(1, 0.32)
    ctx.arc(0, 0, 96, 0, 2 * math.pi)
    setc(ctx, RIM_D)
    ctx.set_line_width(46)
    ctx.stroke()
    ctx.arc(0, 0, 96, 0, 2 * math.pi)
    setc(ctx, RIM)
    ctx.set_line_width(30)
    ctx.stroke()
    for i in range(36):
        a = i / 36 * 2 * math.pi
        ctx.move_to(84 * math.cos(a), 84 * math.sin(a))
        ctx.line_to(110 * math.cos(a), 110 * math.sin(a))
    setc(ctx, RIM_D)
    ctx.set_line_width(4)
    ctx.stroke()
    if wet > 0:
        for i in range(8):
            a = t * 0.8 + i * 0.8
            circle(ctx, 96 * math.cos(a), 96 * math.sin(a), 9, hexc("#ffffff", 0.75 * wet))
    # lubang gelap
    ctx.arc(0, 0, 76, 0, 2 * math.pi)
    setc(ctx, hexc("#1a0a08") if not cut else hexc("#000000", 0.0))
    ctx.fill()
    ctx.restore()
    # tutup (operculum)
    ctx.save()
    ctx.translate(60, -hh - 10)
    ctx.rotate(-0.5 - lid)
    ctx.move_to(0, 0)
    ctx.curve_to(-40, -90, -190, -110, -200, -20)
    ctx.curve_to(-150, 10, -60, 10, 0, 0)
    setc(ctx, body)
    ctx.fill_preserve()
    setc(ctx, body_d)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.restore()
    ctx.restore()


def ant(ctx, x, y, s, t, rot=0.0, walk=True):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    ctx.set_line_width(4)
    setc(ctx, hexc("#1a0f0a"))
    for i, dx in enumerate((-12, 0, 12)):
        for dd in (-1, 1):
            sw = 6 * math.sin(t * 18 + i + dd) if walk else 0
            ctx.move_to(dx, 0)
            ctx.line_to(dx + sw, dd * 22)
            ctx.stroke()
    for dx, r in ((-24, 13), (0, 9), (20, 11)):
        circle(ctx, dx, 0, r, hexc("#2a140c"))
    ctx.move_to(26, -6)
    ctx.line_to(42, -20)
    ctx.move_to(26, 6)
    ctx.line_to(42, 20)
    ctx.stroke()
    ctx.restore()


def vine(ctx, x0, y0, x1, y1, t, leaves=True):
    ctx.move_to(x0, y0)
    ctx.curve_to(x0 + 40 * math.sin(t), (y0 + y1) / 2, x1 + 120, (y0 + y1) / 2, x1, y1)
    setc(ctx, hexc("#4a6a22"))
    ctx.set_line_width(12)
    ctx.stroke()
    if leaves:
        for i in range(3):
            k = (i + 1) / 4
            leaf(ctx, x0 + (x1 - x0) * k + 30, y0 + (y1 - y0) * k, -0.4 + 0.8 * (i % 2) + 0.05 * math.sin(t + i), 220)


def bat(ctx, x, y, s, t, fold=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    flap = math.sin(t * 14) * (1 - fold)
    col = hexc("#c8894a")
    for side in (-1, 1):
        ctx.save()
        ctx.scale(side, 1)
        ctx.move_to(10, -10)
        span = 150 * (1 - 0.8 * fold)
        ctx.curve_to(60, -60 - 50 * flap, span, -40 - 60 * flap, span + 10, 10 - 40 * flap)
        ctx.curve_to(span - 30, 0, span - 50, 20, 60, 20)
        ctx.close_path()
        setc(ctx, hexc("#6b4a2a"))
        ctx.fill()
        ctx.restore()
    circle(ctx, 0, 0, 36, col)
    circle(ctx, 0, -36, 26, col)
    for side in (-1, 1):
        ctx.move_to(side * 10, -52)
        ctx.line_to(side * 22, -84)
        ctx.line_to(side * 26, -50)
        setc(ctx, col)
        ctx.fill()
    circle(ctx, -9, -38, 4, BLACK)
    circle(ctx, 9, -38, 4, BLACK)
    ctx.restore()


def treeshrew(ctx, x, y, s, t):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    col = hexc("#8a5a33")
    # ekor
    ctx.move_to(-60, 0)
    ctx.curve_to(-160, 20, -200, -60, -240, -20 + 10 * math.sin(t * 3))
    setc(ctx, col)
    ctx.set_line_width(26)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()
    ctx.save()
    ctx.scale(1.5, 1)
    circle(ctx, 0, 0, 52, col)
    ctx.restore()
    lick = 6 * math.sin(t * 9)
    ctx.move_to(60, -30)
    ctx.line_to(160 + lick, -60)
    ctx.line_to(70, 20)
    ctx.close_path()
    setc(ctx, col)
    ctx.fill()
    circle(ctx, 100, -40, 8, BLACK)
    circle(ctx, 80, -62, 14, hexc("#6b4024"))
    circle(ctx, 164 + lick, -58, 8, hexc("#e58a8a"))
    for dx in (-40, 30):
        ctx.rectangle(dx, 30, 16, 40)
        setc(ctx, hexc("#6b4024"))
        ctx.fill()
    ctx.restore()


def borneo(ctx, cx, cy, s, col):
    pts = [(-0.10, -1.00), (0.10, -0.92), (0.22, -0.70), (0.38, -0.62), (0.30, -0.40), (0.46, -0.22),
           (0.40, 0.02), (0.30, 0.14), (0.36, 0.40), (0.20, 0.66), (0.06, 0.92), (-0.20, 0.96),
           (-0.46, 0.84), (-0.70, 0.70), (-0.76, 0.40), (-0.84, 0.06), (-0.70, -0.14), (-0.56, -0.40),
           (-0.40, -0.52), (-0.24, -0.66), (-0.20, -0.86)]
    ctx.move_to(cx + pts[0][0] * s, cy + pts[0][1] * s)
    for px, py in pts[1:]:
        ctx.line_to(cx + px * s, cy + py * s)
    ctx.close_path()
    setc(ctx, col)
    ctx.fill_preserve()
    setc(ctx, hexc("#ffffff", 0.7))
    ctx.set_line_width(6)
    ctx.stroke()


def mini_pitcher(ctx, x, y, s, col, k):
    if k <= 0:
        return
    pitcher(ctx, x, y, s * ease_out_back(k), 0, body=col, body_d=mix(col, BLACK, 0.4))


# ----------------------------------------------------------------- adegan --


def sc_hook(ctx, lt, d, t):
    ctx.save()
    push(ctx, lt, d, 0.18, cy=640)
    jungle_bg(ctx, t)
    vine(ctx, 1000, -40, 640, 380, t)
    pitcher(ctx, 540, 1010, 1.45, t, body=P_RED, body_d=P_RED_D, wet=0.6)
    # semut berjalan di bibir lalu jatuh
    rim_y = 1010 - 420 * 1.45
    k = seg(lt, 0.0, d * 0.55)
    if k < 1:
        a = math.pi + k * 2.2
        ax = 540 + 140 * math.cos(a)
        ay = rim_y + 45 * math.sin(a) - 22
        ant(ctx, ax, ay, 1.4, t, rot=a + math.pi / 2)
    else:
        f = seg(lt, d * 0.55, d * 0.8)
        ant(ctx, 540, rim_y - 10 + 120 * f, 1.4 * (1 - 0.6 * f), t, rot=t * 8, walk=False)
    ctx.restore()
    headline(ctx, "MAKAN SERANGGA?!", 330, 118, YELLOW, k=clamp(lt / 0.25 + 0.6))


def sc_name(ctx, lt, d, t):
    ctx.save()
    push(ctx, lt, d, 0.1, cy=700)
    jungle_bg(ctx, t)
    # daun -> sulur -> kantong tumbuh
    leaf(ctx, 120, 560, -0.15, 420)
    g = seg(lt, d * 0.25, d * 0.75)
    ctx.move_to(540, 500)
    ctx.curve_to(620, 520, 660, 600 + 80 * g, 600, 640 + 120 * g)
    setc(ctx, hexc("#4a6a22"))
    ctx.set_line_width(10)
    ctx.stroke()
    pitcher(ctx, 600, 1000, 0.85, t, grow=0.25 + 0.75 * ease_out_back(g))
    ctx.restore()
    label_chip(ctx, "Kantong semar", CAP_X, 330, 60, P_RED_D, k=seg(lt, 0.1, 0.5))
    label_chip(ctx, "Nepenthes", CAP_X, 450, 42, hexc("#2f6b3a"), k=seg(lt, 0.4, 0.8))
    label_chip(ctx, "ujung daun", 250, 640, 36, hexc("#000000", 0.55), k=seg(lt, d * 0.3, d * 0.45))


def sc_slip(ctx, lt, d, t):
    ctx.save()
    z = 1.9 + 0.2 * ease(lt / d)
    ctx.translate(540, 820)
    ctx.scale(z, z)
    ctx.translate(-540, -820)
    jungle_bg(ctx, t)
    pitcher(ctx, 540, 1250, 1.0, t, body=P_RED, body_d=P_RED_D, wet=seg(lt, d * 0.4, d * 0.6))
    ctx.restore()
    # tetes hujan / embun
    k = seg(lt, d * 0.35, d * 0.55)
    if k > 0:
        rain_drops(ctx, t, amount=0.6 * k)
    label_chip(ctx, "Bibir licin", CAP_X, 330, 56, RIM_D, k=seg(lt, 0.1, 0.5))
    label_chip(ctx, "+ basah = makin licin", CAP_X, 450, 44, hexc("#2a8ac4"), k=seg(lt, d * 0.5, d * 0.65))


def sc_drown(ctx, lt, d, t):
    sky_grad(ctx, hexc("#1b2a1a"), hexc("#3a5a2a"))
    pitcher(ctx, 540, 1040, 1.5, t, cut=True, fluid=0.42)
    top = 1040 - 420 * 1.5
    k = seg(lt, 0.0, d * 0.7)
    fy = 1040 - 420 * 1.5 * 0.42
    ax = 540 + 50 * math.sin(k * 6)
    ay = top + 20 + (fy + 80 - top) * ease(k)
    ant(ctx, ax, ay, 1.3, t, rot=k * 9, walk=k < 0.9)
    if ay > fy:
        for i in range(6):
            ph = (t * 0.9 + i / 6) % 1
            circle(ctx, ax + 30 * math.sin(i * 2), ay - ph * (ay - fy), 6, hexc("#ffffff", 0.6 * (1 - ph)))
    label_chip(ctx, "Lapisan lilin", 220, top + 150, 36, hexc("#5a7a8a"), k=seg(lt, d * 0.2, d * 0.4))
    label_chip(ctx, "Cairan", 220, fy + 160, 40, hexc("#a8862a"), k=seg(lt, d * 0.5, d * 0.7))


def sc_digest(ctx, lt, d, t):
    sky_grad(ctx, hexc("#3a3010"), hexc("#1a1406"))
    # cairan close-up
    for i in range(24):
        ph = (t * 0.2 + i / 24) % 1
        circle(ctx, (i * 97) % W, H * (1 - ph), 12 + (i % 4) * 6, hexc("#ffe08a", 0.12))
    k = seg(lt, 0, d)
    # semut melarut
    ctx.save()
    ctx.translate(540, 700)
    ctx.scale(2.6, 2.6)
    ctx.push_group()
    ant(ctx, 0, 0, 1.0, t, walk=False)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(1 - 0.7 * k)
    ctx.restore()
    # partikel N dan P menuju dinding
    random.seed(4)
    for i in range(16):
        sx, sy = 540 + random.uniform(-60, 60), 700 + random.uniform(-40, 40)
        side = -1 if i % 2 else 1
        ex, ey = 540 + side * 360, 480 + random.uniform(0, 460)
        p = ease(clamp(k * 1.6 - i * 0.04))
        if p <= 0:
            continue
        x, y = sx + (ex - sx) * p, sy + (ey - sy) * p
        lbl = "N" if i % 3 else "P"
        circle(ctx, x, y, 30, hexc("#2fb463") if lbl == "N" else hexc("#3aa0ff"))
        text(ctx, lbl, x, y, 34, WHITE)
    for side in (-1, 1):
        ctx.rectangle(540 + side * 430 - 30, 0, 60, H)
        setc(ctx, P_GREEN_D)
        ctx.fill()
    headline(ctx, "NITROGEN + FOSFOR", 330, 96, YELLOW, k=seg(lt, d * 0.4, d * 0.55))


def sc_soil(ctx, lt, d, t):
    sky_grad(ctx, hexc("#2a4a3a"), hexc("#8ab88a"), 760)
    ctx.rectangle(0, 760, W, H - 760)
    g = cairo.LinearGradient(0, 760, 0, H)
    g.add_color_stop_rgba(0, *hexc("#3a2414"))
    g.add_color_stop_rgba(1, *hexc("#160c06"))
    ctx.set_source(g)
    ctx.fill()
    # serat gambut
    random.seed(9)
    for i in range(60):
        x, y = random.uniform(0, W), random.uniform(790, 1060)
        ctx.move_to(x, y)
        ctx.line_to(x + random.uniform(-40, 40), y + random.uniform(-6, 6))
        setc(ctx, hexc("#6b4a2a", 0.7))
        ctx.set_line_width(4)
        ctx.stroke()
    pitcher(ctx, 540, 760, 0.6, t)
    # akar kecil
    for i in range(5):
        ctx.move_to(540, 770)
        ctx.curve_to(540 + (i - 2) * 30, 810, 540 + (i - 2) * 60, 840, 540 + (i - 2) * 70, 880)
    setc(ctx, hexc("#c9a46a"))
    ctx.set_line_width(5)
    ctx.stroke()
    # ikon hara kosong
    k = seg(lt, d * 0.35, d * 0.55)
    for i, lbl in enumerate(("N", "P")):
        x = 250 + i * 500
        circle(ctx, x, 920, 52, hexc("#555555", 0.6))
        text(ctx, lbl, x, 920, 50, hexc("#bbbbbb"))
        check(ctx, x + 50, 870, 34, k, ok=False)
    label_chip(ctx, "Tanah gambut", CAP_X, 290, 52, hexc("#6b4a2a"), k=seg(lt, 0.1, 0.5))
    headline(ctx, "MISKIN HARA", 400, 100, RED, k=seg(lt, d * 0.5, d * 0.65))


def sc_borneo(ctx, lt, d, t):
    sky_grad(ctx, hexc("#0e3a5a"), hexc("#1a6a8a"))
    for i in range(10):
        y = 300 + i * 90 + 10 * math.sin(t + i)
        ctx.move_to(0, y)
        for x in range(0, W + 40, 40):
            ctx.line_to(x, y + 6 * math.sin(x / 60 + t * 2))
        setc(ctx, hexc("#ffffff", 0.06))
        ctx.set_line_width(3)
        ctx.stroke()
    z = 1 + 0.08 * ease(lt / d)
    borneo(ctx, 520, 720, 330 * z, hexc("#3f8a2e"))
    cols = [P_RED, hexc("#d9a033"), hexc("#c04ad0"), hexc("#ff7a3a"), hexc("#f0e050")]
    random.seed(21)
    spots = [(520 + random.uniform(-0.6, 0.3) * 330, 720 + random.uniform(-0.4, 0.75) * 330) for _ in range(14)]
    for i, (px, py) in enumerate(spots):
        mini_pitcher(ctx, px, py, 0.26, cols[i % len(cols)], seg(lt, 0.15 + i * 0.1, 0.45 + i * 0.1))
    kh = seg(lt, d * 0.55, d * 0.7)
    if kh <= 0:
        label_chip(ctx, "Pulau Kalimantan", CAP_X, 290, 52, hexc("#2f6b3a"), k=seg(lt, 0.1, 0.5))
    headline(ctx, "JENIS TERBANYAK!", 290, 100, YELLOW, k=kh)


def sc_bat(ctx, lt, d, t):
    jungle_bg(ctx, t, night=1.0)
    for i in range(30):
        random.seed(i)
        circle(ctx, random.uniform(0, W), random.uniform(220, 700), 3, hexc("#ffffff", 0.5 + 0.4 * math.sin(t * 3 + i)))
    circle(ctx, 820, 330, 60, hexc("#f4f0d0"))
    vine(ctx, 980, -40, 600, 340, t, leaves=False)
    # kantong ramping (N. hemsleyana)
    ctx.save()
    ctx.translate(540, 1020)
    ctx.scale(0.85, 1.25)
    ctx.translate(-540, -1020)
    pitcher(ctx, 540, 1020, 1.0, t, body=hexc("#b8a040"), body_d=hexc("#6a5a20"))
    ctx.restore()
    rim_y = 1020 - 420 * 1.25
    k = seg(lt, 0, d * 0.45)
    bx = 960 - 420 * ease(k)
    by = 560 + (rim_y + 20 - 560) * ease(k) - 80 * math.sin(k * math.pi)
    bat(ctx, bx, by, 0.9 * (1 - 0.3 * k), t, fold=k)
    # zzz lalu pupuk
    if k >= 1:
        for i in range(3):
            ph = (t * 0.7 + i / 3) % 1
            text(ctx, "z", bx + 60 + ph * 80, by - 60 - ph * 140, 40 + 20 * i, hexc("#ffffff", 1 - ph))
    kp = seg(lt, d * 0.62, d * 0.8)
    if kp > 0:
        for i in range(4):
            circle(ctx, 500 + i * 26, 900 + 10 * math.sin(t * 2 + i), 10, hexc("#6b4a2a"))
        label_chip(ctx, "= pupuk nitrogen", 700, 900, 38, GREEN, k=kp)
    label_chip(ctx, "Kelelawar Kerivoula", CAP_X, 300, 44, hexc("#6b4a2a"), k=seg(lt, d * 0.2, d * 0.45))


def sc_shrew(ctx, lt, d, t):
    sky_grad(ctx, hexc("#5a7a9a"), hexc("#d9e6ee"), 1100)
    # pegunungan berkabut
    for i, (c, yy) in enumerate(((hexc("#6a8aa0"), 760), (hexc("#4a6a80"), 860))):
        ctx.move_to(0, H)
        for x in range(0, W + 60, 60):
            ctx.line_to(x, yy - 140 * abs(math.sin(x / 260 + i)))
        ctx.line_to(W, H)
        ctx.close_path()
        setc(ctx, c)
        ctx.fill()
    ctx.rectangle(0, 900, W, H)
    setc(ctx, hexc("#2e4a2a"))
    ctx.fill()
    ctx.save()
    push(ctx, lt, d, 0.15, cy=700)
    # kantong besar (gaya N. lowii / rajah), tutup terbuka lebar
    pitcher(ctx, 520, 1060, 1.05, t, body=hexc("#9a3a2a"), body_d=hexc("#5a1a14"), lid=0.5)
    rim_y = 1060 - 420 * 1.05
    treeshrew(ctx, 470, rim_y - 50, 0.95, t)
    ctx.restore()
    kh = seg(lt, d * 0.35, d * 0.5)
    if kh <= 0:
        label_chip(ctx, "Tupai gunung", CAP_X, 290, 52, hexc("#8a5a33"), k=seg(lt, 0.1, 0.5))
    headline(ctx, "TOILET TUPAI!", 290, 110, YELLOW, k=kh)


def sc_end(ctx, lt, d, t):
    jungle_bg(ctx, t)
    for i, (x, s, c) in enumerate(((250, 0.6, P_RED), (560, 0.85, P_GREEN), (850, 0.55, hexc("#d9a033")))):
        pitcher(ctx, x, 1030 + 8 * math.sin(t * 1.5 + i), s, t, body=c, body_d=mix(c, BLACK, 0.45))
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
        text(ctx, "Pernah lihat kantong semar?", 0, 0, 42, BLACK)
        ctx.restore()


SCENE_FNS = {n[3:]: f for n, f in dict(globals()).items()
             if n.startswith("sc_") and callable(f) and f.__module__ == __name__}

if __name__ == "__main__":
    run(Episode(10, SCENES, SCENE_FNS, HERE / "kantong_semar_shorts.mp4", voice_spans=VOICE_SPANS,
                music_key=2, style="v2", title_card=TITLE_CARD))
