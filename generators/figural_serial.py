"""Generator SERIAL GAMBAR gaya CAT BKN, versi lebih sulit dari contoh soal.

Contoh CAT: ikon berputar, isi hitam/putih berganti, simbol kecil berpindah
pojok, jumlah titik bertambah 1, tanda tanya di kotak ke-4.
Versi ini menaikkan level:
  * ikon KIRAL (panah sebelah, bendera, petir, huruf L), jadi bayangan cermin
    berbeda dari putaran, dan cermin dipakai sebagai pengecoh;
  * lima atribut berubah bersamaan: sudut ikon, pola isi (periode 2 atau 3),
    posisi simbol kecil (8 posisi, langkah ±1/±2/3), jenis simbol (bergiliran),
    dan jumlah titik (deret tidak selalu +1);
  * tanda tanya bisa di kotak ke-2, 3, atau 4 (harus menalar maju dan mundur);
  * setiap pengecoh salah tepat di SATU atribut.
"""
import math
import random

from PIL import Image, ImageDraw

from generators.figural_sulit import C, LABELS, S, _baris, _hasil, _kecil, _tanya

IKON = {
    "panah sebelah": [(0.15, -1), (0.15, 1), (-0.15, 1), (-0.15, -0.35), (-0.65, -0.35)],
    "bendera": [(-0.5, 1), (-0.5, -1), (0.65, -0.62), (-0.28, -0.25), (-0.28, 1)],
    "petir": [(0.25, -1), (-0.5, 0.12), (0.0, 0.12), (-0.25, 1), (0.5, -0.18), (0.02, -0.18)],
    "huruf L": [(-0.5, -1), (-0.1, -1), (-0.1, 0.6), (0.6, 0.6), (0.6, 1), (-0.5, 1)],
}
SIMBOL = ["bintang", "belah ketupat", "bulan sabit"]
POLA_ISI = {"hitam–putih bergantian": [1, 0], "hitam–hitam–putih": [1, 1, 0], "putih–hitam–hitam": [0, 1, 1]}
DERET_TITIK = {
    "bertambah 1": [1, 2, 3, 4, 5],
    "bertambah 1 dan 2 bergantian": [1, 2, 4, 5, 7],
    "Fibonacci (jumlah dua sebelumnya)": [1, 1, 2, 3, 5],
    "berkurang 1": [6, 5, 4, 3, 2],
    "naik-turun (2, 4, 3, 5, 4)": [2, 4, 3, 5, 4],
    "bertambah 2": [0, 2, 4, 6, 8],
}
CX, CY = 60, 52
R_IKON = 27
R_SIMBOL = 41


def _simbol(d, jenis, x, y, r=7):
    x, y, r = x * S, y * S, r * S
    if jenis == "bintang":
        pts = []
        for i in range(10):
            a = math.radians(-90 + 36 * i)
            rr = r * 1.25 if i % 2 == 0 else r * 0.5
            pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
        d.polygon(pts, fill="black")
    elif jenis == "belah ketupat":
        d.polygon([(x, y - r * 1.15), (x + r * 0.8, y), (x, y + r * 1.15), (x - r * 0.8, y)], fill="black")
    else:
        d.ellipse([x - r, y - r, x + r, y + r], fill="black")
        d.ellipse([x - r + r * 0.55, y - r - r * 0.25, x + r + r * 0.55, y + r - r * 0.25], fill="white")


def _gambar(st):
    ikon, cermin, sudut, isi, pos, simbol, titik = st
    img = Image.new("RGB", (C * S, C * S), "white")
    d = ImageDraw.Draw(img)
    d.rectangle([2 * S, 2 * S, (C - 3) * S, (C - 3) * S], outline="black", width=2 * S)
    a = math.radians(sudut)
    pts = []
    for x, y in IKON[ikon]:
        if cermin:
            x = -x
        xr, yr = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
        pts.append(((CX + xr * R_IKON) * S, (CY + yr * R_IKON) * S))
    d.polygon(pts, fill="black" if isi else "white", outline="black", width=3 * S)
    sa = math.radians(-90 + 45 * pos)
    _simbol(d, SIMBOL[simbol], CX + R_SIMBOL * math.cos(sa), CY + R_SIMBOL * math.sin(sa))
    lebar = 8
    x0 = CX - (titik * lebar - 3) / 2
    for i in range(titik):
        d.rectangle([(x0 + i * lebar) * S, 104 * S, (x0 + i * lebar + 5) * S, 109 * S], fill="black")
    return _kecil(img)


def serial_gambar():
    ikon = random.choice(list(IKON))
    a0, da = random.randrange(8) * 45, random.choice([45, 90, 135, -45, -90])
    nama_isi, isi = random.choice(list(POLA_ISI.items()))
    p0, dp = random.randrange(8), random.choice([1, 2, 3, -1, -2])
    s_urut = random.sample(range(3), random.choice([2, 3]))
    nama_titik, titik = random.choice(list(DERET_TITIK.items()))
    st = lambda i: (ikon, False, (a0 + da * i) % 360, isi[i % len(isi)], (p0 + dp * i) % 8, s_urut[i % len(s_urut)], titik[i])
    kosong = random.choice([1, 2, 3])
    b = st(kosong)
    calon = {
        "sudut": (ikon, False, (b[2] + random.choice([45, -45, 90])) % 360, *b[3:]),
        "cermin": (ikon, True, *b[2:]),
        "isi": (*b[:3], 1 - b[3], *b[4:]),
        "posisi": (*b[:4], (b[4] + random.choice([1, -1, 4])) % 8, *b[5:]),
        "simbol": (*b[:5], next(s for s in range(3) if s != b[5]), b[6]),
        "titik": (*b[:6], max(0, b[6] + random.choice([1, -1]))),
    }
    jenis = random.sample(list(calon), 4)
    salah = [calon[j] for j in jenis]
    deret = [st(i) for i in range(5)]
    if len({b, *salah}) < 5 or any(s in deret for s in salah):
        return serial_gambar()
    semua = [b] + salah
    urut = list(range(5))
    random.shuffle(urut)
    opsi = [semua[i] for i in urut]
    kunci = urut.index(0)
    soal = _baris([_tanya() if i == kosong else _gambar(deret[i]) for i in range(5)])
    arah = lambda x: "searah jarum jam" if x > 0 else "berlawanan arah jarum jam"
    nama_salah = {"sudut": "sudut ikon", "cermin": "ikon dicerminkan (bukan diputar)", "isi": "warna isi ikon",
                  "posisi": "posisi simbol kecil", "simbol": "jenis simbol kecil", "titik": "jumlah titik"}
    salah_teks = "; ".join(f"opsi {LABELS[urut.index(i + 1)]}: {nama_salah[j]}" for i, j in enumerate(jenis))
    langkah = [
        f"Ikon ({ikon}) berputar {abs(da)}° {arah(da)} setiap kotak, tidak pernah dicerminkan.",
        f"Isi ikon mengikuti pola {nama_isi}.",
        f"Simbol kecil berpindah {abs(dp)} posisi {arah(dp)} mengelilingi ikon"
        + (f", dan jenisnya bergiliran {' → '.join(SIMBOL[s] for s in s_urut)}." if len(s_urut) > 1 else "."),
        f"Jumlah titik: {', '.join(str(t) for t in titik)} ({nama_titik}).",
        f"Kotak ke-{kosong + 1} → opsi {LABELS[kunci]}. Pengecoh salah satu atribut saja: {salah_teks}.",
    ]
    return _hasil("serial_gambar",
                  f"Perhatikan deret gambar berikut! Gambar yang tepat untuk mengisi tanda tanya pada kotak ke-{kosong + 1} adalah…",
                  soal, _baris([_gambar(s) for s in opsi], LABELS), kunci,
                  "Pisahkan lima atribut: putaran ikon (awas cermin), isi hitam/putih, posisi dan jenis simbol kecil, serta jumlah titik. "
                  "Bila tanda tanya di tengah, pakai kotak sebelum DAN sesudahnya.", langkah)
