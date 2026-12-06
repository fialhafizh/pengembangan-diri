"""Buat ikon PWA & gambar Open Graph untuk web (sekali jalan):
python tools/export_web/make_icons.py
Motif: bulatan LJK "PD" berwarna tinta merah muda di atas kertas."""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "web", "public")
INK = (214, 51, 108)
PAPER = (246, 247, 251)
GRAPHITE = (23, 27, 46)
BLUE = (30, 58, 138)


def _font(size, bold=True):
    for name in (["segoeuib.ttf", "arialbd.ttf"] if bold else ["segoeui.ttf", "arial.ttf"]):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def icon(size, maskable_pad=0.0):
    im = Image.new("RGB", (size, size), PAPER)
    d = ImageDraw.Draw(im)
    pad = int(size * (0.12 + maskable_pad))
    d.ellipse([pad, pad, size - pad, size - pad], fill=GRAPHITE)
    f = _font(int(size * 0.3))
    d.text((size / 2, size / 2), "PD", font=f, fill=PAPER, anchor="mm")
    return im


def og():
    w, h = 1200, 630
    im = Image.new("RGB", (w, h), PAPER)
    d = ImageDraw.Draw(im)
    # lembar jawab di kanan
    x0, y0 = 760, 110
    d.rounded_rectangle([x0 - 40, y0 - 50, x0 + 360, y0 + 440], radius=28, fill=(255, 255, 255), outline=(225, 228, 238), width=3)
    filled = [3, 0, 4, 1, 2, 0]
    for r in range(6):
        for c in range(5):
            cx, cy = x0 + 20 + c * 64, y0 + 20 + r * 66
            box = [cx - 22, cy - 22, cx + 22, cy + 22]
            if filled[r] == c:
                d.ellipse(box, fill=GRAPHITE)
            else:
                d.ellipse(box, outline=INK, width=4)
                d.text((cx, cy), "ABCDE"[c], font=_font(22), fill=INK, anchor="mm")
    d.text((80, 170), "Pengembangan Diri", font=_font(40), fill=INK)
    d.text((80, 230), "Latihan tes potensi", font=_font(64), fill=GRAPHITE)
    d.text((80, 305), "dan CPNS, langsung", font=_font(64), fill=GRAPHITE)
    d.text((80, 380), "dari browser.", font=_font(64), fill=GRAPHITE)
    d.text((80, 480), "Gratis, tanpa daftar, lengkap dengan pembahasan", font=_font(30, bold=False), fill=BLUE)
    return im


if __name__ == "__main__":
    icon(192).save(os.path.join(OUT, "icon-192.png"))
    icon(512).save(os.path.join(OUT, "icon-512.png"))
    icon(512, maskable_pad=0.08).save(os.path.join(OUT, "icon-maskable-512.png"))
    icon(180).save(os.path.join(OUT, "apple-touch-icon.png"))
    og().save(os.path.join(OUT, "og-image.png"), optimize=True)
    print("ok")
