"""Generator soal TIU Kecukupan Data (format CAT A–E), tingkat sulit.

Kunci TIDAK ditulis tangan: setiap soal punya ruang kemungkinan (domain) yang
diperiksa satu per satu. Sebuah pernyataan "cukup" bila semua kemungkinan yang
memenuhi premis + pernyataan itu memberi SATU nilai jawaban. Karena itu kunci
selalu konsisten dengan pembahasan.

Soal sulit dibuat dari jebakan umum: kuadrat (±), pembagian dengan bilangan
negatif, perbandingan tanpa jumlah, urutan kejadian, dan pernyataan yang
kelihatan memberi angka tetapi masih menyisakan banyak kemungkinan.
"""
import random
from fractions import Fraction

from generators.tiu_cpns import _fmt

OPSI = [
    "Pernyataan (1) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (2) SAJA tidak cukup.",
    "Pernyataan (2) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (1) SAJA tidak cukup.",
    "DUA pernyataan BERSAMA-SAMA cukup untuk menjawab pertanyaan, tetapi SATU pernyataan SAJA tidak cukup.",
    "Pernyataan (1) SAJA cukup untuk menjawab pertanyaan dan pernyataan (2) SAJA cukup.",
    "Pernyataan (1) dan pernyataan (2) tidak cukup untuk menjawab pertanyaan.",
]
ARTI = {
    "A": "hanya (1) yang cukup",
    "B": "hanya (2) yang cukup",
    "C": "(1) dan (2) harus digabung",
    "D": "(1) saja cukup, (2) saja juga cukup",
    "E": "digabung pun tidak cukup",
}


def _teks_nilai(v):
    if isinstance(v, bool):
        return "ya" if v else "tidak"
    if isinstance(v, Fraction):
        if v.denominator == 1:
            return _fmt(v.numerator)
        bulat, sisa = divmod(v.numerator, v.denominator)
        return f"{bulat} {sisa}/{v.denominator}" if bulat else f"{v.numerator}/{v.denominator}"
    return _fmt(v)


def _ringkas(nilai):
    """Teks himpunan nilai yang mungkin: '9' atau '6, 12, 18, … (lebih dari satu)'."""
    urut = sorted(nilai, key=lambda x: (str(type(x)), x))
    if len(urut) == 1:
        return f"hanya satu nilai: {_teks_nilai(urut[0])}"
    contoh = ", ".join(_teks_nilai(x) for x in urut[:4])
    return f"masih ada {len(urut)} kemungkinan ({contoh}{', …' if len(urut) > 4 else ''})"


def _nilai(t, preds):
    return {t["f"](v) for v in t["domain"] if t["base"](v) and all(p(v) for p in preds)}


def _klasifikasi(t, s1, s2):
    v1, v2, v12 = _nilai(t, [s1[1]]), _nilai(t, [s2[1]]), _nilai(t, [s1[1], s2[1]])
    c1, c2, c12 = len(v1) == 1, len(v2) == 1, len(v12) == 1
    huruf = "D" if c1 and c2 else "A" if c1 else "B" if c2 else "C" if c12 else "E"
    return huruf, v1, v2, v12


# ------------------------------------------------------------------ templat
# Setiap templat: memilih "kebenaran tersembunyi", lalu menawarkan pernyataan yang BENAR
# untuk kebenaran itu (beberapa cukup, beberapa jebakan). Pernyataan = (teks, predikat).

def t_umur():
    b = random.randint(8, 30)
    a = b + random.randint(20, 35)
    n = random.choice([2, 3, 4, 5, 6])
    m = random.choice([4, 5, 6, 8, 10])
    lim_a = a + random.randint(3, 9)
    cands = []
    if (a - n) % (b - n) == 0:
        k = (a - n) // (b - n)
        cands.append((f"{n} tahun yang lalu, usia Ayah {k} kali usia Dika.", lambda v, n=n, k=k: v[1] > n and v[0] - n == k * (v[1] - n)))
    if (a + m) % (b + m) == 0:
        k2 = (a + m) // (b + m)
        cands.append((f"{m} tahun lagi, usia Ayah {k2} kali usia Dika.", lambda v, m=m, k2=k2: v[0] + m == k2 * (v[1] + m)))
    cands += [
        (f"Jumlah usia Ayah dan Dika sekarang {a + b} tahun.", lambda v, s=a + b: v[0] + v[1] == s),
        (f"Selisih usia Ayah dan Dika {a - b} tahun.", lambda v, d=a - b: v[0] - v[1] == d),
        (f"Usia Ayah sekarang {a} tahun.", lambda v, a=a: v[0] == a),
        (f"Usia Ayah sekarang {'genap' if a % 2 == 0 else 'ganjil'} dan kurang dari {lim_a} tahun.", lambda v, p=a % 2, lim=lim_a: v[0] % 2 == p and v[0] < lim),
    ]
    return {
        "domain": [(x, y) for x in range(20, 100) for y in range(1, 60)],
        "base": lambda v: v[0] - v[1] >= 18,
        "f": lambda v: v[1],
        "konteks": "Ayah lebih tua sedikitnya 18 tahun dari Dika (usia dalam tahun bulat).",
        "tanya": "Berapa usia Dika sekarang?",
        "cands": cands,
    }


def t_dua_angka():
    t_, u = random.randint(1, 9), random.randint(0, 9)
    while t_ == u:
        u = random.randint(0, 9)
    n = 10 * t_ + u
    d = 9 * (t_ - u)
    k = random.choice([k for k in (3, 4, 6, 7, 8, 9, 11, 12) if n % k == 0] or [1])
    lim_n = n + random.randint(4, 15)
    cands = [
        (f"Jumlah kedua angkanya {t_ + u}.", lambda v, s=t_ + u: v[0] + v[1] == s),
        (f"Jika kedua angkanya ditukar, bilangan itu {'berkurang' if d > 0 else 'bertambah'} {abs(d)}.", lambda v, d=d: 9 * (v[0] - v[1]) == d),
        (f"Angka puluhannya {t_}.", lambda v, t_=t_: v[0] == t_),
        (f"Bilangan itu kurang dari {lim_n}.", lambda v, lim=lim_n: 10 * v[0] + v[1] < lim),
    ]
    if k > 1:
        cands.append((f"Bilangan itu habis dibagi {k}.", lambda v, k=k: (10 * v[0] + v[1]) % k == 0))
    return {
        "domain": [(x, y) for x in range(1, 10) for y in range(10)],
        "base": lambda v: v[0] != v[1],
        "f": lambda v: 10 * v[0] + v[1],
        "konteks": "Sebuah bilangan dua angka memiliki angka puluhan dan satuan yang berbeda.",
        "tanya": "Berapakah bilangan itu?",
        "cands": cands,
    }


def t_bandingkan():
    """Pertanyaan ya/tidak: Apakah x > y? Jebakan bilangan negatif & kuadrat."""
    x, y = random.randint(-9, 9), random.randint(-9, 9)
    while x == y or x == 0 or y == 0:
        x, y = random.randint(-9, 9), random.randint(-9, 9)
    cands = [
        (f"x³ {'>' if x > y else '<'} y³", lambda v, g=x > y: (v[0] ** 3 > v[1] ** 3) == g),
        (f"x² {'>' if x * x > y * y else '<' if x * x < y * y else '='} y²", lambda v, s=(x * x > y * y) - (x * x < y * y): (v[0] ** 2 > v[1] ** 2) - (v[0] ** 2 < v[1] ** 2) == s),
        (f"x · y {'>' if x * y > 0 else '<'} 0", lambda v, g=x * y > 0: (v[0] * v[1] > 0) == g),
        (f"x + y {'>' if x + y > 0 else '<' if x + y < 0 else '='} 0", lambda v, s=(x + y > 0) - (x + y < 0): (v[0] + v[1] > 0) - (v[0] + v[1] < 0) == s),
        (f"x − y = {x - y}", lambda v, d=x - y: v[0] - v[1] == d),
    ]
    if Fraction(x, y) > 1 or Fraction(x, y) < 1:
        cands.append((f"x / y {'>' if Fraction(x, y) > 1 else '<'} 1", lambda v, g=Fraction(x, y) > 1: (Fraction(v[0], v[1]) > 1) == g))
    return {
        "domain": [(a, b) for a in range(-12, 13) for b in range(-12, 13) if a and b and a != b],
        "base": lambda v: True,
        "f": lambda v: v[0] > v[1],
        "konteks": "x dan y adalah bilangan bulat tidak nol yang berbeda.",
        "tanya": "Apakah x > y?",
        "cands": cands,
    }


def t_kelereng():
    a, b = random.choice([(2, 3), (3, 5), (4, 7), (3, 4), (5, 8), (2, 5)])
    k = random.randint(3, 9)
    m, bi = a * k, b * k
    tambah = random.choice([2, 3, 4, 6])
    lim_atas = m + bi + random.randint(1, (a + b) * 2)
    lim_bawah = m + bi - (a + b) * random.randint(1, 2)
    cands = [
        (f"Selisih kelereng biru dan merah {bi - m}.", lambda v, d=bi - m: v[1] - v[0] == d),
        (f"Banyak seluruh kelereng kurang dari {lim_atas}.", lambda v, lim=lim_atas: v[0] + v[1] < lim),
        (f"Banyak kelereng merah {'genap' if m % 2 == 0 else 'ganjil'}.", lambda v, p=m % 2: v[0] % 2 == p),
        (f"Banyak seluruh kelereng lebih dari {lim_bawah}.", lambda v, lim=lim_bawah: v[0] + v[1] > lim),
    ]
    g = Fraction(m + tambah, bi)
    cands.append((f"Jika {tambah} kelereng merah ditambahkan, perbandingan merah : biru menjadi {g.numerator} : {g.denominator}.", lambda v, t=tambah, g=g: Fraction(v[0] + t, v[1]) == g))
    return {
        "domain": [(a * j, b * j) for j in range(1, 40)],
        "base": lambda v: True,
        "f": lambda v: v[1],
        "konteks": f"Perbandingan banyak kelereng merah dan biru dalam kotak adalah {a} : {b}.",
        "tanya": "Berapa banyak kelereng biru?",
        "cands": cands,
    }


def t_berurutan():
    n = random.choice([4, 5, 6, 7])
    s = random.randint(5, 60)
    langkah = random.choice([1, 2])
    jenis = "bilangan bulat berurutan" if langkah == 1 else "bilangan genap berurutan"
    if langkah == 2:
        s = 2 * (s // 2)
    seq = [s + langkah * i for i in range(n)]
    lo, hi = s - random.randint(2, 6), s + random.randint(2, 6)
    cands = [
        (f"Jumlah bilangan terkecil dan terbesar adalah {seq[0] + seq[-1]}.", lambda v, t=seq[0] + seq[-1], n=n, l=langkah: 2 * v + l * (n - 1) == t),
        (f"Bilangan terbesarnya {seq[-1]}.", lambda v, t=seq[-1], n=n, l=langkah: v + l * (n - 1) == t),
        (f"Jumlah semua bilangan itu {'genap' if sum(seq) % 2 == 0 else 'ganjil'}.", lambda v, p=sum(seq) % 2, n=n, l=langkah: sum(v + l * i for i in range(n)) % 2 == p),
        (f"Bilangan terkecilnya lebih dari {lo}.", lambda v, lim=lo: v > lim),
        (f"Bilangan terkecilnya kurang dari {hi}.", lambda v, lim=hi: v < lim),
    ]
    return {
        "domain": [v for v in range(1, 120) if langkah == 1 or v % 2 == 0],
        "base": lambda v: True,
        "f": lambda v, n=n, l=langkah: Fraction(sum(v + l * i for i in range(n)), n),
        "konteks": f"Terdapat {n} {jenis}.",
        "tanya": "Berapakah rata-rata bilangan-bilangan itu?",
        "cands": cands,
    }


def t_kerja():
    a = random.choice([4, 6, 8, 9, 10, 12, 15])
    k = random.choice([2, 3])
    b = a * k
    cands = [
        (f"A bekerja {k} kali lebih cepat daripada B.", lambda v, k=k: v[1] == k * v[0]),
        (f"A sendiri menyelesaikannya dalam {a} hari.", lambda v, a=a: v[0] == a),
        (f"B sendiri menyelesaikannya {b - a} hari lebih lama daripada A.", lambda v, d=b - a: v[1] - v[0] == d),
        (f"B sendiri menyelesaikannya dalam {b} hari.", lambda v, b=b: v[1] == b),
    ]
    return {
        "domain": [(x, y) for x in range(2, 61) for y in range(2, 121)],
        "base": lambda v: v[0] < v[1],
        "f": lambda v: Fraction(v[0] * v[1], v[0] + v[1]),
        "konteks": "A bekerja lebih cepat daripada B. Masing-masing menyelesaikan pekerjaan sendirian dalam jumlah hari bulat.",
        "tanya": "Berapa hari yang dibutuhkan jika A dan B bekerja bersama?",
        "cands": cands,
    }


def _persamaan(jumlah, kali):
    b = "" if jumlah == 0 else f" − {jumlah}a" if jumlah > 0 else f" + {-jumlah}a"
    c = f" + {kali}" if kali > 0 else f" − {-kali}"
    return f"a²{b}{c} = 0"


def t_kuadrat():
    r = random.choice([p for p in range(2, 13)])
    s = random.choice([q for q in range(-9, 10) if q not in (0, r, -r)])
    cands = [
        (f"a² − {r * r} = 0", lambda v, r=r: v * v == r * r),
        (_persamaan(r + s, r * s), lambda v, r=r, s=s: v * v - (r + s) * v + r * s == 0),
        (f"a adalah bilangan {'positif' if r > 0 else 'negatif'}.", lambda v, r=r: (v > 0) == (r > 0)),
        (f"a {'genap' if r % 2 == 0 else 'ganjil'} dan lebih dari {s if s < r else r - 3}.", lambda v, p=r % 2, lim=(s if s < r else r - 3): v % 2 == p and v > lim),
    ]
    return {
        "domain": list(range(-30, 31)),
        "base": lambda v: True,
        "f": lambda v: v,
        "konteks": "a adalah bilangan bulat.",
        "tanya": "Berapakah nilai a?",
        "cands": cands,
    }


TEMPLAT = [t_umur, t_dua_angka, t_bandingkan, t_kelereng, t_berurutan, t_kerja, t_kuadrat]


def _bangun(huruf_target=None):
    for _ in range(400):
        t = random.choice(TEMPLAT)()
        if len(t["cands"]) < 2:
            continue
        s1, s2 = random.sample(t["cands"], 2)
        huruf, v1, v2, v12 = _klasifikasi(t, s1, s2)
        if not v12:  # pernyataan saling bertentangan (seharusnya tidak terjadi)
            continue
        if huruf_target and huruf != huruf_target:
            continue
        langkah = [
            f"(1) saja: {_ringkas(v1)} → {'cukup' if len(v1) == 1 else 'tidak cukup'}.",
            f"(2) saja: {_ringkas(v2)} → {'cukup' if len(v2) == 1 else 'tidak cukup'}.",
        ]
        if huruf in "CE":
            langkah.append(f"Digabung: {_ringkas(v12)} → {'cukup' if len(v12) == 1 else 'tidak cukup'}.")
        langkah.append(f"Jawaban {huruf}: {ARTI[huruf]}.")
        soal = (
            f"{t['konteks']}\nPertanyaan utama: {t['tanya']}\n"
            f"Pernyataan (1): {s1[0]}\nPernyataan (2): {s2[0]}\n"
            "Pilihan yang tepat untuk menjawab pertanyaan adalah…"
        )
        return {
            "type": "text", "section": "TIU", "subcategory": "kecukupan_data", "difficulty": "sulit",
            "question": soal, "options": list(OPSI), "answer": OPSI["ABCDE".index(huruf)], "fixed_order": True,
            "pembahasan": {
                "inti": "Uji (1) sendiri, lalu (2) sendiri, baru digabung. Sebuah pernyataan cukup hanya bila tersisa SATU nilai jawaban.",
                "langkah": langkah,
            },
            "materi": ["kecukupan_data"],
        }
    raise RuntimeError("gagal membangun soal kecukupan data")


_PUTARAN = "ABCDE"
_hitung = [0]


def generate_question():
    """Kunci A–E bergiliran supaya sebarannya seimbang."""
    h = _PUTARAN[_hitung[0] % 5]
    _hitung[0] += 1
    try:
        return _bangun(h)
    except RuntimeError:
        return _bangun()
