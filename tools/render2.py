"""Reels RBS com cena de ilustração animada (diagram).
Uso: python3 tools/render2.py spec.json saida.mp4 trilha.mp4
Cena extra: {"type":"diagram","dur":8,"kind":"chiller|vrf|camara","title":"...","caption":"..."}
"""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R
from render import Image, ImageDraw, font, ease, wrap, text_block, X0, X1, WHITE, ACC

COLD = (96, 178, 255)
HOT = (255, 122, 92)
LINE = (190, 208, 235)
BOXF = (24, 62, 118)
OFF = (110, 125, 150)

def poly_len(p):
    return sum(math.dist(p[i], p[i + 1]) for i in range(len(p) - 1))

def point_at(p, s):
    for i in range(len(p) - 1):
        L = math.dist(p[i], p[i + 1])
        if s <= L:
            f = s / L if L else 0
            return (p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f)
        s -= L
    return p[-1]

def pipe(d, p, col, w=10):
    d.line(p, fill=col, width=w, joint="curve")
    for q in p[1:-1]:
        d.ellipse((q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2), fill=col)

def flow(d, p, t, col, speed=140, gap=56, r=7):
    L = poly_len(p)
    off = (t * speed) % gap
    s = off
    while s < L:
        x, y = point_at(p, s)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255))
        d.ellipse((x - r + 2, y - r + 2, x + r - 2, y + r - 2), fill=col)
        s += gap

def fan(d, c, r, t, col=LINE, speed=4.0):
    x, y = c
    d.ellipse((x - r, y - r, x + r, y + r), outline=col, width=4)
    for k in range(3):
        a = t * speed + k * 2 * math.pi / 3
        d.line((x, y, x + r * 0.8 * math.cos(a), y + r * 0.8 * math.sin(a)), fill=col, width=6)
    d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=col)

def label(d, xy, txt, size=26, col=WHITE, w="SemiBold", anchor="mm"):
    d.text(xy, txt, font=font(w, size), fill=col, anchor=anchor)

def box(d, r, txt=None, size=26, fill=BOXF, outline=LINE):
    d.rounded_rectangle(r, radius=14, fill=fill, outline=outline, width=4)
    if txt:
        label(d, ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), txt, size)

def legend(d, y, items):
    x = X0
    for col, txt in items:
        d.ellipse((x, y - 11, x + 22, y + 11), fill=col)
        d.text((x + 34, y), txt, font=font("Medium", 30), fill=(215, 225, 240), anchor="lm")
        x += 34 + d.textlength(txt, font=font("Medium", 30)) + 50

# ---------------- diagramas ----------------
def dia_chiller(d, t):
    floors = [480, 713, 946]
    d.rectangle((620, 480, 970, 1180), outline=LINE, width=4)
    for y in floors[1:]:
        d.line((620, y, 970, y), fill=LINE, width=3)
    supT = [(430, 1030), (560, 1030), (560, floors[0] + 90)]
    retT = [(520, floors[0] + 140), (520, 1150), (430, 1150)]
    sup = [[(560, top + 90), (670, top + 90)] for top in floors]
    ret = [[(670, top + 140), (520, top + 140)] for top in floors]
    pipe(d, retT, HOT)
    for p in ret: pipe(d, p, HOT)
    pipe(d, supT, COLD)
    for p in sup: pipe(d, p, COLD)
    for i, top in enumerate(floors):
        box(d, (670, top + 60, 830, top + 170), "FAN-COIL", 22)
        label(d, (900, top + 115), "%dº andar" % (3 - i), 24, (200, 214, 235), "Medium")
        for k in range(3):  # ar frio saindo
            yy = top + 195
            x = 690 + k * 50 + (t * 40 % 50)
            d.line((x, yy, x + 24, yy), fill=COLD, width=4)
    flow(d, supT, t, COLD); flow(d, retT, t, HOT)
    for p in sup: flow(d, p, t, COLD, 90, 45)
    for p in ret: flow(d, p, t, HOT, 90, 45)
    box(d, (110, 980, 430, 1180))
    fan(d, (200, 1035), 34, t); fan(d, (340, 1035), 34, t)
    label(d, (270, 1130), "CHILLER", 34, WHITE, "Bold")
    d.ellipse((462, 1008, 506, 1052), fill=BOXF, outline=WHITE, width=4)
    label(d, (484, 1030), "B", 22, WHITE, "Bold")
    legend(d, 1225, [(COLD, "Água gelada ≈ 7 °C"), (HOT, "Retorno ≈ 12 °C")])

def dia_vrf(d, t):
    box(d, (380, 480, 700, 640))
    fan(d, (470, 545), 40, t); fan(d, (610, 545), 40, t)
    label(d, (540, 615), "CONDENSADORA VRF", 22, WHITE, "Bold")
    rooms = [((110, 700, 500, 920), "Recepção", "24 °C", True),
             ((580, 700, 970, 920), "Escritório", "22 °C", True),
             ((110, 950, 500, 1170), "Reunião", "20 °C", True),
             ((580, 950, 970, 1170), "Sala vazia", "Desligada", False)]
    trunk = [(540, 640), (540, 1000)]
    pipe(d, trunk, ACC, 12)
    branches = []
    for r, name, temp, on in rooms:
        cx = (r[0] + r[2]) / 2
        p = [(540, r[1] + 40), (cx + 95 if cx < 540 else cx - 95, r[1] + 40)]
        pipe(d, p, ACC if on else OFF, 8)
        branches.append((p, on))
    flow(d, trunk, t, ACC, 160)
    for (r, name, temp, on), (p, _) in zip(rooms, branches):
        d.rounded_rectangle(r, radius=18, outline=LINE if on else OFF, width=3)
        cx = (r[0] + r[2]) / 2
        box(d, (cx - 95, r[1] + 22, cx + 95, r[1] + 62), fill=BOXF if on else (40, 55, 80), outline=LINE if on else OFF)
        if on:
            flow(d, p, t, ACC, 120, 50, 6)
            for k in range(3):
                yy = r[1] + 75 + ((t * 45 + k * 13) % 40)
                d.line((cx - 60 + k * 50, yy, cx - 40 + k * 50, yy), fill=COLD, width=4)
        label(d, (cx, r[1] + 150), name, 32, WHITE if on else OFF, "SemiBold")
        label(d, (cx, r[1] + 195), temp, 40 if on else 30, COLD if on else OFF, "ExtraBold" if on else "Medium")
    legend(d, 1225, [(ACC, "Refrigerante (linhas de cobre)"), (OFF, "Zona desligada")])

def dia_camara(d, t, dur):
    o = (110, 520, 760, 1150); w = 34
    d.rectangle(o, fill=(222, 200, 130))
    d.rectangle((o[0] + w, o[1] + w, o[2] - w, o[3] - w), fill=(22, 70, 130))
    d.rectangle(o, outline=(235, 238, 244), width=5)
    d.rectangle((o[0] + w, o[1] + w, o[2] - w, o[3] - w), outline=(235, 238, 244), width=4)
    # carga paletizada
    for i in range(3):
        for j in range(2):
            x = 190 + i * 100; y = 1010 - j * 75
            d.rectangle((x, y, x + 88, y + 68), fill=(170, 130, 90), outline=(120, 90, 60), width=3)
    d.rectangle((180, 1080, 480, 1100), fill=(140, 110, 80))
    # display
    cong = t > dur / 2
    box(d, (175, 585, 430, 700), fill=(10, 30, 60))
    label(d, (302, 627), "-18 °C" if cong else "0 °C", 48, COLD, "ExtraBold")
    label(d, (302, 678), "CONGELADOS" if cong else "RESFRIADOS", 20, (200, 214, 235), "SemiBold")
    # evaporadora
    box(d, (500, 575, 715, 655))
    fan(d, (545, 615), 26, t)
    label(d, (640, 615), "EVAP.", 24, WHITE, "Bold")
    # ar frio / neve
    for k in range(14):
        ph = (t * 0.35 + k / 14) % 1
        x = 520 - ph * 300 + 30 * math.sin(k * 1.7 + t * 2)
        y = 675 + ph * 300 + (k % 3) * 12
        r = 5 if cong else 4
        d.ellipse((x - r, y - r, x + r, y + r), fill=(235, 245, 255) if cong else COLD)
    # condensadora externa e linhas
    suc = [(715, 600), (830, 600), (830, 860)]
    liq = [(870, 860), (870, 630), (715, 630)]
    pipe(d, suc, COLD, 9); pipe(d, liq, HOT, 7)
    flow(d, suc, t, COLD, 120, 50, 6); flow(d, liq, t, HOT, 120, 50, 6)
    box(d, (790, 860, 985, 1040))
    fan(d, (887, 940), 50, t)
    label(d, (887, 1065), "CONDENSADORA", 22, WHITE, "Bold")
    for k in range(3):  # calor saindo
        ph = (t * 0.6 + k / 3) % 1
        x = 945 + 18 * math.sin(ph * 6); y = 850 - ph * 200
        d.text((x, y), "≈", font=font("Bold", 40), fill=HOT + (int(255 * (1 - ph)),), anchor="mm")
    label(d, (o[0], 1175), "Painel isolante PIR/PUR", 28, (222, 200, 130), "SemiBold", "lm")
    legend(d, 1225, [(COLD, "Frio para dentro"), (HOT, "Calor para fora")])

def scene_diagram(img, s, t):
    d0 = ImageDraw.Draw(img)
    a1, a2, a3 = ease(t / 0.5), ease((t - 0.3) / 0.6), ease((t - 0.8) / 0.5)
    ft = font("ExtraBold", 64)
    text_block(img, X0, 280, wrap(d0, s["title"], ft, X1 - X0), ft, WHITE, 74, a1, (1 - a1) * 30)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k = s["kind"]
    if k == "chiller": dia_chiller(d, t)
    elif k == "vrf": dia_vrf(d, t)
    else: dia_camara(d, t, s["dur"])
    if a2 < 1:
        alpha = layer.split()[3].point(lambda v: int(v * a2))
        layer.putalpha(alpha)
    img.alpha_composite(layer)
    fc = font("Regular", 38)
    text_block(img, X0, 1290, wrap(d0, s["caption"], fc, X1 - X0), fc, (215, 225, 240), 52, a3, 0)

R.DRAW["diagram"] = scene_diagram

if __name__ == "__main__":
    R.main(*sys.argv[1:4])
