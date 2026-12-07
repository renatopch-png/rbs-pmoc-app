"""Carrosséis RBS 1080x1350 no padrão visual (navy, Inter, pill RBS, CTA branco).
Uso: python3 tools/carrossel.py spec.json carrosseis/prefixo
"""
import json, sys, math
from PIL import Image, ImageDraw, ImageFont
import numpy as np

W, H = 1080, 1350
F = "/usr/share/fonts/opentype/inter/Inter-%s.otf"
def font(w, s): return ImageFont.truetype(F % w, s)
WHITE = (255, 255, 255)
ORANGE = (232, 128, 36)
BLUE = (34, 116, 220)
ROW = (36, 64, 108)
SUB = (196, 210, 232)
LINE = (190, 208, 235)
COLD = (110, 190, 255)
X0, X1 = 35, 1045

def bg():
    yy, xx = np.mgrid[0:H, 0:W]
    t = yy / H
    a = np.array((12, 30, 62)); b = np.array((22, 48, 92))
    arr = a[None, None] * (1 - t[..., None]) + b[None, None] * t[..., None]
    d = np.sqrt((xx - 900) ** 2 + (yy - 200) ** 2)
    arr += np.clip(1 - d / 650, 0, 1)[..., None] * np.array([10, 16, 26])
    return Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))

def wrap(d, text, f, maxw):
    out = []
    for para in text.split("\n"):
        cur = ""
        for w in para.split():
            t = (cur + " " + w).strip()
            if d.textlength(t, font=f) <= maxw: cur = t
            else: out.append(cur); cur = w
        out.append(cur)
    return out

def para(d, x, y, text, f, col, maxw, lh):
    for ln in wrap(d, text, f, maxw):
        d.text((x, y), ln, font=f, fill=col); y += lh
    return y

def chrome(d, i, n):
    fb, fr = font("Bold", 26), font("Regular", 26)
    w = d.textlength("RBS ", font=fb) + d.textlength("Engenharia Térmica", font=fr)
    d.rounded_rectangle((X0, 30, X0 + w + 30, 90), radius=30, fill=(30, 56, 100))
    d.text((X0 + 15, 47), "RBS", font=fb, fill=WHITE)
    d.text((X0 + 15 + d.textlength("RBS ", font=fb), 47), "Engenharia Térmica", font=fr, fill=WHITE)
    if i > 1:
        d.text((X1, 50), f"{i}/{n}", font=font("SemiBold", 26), fill=WHITE, anchor="ra")

def tag(d, x, y, txt):
    f = font("Bold", 26)
    w = d.textlength(txt, font=f)
    d.rounded_rectangle((x, y, x + w + 30, y + 50), radius=25, fill=ORANGE)
    d.text((x + 15, y + 11), txt, font=f, fill=WHITE)

# ------------------- ilustrações de capa -------------------
def bolt(d, cx, cy, s, col):
    p = [(0.15, -1), (-0.55, 0.1), (-0.05, 0.1), (-0.2, 1), (0.55, -0.15), (0.05, -0.15), (0.3, -1)]
    d.polygon([(cx + x * s, cy + y * s) for x, y in p], fill=col)

def ill_eletrica(d):
    # quadro de distribuição
    d.rounded_rectangle((300, 150, 780, 640), radius=24, fill=(28, 58, 104), outline=LINE, width=5)
    d.rounded_rectangle((340, 190, 740, 600), radius=14, fill=(18, 40, 76))
    for r in range(3):
        y = 230 + r * 120
        d.rectangle((360, y + 30, 720, y + 42), fill=(70, 95, 135))
        for c in range(6):
            x = 372 + c * 58
            col = ORANGE if (r, c) in [(0, 0), (1, 0)] else (225, 232, 244)
            d.rounded_rectangle((x, y, x + 42, y + 78), radius=6, fill=col)
            d.rectangle((x + 14, y + 16, x + 28, y + 40), fill=(40, 60, 90))
    d.ellipse((760, 110, 940, 290), fill=ORANGE)
    bolt(d, 850, 200, 70, WHITE)

def snow(d, cx, cy, r, col, w=8):
    for k in range(6):
        a = k * math.pi / 3
        x2, y2 = cx + r * math.cos(a), cy + r * math.sin(a)
        d.line((cx, cy, x2, y2), fill=col, width=w)
        for s in (0.55,):
            bx, by = cx + r * s * math.cos(a), cy + r * s * math.sin(a)
            for da in (0.6, -0.6):
                d.line((bx, by, bx + r * 0.3 * math.cos(a + da), by + r * 0.3 * math.sin(a + da)), fill=col, width=w - 2)

def ill_refrigeracao(d):
    # câmara frigorífica com porta e display
    d.rectangle((220, 170, 820, 640), fill=(222, 228, 238), outline=LINE, width=4)
    for x in range(220, 820, 100):
        d.line((x, 170, x, 640), fill=(190, 198, 212), width=3)
    d.rectangle((400, 250, 640, 640), fill=(205, 214, 228), outline=(150, 162, 182), width=5)
    d.rounded_rectangle((590, 420, 615, 500), radius=8, fill=(120, 132, 152))
    d.rounded_rectangle((250, 200, 380, 260), radius=8, fill=(12, 30, 60))
    d.text((315, 230), "-18 °C", font=font("ExtraBold", 30), fill=COLD, anchor="mm")
    d.rectangle((660, 190, 800, 240), fill=(170, 180, 198))
    d.ellipse((780, 110, 960, 290), fill=BLUE)
    snow(d, 870, 200, 62, WHITE)

def ill_climatizacao(d):
    # split na parede com fluxo de ar
    d.rounded_rectangle((180, 200, 820, 380), radius=40, fill=(238, 242, 248), outline=LINE, width=4)
    d.rounded_rectangle((230, 320, 770, 350), radius=12, fill=(200, 208, 222))
    d.ellipse((730, 235, 750, 255), fill=(80, 200, 140))
    for k in range(4):
        y = 420 + k * 55
        pts = [(260 + j * 30, y + 14 * math.sin(j * 0.9 + k)) for j in range(17)]
        d.line(pts, fill=COLD, width=8, joint="curve")
    d.ellipse((790, 100, 960, 270), fill=BLUE)
    d.text((875, 185), "23°", font=font("ExtraBold", 64), fill=WHITE, anchor="mm")

def ill_solar(d):
    d.ellipse((760, 100, 940, 280), fill=(255, 190, 60))
    for k in range(12):
        a = k * math.pi / 6
        d.line((850 + 115 * math.cos(a), 190 + 115 * math.sin(a), 850 + 150 * math.cos(a), 190 + 150 * math.sin(a)), fill=(255, 190, 60), width=10)
    # 2 fileiras de módulos em perspectiva
    for row in range(2):
        for c in range(3):
            x0 = 130 + c * 200 + row * 60; y0 = 300 + row * 180
            poly = [(x0 + 40, y0), (x0 + 220, y0), (x0 + 190, y0 + 150), (x0 + 10, y0 + 150)]
            d.polygon(poly, fill=(26, 70, 150), outline=LINE)
            for g in range(1, 4):
                f = g / 4
                d.line((x0 + 40 + 180 * f, y0, x0 + 10 + 180 * f, y0 + 150), fill=(110, 150, 210), width=2)
            for g in range(1, 3):
                f = g / 3
                d.line((x0 + 40 - 30 * f, y0 + 150 * f, x0 + 220 - 30 * f, y0 + 150 * f), fill=(110, 150, 210), width=2)

ILL = {"eletrica": ill_eletrica, "refrigeracao": ill_refrigeracao,
       "climatizacao": ill_climatizacao, "solar": ill_solar}

# ------------------- cards -------------------
def cover(c, n):
    im = bg(); d = ImageDraw.Draw(im)
    ILL[c["ill"]](d)
    chrome(d, 1, n)
    f = font("Bold", 68)
    tl = wrap(d, c["title"], f, X1 - X0); sl = wrap(d, c["sub"], font("Regular", 36), X1 - X0)
    y = H - 90 - (80 + len(tl) * 80 + 18 + len(sl) * 48)
    tag(d, X0, y, c["tag"]); y += 80
    for ln in wrap(d, c["title"], f, X1 - X0):
        d.text((X0, y), ln, font=f, fill=WHITE); y += 80
    y += 18
    para(d, X0, y, c["sub"], font("Regular", 36), SUB, X1 - X0, 48)
    return im

def title(d, y, t):
    f = font("Bold", 56)
    for ln in wrap(d, t, f, X1 - X0):
        d.text((X0, y), ln, font=f, fill=WHITE); y += 66
    return y + 24

def rows_body(d, c):
    y = title(d, 150, c["title"])
    fT, fB = font("Bold", 40), font("Regular", 32)
    for r in c["rows"]:
        hi = r.get("hi")
        bl = wrap(d, r.get("body", ""), fB, X1 - X0 - 60) if r.get("body") else []
        h = 44 + 50 + len(bl) * 42 + (8 if bl else -4)
        d.rounded_rectangle((X0, y, X1, y + h), radius=16, fill=BLUE if hi else ROW)
        d.text((X0 + 30, y + 22), r["t"], font=fT, fill=WHITE)
        yy = y + 78
        for ln in bl:
            d.text((X0 + 30, yy), ln, font=fB, fill=WHITE if hi else SUB); yy += 42
        y += h + 22
    if c.get("note"):
        para(d, X0, y + 10, c["note"], font("Regular", 30), SUB, X1 - X0, 40)

def bullets_body(d, c):
    y = title(d, 150, c["title"])
    f = font("Medium", 42)
    for b in c["bullets"]:
        d.rectangle((X0, y + 18, X0 + 18, y + 36), fill=ORANGE)
        for k, ln in enumerate(wrap(d, b, f, X1 - X0 - 40)):
            d.text((X0 + 40, y), ln, font=f, fill=WHITE); y += 54
        y += 30
    if c.get("box"):
        y += 10
        fb = font("SemiBold", 36)
        lines = wrap(d, c["box"], fb, X1 - X0 - 60)
        h = 54 + len(lines) * 48
        d.rounded_rectangle((X0, y, X1, y + h), radius=16, fill=ORANGE)
        yy = y + 25
        for ln in lines:
            d.text((X0 + 30, yy), ln, font=fb, fill=WHITE); yy += 48

def cta_body(d, c):
    y = 260
    f = font("Bold", 60)
    for ln in wrap(d, c["title"], f, X1 - X0):
        d.text((X0, y), ln, font=f, fill=WHITE); y += 72
    y += 20
    y = para(d, X0, y, c["body"], font("Regular", 32), SUB, X1 - X0, 44) + 40
    d.rounded_rectangle((X0, y, X1, y + 300), radius=22, fill=WHITE)
    d.text((X0 + 40, y + 40), "ORÇAMENTO PELO WHATSAPP", font=font("Bold", 26), fill=BLUE)
    d.text((X0 + 40, y + 80), "(21) 96458-1719", font=font("ExtraBold", 74), fill=(12, 30, 62))
    d.text((X0 + 40, y + 180), "Responsável técnico e ART em todo serviço", font=font("Regular", 28), fill=(70, 80, 100))
    d.text((X0 + 40, y + 228), "rbsengenhariatermica.com.br", font=font("SemiBold", 30), fill=BLUE)

def centered(fn):
    def g(c, i, n):
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        fn(d, c)
        box = layer.getbbox()
        top, bot = 130, 1290 if fn is not cta_body else 1240
        off = (top + bot) // 2 - (box[1] + box[3]) // 2
        im = bg().convert("RGBA")
        im.alpha_composite(layer, (0, off))
        d2 = ImageDraw.Draw(im); chrome(d2, i, n)
        if fn is cta_body:
            d2.text((X1, H - 50), "Zona Oeste, Barra, Recreio, Zona Sul e Centro · @rbs.engenhariatermica",
                    font=font("Regular", 24), fill=SUB, anchor="rs")
        return im.convert("RGB")
    return g

KIND = {"rows": centered(rows_body), "bullets": centered(bullets_body), "cta": centered(cta_body)}

if __name__ == "__main__":
    spec = json.load(open(sys.argv[1])); pre = sys.argv[2]
    cards = spec["cards"]; n = len(cards)
    for i, c in enumerate(cards, 1):
        im = cover(c, n) if i == 1 else KIND[c["kind"]](c, i, n)
        im.save(f"{pre}-{i:02d}.jpg", quality=90)
