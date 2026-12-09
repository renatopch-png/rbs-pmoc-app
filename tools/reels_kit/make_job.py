#!/usr/bin/env python3
"""Cria um job de montagem de Reel RBS (modelo aprovado em 09/12/2026).

Uso:  python3 tools/reels_kit/make_job.py job.json
job.json:
{
  "slug": "2026-12-16-disjuntor-desarmando",          # nome do MP4 final em reels/
  "urls": ["<preview_url parte 1>", "<preview_url parte 2>"],
  "captions": [                                         # 6 textos: 3 da parte 1 e 3 da parte 2
    [["DISJUNTOR DESARMANDO?", true]],
    [["Linha 1", false], ["Linha 2 destaque", true]],
    ...
  ],
  "end_title": "Frase curta do encerramento",
  "end_sub": "Subtítulo do encerramento"
}
Gera reels/jobs/<slug>/ com c1..c7.png, endcard.png, urls.txt e build.sh.
O push na branch midias-instagram dispara o GitHub Action que monta o vídeo
em reels/<slug>.mp4 e a capa em reels/capas/<slug>.jpg.
Cada texto deve caber em uma linha (até ~26 caracteres por linha).
"""
import json, os, sys, shutil
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

KIT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(KIT, "..", ".."))
W, H = 1080, 1920
WHITE = (255, 255, 255); BLUE = (90, 166, 255); INK = (12, 30, 66); NAVY = (11, 37, 69)

FONT_DIRS = ["/usr/share/fonts/opentype/inter/"]
def F(weight, size):
    for d in FONT_DIRS:
        p = os.path.join(d, f"Inter-{weight}.otf")
        if os.path.exists(p): return ImageFont.truetype(p, size)
    fb = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    return ImageFont.truetype(fb, int(size * 0.92))

def tw(d, s, f): b = d.textbbox((0, 0), s, font=f); return b[2] - b[0]

LOGO = Image.open(os.path.join(KIT, "logo.png")).convert("RGBA")
def circle(d):
    img = LOGO.resize((d, d), Image.LANCZOS)
    m = Image.new("L", (d, d), 0); ImageDraw.Draw(m).ellipse((0, 0, d - 1, d - 1), fill=255)
    out = Image.new("RGBA", (d, d)); out.paste(img, (0, 0), m); return out

def badge():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    im.alpha_composite(circle(96), (48, 70))
    sh = Image.new("RGBA", (W, H)); ds = ImageDraw.Draw(sh)
    ds.text((160, 92), "RBS Engenharia Térmica", font=F("Bold", 34), fill=(0, 0, 0, 170))
    ds.text((160, 134), "@rbs.engenhariatermica", font=F("Medium", 27), fill=(0, 0, 0, 170))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)))
    d.text((158, 88), "RBS Engenharia Térmica", font=F("Bold", 34), fill=WHITE)
    d.text((158, 130), "@rbs.engenhariatermica", font=F("Medium", 27), fill=(220, 232, 255))
    return im

def caption(base, lines):
    im = base.copy(); d = ImageDraw.Draw(im); y = 230
    for txt, hl in lines:
        size = 66
        while tw(d, txt, F("Black", size)) > W - 140 and size > 40: size -= 2
        f = F("Black", size); w = tw(d, txt, f); x = (W - w) // 2
        d.rounded_rectangle((x - 30, y - 12, x + w + 30, y + size + 18), 22, fill=(BLUE if hl else NAVY) + (235,))
        d.text((x, y), txt, font=f, fill=(INK if hl else WHITE)); y += size + 42
    return im

def endcard(title, sub):
    yy = np.linspace(0, 1, H)[:, None]; xx = np.linspace(0, 1, W)[None, :]; k = 0.65 * yy + 0.35 * xx
    a = np.zeros((H, W, 3), np.uint8)
    for i, (c0, c1) in enumerate(zip((7, 24, 58), (16, 70, 140))): a[..., i] = (c0 + (c1 - c0) * k).astype(np.uint8)
    im = Image.fromarray(a).convert("RGBA"); d = ImageDraw.Draw(im)
    im.alpha_composite(circle(380), ((W - 380) // 2, 330))
    def ctr(s, f, y, c):
        while tw(d, s, f) > W - 80 and f.size > 24: f = F("SemiBold", f.size - 2)
        d.text(((W - tw(d, s, f)) // 2, y), s, font=f, fill=c)
    ctr(title, F("ExtraBold", 56), 780, WHITE)
    ctr(sub, F("SemiBold", 44), 860, (200, 222, 255))
    bw, bh = 860, 130; bx = (W - bw) // 2; by = 980
    d.rounded_rectangle((bx, by, bx + bw, by + bh), 65, fill=(37, 211, 102))
    ctr("WhatsApp (21) 96458-1719", F("ExtraBold", 56), by + 32, WHITE)
    ctr("@rbs.engenhariatermica", F("SemiBold", 46), 1170, (200, 222, 255))
    ctr("Zona Oeste • Barra • Recreio • Zona Sul • Centro", F("Medium", 34), 1250, (185, 205, 240))
    ctr("Climatização • Refrigeração • Elétrica • Energia Solar", F("Medium", 32), 1300, (185, 205, 240))
    return im.convert("RGB")

def main(path):
    job = json.load(open(path))
    slug = job["slug"]; caps = job["captions"]
    assert len(caps) == 6 and len(job["urls"]) == 2, "precisa de 6 legendas e 2 urls"
    out = os.path.join(ROOT, "reels", "jobs", slug); os.makedirs(out, exist_ok=True)
    b = badge(); b.save(os.path.join(out, "c7.png"))
    for i, lines in enumerate(caps, 1): caption(b, lines).save(os.path.join(out, f"c{i}.png"))
    endcard(job["end_title"], job["end_sub"]).save(os.path.join(out, "endcard.png"))
    open(os.path.join(out, "urls.txt"), "w").write("\n".join(job["urls"]) + "\n")
    tpl = open(os.path.join(KIT, "build_template.sh")).read().replace("__SLUG__", slug)
    open(os.path.join(out, "build.sh"), "w").write(tpl); os.chmod(os.path.join(out, "build.sh"), 0o755)
    print("job criado em", out)

if __name__ == "__main__":
    main(sys.argv[1])
