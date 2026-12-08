"""Generator SANDI DUA TAHAP (upgrade dari sandi geseran sekali jalan).

Tahap 1 mengacak POSISI huruf (dibalik, tukar pasangan, huruf pertama ke belakang,
huruf terakhir ke depan, huruf ganjil dulu lalu genap). Tahap 2 MENGGESER huruf hasil
tahap 1 (tetap, selang-seling, bertambah, cermin alfabet, sebanyak jumlah huruf).
Geseran berbasis posisi dihitung SETELAH diacak, jadi urutan proses menentukan hasil.

Varian "kunci tersembunyi": geseran berulang tiap 3 huruf (k1, k2, k3) yang harus
ditemukan sendiri dari contoh, lalu diterapkan (juga dua langkah berpikir).

Setiap soal dicek terhadap SELURUH ruang aturan (±14 ribu kombinasi): bila ada aturan
lain yang cocok dengan semua contoh tetapi memberi jawaban berbeda, soal dibuang.
"""
import random

from generators.tiu_cpns import _q
from generators.tiu_sandi import KATA, geser

A = ord("A")


def _tukar(w):
    s = list(w)
    for i in range(0, len(s) - 1, 2):
        s[i], s[i + 1] = s[i + 1], s[i]
    return "".join(s)


PERMUTASI = {
    "tetap": (lambda w: w, "urutan huruf tidak diubah"),
    "balik": (lambda w: w[::-1], "urutan huruf dibalik"),
    "tukar": (_tukar, "setiap dua huruf bertukar tempat (1↔2, 3↔4, …)"),
    "depan_ke_belakang": (lambda w: w[1:] + w[0], "huruf pertama dipindah ke paling belakang"),
    "belakang_ke_depan": (lambda w: w[-1] + w[:-1], "huruf terakhir dipindah ke paling depan"),
    "ganjil_genap": (lambda w: w[0::2] + w[1::2], "huruf di posisi ganjil (1, 3, 5, …) ditulis dulu, lalu huruf di posisi genap"),
}


def _tanda(k):
    return f"+{k}" if k >= 0 else f"−{-k}"


def sub_tetap(k):
    return ("tetap", (k,)), (lambda w: "".join(geser(c, k) for c in w)), f"setiap huruf digeser {_tanda(k)}"


def sub_selang(k1, k2):
    return ("selang", (k1, k2)), (lambda w: "".join(geser(c, k1 if i % 2 == 0 else k2) for i, c in enumerate(w))), \
        f"huruf ke-1, 3, 5, … digeser {_tanda(k1)} dan huruf ke-2, 4, 6, … digeser {_tanda(k2)}"


def sub_naik(awal, beda):
    return ("naik", (awal, beda)), (lambda w: "".join(geser(c, awal + beda * i) for i, c in enumerate(w))), \
        f"huruf ke-1 digeser {_tanda(awal)}, lalu geserannya {'bertambah' if beda > 0 else 'berkurang'} {abs(beda)} setiap huruf"


def sub_cermin():
    return ("cermin", ()), (lambda w: "".join(chr(A + 25 - (ord(c) - A)) for c in w)), "setiap huruf diganti pasangan cerminnya (A↔Z, B↔Y, …)"


def sub_panjang():
    return ("panjang", ()), (lambda w: "".join(geser(c, len(w)) for c in w)), "setiap huruf digeser sebanyak jumlah huruf kata itu"


def sub_kunci3(k1, k2, k3):
    ks = (k1, k2, k3)
    return ("kunci3", ks), (lambda w: "".join(geser(c, ks[i % 3]) for i, c in enumerate(w))), \
        f"geseran berulang setiap 3 huruf: {_tanda(k1)}, {_tanda(k2)}, {_tanda(k3)}, {_tanda(k1)}, …"


def _semua_substitusi():
    out = [sub_tetap(k) for k in range(-6, 7)]
    out += [sub_selang(a, b) for a in range(-6, 7) for b in range(-6, 7)]
    out += [sub_naik(a, b) for a in range(-4, 6) for b in (-2, -1, 1, 2, 3)]
    out += [sub_cermin(), sub_panjang()]
    out += [sub_kunci3(a, b, c) for a in range(-6, 7) for b in range(-6, 7) for c in range(-6, 7)]
    return out


_RUANG = None


def _ruang():
    global _RUANG
    if _RUANG is None:
        subs = _semua_substitusi()
        _RUANG = [(p, s) for p in PERMUTASI.values() for s in subs]
    return _RUANG


def _terapkan(aturan, w):
    (perm, _), (_, sub, _) = aturan
    return sub(perm(w))


def tunggal(contoh, target):
    """Semua aturan yang cocok dengan contoh memberi hasil yang sama untuk target."""
    hasil = set()
    for (perm, _), (_, sub, _) in _ruang():
        if all(sub(perm(a)) == b for a, b in contoh):
            hasil.add(sub(perm(target)))
            if len(hasil) > 1:
                return False
    return len(hasil) == 1


def _pilih_aturan(varian):
    if varian == "kunci":
        while True:
            ks = random.sample([k for k in range(-6, 7) if k], 3)
            if len(set(ks)) == 3:
                break
        perm = random.choice(["tetap", "tetap", "balik", "tukar"])
        return perm, sub_kunci3(*ks)
    perm = random.choice([p for p in PERMUTASI if p != "tetap"])
    jenis = random.choice(["tetap", "selang", "naik", "naik", "cermin", "panjang", "selang"])
    if jenis == "tetap":
        s = sub_tetap(random.choice([k for k in range(-6, 7) if k]))
    elif jenis == "selang":
        k1 = random.choice([k for k in range(-5, 6) if k])
        s = sub_selang(k1, random.choice([k for k in range(-5, 6) if k and k != k1]))
    elif jenis == "naik":
        s = sub_naik(random.choice([1, 2, 3, -1, -2]), random.choice([1, 2, -1]))
    elif jenis == "cermin":
        s = sub_cermin()
    else:
        s = sub_panjang()
    return perm, s


def _pengecoh(perm, s, target, benar):
    pf = PERMUTASI[perm][0]
    (jenis, par), sf, _ = s
    cand = [sf(target), pf(target), pf(sf(target))]  # lupa tahap 1, lupa tahap 2, urutan proses terbalik
    for p2, (f2, _) in PERMUTASI.items():
        if p2 != perm:
            cand.append(sf(f2(target)))  # salah jenis pengacakan
    if jenis in ("tetap", "selang", "naik", "kunci3"):
        geser1 = tuple(x + 1 for x in par)
        alt = {"tetap": sub_tetap, "selang": sub_selang, "naik": lambda a, b: sub_naik(a + 1, b - 1) if b > 1 else sub_naik(a, b + 1), "kunci3": sub_kunci3}[jenis]
        cand.append(alt(*geser1)[1](pf(target)) if jenis != "naik" else alt(*par)[1](pf(target)))
    out, seen = [], {benar, target}  # kata asli bukan pengecoh (terlalu mudah dicoret)
    random.shuffle(cand[3:])
    for c in cand:
        if c not in seen:
            out.append(c)
            seen.add(c)
    while len(out) < 4:
        c = "".join(geser(ch, random.randint(1, 25)) for ch in benar)
        if c not in seen:  # pengisi cadangan
            out.append(c)
            seen.add(c)
    return out[:4]


def _langkah(perm, s, w):
    pf, pu = PERMUTASI[perm]
    _, sf, su = s
    t1 = pf(w)
    if perm == "tetap":
        return f"{w} → {sf(t1)}", "temukan kunci dari selisih tiap huruf contoh (urutan huruf tidak diubah)", su
    return f"{w} → (tahap 1) {t1} → (tahap 2) {sf(t1)}", pu, su


def sandi_dua_tahap(varian=None, mundur=None):
    varian = varian or random.choice(["dua", "dua", "dua", "kunci"])
    mundur = random.random() < 0.3 if mundur is None else mundur
    for _ in range(400):
        perm, s = _pilih_aturan(varian)
        pf, sf = PERMUTASI[perm][0], s[1]
        f = lambda w: sf(pf(w))
        kata = [k for k in KATA if 5 <= len(k) <= 7]
        c1, c2, target = random.sample(kata, 3)
        if s[0][0] == "panjang" and len(c1) == len(c2):
            continue
        contoh = [(c1, f(c1)), (c2, f(c2))]
        benar = f(target)
        if benar == target or not tunggal(contoh, target):
            continue
        if mundur:
            # cari kata asli dari sandi: pengecoh = kata yang benar bila aturan salah tafsir
            lain = [w for w in KATA if len(w) == len(target) and w != target]
            random.shuffle(lain)
            # paling menjebak: kata yang sandinya paling banyak huruf sama dengan sandi soal
            lain.sort(key=lambda w: -sum(x == y for x, y in zip(f(w), benar)))
            salah = lain[:4]
            if len(salah) < 4:
                continue
            opsi = [target] + salah
            random.shuffle(opsi)
            l1, pu, su = _langkah(perm, s, c1)
            lt, _, _ = _langkah(perm, s, target)
            return _q("sandi", "sulit",
                      f"Dalam suatu sandi, {c1} ditulis {f(c1)} dan {c2} ditulis {f(c2)}. Kata yang disandikan menjadi {benar} adalah…",
                      opsi, target,
                      "Sandi ini dua tahap: posisi huruf diacak dulu, baru hurufnya digeser. Temukan kedua tahap dari contoh, lalu sandikan tiap pilihan (lebih cepat daripada membalik aturan).",
                      [f"Tahap 1: {pu}.", f"Tahap 2: {su}.", f"Cek: {l1}.", f"Jawaban: {lt} ✓."], ["sandi"])
        salah = _pengecoh(perm, s, target, benar)
        opsi = [benar] + salah
        random.shuffle(opsi)
        l1, pu, su = _langkah(perm, s, c1)
        l2, _, _ = _langkah(perm, s, c2)
        lt, _, _ = _langkah(perm, s, target)
        inti = ("Pola geseran berulang setiap 3 huruf: hitung selisih tiap huruf contoh, temukan kuncinya (dan cek apakah urutan huruf diubah), lalu terapkan."
                if varian == "kunci" else
                "Sandi ini dua tahap: (1) posisi huruf diacak, (2) huruf hasil acakan digeser. Cocokkan huruf contoh untuk menemukan tahap 1, lalu hitung geseran pada hasilnya.")
        return _q("sandi", "sulit",
                  f"Dalam suatu sandi, {c1} ditulis {f(c1)} dan {c2} ditulis {f(c2)}. Dengan aturan yang sama, {target} ditulis…",
                  opsi, benar, inti,
                  [f"Tahap 1: {pu}.", f"Tahap 2: {su}.", f"Cek: {l1}.", f"Cek: {l2}.", f"Terapkan: {lt}.",
                   "Pengecoh: hasil bila salah satu tahap dilupakan, urutan proses dibalik, atau jenis pengacakan salah."],
                  ["sandi"])
    raise RuntimeError("gagal membangun sandi dua tahap")


def generate_question():
    for _ in range(10):
        q = sandi_dua_tahap()
        if len(set(q["options"])) == 5 and q["answer"] in q["options"]:
            return q
    return q
