"""Generator soal TIU persandian tingkat sulit (lebih dari sandi Caesar biasa).

Aturan harus DISIMPULKAN dari contoh (seperti soal CAT), lalu diterapkan ke kata
lain. Pengecoh dibuat dari salah tafsir yang umum: menganggap geseran tetap,
arah geseran terbalik, lupa membalik urutan, atau salah posisi ganjil/genap.
Semua kunci dihitung dari fungsi aturan yang sama dengan pembahasannya.
"""
import random

from generators.tiu_cpns import _q

KATA = [
    "KOTA", "DESA", "BUKU", "MEJA", "PINTU", "JALAN", "SUNGAI", "GUNUNG", "LAUT", "HUTAN",
    "PASAR", "SEKOLAH", "RUMAH", "KANTOR", "TAMAN", "BULAN", "BINTANG", "MATAHARI", "PADI", "JAGUNG",
    "KERTAS", "PENSIL", "LAMPU", "KUNCI", "SEPATU", "BAJU", "CELANA", "PIRING", "GELAS", "SENDOK",
    "KAPAL", "PESAWAT", "KERETA", "MOTOR", "SEPEDA", "DOKTER", "GURU", "PETANI", "NELAYAN", "HAKIM",
    "MERAH", "HIJAU", "KUNING", "PUTIH", "HITAM", "ANGIN", "HUJAN", "PELANGI", "TELUR", "GARAM",
    "NEGARA", "BANGSA", "RAKYAT", "ADIL", "JUJUR", "TEKUN", "SABAR", "CERDAS", "IKHLAS", "DISIPLIN",
]
A = ord("A")


def geser(c, k):
    return chr((ord(c) - A + k) % 26 + A)


def nilai(c):
    return ord(c) - A + 1


def _tanda(k):
    return f"+{k}" if k >= 0 else str(k)


# ------------------------------------------------------------------ aturan
# Setiap aturan: (nama, fungsi enkripsi, uraian aturan, daftar fungsi salah tafsir)

def _selang_seling(k1, k2):
    f = lambda w: "".join(geser(c, k1 if i % 2 == 0 else k2) for i, c in enumerate(w))
    uraian = f"huruf ke-1, 3, 5, … digeser {_tanda(k1)}; huruf ke-2, 4, 6, … digeser {_tanda(k2)}"
    salah = [
        lambda w: "".join(geser(c, k1) for c in w),
        lambda w: "".join(geser(c, k2 if i % 2 == 0 else k1) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, -k1 if i % 2 == 0 else -k2) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, k1 if i % 2 == 0 else -k2) for i, c in enumerate(w)),
    ]
    return f, uraian, salah


def _bertambah(awal, beda):
    f = lambda w: "".join(geser(c, awal + beda * i) for i, c in enumerate(w))
    uraian = f"huruf ke-n digeser {_tanda(awal)} lalu bertambah {beda} setiap huruf (geseran {awal}, {awal + beda}, {awal + 2 * beda}, …)"
    salah = [
        lambda w: "".join(geser(c, awal) for c in w),
        lambda w: "".join(geser(c, awal + beda * (i + 1)) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, awal + beda * (len(w) - 1 - i)) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, -(awal + beda * i)) for i, c in enumerate(w)),
    ]
    return f, uraian, salah


def _balik_geser(k):
    f = lambda w: "".join(geser(c, k) for c in reversed(w))
    uraian = f"urutan huruf dibalik, lalu setiap huruf digeser {_tanda(k)}"
    salah = [
        lambda w: "".join(geser(c, k) for c in w),
        lambda w: "".join(geser(c, -k) for c in reversed(w)),
        lambda w: "".join(geser(c, k + 1) for c in reversed(w)),
        lambda w: "".join(c for c in reversed(w)),
    ]
    return f, uraian, salah


def _tukar_pasangan(k):
    def tukar(w):
        s = list(w)
        for i in range(0, len(s) - 1, 2):
            s[i], s[i + 1] = s[i + 1], s[i]
        return "".join(s)
    f = lambda w: "".join(geser(c, k) for c in tukar(w))
    uraian = f"setiap dua huruf bertukar tempat (1↔2, 3↔4, …; huruf terakhir yang tidak berpasangan tetap), lalu digeser {_tanda(k)}"
    salah = [
        lambda w: "".join(geser(c, k) for c in w),
        lambda w: "".join(geser(c, k) for c in reversed(w)),
        lambda w: "".join(geser(c, -k) for c in tukar(w)),
        lambda w: tukar(w),
    ]
    return f, uraian, salah


def _cermin_alfabet():
    f = lambda w: "".join(chr(A + 25 - (ord(c) - A)) for c in w)
    uraian = "setiap huruf diganti pasangan cerminnya di alfabet (A↔Z, B↔Y, C↔X, …; nilai huruf + nilai sandi = 27)"
    salah = [
        lambda w: "".join(chr(A + (26 - (ord(c) - A)) % 26) for c in w),
        lambda w: "".join(chr(A + 25 - (ord(c) - A)) for c in reversed(w)),
        lambda w: "".join(geser(c, 13) for c in w),
        lambda w: "".join(chr(A + (24 - (ord(c) - A)) % 26) for c in w),
    ]
    return f, uraian, salah


def _vigenere(kunci):
    ks = [nilai(c) for c in kunci]
    f = lambda w: "".join(geser(c, ks[i % len(ks)]) for i, c in enumerate(w))
    uraian = f"kata kunci {kunci} diulang di bawah kata; setiap huruf digeser sebesar nilai huruf kunci di bawahnya ({', '.join(f'{c}={nilai(c)}' for c in kunci)})"
    salah = [
        lambda w: "".join(geser(c, ks[i % len(ks)] - 1) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, ks[0]) for c in w),
        lambda w: "".join(geser(c, -ks[i % len(ks)]) for i, c in enumerate(w)),
        lambda w: "".join(geser(c, ks[(i + 1) % len(ks)]) for i, c in enumerate(w)),
    ]
    return f, uraian, salah


def _pilih_aturan():
    jenis = random.choice(["selang", "naik", "balik", "tukar", "cermin", "vigenere"])
    if jenis == "selang":
        k1 = random.choice([1, 2, 3, 4, 5])
        k2 = random.choice([k for k in (-1, -2, -3, -4, 2, 3) if k != k1])
        return jenis, *_selang_seling(k1, k2)
    if jenis == "naik":
        return jenis, *_bertambah(random.choice([1, 2, 3]), random.choice([1, 2]))
    if jenis == "balik":
        return jenis, *_balik_geser(random.choice([1, 2, 3, -1, -2, 4]))
    if jenis == "tukar":
        return jenis, *_tukar_pasangan(random.choice([1, 2, -1, 3]))
    if jenis == "cermin":
        return jenis, *_cermin_alfabet()
    return jenis, *_vigenere(random.choice(["ABC", "BAD", "CAB", "DUA", "KAU", "ACE"]))


def _semua_aturan():
    """Semua aturan dari semua keluarga (untuk uji ambiguitas)."""
    out = []
    for k1 in range(-6, 7):
        for k2 in range(-6, 7):
            out.append(_selang_seling(k1, k2)[0])
    for awal in range(-4, 6):
        for beda in (-2, -1, 1, 2, 3):
            out.append(_bertambah(awal, beda)[0])
    for k in range(-6, 7):
        out.append(_balik_geser(k)[0])
        out.append(_tukar_pasangan(k)[0])
    out.append(_cermin_alfabet()[0])
    for kunci in ("ABC", "BAD", "CAB", "DUA", "KAU", "ACE"):
        out.append(_vigenere(kunci)[0])
    return out


_SEMUA = None


def ambigu(contoh_pasangan, cocok):
    """True bila ada aturan yang cocok dengan semua contoh tetapi memenuhi `cocok` (mengarah ke opsi lain)."""
    global _SEMUA
    if _SEMUA is None:
        _SEMUA = _semua_aturan()
    for g in _SEMUA:
        if all(g(a) == b for a, b in contoh_pasangan) and cocok(g):
            return True
    return False


def _opsi(benar, salah, kata, acak_fn):
    opts, seen = [benar], {benar}
    for s in salah:
        x = s(kata)
        if x not in seen:
            opts.append(x)
            seen.add(x)
        if len(opts) == 5:
            break
    while len(opts) < 5:
        x = acak_fn()
        if x not in seen:
            opts.append(x)
            seen.add(x)
    random.shuffle(opts)
    return opts


def _rinci(kata, f):
    """Langkah per huruf, mis. 'K→M, O→M, …' dihitung ulang dari fungsi aturan."""
    hasil = f(kata)
    return f"{kata} → {hasil}"


def sandi_simpulkan():
    """Diberi satu/dua contoh, simpulkan aturannya, lalu sandikan kata lain."""
    jenis, f, uraian, salah = _pilih_aturan()
    contoh, target = random.sample([k for k in KATA if 4 <= len(k) <= 7], 2)
    contoh2 = random.choice([k for k in KATA if k not in (contoh, target) and len(k) >= 4])
    beri_dua = jenis in ("naik", "tukar", "vigenere") or random.random() < 0.4
    teks_contoh = f"{contoh} ditulis {f(contoh)}" + (f", dan {contoh2} ditulis {f(contoh2)}" if beri_dua else "")
    if jenis == "vigenere":
        kunci_teks = uraian.split(" diulang")[0]
        teks_contoh += f" (menggunakan {kunci_teks})"
    benar = f(target)

    def acak():
        k = random.randint(1, 25)
        return "".join(geser(c, k) for c in target)

    opsi = _opsi(benar, salah, target, acak)
    pasangan = [(contoh, f(contoh))] + ([(contoh2, f(contoh2))] if beri_dua else [])
    if jenis != "vigenere" and ambigu(pasangan, lambda g: g(target) != benar and g(target) in opsi):
        return sandi_simpulkan()
    return _q(
        "sandi", "sulit",
        f"Dalam suatu sandi, {teks_contoh}. Dengan aturan yang sama, {target} ditulis…",
        opsi, benar,
        "Bandingkan contoh huruf demi huruf (A=1 … Z=26) untuk menemukan aturannya, lalu terapkan ke kata yang ditanya.",
        [f"Aturan: {uraian}.", f"Cek contoh: {_rinci(contoh, f)}.", f"Terapkan: {_rinci(target, f)}."],
        ["sandi"],
    )


def sandi_terbalik():
    """Diberi aturan lewat contoh, cari kata ASLI dari sebuah sandi (membalik aturan)."""
    jenis, f, uraian, salah = _pilih_aturan()
    contoh, target = random.sample([k for k in KATA if 4 <= len(k) <= 7], 2)
    contoh2 = random.choice([k for k in KATA if k not in (contoh, target) and len(k) >= 4])
    beri_dua = jenis in ("naik", "tukar") or random.random() < 0.3
    teks_contoh = f"{contoh} ditulis {f(contoh)}" + (f", dan {contoh2} ditulis {f(contoh2)}" if beri_dua else "")
    if jenis == "vigenere":
        teks_contoh += f" (menggunakan {uraian.split(' diulang')[0]})"
    sandi = f(target)
    pasangan = [(contoh, f(contoh))] + ([(contoh2, f(contoh2))] if beri_dua else [])
    # Pengecoh: kata asli yang benar bila aturan salah dibalik
    cand = [w for w in KATA if len(w) == len(target) and w != target]
    random.shuffle(cand)
    opts, seen = [target], {target}
    for s in salah:
        for w in cand:
            if s(w) == sandi and w not in seen:
                opts.append(w)
                seen.add(w)
    for w in cand:
        if len(opts) == 5:
            break
        if w not in seen:
            opts.append(w)
            seen.add(w)
    if len(opts) < 5:
        return sandi_simpulkan()
    lain = [w for w in opts if w != target]
    if jenis != "vigenere" and ambigu(pasangan, lambda g: any(g(w) == sandi for w in lain)):
        return sandi_simpulkan()
    random.shuffle(opts)
    return _q(
        "sandi", "sulit",
        f"Dalam suatu sandi, {teks_contoh}. Kata yang disandikan menjadi {sandi} adalah…",
        opts, target,
        "Temukan aturan dari contoh, lalu jalankan aturan itu MUNDUR pada sandi (atau sandikan tiap pilihan dan cocokkan).",
        [f"Aturan: {uraian}.", f"Cek contoh: {_rinci(contoh, f)}.", f"Sandikan jawaban: {_rinci(target, f)} ✓."],
        ["sandi"],
    )


def sandi_angka():
    """Huruf → angka dengan aturan berlapis; tanya kode angka sebuah kata."""
    a = random.choice([2, 3])
    b = random.choice([-1, 1, 2, -2])
    pos = random.random() < 0.5

    def kode(w):
        return [a * nilai(c) + b + (i + 1 if pos else 0) for i, c in enumerate(w)]

    def fmt(xs):
        return "-".join(str(x) for x in xs)

    contoh, target = random.sample([k for k in KATA if 4 <= len(k) <= 5], 2)
    benar = fmt(kode(target))
    salah = [
        fmt([a * nilai(c) + b for c in target]),
        fmt([a * nilai(c) - b + (i + 1 if pos else 0) for i, c in enumerate(target)]),
        fmt([a * (nilai(c) + b) + (i + 1 if pos else 0) for i, c in enumerate(target)]),
        fmt([a * nilai(c) + b + (i if pos else 1) for i, c in enumerate(target)]),
        fmt([a * (27 - nilai(c)) + b + (i + 1 if pos else 0) for i, c in enumerate(target)]),
    ]
    opts, seen = [benar], {benar}
    for s in salah:
        if s not in seen and len(opts) < 5:
            opts.append(s)
            seen.add(s)
    while len(opts) < 5:
        s = fmt([x + random.choice([-2, 2, 3]) for x in kode(target)])
        if s not in seen:
            opts.append(s)
            seen.add(s)
    random.shuffle(opts)
    rumus = f"{a}×(nilai huruf){' + 1' if b == 1 else f' + {b}' if b > 0 else f' − {-b}'}" + (" + nomor urut huruf" if pos else "")
    return _q(
        "sandi", "sulit",
        f"Jika A=1, B=2, …, Z=26 dan kata {contoh} disandikan menjadi {fmt(kode(contoh))}, maka kata {target} disandikan menjadi…",
        opts, benar,
        "Cari hubungan nilai huruf dengan angka sandinya; periksa apakah ada tambahan yang bergantung pada urutan huruf.",
        [f"Aturan: sandi = {rumus}.", f"Cek {contoh}: {', '.join(f'{c}={nilai(c)}' for c in contoh)} → {fmt(kode(contoh))}.",
         f"{target}: {', '.join(f'{c}={nilai(c)}' for c in target)} → {benar}."],
        ["sandi"],
    )


GENERATORS = [(sandi_simpulkan, 3), (sandi_terbalik, 2), (sandi_angka, 1)]
_WEIGHTED = [fn for fn, w in GENERATORS for _ in range(w)]


def generate_question():
    for _ in range(20):
        q = random.choice(_WEIGHTED)()
        if len(set(q["options"])) == 5 and q["answer"] in q["options"]:
            return q
    return q
