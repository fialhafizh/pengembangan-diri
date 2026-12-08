"""Generator soal TIU logika matematika tingkat sulit.

Jenis: angka satuan pangkat, operasi buatan bersarang, hari ke-n, inklusi-eksklusi,
kombinatorika bersyarat, keran isi-buang, campuran larutan, fungsi bersarang,
harga mundur berantai, dan penalaran posisi duduk (diselesaikan dengan mencoba
SEMUA susunan, jadi jawabannya pasti tunggal).
Pengecoh berasal dari kesalahan yang umum dibuat peserta.
"""
import itertools
import math
import random
from fractions import Fraction

from generators.tiu_cpns import _fmt, _options, _q

HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]


def satuan_pangkat():
    a, b = random.sample([2, 3, 7, 8, 9, 4], 2)
    m, n = random.randint(23, 99), random.randint(23, 99)
    op = random.choice(["+", "×"])

    def sat(x, k):
        siklus = [pow(x, i, 10) for i in range(1, 5)]
        return siklus[(k - 1) % 4], siklus

    sa, ca = sat(a, m)
    sb, cb = sat(b, n)
    jawab = (sa + sb) % 10 if op == "+" else (sa * sb) % 10
    salah = [(pow(a, m % 4 or 4, 10) + pow(b, n % 4, 10)) % 10, (sa + sb) % 10 if op == "×" else (sa * sb) % 10,
             (ca[m % 4] + cb[n % 4]) % 10, (sa + 1) % 10, (sb + sa + 5) % 10]
    opts, ans = _options(jawab, salah, pad_fn=lambda s: (jawab + s * 3) % 10)
    return _q("numerik", "sulit", f"Angka satuan dari {a}^{m} {op} {b}^{n} adalah…", opts, ans,
              "Angka satuan bilangan berpangkat berulang dalam siklus (paling panjang 4). Cari sisa pangkat dibagi panjang siklus.",
              [f"Siklus satuan {a}: {', '.join(map(str, ca))}; {m} mod 4 = {m % 4} → satuan {sa}.",
               f"Siklus satuan {b}: {', '.join(map(str, cb))}; {n} mod 4 = {n % 4} → satuan {sb}.",
               f"{sa} {op} {sb} → angka satuan {jawab}."], ["logika_matematika", "deret"])


def operasi_buatan():
    p, q, r = random.randint(1, 6), random.randint(1, 6), random.choice([-4, -3, -2, -1, 2, 3, 4, 5])
    c = random.choice([1, 2, 3])
    f = lambda x, y: x * x - c * y + x * y
    t1 = f(p, q)
    jawab = f(t1, r)
    salah = [f(p, f(q, r)), f(t1, -r), p * p - c * q + p * q + r, f(q, p) * 1 if f(q, p) != t1 else t1 + r, f(f(q, p), r)]
    opts, ans = _options(jawab, salah)
    return _q("numerik", "sulit",
              f"Didefinisikan a ⊗ b = a² − {c}b + ab. Nilai dari ({p} ⊗ {q}) ⊗ ({r}) adalah…",
              opts, ans, "Kerjakan kurung dahulu; operasi ⊗ tidak komutatif (a ⊗ b ≠ b ⊗ a).",
              [f"{p} ⊗ {q} = {p}² − {c}·{q} + {p}·{q} = {t1}.",
               f"{t1} ⊗ ({r}) = {t1}² − {c}·({r}) + {t1}·({r}) = {jawab}."], ["logika_matematika", "aritmatika_cerita"])


def hari_ke_n():
    awal = random.randrange(7)
    n = random.randint(200, 2000)
    lalu = random.random() < 0.4
    geser = -n if lalu else n
    jawab = HARI[(awal + geser) % 7]
    salah = [HARI[(awal + geser + 1) % 7], HARI[(awal + geser - 1) % 7], HARI[(awal - geser) % 7], HARI[(awal + n % 10) % 7]]
    opts, ans = _options(jawab, salah, fmt=str, pad_fn=lambda s: HARI[(awal + geser + 2 * s) % 7])
    arah = "yang lalu" if lalu else "lagi"
    return _q("analitis", "sulit", f"Hari ini hari {HARI[awal]}. {n} hari {arah} adalah hari…", opts, ans,
              "Hari berulang setiap 7 hari: cukup hitung sisa pembagian jumlah hari dengan 7.",
              [f"{n} = 7 × {n // 7} + {n % 7}, jadi sisanya {n % 7}.",
               f"{HARI[awal]} {'mundur' if lalu else 'maju'} {n % 7} hari → {jawab}."], ["analitis", "logika_matematika"])


def inklusi_eksklusi():
    a, b = random.sample([3, 4, 5, 6, 7, 8], 2)
    pilihan_c = [k for k in (2, 3, 5, 7, 10) if a % k and b % k]
    if not pilihan_c:
        return inklusi_eksklusi()
    c = random.choice(pilihan_c)
    N = random.choice([200, 300, 500, 600, 1000])
    lcm = lambda x, y: x * y // math.gcd(x, y)
    inside = lambda k: N // k
    habis = [v for v in range(1, N + 1) if (v % a == 0 or v % b == 0) and v % c != 0]
    jawab = len(habis)
    atau = inside(a) + inside(b) - inside(lcm(a, b))
    salah = [atau, inside(a) + inside(b) - jawab % 7, atau - inside(c), inside(a) + inside(b) - inside(lcm(a, b)) - inside(lcm(lcm(a, b), c)), inside(a) + inside(b)]
    opts, ans = _options(jawab, [s for s in salah if s > 0])
    return _q("numerik", "sulit",
              f"Banyak bilangan bulat dari 1 sampai {N} yang habis dibagi {a} atau {b}, tetapi TIDAK habis dibagi {c}, adalah…",
              opts, ans, "Pakai prinsip inklusi-eksklusi: |A∪B| = |A| + |B| − |A∩B|, lalu buang yang habis dibagi c.",
              [f"Habis dibagi {a} atau {b}: {inside(a)} + {inside(b)} − {inside(lcm(a, b))} = {atau}.",
               f"Dari jumlah itu, yang juga habis dibagi {c}: {atau - jawab}.",
               f"{atau} − {atau - jawab} = {jawab}."], ["logika_matematika", "aritmatika_cerita"])


def kombinasi_syarat():
    pria, wanita = random.randint(5, 8), random.randint(4, 7)
    k = random.choice([3, 4, 5])
    C = math.comb
    total = C(pria + wanita, k)
    tanpa_w = C(pria, k)
    jenis = random.choice(["min1", "min2"])
    if jenis == "min1":
        jawab = total - tanpa_w
        teks = "sedikitnya 1 wanita"
        langkah = [f"Semua cara: C({pria + wanita},{k}) = {total}.", f"Tanpa wanita: C({pria},{k}) = {tanpa_w}.", f"{total} − {tanpa_w} = {jawab}."]
        salah = [wanita * C(pria + wanita - 1, k - 1), total, C(wanita, 1) * C(pria, k - 1), total - tanpa_w - C(wanita, k)]
    else:
        satu = wanita * C(pria, k - 1)
        jawab = total - tanpa_w - satu
        teks = "sedikitnya 2 wanita"
        langkah = [f"Semua cara: C({pria + wanita},{k}) = {total}.", f"Tanpa wanita: {tanpa_w}; tepat 1 wanita: {wanita}×C({pria},{k - 1}) = {satu}.",
                   f"{total} − {tanpa_w} − {satu} = {jawab}."]
        salah = [C(wanita, 2) * C(pria + wanita - 2, k - 2), total - tanpa_w, C(wanita, 2) * C(pria, k - 2), total - satu]
    opts, ans = _options(jawab, [s for s in salah if s > 0])
    return _q("numerik", "sulit",
              f"Dari {pria} pria dan {wanita} wanita akan dipilih tim beranggotakan {k} orang dengan {teks}. Banyak cara memilih tim adalah…",
              opts, ans, "Untuk syarat 'sedikitnya', lebih cepat menghitung semua cara lalu dikurangi yang TIDAK memenuhi.", langkah, ["logika_matematika", "aritmatika_cerita"])


def keran_isi_buang():
    a, b, c = random.sample([3, 4, 5, 6, 8, 10, 12, 15], 3)
    a, b = min(a, b), max(a, b)
    laju = Fraction(1, a) + Fraction(1, b) - Fraction(1, c)
    if laju <= 0 or c <= b:
        return keran_isi_buang()
    jawab = 1 / laju
    salah = [Fraction(a * b, a + b), 1 / (Fraction(1, a) + Fraction(1, b) + Fraction(1, c)), Fraction(a + b - c), Fraction(a * b * c, a * b + b * c + a * c)]
    if jawab.denominator > 12:
        return keran_isi_buang()
    opts, ans = _options(jawab, [s for s in salah if s > 0], fmt=lambda x: _fmt(Fraction(x).limit_denominator(1000)) + " jam",
                         pad_fn=lambda s: jawab + Fraction(s, 2))
    return _q("numerik", "sulit",
              f"Keran A dapat mengisi penuh sebuah kolam dalam {a} jam dan keran B dalam {b} jam. Saluran C dapat menguras kolam penuh dalam {c} jam. "
              "Jika kolam kosong dan ketiganya dibuka bersamaan, kolam akan penuh dalam…",
              opts, ans, "Jumlahkan laju per jam: keran mengisi bernilai positif, saluran pembuang bernilai negatif.",
              [f"Laju = 1/{a} + 1/{b} − 1/{c} = {laju.numerator}/{laju.denominator} kolam per jam.",
               f"Waktu = 1 ÷ ({laju.numerator}/{laju.denominator}) = {_fmt(jawab)} jam."], ["logika_matematika", "aritmatika_cerita"])


def campuran_larutan():
    p1, p2 = random.sample([10, 15, 20, 25, 30, 40, 50, 60], 2)
    v1 = random.choice([2, 3, 4, 5, 6])
    target = random.choice([p for p in range(min(p1, p2) + 1, max(p1, p2)) if p % 5 == 0] or [None])
    if target is None:
        return campuran_larutan()
    # v1*(p1 - t) = v2*(t - p2)
    v2 = Fraction(v1 * (p1 - target), target - p2)
    if v2 <= 0 or v2.denominator != 1:
        return campuran_larutan()
    jawab = v2
    salah = [Fraction(v1 * (target - p2), p1 - target), Fraction(v1), v2 + v1, Fraction(v1 * abs(p1 - p2), target)]
    opts, ans = _options(jawab, [s for s in salah if s > 0], fmt=lambda x: _fmt(Fraction(x).limit_denominator(100)) + " liter",
                         pad_fn=lambda s: jawab + s)
    return _q("numerik", "sulit",
              f"{v1} liter larutan gula berkadar {p1}% dicampur dengan larutan gula berkadar {p2}% sehingga kadarnya menjadi {target}%. "
              f"Banyak larutan {p2}% yang dicampurkan adalah…",
              opts, ans, "Jumlah zat terlarut sebelum = sesudah dicampur: v1·p1 + v2·p2 = (v1 + v2)·kadar akhir.",
              [f"{v1}·{p1} + v2·{p2} = ({v1} + v2)·{target}.",
               f"{v1}·({p1} − {target}) = v2·({target} − {p2}) → v2 = {_fmt(jawab)} liter."], ["logika_matematika", "aritmatika_cerita"])


def _suku(k, v):
    return v if k == 1 else f"−{v}" if k == -1 else f"−{-k}{v}" if k < 0 else f"{k}{v}"


def fungsi_bersarang():
    a, b = random.choice([2, 3, -2, 4]), random.choice([-5, -4, -3, -1, 1, 2, 3, 5, 6])
    c, d = random.choice([1, 2, 3]), random.choice([-4, -3, -2, -1, 1, 2, 3, 4])
    x = random.choice([-3, -2, -1, 1, 2, 3, 4])
    f = lambda t: a * t + b
    g = lambda t: c * t * t + d
    jawab = f(g(x)) - g(f(x))
    salah = [g(f(x)) - f(g(x)), f(g(x)) + g(f(x)), f(g(x)), f(x) * g(x) - g(x), f(g(x)) - g(x)]
    opts, ans = _options(jawab, salah)
    return _q("numerik", "sulit",
              f"Diketahui f(x) = {_suku(a, 'x')} {'+' if b >= 0 else '−'} {abs(b)} dan g(x) = {_suku(c, 'x²')} {'+' if d >= 0 else '−'} {abs(d)}. Nilai f(g({x})) − g(f({x})) adalah…",
              opts, ans, "Komposisi dikerjakan dari dalam: f(g(x)) berarti hitung g(x) dulu lalu masukkan ke f.",
              [f"g({x}) = {g(x)} → f({g(x)}) = {f(g(x))}.", f"f({x}) = {f(x)} → g({f(x)}) = {g(f(x))}.",
               f"{f(g(x))} − {g(f(x))} = {jawab}."], ["logika_matematika", "aritmatika_cerita"])


def harga_mundur():
    asli = random.choice(range(200_000, 2_000_001, 40_000))
    naik = random.choice([20, 25, 40, 50])
    diskon = random.choice([10, 20, 25, 30])
    pajak = random.choice([0, 10, 11])
    akhir = Fraction(asli) * (100 + naik) / 100 * (100 - diskon) / 100 * (100 + pajak) / 100
    if akhir.denominator != 1:
        return harga_mundur()
    jawab = asli
    salah = [int(akhir * Fraction(100 - naik + diskon - pajak, 100)), int(akhir / Fraction(100 + naik - diskon + pajak, 100)),
             int(akhir * (100 - naik) / 100 * (100 + diskon) / 100), int(akhir)]
    opts, ans = _options(jawab, salah, fmt=lambda x: "Rp" + _fmt(int(round(x))))
    pajak_teks = f", lalu dikenai pajak {pajak}%" if pajak else ""
    return _q("numerik", "sulit",
              f"Harga sebuah barang dinaikkan {naik}%, kemudian dijual dengan diskon {diskon}%{pajak_teks}. "
              f"Pembeli membayar Rp{_fmt(int(akhir))}. Harga barang sebelum dinaikkan adalah…",
              opts, ans, "Persentase berantai dikalikan, bukan dijumlahkan. Untuk mundur, bagi dengan faktor yang sama.",
              [f"Faktor total = {100 + naik}% × {100 - diskon}%" + (f" × {100 + pajak}%" if pajak else "") + f" = {float(akhir / asli):.4f}".replace(".", ","),
               f"Harga awal = {_fmt(int(akhir))} ÷ faktor = Rp{_fmt(asli)}."], ["logika_matematika", "aritmatika_cerita"])


# ------------------------------------------------------------- posisi duduk
NAMA = ["Ani", "Budi", "Citra", "Dodi", "Eka", "Fani", "Gilang"]


def _petunjuk(susun):
    n = len(susun)
    pos = {p: i for i, p in enumerate(susun)}
    out = []
    for a, b in itertools.permutations(susun, 2):
        if pos[a] + 1 == pos[b]:
            out.append((f"{a} duduk tepat di sebelah kiri {b}.", lambda s, a=a, b=b: s.index(a) + 1 == s.index(b)))
        if pos[a] < pos[b]:
            out.append((f"{a} duduk di sebelah kiri {b} (tidak harus bersebelahan).", lambda s, a=a, b=b: s.index(a) < s.index(b)))
        if abs(pos[a] - pos[b]) > 1 and a < b:
            out.append((f"{a} tidak duduk bersebelahan dengan {b}.", lambda s, a=a, b=b: abs(s.index(a) - s.index(b)) > 1))
        if abs(pos[a] - pos[b]) == 2 and a < b:
            out.append((f"Ada tepat satu orang di antara {a} dan {b}.", lambda s, a=a, b=b: abs(s.index(a) - s.index(b)) == 2))
    for p in susun:
        if pos[p] in (0, n - 1):
            out.append((f"{p} duduk di salah satu ujung.", lambda s, p=p: s.index(p) in (0, len(s) - 1)))
        else:
            out.append((f"{p} tidak duduk di ujung.", lambda s, p=p: s.index(p) not in (0, len(s) - 1)))
    for a, b, c in itertools.permutations(susun, 3):
        if pos[b] == pos[a] + 1 == pos[c] - 1 and a < c:
            out.append((f"{b} duduk di antara {a} dan {c}, bersebelahan dengan keduanya.", lambda s, a=a, b=b, c=c: abs(s.index(a) - s.index(b)) == 1 and abs(s.index(c) - s.index(b)) == 1))
    return out


def posisi_duduk():
    n = random.choice([5, 6])
    orang = NAMA[:n]
    susun = random.sample(orang, n)
    semua = list(itertools.permutations(orang))
    cands = _petunjuk(susun)
    random.shuffle(cands)
    # Ambil petunjuk yang paling lemah dulu supaya penalaran tidak trivial
    cands.sort(key=lambda c: ("tepat di sebelah kiri" in c[0], "ujung." in c[0]))
    dipakai, sisa = [], semua
    target_i = random.randrange(n)
    for teks, p in cands:
        baru = [s for s in sisa if p(s)]
        if len(baru) < len(sisa):
            dipakai.append((teks, p))
            sisa = baru
        if len({s[target_i] for s in sisa}) == 1 and len(dipakai) >= 4:
            break
    jawab_set = {s[target_i] for s in sisa}
    if len(jawab_set) != 1 or len(dipakai) > 7:
        return posisi_duduk()
    jawab = jawab_set.pop()
    salah = [p for p in orang if p != jawab]
    random.shuffle(salah)
    opts, ans = _options(jawab, salah, fmt=str)
    urut = ["pertama", "kedua", "ketiga", "keempat", "kelima", "keenam"]
    contoh = sisa[0]
    return _q("analitis", "sulit",
              f"{n} orang ({', '.join(orang)}) duduk berjajar menghadap ke depan dalam satu baris, dari kiri ke kanan. Diketahui:\n"
              + "\n".join(f"• {t}" for t, _ in dipakai)
              + f"\nSiapakah yang duduk di kursi {urut[target_i]} dari kiri?",
              opts, ans, "Mulai dari petunjuk yang paling mengikat (bersebelahan, di ujung), lalu uji kemungkinan yang tersisa.",
              [f"Hanya {'satu susunan' if len(sisa) == 1 else f'{len(sisa)} susunan'} yang memenuhi semua petunjuk"
               + (f": {' – '.join(contoh)}." if len(sisa) == 1 else f", dan pada semuanya kursi {urut[target_i]} ditempati {jawab}."),
               f"Jadi kursi {urut[target_i]} dari kiri: {jawab}."], ["analitis", "logika_matematika"])


GENERATORS = [
    (satuan_pangkat, 1), (operasi_buatan, 1), (hari_ke_n, 1), (inklusi_eksklusi, 1), (kombinasi_syarat, 1),
    (keran_isi_buang, 1), (campuran_larutan, 1), (fungsi_bersarang, 1), (harga_mundur, 1), (posisi_duduk, 3),
]
_WEIGHTED = [fn for fn, w in GENERATORS for _ in range(w)]


def _sah(q):
    if len(set(q["options"])) != 5 or q["answer"] not in q["options"]:
        return False
    # Pengecoh bernilai negatif/nol mudah dicoret: hanya boleh bila jawabannya juga bisa negatif.
    return q["answer"].startswith("-") or q["subcategory"] != "numerik" or "f(g(" in q["question"] or "⊗" in q["question"]         or not any(o.startswith("-") or o.split()[0] in ("0", "Rp0") for o in q["options"])


def generate_question():
    for _ in range(30):
        q = random.choice(_WEIGHTED)()
        if _sah(q):
            return q
    return q
