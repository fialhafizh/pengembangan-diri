"""Generator TIU "perkalian setara" (hitung cepat), versi lebih sulit dari contoh CAT.

Contoh CAT: "Perkalian yang hasilnya sama dengan 16 × 25" dengan pilihan 8 × 50 dan lain-lain.
Versi ini menaikkan level:
  * angka dua digit yang tidak "bulat" (36 × 45, 28 × 75, …), dengan penukar faktor 3/2, 4/3, 5/3;
  * tiga faktor yang harus diringkas menjadi dua (15 × 24 × 18 = 27 × 240);
  * pasangan susunan yang sama ("a × b sama dengan c × d") dengan pengecoh yang selisihnya kecil;
  * varian "yang TIDAK sama" (empat pilihan setara, satu meleset tipis).
Pengecoh dibuat dari kesalahan khas: hanya satu faktor diubah, faktor dikali/dibagi
dengan angka berbeda, atau hasil hanya selisih satu kelipatan kecil.
"""
import random

from generators.tiu_cpns import _fmt, _q


def _pasangan(p, lo=11, hi=99, kecuali=()):
    return [(x, p // x) for x in range(lo, hi + 1) if p % x == 0 and lo <= p // x <= hi * 10 and x <= p // x
            and (x, p // x) not in kecuali and (p // x, x) not in kecuali]


def _teks(a, b):
    return f"{_fmt(a)} × {_fmt(b)}"


def _dekat(p, lo, hi, hindari, n=4, hi_b=None):
    """Perkalian u × v yang hasilnya SANGAT dekat dengan p (selisih ≤ 3%), angka satuan sama, tetapi ≠ p.
    Faktornya tidak memakai angka di `hindari`, jadi tidak bisa dicoret hanya dengan melihat faktor yang sama."""
    hi_b = hi_b or hi
    out = []
    for u in range(lo, hi + 1):
        for v in range(max(u, lo), hi_b + 1):
            q = u * v
            if q != p and abs(q - p) <= p * 0.03 and q % 10 == p % 10 and u not in hindari and v not in hindari:
                out.append((u, v))
    random.shuffle(out)
    pilih, dipakai = [], set()
    for u, v in out:
        if u in dipakai or v in dipakai:
            continue
        pilih.append((u, v))
        dipakai |= {u, v}
        if len(pilih) == n:
            break
    return pilih


def setara_dua():
    for _ in range(200):
        a, b = random.randint(12, 64), random.randint(15, 96)
        p = a * b
        cand = [c for c in _pasangan(p, 11, 99, {(a, b)}) if c[1] <= 99 and abs(c[0] - a) > 1]
        if len(cand) >= 1:
            break
    else:
        return setara_dua()
    x, y = random.choice(cand)
    salah = [_teks(u, v) for u, v in _dekat(p, 11, 99, {a, b, x, y})]
    if len(salah) < 4:
        return setara_dua()
    opts = [_teks(x, y)] + salah
    random.shuffle(opts)
    return _q("numerik", "sulit",
              f"Tentukan operasi perkalian yang memiliki hasil sama dengan {_teks(a, b)}.",
              opts, _teks(x, y),
              "Jangan menghitung semua pilihan. Uraikan faktor: kalikan satu faktor dan bagi faktor lain dengan bilangan yang SAMA.",
              [f"{_teks(a, b)} = {_fmt(p)}.",
               f"{_teks(x, y)} = {_fmt(p)} ✓ (faktornya hanya ditukar-pindahkan, hasil tetap).",
               "Pilihan lain hanya mengubah satu faktor atau mengalikan dan membagi dengan bilangan berbeda, sehingga hasilnya bergeser."],
              ["logika_matematika"])


def setara_tiga():
    for _ in range(300):
        a, b, c = random.randint(12, 36), random.randint(12, 36), random.randint(12, 36)
        p = a * b * c
        cand = [(x, p // x) for x in range(11, 100) if p % x == 0 and 100 <= p // x <= 999 and x not in (a, b, c)]
        if cand:
            break
    x, y = random.choice(cand)
    # pengecoh: faktor kecil yang sama-sama "masuk akal", hasil dekat dan angka satuan sama
    salah = []
    for u in random.sample(range(11, 100), 89):
        if u in (x, a, b, c):
            continue
        for v in (round(p / u) + k for k in (-2, -1, 1, 2)):
            if 100 <= v <= 999 and u * v != p and (u * v) % 10 == p % 10 and abs(u * v - p) <= p * 0.03:
                salah.append(_teks(u, v))
                break
        if len(salah) == 4:
            break
    if len(salah) < 4:
        return setara_tiga()
    opts = [_teks(x, y)] + salah
    random.shuffle(opts)
    return _q("numerik", "sulit",
              f"Hasil dari {_fmt(a)} × {_fmt(b)} × {_fmt(c)} sama dengan…",
              opts, _teks(x, y),
              "Faktorkan ketiga bilangan menjadi faktor prima, lalu susun ulang menjadi dua faktor yang ada di pilihan.",
              [f"{_fmt(a)} × {_fmt(b)} × {_fmt(c)} = {_fmt(p)}.", f"{_teks(x, y)} = {_fmt(p)} ✓."],
              ["logika_matematika"])


def pasangan_sama():
    """Contoh CAT no. 12: susunan kursi baris × kolom; mana pasangan yang jumlah kursinya sama."""
    for _ in range(300):
        a, b = random.randint(12, 30), random.randint(12, 36)
        p = a * b
        cand = [c for c in _pasangan(p, 11, 40, {(a, b)}) if c[1] <= 48]
        if cand:
            break
    x, y = random.choice(cand)
    benar = f"{_teks(a, b)} sama dengan {_teks(x, y)}"
    salah = []
    for _ in range(200):
        c, d = random.randint(12, 30), random.randint(12, 36)
        dk = _dekat(c * d, 11, 40, {c, d}, n=1, hi_b=48)
        if dk:
            s = f"{_teks(c, d)} sama dengan {_teks(*dk[0])}"
            if s not in salah:
                salah.append(s)
        if len(salah) == 4:
            break
    opts = [benar] + salah
    random.shuffle(opts)
    return _q("numerik", "sulit",
              "Panitia seminar mempertimbangkan beberapa susunan kursi. Setiap susunan ditentukan oleh jumlah baris dan jumlah kursi "
              "pada setiap baris. Pasangan susunan yang menghasilkan jumlah kursi sama adalah…",
              opts, benar,
              "Bandingkan faktor, bukan hasil akhir: a × b = c × d bila c/a = b/d.",
              [f"{_teks(a, b)} = {_fmt(p)} dan {_teks(x, y)} = {_fmt(p)} ✓.",
               "Pasangan lain selisihnya kecil (biasanya satu baris atau satu kolom), jadi harus diperiksa teliti."],
              ["logika_matematika"])


def tidak_sama():
    for _ in range(300):
        a, b = random.randint(12, 48), random.randint(12, 60)
        p = a * b
        cand = _pasangan(p, 6, 99, {(a, b)})
        if len(cand) >= 4:
            break
    sama = random.sample(cand, 4)
    pakai = {a, b} | {f for s in sama for f in s}
    dk = _dekat(p, 6, 99, pakai, n=1, hi_b=999)
    if not dk:
        return tidak_sama()
    u, v = dk[0]
    benar = _teks(u, v)
    opts = [_teks(s, t) for s, t in sama] + [benar]
    if len(set(opts)) < 5:
        return tidak_sama()
    random.shuffle(opts)
    return _q("numerik", "sulit",
              f"Semua operasi berikut hasilnya sama dengan {_teks(a, b)}, KECUALI…",
              opts, benar,
              "Cek kelipatan dan angka satuan dulu; satu pilihan biasanya meleset karena hanya satu faktor yang diubah.",
              [f"{_teks(a, b)} = {_fmt(p)}.", f"{benar} = {_fmt(u * v)} ≠ {_fmt(p)}; empat pilihan lain = {_fmt(p)}."],
              ["logika_matematika"])


GENERATORS = [(setara_dua, 2), (setara_tiga, 2), (pasangan_sama, 1), (tidak_sama, 2)]
_WEIGHTED = [fn for fn, w in GENERATORS for _ in range(w)]


def generate_question():
    for _ in range(30):
        q = random.choice(_WEIGHTED)()
        if len(set(q["options"])) == 5 and q["answer"] in q["options"]:
            return q
    return q
