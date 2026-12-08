"""Generator soal figural TIU tingkat SANGAT sulit (5 opsi A–E).

Setiap gambar digambar dari sebuah "keadaan" (tuple atribut), dan kunci dihitung
dari aturan yang sama. Pengecoh dibuat hanya SATU atribut salah, sehingga peserta
harus memeriksa semua atribut, bukan sekadar menebak dari kesan sekilas.

Jenis:
  seri_gambar    : 4 atribut berubah bersamaan dengan langkah berbeda.
  matriks_gambar : matriks 3×3 gaya Raven (bentuk, arsiran, jumlah = persegi latin).
  analogi_gambar : A : B = C : ? dengan transformasi putar/cermin/balik warna (dicek tunggal).
  cermin_gambar  : empat gambar hasil putaran, satu hasil pencerminan.
"""
import io
import math
import random

from PIL import Image, ImageDraw, ImageFont

C = 120          # ukuran sel akhir
S = 3            # supersampling supaya garis halus
M = 10           # jarak antarsel
LABELS = ["A", "B", "C", "D", "E"]
ABU = (140, 140, 140)

try:
    _FONT = ImageFont.truetype("arial.ttf", 22)
    _FONT_BESAR = ImageFont.truetype("arialbd.ttf", 54)
except OSError:
    _FONT = _FONT_BESAR = ImageFont.load_default()


def _kanvas():
    img = Image.new("RGB", (C * S, C * S), "white")
    return img, ImageDraw.Draw(img)


def _kecil(img):
    return img.resize((C, C), Image.LANCZOS)


def _tanya():
    img = Image.new("RGB", (C, C), "white")
    d = ImageDraw.Draw(img)
    d.rectangle([2, 2, C - 3, C - 3], outline=(170, 170, 170), width=2)
    bb = d.textbbox((0, 0), "?", font=_FONT_BESAR)
    d.text(((C - (bb[2] - bb[0])) / 2 - bb[0], (C - (bb[3] - bb[1])) / 2 - bb[1]), "?", fill=(90, 90, 90), font=_FONT_BESAR)
    return img


def _baris(images, labels=None):
    n = len(images)
    lh = 26 if labels else 0
    strip = Image.new("RGB", (n * C + (n - 1) * M, C + lh), "white")
    d = ImageDraw.Draw(strip)
    for i, im in enumerate(images):
        x = i * (C + M)
        strip.paste(im, (x, 0))
        if labels:
            bb = d.textbbox((0, 0), labels[i], font=_FONT)
            d.text((x + (C - (bb[2] - bb[0])) / 2, C + 2), labels[i], fill="black", font=_FONT)
    return strip


def _grid(rows):
    """rows: list baris berisi Image; menjadi satu gambar matriks."""
    n = len(rows)
    out = Image.new("RGB", (n * C + (n - 1) * M, n * C + (n - 1) * M), "white")
    for r, baris in enumerate(rows):
        for k, im in enumerate(baris):
            out.paste(im, (k * (C + M), r * (C + M)))
    return out


def _png(img):
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _opsi(benar, salah):
    """benar/salah = keadaan; return (urutan keadaan, indeks kunci)."""
    semua = [benar] + salah
    urut = list(range(5))
    random.shuffle(urut)
    return [semua[i] for i in urut], urut.index(0)


# =================================================================== 1. seri
POS8 = [(18, 18), (60, 18), (102, 18), (102, 60), (102, 102), (60, 102), (18, 102), (18, 60)]
NAMA_POS = "searah jarum jam"
BENTUK_PENANDA = ["lingkaran", "segitiga", "persegi"]


def _penanda(d, bentuk, x, y, r=8):
    x, y, r = x * S, y * S, r * S
    if bentuk == "lingkaran":
        d.ellipse([x - r, y - r, x + r, y + r], fill="black")
    elif bentuk == "segitiga":
        d.polygon([(x, y - r), (x + r, y + r * 0.8), (x - r, y + r * 0.8)], fill="black")
    else:
        d.rectangle([x - r * 0.85, y - r * 0.85, x + r * 0.85, y + r * 0.85], fill="black")


def _gambar_seri(st):
    pos, bentuk, sudut, kuadran = st
    img, d = _kanvas()
    d.rectangle([8 * S, 8 * S, 112 * S, 112 * S], outline="black", width=2 * S)
    cx = cy = 60 * S
    r = 27 * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline="black", width=2 * S)
    # kuadran 0 = kanan atas, berurutan searah jarum jam
    mulai = -90 + 90 * kuadran
    d.pieslice([cx - r, cy - r, cx + r, cy + r], mulai, mulai + 90, fill=ABU, outline="black", width=1 * S)
    # panah
    a = math.radians(sudut - 90)
    L = 24 * S
    ex, ey = cx + L * math.cos(a), cy + L * math.sin(a)
    d.line([cx, cy, ex, ey], fill="black", width=3 * S)
    for da in (150, -150):
        b = a + math.radians(da)
        d.line([ex, ey, ex + 9 * S * math.cos(b), ey + 9 * S * math.sin(b)], fill="black", width=3 * S)
    _penanda(d, BENTUK_PENANDA[bentuk], *POS8[pos])
    return _kecil(img)


def seri_gambar():
    p0, b0, s0, q0 = random.randrange(8), random.randrange(3), random.randrange(8) * 45, random.randrange(4)
    dp = random.choice([1, 3, -1, 2, -3])
    db = random.choice([1, 2])               # siklus bentuk (maju 1 atau 2 dari 3)
    ds = random.choice([45, 90, 135, -45, -90])
    dq = random.choice([1, -1, 2])
    st = lambda i: ((p0 + dp * i) % 8, (b0 + db * i) % 3, (s0 + ds * i) % 360, (q0 + dq * i) % 4)
    benar = st(4)
    salah = [
        ((benar[0] + random.choice([1, -1])) % 8, benar[1], benar[2], benar[3]),
        (benar[0], (benar[1] + 1) % 3, benar[2], benar[3]),
        (benar[0], benar[1], (benar[2] + random.choice([45, -45, 90])) % 360, benar[3]),
        (benar[0], benar[1], benar[2], (benar[3] + random.choice([1, 2, 3])) % 4),
    ]
    if len({benar, *salah}) < 5 or any(s == st(3) for s in salah):
        return seri_gambar()
    opsi, kunci = _opsi(benar, salah)
    soal = _baris([_gambar_seri(st(i)) for i in range(4)] + [_tanya()])
    pil = _baris([_gambar_seri(s) for s in opsi], LABELS)
    arah = lambda x: "searah jarum jam" if x > 0 else "berlawanan arah jarum jam"
    langkah = [
        f"Penanda di tepi bergeser {abs(dp)} posisi {arah(dp)} setiap langkah.",
        f"Bentuk penanda berganti lingkaran → segitiga → persegi, maju {db} setiap langkah.",
        f"Panah berputar {abs(ds)}° {arah(ds)} setiap langkah.",
        f"Kuadran yang diarsir berpindah {abs(dq)} kuadran {arah(dq)} setiap langkah.",
        f"Hanya opsi {LABELS[kunci]} yang memenuhi keempat aturan sekaligus; setiap opsi lain salah di satu atribut.",
    ]
    return _hasil("seri_gambar",
                  "Empat atribut gambar berubah secara teratur dari kiri ke kanan. Gambar manakah yang tepat menggantikan tanda tanya?",
                  soal, pil, kunci, "Periksa setiap atribut secara terpisah: posisi penanda, bentuk penanda, arah panah, dan kuadran arsiran.", langkah)


# ================================================================ 2. matriks
BENTUK = ["lingkaran", "persegi", "segitiga", "belah ketupat"]
ISI = ["kosong", "hitam", "abu-abu"]


def _bentuk(d, nama, cx, cy, r, isi):
    fill = None if isi == "kosong" else ("black" if isi == "hitam" else ABU)
    w = 2 * S
    if nama == "lingkaran":
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline="black", width=w)
    elif nama == "persegi":
        d.rectangle([cx - r * 0.9, cy - r * 0.9, cx + r * 0.9, cy + r * 0.9], fill=fill, outline="black", width=w)
    elif nama == "segitiga":
        d.polygon([(cx, cy - r), (cx + r, cy + r * 0.85), (cx - r, cy + r * 0.85)], fill=fill, outline="black", width=w)
    else:
        d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=fill, outline="black", width=w)


def _gambar_sel(st):
    bentuk, isi, jumlah, garis = st
    img, d = _kanvas()
    d.rectangle([2 * S, 2 * S, (C - 3) * S, (C - 3) * S], outline=(170, 170, 170), width=2 * S)
    tata = {1: [(60, 60)], 2: [(38, 60), (82, 60)], 3: [(60, 34), (34, 82), (86, 82)]}[jumlah]
    r = (19 if jumlah == 1 else 15) * S
    for x, y in tata:
        _bentuk(d, BENTUK[bentuk], x * S, y * S, r, ISI[isi])
    if garis:  # garis diagonal penanda kelompok (atribut ke-4)
        d.line([10 * S, 110 * S, 26 * S, 110 * S], fill="black", width=3 * S)
        if garis == 2:
            d.line([94 * S, 110 * S, 110 * S, 110 * S], fill="black", width=3 * S)
    return _kecil(img)


def matriks_gambar():
    bentuk3 = random.sample(range(4), 3)
    isi3 = random.sample(range(3), 3)
    jumlah3 = random.sample([1, 2, 3], 3)
    garis3 = random.sample([0, 1, 2], 3)
    # Arah persegi latin dibuat berbeda untuk tiap atribut supaya tidak tertebak dari satu diagonal
    a_b, a_i, a_j, a_g = random.choice([(1, 1), (1, 2)]), random.choice([(2, 1), (1, 2)]), random.choice([(0, 1), (1, 0), (1, 1)]), random.choice([(1, 0), (0, 1), (2, 1)])
    sel = lambda r, k: (bentuk3[(a_b[0] * r + a_b[1] * k) % 3], isi3[(a_i[0] * r + a_i[1] * k) % 3],
                        jumlah3[(a_j[0] * r + a_j[1] * k) % 3], garis3[(a_g[0] * r + a_g[1] * k) % 3])
    benar = sel(2, 2)
    lain_b = [b for b in bentuk3 if b != benar[0]]
    salah = [
        (random.choice(lain_b), *benar[1:]),
        (benar[0], (benar[1] + random.choice([1, 2])) % 3, benar[2], benar[3]),
        (benar[0], benar[1], random.choice([j for j in (1, 2, 3) if j != benar[2]]), benar[3]),
        sel(2, 1) if sel(2, 1) != benar else (benar[0], benar[1], benar[2], (benar[3] + 1) % 3),
    ]
    if len({benar, *salah}) < 5:
        return matriks_gambar()
    opsi, kunci = _opsi(benar, salah)
    rows = [[_gambar_sel(sel(r, k)) for k in range(3)] for r in range(3)]
    rows[2][2] = _tanya()
    def pola(arah, nama):
        if arah == (0, 1):
            return f"{nama} sama dalam satu kolom (berubah antarkolom)"
        if arah == (1, 0):
            return f"{nama} sama dalam satu baris (berubah antarbaris)"
        return f"{nama} muncul tepat sekali di setiap baris dan setiap kolom"
    langkah = [
        f"{pola(a_b, 'Bentuk')} → {BENTUK[benar[0]]}.",
        f"{pola(a_i, 'Arsiran (kosong/hitam/abu-abu)')} → {ISI[benar[1]]}.",
        f"{pola(a_j, 'Jumlah bentuk (1/2/3)')} → {benar[2]}.",
        f"{pola(a_g, 'Garis kecil di bawah sel (0/1/2)')} → {benar[3]} garis.",
        f"Jawaban: opsi {LABELS[kunci]}.",
    ]
    return _hasil("matriks_gambar",
                  "Perhatikan matriks gambar 3×3 berikut. Gambar manakah yang tepat mengisi kotak bertanda tanya?",
                  _grid(rows), _baris([_gambar_sel(s) for s in opsi], LABELS), kunci,
                  "Pisahkan atribut: bentuk, arsiran, jumlah, dan garis kecil. Tiap atribut punya aturannya sendiri (tetap per baris, tetap per kolom, atau muncul sekali di tiap baris dan kolom).", langkah)


# ================================================================ 3. analogi
N = 4  # pola 4×4


def _pola_acak(isi=6):
    while True:
        sel = frozenset(random.sample([(r, k) for r in range(N) for k in range(N)], isi))
        if len({t(sel) for t in _DIHEDRAL.values()}) == 8:
            return sel


def _rot(s):
    return frozenset((k, N - 1 - r) for r, k in s)


_DIHEDRAL = {
    "tetap": lambda s: s,
    "diputar 90° searah jarum jam": _rot,
    "diputar 180°": lambda s: _rot(_rot(s)),
    "diputar 90° berlawanan arah jarum jam": lambda s: _rot(_rot(_rot(s))),
    "dicerminkan kiri-kanan": lambda s: frozenset((r, N - 1 - k) for r, k in s),
    "dicerminkan atas-bawah": lambda s: frozenset((N - 1 - r, k) for r, k in s),
    "dicerminkan pada diagonal utama": lambda s: frozenset((k, r) for r, k in s),
    "dicerminkan pada diagonal lain": lambda s: frozenset((N - 1 - k, N - 1 - r) for r, k in s),
}
_SEMUA_SEL = frozenset((r, k) for r in range(N) for k in range(N))


def _transformasi():
    out = {}
    for nama, f in _DIHEDRAL.items():
        if nama != "tetap":
            out[nama] = (f, False)
        out[(nama + ", lalu warnanya dibalik") if nama != "tetap" else "warnanya dibalik"] = (f, True)
    return out


_TRANS = _transformasi()


def _terapkan(nama, s):
    f, balik = _TRANS[nama]
    hasil = f(s)
    return _SEMUA_SEL - hasil if balik else hasil


def _gambar_pola(s):
    img, d = _kanvas()
    u = 24 * S
    o = (C * S - N * u) // 2
    for r in range(N):
        for k in range(N):
            x, y = o + k * u, o + r * u
            d.rectangle([x, y, x + u, y + u], fill="black" if (r, k) in s else "white", outline="black", width=2 * S)
    return _kecil(img)


def analogi_gambar():
    nama = random.choice(list(_TRANS))
    a = _pola_acak(random.choice([5, 6, 7]))
    b = _terapkan(nama, a)
    c = _pola_acak(random.choice([5, 6, 7]))
    benar = _terapkan(nama, c)
    # transformasi harus tunggal: tidak ada transformasi lain yang juga mengubah A menjadi B
    if [t for t in _TRANS if _terapkan(t, a) == b] != [nama]:
        return analogi_gambar()
    calon = [t for t in _TRANS if t != nama and _terapkan(t, c) != benar]
    # pengecoh terdekat: transformasi sejenis (putar ↔ cermin, dengan/tanpa balik warna)
    calon.sort(key=lambda t: (_TRANS[t][1] != _TRANS[nama][1], random.random()))
    salah = []
    for t in calon:
        s = _terapkan(t, c)
        if s not in salah and s != benar and s != c:
            salah.append(s)
        if len(salah) == 4:
            break
    opsi, kunci = _opsi(benar, salah)
    soal = _baris([_gambar_pola(a), _gambar_pola(b), _gambar_pola(c), _tanya()])
    return _hasil("analogi_gambar",
                  "Gambar pertama berubah menjadi gambar kedua dengan aturan tertentu. Dengan aturan yang sama, gambar ketiga berubah menjadi…",
                  soal, _baris([_gambar_pola(s) for s in opsi], LABELS), kunci,
                  "Lacak 2–3 kotak hitam yang mudah dikenali dari gambar pertama ke kedua; tentukan apakah diputar, dicerminkan, dan/atau warnanya dibalik.",
                  [f"Aturan: gambar {nama}.", "Hanya satu transformasi yang mengubah gambar pertama menjadi gambar kedua.",
                   f"Terapkan ke gambar ketiga → opsi {LABELS[kunci]}."])


# ================================================================= 4. cermin
def cermin_gambar():
    p = _pola_acak(random.choice([6, 7, 8]))
    rot = [_DIHEDRAL[k] for k in ("tetap", "diputar 90° searah jarum jam", "diputar 180°", "diputar 90° berlawanan arah jarum jam")]
    cermin = _DIHEDRAL["dicerminkan kiri-kanan"](p)
    putaran = [f(p) for f in rot]
    beda = random.choice(rot)(cermin)
    sama = putaran + [random.choice(putaran[1:])]
    random.shuffle(sama)
    sama = sama[:4]
    semua = sama + [beda]
    urut = list(range(5))
    random.shuffle(urut)
    opsi = [semua[i] for i in urut]
    kunci = urut.index(4)
    return _hasil("cermin_gambar",
                  "Empat dari lima gambar berikut sebenarnya gambar yang sama dalam posisi berbeda. Manakah gambar yang berbeda sendiri?",
                  None, _baris([_gambar_pola(s) for s in opsi], LABELS), kunci,
                  "Gambar yang diputar tetap sama; gambar yang dicerminkan tidak bisa dikembalikan hanya dengan memutar.",
                  ["Pilih satu ciri yang tidak simetris (misalnya pasangan kotak hitam di satu sudut) dan putar setiap gambar ke arah yang sama.",
                   f"Opsi {LABELS[kunci]} adalah bayangan cermin: tidak cocok dengan gambar lain di posisi putaran mana pun."])


# ================================================================== umum
def _hasil(sub, tanya, soal_img, opsi_img, kunci, inti, langkah):
    return {
        "subcategory": sub, "difficulty": "sulit", "question": tanya,
        "prompt_image": _png(soal_img) if soal_img is not None else None,
        "options_image": _png(opsi_img), "answer_index": kunci, "answer_label": LABELS[kunci],
        "labels": list(LABELS), "explanation": inti, "langkah": langkah,
    }


GENERATORS = {"seri_gambar": seri_gambar, "matriks_gambar": matriks_gambar, "analogi_gambar": analogi_gambar, "cermin_gambar": cermin_gambar}


def generate_question(subcategory=None):
    return GENERATORS[subcategory or random.choice(list(GENERATORS))]()
