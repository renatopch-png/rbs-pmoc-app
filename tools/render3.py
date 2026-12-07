"""Reels RBS com ilustrações animadas extras: eletrica, solar, split (+ chiller/vrf/camara do render2).
Uso: python3 tools/render3.py spec.json saida.mp4 trilha.mp4
"""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R
import render2 as R2
from render2 import pipe, flow, fan, label, box, legend, COLD, HOT, LINE, BOXF, OFF
from render import Image, ImageDraw, font, ease, wrap, text_block, X0, X1, WHITE, ACC

ORANGE = (240, 140, 40)
SUN = (255, 196, 70)

def bolt(d, cx, cy, s, col):
    p = [(0.15, -1), (-0.55, 0.1), (-0.05, 0.1), (-0.2, 1), (0.55, -0.15), (0.05, -0.15), (0.3, -1)]
    d.polygon([(cx + x * s, cy + y * s) for x, y in p], fill=col)

def dia_eletrica(d, t):
    # medidor -> quadro -> circuitos (tomada, chuveiro, ar), com DPS e aterramento
    box(d, (110, 520, 300, 700))
    label(d, (205, 575), "MEDIDOR", 24, WHITE, "Bold")
    label(d, (205, 640), "%05d" % (1200 + int(t * 37)), 30, COLD, "ExtraBold")
    q = (420, 480, 700, 1000)
    d.rounded_rectangle(q, radius=18, fill=(28, 58, 104), outline=LINE, width=4)
    label(d, (560, 515), "QUADRO", 26, WHITE, "Bold")
    names = ["IDR", "DPS", "AR", "CHUV.", "TOM.", "ILUM."]
    for i, nm in enumerate(names):
        y = 560 + i * 70
        on = True
        col = ORANGE if nm in ("IDR", "DPS") else (225, 232, 244)
        d.rounded_rectangle((450, y, 530, y + 52), radius=6, fill=col)
        d.rectangle((482, y + 10, 498, y + 30), fill=(40, 60, 90))
        label(d, (610, y + 26), nm, 24, WHITE, "SemiBold")
    feed = [(300, 610), (420, 610)]
    pipe(d, feed, ORANGE, 8); flow(d, feed, t, ORANGE, 160, 40, 6)
    loads = [("AR-CONDICIONADO", 700), ("CHUVEIRO", 800), ("TOMADAS", 900)]
    for i, (nm, y) in enumerate(loads):
        p = [(700, 560 + (i + 2) * 70 + 26), (760, 560 + (i + 2) * 70 + 26), (760, y), (800, y)]
        pipe(d, p, ACC, 6); flow(d, p, t + i * 0.2, ACC, 140, 40, 5)
        box(d, (800, y - 35, 985, y + 35), nm.split("-")[0] if len(nm) > 10 else nm, 20)
    # aterramento
    g = [(560, 1000), (560, 1090)]
    pipe(d, g, (90, 200, 120), 6)
    for k, w in enumerate((90, 60, 30)):
        d.line((560 - w / 2, 1095 + k * 16, 560 + w / 2, 1095 + k * 16), fill=(90, 200, 120), width=6)
    label(d, (615, 1112), "Aterramento", 26, (150, 225, 170), "SemiBold", "lm")
    # raio sendo bloqueado pelo DPS
    ph = (t % 3) / 3
    if ph < 0.35:
        bolt(d, 250, 880 - 40 * math.sin(ph * 9), 55, (255, 220, 90))
        label(d, (250, 980), "surto", 26, (255, 220, 90), "SemiBold")
    else:
        label(d, (250, 900), "DPS protege", 26, (150, 225, 170), "SemiBold")
    legend(d, 1225, [(ORANGE, "Entrada da Light"), (ACC, "Circuitos dedicados")])

def dia_solar(d, t):
    # sol -> módulos -> microinversores -> quadro -> casa / medidor bidirecional
    cx, cy = 230, 560
    d.ellipse((cx - 70, cy - 70, cx + 70, cy + 70), fill=SUN)
    for k in range(12):
        a = k * math.pi / 6 + t * 0.4
        r1 = 90 + 8 * math.sin(t * 4 + k)
        d.line((cx + r1 * math.cos(a), cy + r1 * math.sin(a), cx + (r1 + 30) * math.cos(a), cy + (r1 + 30) * math.sin(a)), fill=SUN, width=8)
    # raios de luz até os módulos
    for k in range(3):
        ph = (t * 0.8 + k / 3) % 1
        x = cx + 80 + ph * 300; y = cy + 40 + ph * 140
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=SUN)
    for c in range(3):
        x0 = 470 + c * 170; y0 = 600
        d.polygon([(x0 + 30, y0), (x0 + 160, y0), (x0 + 140, y0 + 110), (x0 + 10, y0 + 110)], fill=(26, 70, 150), outline=LINE)
        for g in (1, 2, 3):
            f = g / 4
            d.line((x0 + 30 + 130 * f, y0, x0 + 10 + 130 * f, y0 + 110), fill=(110, 150, 210), width=2)
        d.line((x0 + 20, y0 + 55, x0 + 150, y0 + 55), fill=(110, 150, 210), width=2)
        box(d, (x0 + 45, y0 + 135, x0 + 125, y0 + 175), "µINV", 18)
    bus = [(525, 795), (865, 795)]
    pipe(d, bus, ORANGE, 7)
    down = [(700, 795), (700, 900)]
    pipe(d, down, ORANGE, 7); flow(d, down, t, ORANGE, 120, 40, 6); flow(d, bus, t, ORANGE, 120, 40, 6)
    box(d, (610, 900, 790, 990), "QUADRO", 24)
    # casa
    d.polygon([(150, 960), (330, 840), (510, 960)], fill=(222, 200, 130))
    d.rectangle((180, 960, 480, 1150), fill=(235, 238, 244))
    d.rectangle((300, 1050, 360, 1150), fill=(120, 132, 152))
    lit = 0.6 + 0.4 * math.sin(t * 3)
    for wx in (210, 400):
        c = (int(255 * lit), int(220 * lit), 120)
        d.rectangle((wx, 1000, wx + 50, 1050), fill=c)
    h = [(610, 945), (480, 945)]
    pipe(d, h, ACC, 6); flow(d, h, t, ACC, 110, 40, 5)
    # medidor / rede
    g = [(790, 945), (870, 945), (870, 1060)]
    pipe(d, g, ACC, 6); flow(d, g, t, ACC, 110, 40, 5)
    box(d, (790, 1060, 985, 1170))
    label(d, (887, 1095), "LIGHT", 24, WHITE, "Bold")
    label(d, (887, 1140), "crédito +%d" % int(t * 12), 24, (150, 225, 170), "SemiBold")
    legend(d, 1225, [(SUN, "Sol"), (ORANGE, "Energia gerada"), (ACC, "Consumo e crédito")])

def dia_split(d, t):
    # evaporadora na parede, ar frio, condensadora externa e linhas de cobre
    d.rectangle((110, 480, 700, 1180), outline=LINE, width=4)
    label(d, (405, 1150), "Ambiente", 26, (200, 214, 235), "Medium")
    d.rounded_rectangle((160, 540, 600, 670), radius=30, fill=(238, 242, 248), outline=LINE, width=3)
    d.rounded_rectangle((200, 630, 560, 652), radius=10, fill=(200, 208, 222))
    d.ellipse((540, 565, 556, 581), fill=(80, 200, 140))
    for k in range(5):
        ph = (t * 0.5 + k / 5) % 1
        y = 690 + ph * 380
        al = 1 - ph
        pts = [(200 + j * 25, y + 12 * math.sin(j * 0.8 + t * 3 + k)) for j in range(15)]
        col = tuple(int(c * al + 22 * (1 - al)) for c in COLD)
        d.line(pts, fill=col, width=7, joint="curve")
    temp = max(23, 30 - int(t * 1.2))
    box(d, (470, 960, 670, 1080))
    label(d, (570, 1020), "%d °C" % temp, 46, COLD, "ExtraBold")
    # linhas
    suc = [(600, 590), (800, 590), (800, 800)]
    liq = [(840, 800), (840, 620), (600, 620)]
    pipe(d, suc, COLD, 9); pipe(d, liq, HOT, 7)
    flow(d, suc, t, COLD, 120, 50, 6); flow(d, liq, t, HOT, 120, 50, 6)
    box(d, (740, 800, 985, 1000))
    fan(d, (862, 890), 60, t, LINE, 6)
    label(d, (862, 975), "CONDENSADORA", 22, WHITE, "Bold")
    for k in range(3):
        ph = (t * 0.6 + k / 3) % 1
        x = 900 + 18 * math.sin(ph * 6); y = 790 - ph * 180
        d.text((x, y), "≈", font=font("Bold", 40), fill=HOT, anchor="mm")
    legend(d, 1225, [(COLD, "Ar e linha fria"), (HOT, "Calor para fora")])

_orig = R2.scene_diagram
def scene_diagram(img, s, t):
    k = s["kind"]
    if k not in ("eletrica", "solar", "split"):
        return _orig(img, s, t)
    d0 = ImageDraw.Draw(img)
    a1, a2, a3 = ease(t / 0.5), ease((t - 0.3) / 0.6), ease((t - 0.8) / 0.5)
    ft = font("ExtraBold", 64)
    text_block(img, X0, 280, wrap(d0, s["title"], ft, X1 - X0), ft, WHITE, 74, a1, (1 - a1) * 30)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    {"eletrica": dia_eletrica, "solar": dia_solar, "split": dia_split}[k](d, t)
    if a2 < 1:
        layer.putalpha(layer.split()[3].point(lambda v: int(v * a2)))
    img.alpha_composite(layer)
    fc = font("Regular", 38)
    text_block(img, X0, 1290, wrap(d0, s["caption"], fc, X1 - X0), fc, (215, 225, 240), 52, a3, 0)

R.DRAW["diagram"] = scene_diagram

if __name__ == "__main__":
    R.main(*sys.argv[1:4])
