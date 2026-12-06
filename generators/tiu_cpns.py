"""Generator soal TIU bergaya SKD CPNS (5 opsi, tingkat sedang-sulit).

Setiap soal dibuat acak tapi pembahasannya dihitung dari parameter yang
sama, jadi kunci selalu konsisten. Opsi pengecoh sengaja dibuat dari
KESALAHAN UMUM (mis. salah pola tingkat-1, diskon dijumlah, rata-rata
kecepatan biasa) supaya benar-benar mengecoh.

Format keluaran:
    {"section": "TIU", "subcategory", "difficulty", "question", "options",
     "answer", "pembahasan": {"inti", "langkah": [...]}, "materi": [...]}
"""
import math
import random
from fractions import Fraction


def _fmt(x):
    """Format angka gaya Indonesia: ribuan pakai titik, desimal pakai koma."""
    if isinstance(x, Fraction):
        if x.denominator == 1:
            x = x.numerator
        else:
            return f"{x.numerator}/{x.denominator}"
    if isinstance(x, float):
        if abs(x - round(x)) < 1e-9:
            x = int(round(x))
        else:
            s = f"{x:,.2f}".rstrip("0").rstrip(".")
            return s.replace(",", "#").replace(".", ",").replace("#", ".")
    return f"{x:,}".replace(",", ".")


def _options(answer, distractors, fmt=_fmt, pad_fn=None):
    """Susun 5 opsi unik: jawaban + pengecoh (ditambah otomatis bila kurang)."""
    ans = fmt(answer)
    opts, seen = [ans], {ans}
    for d in distractors:
        s = fmt(d)
        if s not in seen:
            opts.append(s)
            seen.add(s)
        if len(opts) == 5:
            break
    step = 1
    while len(opts) < 5:
        cand = pad_fn(step) if pad_fn else (answer + step if step % 2 else answer - step)
        s = fmt(cand)
        if s not in seen:
            opts.append(s)
            seen.add(s)
        step += 1
    random.shuffle(opts)
    return opts, ans


def _q(sub, diff, question, options, answer, inti, langkah, materi):
    return {
        "type": "text", "section": "TIU", "subcategory": sub, "difficulty": diff,
        "question": question, "options": options, "answer": answer,
        "pembahasan": {"inti": inti, "langkah": langkah}, "materi": materi,
    }


# ------------------------------------------------------------------ deret

def deret_bertingkat():
    a, d1, d2 = random.randint(2, 30), random.randint(1, 6), random.randint(1, 4)
    seq, diff = [a], d1
    for _ in range(6):
        seq.append(seq[-1] + diff)
        diff += d2
    shown, ans = seq[:6], seq[6]
    wrong1 = seq[5] + (seq[5] - seq[4])          # pakai selisih terakhir saja
    wrong2 = ans + d2
    diffs = [seq[i + 1] - seq[i] for i in range(5)]
    return _q("deret", "sedang", f"Bilangan yang tepat untuk melanjutkan deret {', '.join(map(str, shown))}, ... adalah",
              *_options(ans, [wrong1, wrong2, ans - d2, ans + 2 * d2]),
              f"Selisih antarsuku naik {d2} setiap langkah (deret bertingkat dua).",
              [f"Selisih tingkat 1: {', '.join(map(str, diffs))}.",
               f"Selisih tingkat 2 konstan = {d2}.",
               f"Selisih berikutnya = {diffs[-1]} + {d2} = {diffs[-1] + d2}.",
               f"Suku berikutnya = {shown[-1]} + {diffs[-1] + d2} = {ans}."],
              ["deret"])


def deret_dua_larik():
    a, b = random.randint(2, 20), random.randint(30, 90)
    da, db = random.randint(2, 7), random.choice([-3, -4, -5, -6, -7, 4, 5, 6])
    ra = random.choice([None, 2])  # larik ganjil kadang dikali 2
    odd, even = [a], [b]
    for _ in range(3):
        odd.append(odd[-1] * ra if ra else odd[-1] + da)
        even.append(even[-1] + db)
    seq = [v for pair in zip(odd, even) for v in pair]
    shown, ans = seq[:7], seq[7]
    rule_odd = "×2" if ra else f"+{da}"
    return _q("deret", "sulit", f"Tentukan bilangan berikutnya dari deret: {', '.join(map(str, shown))}, ...",
              *_options(ans, [shown[-1] + (shown[-1] - shown[-3]), shown[-1] * 2 if not ra else shown[-1] + da, ans - db, ans + db]),
              "Deret ini terdiri atas dua larik yang berselang-seling.",
              [f"Suku ganjil (ke-1,3,5,7): {', '.join(map(str, odd))} → pola {rule_odd}.",
               f"Suku genap (ke-2,4,6): {', '.join(map(str, even[:3]))} → pola {'+' if db > 0 else ''}{db}.",
               f"Suku ke-8 termasuk larik genap: {even[2]} {'+' if db > 0 else '−'} {abs(db)} = {ans}."],
              ["deret"])


def deret_operasi_berulang():
    a = random.randint(2, 9)
    m, p = random.choice([2, 3]), random.randint(1, 6)
    seq = [a]
    for i in range(6):
        seq.append(seq[-1] * m if i % 2 == 0 else seq[-1] + p)
    shown, ans = seq[:6], seq[6]
    return _q("deret", "sulit", f"Suku berikutnya dari deret {', '.join(map(str, shown))}, ... adalah",
              *_options(ans, [shown[-1] + p, shown[-1] * m + p, ans + m, ans - p]),
              f"Polanya berulang: ×{m}, lalu +{p}, lalu ×{m}, lalu +{p}, dan seterusnya.",
              [f"{shown[0]} ×{m} = {shown[1]}; {shown[1]} +{p} = {shown[2]}; {shown[2]} ×{m} = {shown[3]} ...",
               f"Langkah ke-6 adalah giliran ×{m}: {shown[-1]} × {m} = {ans}."],
              ["deret"])


def deret_fibonacci():
    a, b = random.randint(1, 9), random.randint(2, 12)
    seq = [a, b]
    for _ in range(5):
        seq.append(seq[-1] + seq[-2])
    shown, ans = seq[:6], seq[6]
    return _q("deret", "sedang", f"Bilangan yang tepat untuk melanjutkan deret {', '.join(map(str, shown))}, ... adalah",
              *_options(ans, [shown[-1] + (shown[-1] - shown[-2]), ans + 1, ans - 2, shown[-1] * 2]),
              "Setiap suku merupakan jumlah dua suku sebelumnya (pola Fibonacci).",
              [f"{shown[2]} = {shown[0]} + {shown[1]}; {shown[3]} = {shown[1]} + {shown[2]}; dan seterusnya.",
               f"Suku berikutnya = {shown[-2]} + {shown[-1]} = {ans}."],
              ["deret"])


def deret_kuadrat():
    start, c = random.randint(2, 6), random.choice([-3, -2, -1, 1, 2, 3, 5])
    kind = random.choice(["kuadrat", "kubus"])
    f = (lambda n: n * n + c) if kind == "kuadrat" else (lambda n: n ** 3 + c)
    seq = [f(n) for n in range(start, start + 6)]
    shown, ans = seq[:5], seq[5]
    n_next = start + 5
    sign = "+" if c > 0 else "−"
    pow_s = "²" if kind == "kuadrat" else "³"
    return _q("deret", "sulit", f"Suku berikutnya dari {', '.join(map(str, shown))}, ... adalah",
              *_options(ans, [shown[-1] + (shown[-1] - shown[-2]), f(n_next) - 2 * c, ans + 1, ans - 1]),
              f"Setiap suku = n{pow_s} {sign} {abs(c)} untuk n berurutan mulai {start}.",
              [f"{shown[0]} = {start}{pow_s} {sign} {abs(c)}, {shown[1]} = {start + 1}{pow_s} {sign} {abs(c)}, dan seterusnya.",
               f"Suku berikutnya = {n_next}{pow_s} {sign} {abs(c)} = {ans}."],
              ["deret"])


def deret_huruf():
    start, d1, d2 = random.randint(1, 6), random.randint(1, 3), 1
    vals, diff = [start], d1
    for _ in range(5):
        vals.append(vals[-1] + diff)
        diff += d2
    letters = [chr(64 + ((v - 1) % 26) + 1) for v in vals]
    shown, ans = letters[:5], letters[5]
    wrong = [chr(64 + ((vals[5] + k - 1) % 26) + 1) for k in (-2, -1, 1, 2)]
    return _q("deret", "sedang", f"Huruf berikutnya dari deret {', '.join(shown)}, ... adalah",
              *_options(ans, wrong, fmt=str, pad_fn=lambda s: chr(65 + (vals[5] + 2 + s) % 26)),
              "Ubah huruf ke angka (A=1, B=2, …), lalu cari pola selisihnya.",
              [f"Angka: {', '.join(map(str, vals[:5]))}; selisih: {', '.join(str(vals[i + 1] - vals[i]) for i in range(4))} (naik 1).",
               f"Selisih berikutnya {vals[5] - vals[4]} → {vals[5]} = {ans}."],
              ["deret"])


# ------------------------------------------------------------- numerik

def kecepatan_berpapasan():
    v1, v2 = random.choice([40, 45, 50, 60]), random.choice([30, 36, 40, 54, 60, 72])
    t_menit = random.choice([90, 120, 150, 75, 105])
    jarak = (v1 + v2) * t_menit / 60
    if jarak != int(jarak):
        return kecepatan_berpapasan()
    jam0 = random.choice([6, 7, 8, 9])
    tot = jam0 * 60 + t_menit
    ans = f"{tot // 60:02d}.{tot % 60:02d}"

    def jam(m):
        return f"{m // 60:02d}.{m % 60:02d}"
    wrong = [jam(jam0 * 60 + int(jarak / max(v1, v2) * 60)), jam(jam0 * 60 + int(jarak / abs(v1 - v2) * 60) if v1 != v2 else tot + 30),
             jam(tot + 15), jam(tot - 15)]
    return _q("numerik", "sulit",
              f"Kota A dan B berjarak {_fmt(int(jarak))} km. Pukul {jam0:02d}.00 Raka berangkat dari A ke B dengan kecepatan {v1} km/jam, "
              f"dan pada saat yang sama Dimas berangkat dari B ke A dengan kecepatan {v2} km/jam. Mereka berpapasan pada pukul...",
              *_options(ans, wrong, fmt=str, pad_fn=lambda s: jam(tot + 10 * (s + 2))),
              "Untuk dua benda yang bergerak berlawanan arah, kecepatannya DIJUMLAHKAN.",
              [f"Kecepatan gabungan = {v1} + {v2} = {v1 + v2} km/jam.",
               f"Waktu = {_fmt(int(jarak))} ÷ {v1 + v2} = {_fmt(t_menit / 60)} jam = {t_menit} menit.",
               f"Pukul {jam0:02d}.00 + {t_menit} menit = {ans}."],
              ["aritmatika_cerita"])


def kecepatan_rata_rata():
    v1, v2 = random.choice([(40, 60), (30, 60), (60, 90), (45, 90), (48, 72), (20, 30)])
    ans = Fraction(2 * v1 * v2, v1 + v2)
    jarak = random.choice([60, 90, 120, 180])
    naive = Fraction(v1 + v2, 2)
    return _q("numerik", "sulit",
              f"Seorang kurir menempuh perjalanan pergi sejauh {jarak} km dengan kecepatan {v1} km/jam dan pulang melalui jalan yang sama "
              f"dengan kecepatan {v2} km/jam. Kecepatan rata-rata kurir untuk seluruh perjalanan pulang-pergi adalah ... km/jam.",
              *_options(ans, [naive, naive + 2, ans - 2, ans + 4], fmt=lambda x: _fmt(float(x))),
              "Kecepatan rata-rata = total jarak ÷ total waktu, BUKAN rata-rata dua kecepatan.",
              [f"Waktu pergi = {jarak}/{v1} = {_fmt(jarak / v1)} jam; pulang = {jarak}/{v2} = {_fmt(jarak / v2)} jam.",
               f"Total jarak = {2 * jarak} km; total waktu = {_fmt(jarak / v1 + jarak / v2)} jam.",
               f"Rata-rata = {2 * jarak} ÷ {_fmt(jarak / v1 + jarak / v2)} = {_fmt(float(ans))} km/jam.",
               f"Jebakan: ({v1}+{v2})/2 = {_fmt(float(naive))} adalah jawaban yang SALAH."],
              ["aritmatika_cerita"])


def pekerjaan_bersama():
    a, b = random.choice([(6, 12), (10, 15), (12, 24), (8, 24), (20, 30), (9, 18), (15, 30)])
    leak = random.choice([None, None, a * b // math.gcd(a, b)])
    if leak:
        rate = Fraction(1, a) + Fraction(1, b) - Fraction(1, leak)
        if rate <= 0:
            leak = None
    if not leak:
        rate = Fraction(1, a) + Fraction(1, b)
    t = 1 / rate
    if leak:
        q = (f"Pipa P dapat mengisi penuh sebuah tangki dalam {a} jam dan pipa Q dalam {b} jam. Di dasar tangki terdapat kebocoran yang dapat "
             f"mengosongkan tangki penuh dalam {leak} jam. Jika kedua pipa dibuka bersamaan pada tangki kosong, tangki akan penuh dalam ... jam.")
        steps = [f"Laju P = 1/{a}, Q = 1/{b}, bocor = −1/{leak} (tangki per jam).",
                 f"Laju bersih = 1/{a} + 1/{b} − 1/{leak} = {_fmt(rate)}.",
                 f"Waktu = 1 ÷ {_fmt(rate)} = {_fmt(float(t))} jam."]
        wrong = [1 / (Fraction(1, a) + Fraction(1, b)), Fraction(a + b, 2), t + 1, t * 2]
    else:
        q = (f"Raka dapat menyelesaikan laporan sendirian dalam {a} hari, sedangkan Nadia dalam {b} hari. "
             f"Jika mereka bekerja bersama sejak awal, laporan selesai dalam ... hari.")
        steps = [f"Bagian pekerjaan per hari: Raka 1/{a}, Nadia 1/{b}.",
                 f"Bersama = 1/{a} + 1/{b} = {_fmt(rate)} per hari.",
                 f"Waktu = 1 ÷ {_fmt(rate)} = {_fmt(float(t))} hari."]
        wrong = [Fraction(a + b, 2), Fraction(a + b), t + 2, abs(Fraction(b - a))]
    return _q("numerik", "sulit", q, *_options(t, wrong, fmt=lambda x: _fmt(float(x))),
              "Pada soal pekerjaan, yang dijumlahkan adalah LAJU (1/waktu), bukan waktunya.", steps, ["aritmatika_cerita"])


def rata_rata_gabungan():
    n, avg = random.choice([18, 20, 24, 25, 30, 32]), random.choice([70, 72, 75, 76, 78, 80])
    k = 2
    new_avg = avg + random.choice([1, 1.5, 2, 0.5])
    total_new = (n + k) * new_avg
    total_old = n * avg
    s = total_new - total_old
    diff = random.choice([4, 6, 8, 10])
    x = (s + diff) / 2
    if x != int(x) or x > 100:
        return rata_rata_gabungan()
    x = int(x)
    return _q("numerik", "sulit",
              f"Rata-rata nilai {n} peserta adalah {_fmt(avg)}. Setelah nilai dua peserta susulan, Intan dan Bagas, digabungkan, rata-ratanya menjadi "
              f"{_fmt(new_avg)}. Jika nilai Intan {diff} poin lebih tinggi daripada nilai Bagas, nilai Intan adalah...",
              *_options(x, [x - diff, int(s / 2), x + 2, int(new_avg) + diff]),
              "Gunakan selisih total nilai sebelum dan sesudah penggabungan.",
              [f"Total awal = {n} × {_fmt(avg)} = {_fmt(total_old)}.",
               f"Total akhir = {n + k} × {_fmt(new_avg)} = {_fmt(total_new)}.",
               f"Intan + Bagas = {_fmt(total_new)} − {_fmt(total_old)} = {_fmt(s)}; Intan − Bagas = {diff}.",
               f"2 × Intan = {_fmt(s)} + {diff} = {_fmt(s + diff)} → Intan = {x}."],
              ["aritmatika_cerita"])


def diskon_bertingkat():
    harga = random.choice([400_000, 500_000, 750_000, 800_000, 1_200_000, 2_000_000])
    d1, d2 = random.choice([(20, 10), (25, 20), (30, 10), (40, 25), (20, 15)])
    ppn = random.choice([0, 11])
    after = harga * (100 - d1) / 100 * (100 - d2) / 100
    final = after * (100 + ppn) / 100
    naive = harga * (100 - d1 - d2) / 100 * (100 + ppn) / 100
    tax_txt = f", lalu dikenai PPN {ppn}% dari harga setelah diskon" if ppn else ""
    steps = [f"Setelah diskon {d1}%: {_fmt(harga)} × {100 - d1}% = {_fmt(harga * (100 - d1) / 100)}.",
             f"Setelah diskon tambahan {d2}%: × {100 - d2}% = {_fmt(after)}."]
    if ppn:
        steps.append(f"Ditambah PPN {ppn}%: {_fmt(after)} × {100 + ppn}% = {_fmt(final)}.")
    steps.append(f"Jebakan: diskon {d1}% + {d2}% BUKAN {d1 + d2}% (hasil yang salah: Rp{_fmt(naive)}).")
    return _q("numerik", "sulit",
              f"Sebuah printer seharga Rp{_fmt(harga)} mendapat diskon {d1}% dan diskon tambahan {d2}%{tax_txt}. Harga yang harus dibayar adalah...",
              *_options(final, [naive, after if ppn else after * 1.11, final + harga * 0.05, final - harga * 0.05], fmt=lambda v: "Rp" + _fmt(float(v))),
              "Diskon bertingkat dihitung berurutan (dikalikan), bukan dijumlahkan.", steps, ["aritmatika_cerita"])


def perbandingan_tiga():
    a, b = random.randint(2, 5), random.randint(3, 7)
    b2, c = random.randint(2, 6), random.randint(3, 8)
    if math.gcd(a, b) != 1 or math.gcd(b2, c) != 1 or b == b2:
        return perbandingan_tiga()
    l = b * b2 // math.gcd(b, b2)
    A, B, C = a * l // b, l, c * l // b2
    unit = random.choice([5_000, 10_000, 20_000, 25_000])
    selisih = (C - A) * unit
    if selisih <= 0:
        return perbandingan_tiga()
    total = (A + B + C) * unit
    wrong = [(a + b + c) * unit * (selisih // ((c - a) * unit) if c != a else 1), total + unit * B, total - unit * A, (A + B + C) * unit // 2]
    return _q("numerik", "sulit",
              f"Perbandingan uang Rina dan Sinta adalah {a} : {b}, sedangkan perbandingan uang Sinta dan Tari adalah {b2} : {c}. "
              f"Jika selisih uang Tari dan Rina Rp{_fmt(selisih)}, jumlah uang mereka bertiga adalah...",
              *_options(total, wrong, fmt=lambda v: "Rp" + _fmt(int(v))),
              "Samakan bagian Sinta pada kedua perbandingan terlebih dahulu.",
              [f"KPK bagian Sinta ({b} dan {b2}) = {l}.",
               f"Rina : Sinta : Tari = {A} : {B} : {C}.",
               f"Selisih Tari − Rina = {C - A} bagian = Rp{_fmt(selisih)} → 1 bagian = Rp{_fmt(unit)}.",
               f"Jumlah = {A + B + C} bagian × Rp{_fmt(unit)} = Rp{_fmt(total)}."],
              ["aritmatika_cerita"])


def peluang_bola():
    m, b = random.randint(3, 7), random.randint(2, 6)
    n = m + b
    kind = random.choice(["beda", "sama"])
    S = math.comb(n, 2)
    if kind == "beda":
        A = m * b
        q_txt = "1 bola merah dan 1 bola biru"
        steps = [f"n(S) = C({n},2) = {S}.", f"n(A) = C({m},1) × C({b},1) = {m} × {b} = {A}."]
        wrong = [Fraction(m, n) * Fraction(b, n), Fraction(m * b, n * n) * 2, Fraction(A, S) + Fraction(1, S), Fraction(math.comb(m, 2), S)]
    else:
        A = math.comb(m, 2) + math.comb(b, 2)
        q_txt = "2 bola berwarna sama"
        steps = [f"n(S) = C({n},2) = {S}.", f"n(A) = C({m},2) + C({b},2) = {math.comb(m, 2)} + {math.comb(b, 2)} = {A}."]
        wrong = [Fraction(math.comb(m, 2), S), Fraction(math.comb(b, 2), S), Fraction(m * b, S), Fraction(A, S) + Fraction(1, S)]
    ans = Fraction(A, S)
    steps.append(f"Peluang = {A}/{S} = {_fmt(ans)}.")
    return _q("numerik", "sulit",
              f"Sebuah kotak berisi {m} bola merah dan {b} bola biru. Diambil 2 bola sekaligus secara acak. Peluang terambil {q_txt} adalah...",
              *_options(ans, wrong, pad_fn=lambda s: Fraction(A + s, S)),
              "Pengambilan 'sekaligus' memakai kombinasi (urutan tidak diperhatikan).", steps, ["aritmatika_cerita"])


def persen_berantai():
    harga = random.choice([100, 200, 250, 400, 500]) * 1000
    up, down = random.choice([(20, 20), (25, 20), (10, 10), (50, 40), (30, 30)])
    final = harga * (100 + up) / 100 * (100 - down) / 100
    change = (final - harga) / harga * 100
    ans_txt = ("naik " if change > 0 else "turun " if change < 0 else "tetap ") + (_fmt(abs(change)) + "%" if change else "")
    cands = {"tetap ", f"naik {_fmt(abs(up - down))}%", f"turun {_fmt(abs(up - down) + 2)}%",
             f"turun {_fmt(abs(change) + 1)}%", f"naik {_fmt(abs(change))}%", f"turun {_fmt(abs(change) * 2)}%"}
    cands.discard(ans_txt)
    opts = [ans_txt.strip()] + [c.strip() for c in list(cands)][:4]
    random.shuffle(opts)
    return _q("numerik", "sulit",
              f"Harga suatu barang Rp{_fmt(harga)} dinaikkan {up}%, kemudian diturunkan {down}% dari harga barunya. Dibandingkan harga awal, harga akhir...",
              opts, ans_txt.strip(),
              "Persentase berantai dihitung dari harga terakhir, sehingga naik x% lalu turun x% tidak kembali ke harga semula.",
              [f"Setelah naik: {_fmt(harga)} × {100 + up}% = {_fmt(harga * (100 + up) / 100)}.",
               f"Setelah turun: × {100 - down}% = {_fmt(final)}.",
               f"Perubahan = ({_fmt(final)} − {_fmt(harga)}) ÷ {_fmt(harga)} × 100% = {ans_txt.strip()}."],
              ["aritmatika_cerita"])


def hitung_cepat():
    a = random.choice([12.5, 37.5, 62.5, 87.5, 25, 75])
    frac = {12.5: Fraction(1, 8), 37.5: Fraction(3, 8), 62.5: Fraction(5, 8), 87.5: Fraction(7, 8), 25: Fraction(1, 4), 75: Fraction(3, 4)}[a]
    x = random.choice([48, 64, 72, 96, 128, 144, 160])
    dec = random.choice([0.125, 0.25, 0.375, 0.75])
    y = random.choice([24, 32, 40, 56, 88])
    ans = frac * x + Fraction(dec).limit_denominator(8) * y
    return _q("numerik", "sedang",
              f"Hasil dari {_fmt(a)}% × {x} + {_fmt(dec)} × {y} adalah...",
              *_options(float(ans), [float(ans) + 4, float(ans) - 3, float(frac * x), float(ans) * 1.25]),
              "Ubah persen dan desimal ke pecahan sederhana agar mudah dihitung.",
              [f"{_fmt(a)}% = {frac.numerator}/{frac.denominator} → {frac.numerator}/{frac.denominator} × {x} = {_fmt(float(frac * x))}.",
               f"{_fmt(dec)} = {Fraction(dec).limit_denominator(8)} → × {y} = {_fmt(float(Fraction(dec).limit_denominator(8) * y))}.",
               f"Jumlah = {_fmt(float(ans))}."],
              ["aritmatika_cerita"])


# --------------------------------------------- perbandingan kuantitatif

def kuantitatif():
    kind = random.choice(["persen", "akar", "kuadrat", "pecahan"])
    labels = ["P > Q", "P < Q", "P = Q", "P = 2Q", "Hubungan P dan Q tidak dapat ditentukan"]
    if kind == "persen":
        a, b = random.choice([(20, 45), (30, 60), (15, 80), (40, 35), (25, 64)])
        c, d = random.choice([(45, 20), (60, 30), (80, 15), (35, 40), (64, 25), (50, 18)])
        P, Q = Fraction(a * b, 100), Fraction(c * d, 100)
        q = f"P = {a}% dari {b}\nQ = {c}% dari {d}\nHubungan P dan Q yang tepat adalah..."
        steps = [f"P = {a}/100 × {b} = {_fmt(float(P))}.", f"Q = {c}/100 × {d} = {_fmt(float(Q))}."]
        tip = "a% dari b = b% dari a (sifat komutatif), sehingga sering hasilnya sama."
    elif kind == "akar":
        x = random.choice([4, 9, 16, 25, 36])
        P, Q = None, None
        q = f"Jika x² = {x}, dan\nP = x\nQ = {int(math.isqrt(x)) - 1}\nHubungan P dan Q yang tepat adalah..."
        steps = [f"x² = {x} → x = {math.isqrt(x)} atau x = −{math.isqrt(x)}.",
                 f"Jika x = {math.isqrt(x)}, P > Q; jika x = −{math.isqrt(x)}, P < Q."]
        tip = "Akar dari persamaan kuadrat punya dua nilai (±). Uji keduanya."
        ans = labels[4]
    elif kind == "kuadrat":
        a = random.randint(11, 29)
        P, Q = Fraction(a * a), Fraction((a - 1) * (a + 1))
        q = f"P = {a}²\nQ = {a - 1} × {a + 1}\nHubungan P dan Q yang tepat adalah..."
        steps = [f"Q = ({a} − 1)({a} + 1) = {a}² − 1 = {a * a - 1}.", f"P = {a * a}, jadi P = Q + 1."]
        tip = "Gunakan identitas (a−1)(a+1) = a² − 1."
    else:
        n1, d1 = random.choice([(5, 7), (7, 9), (11, 13), (3, 4), (8, 11)])
        n2, d2 = n1 + 1, d1 + 1
        P, Q = Fraction(n1, d1), Fraction(n2, d2)
        q = f"P = {n1}/{d1}\nQ = {n2}/{d2}\nHubungan P dan Q yang tepat adalah..."
        steps = [f"Perkalian silang: {n1} × {d2} = {n1 * d2}; {n2} × {d1} = {n2 * d1}.",
                 f"Karena {n1 * d2} {'<' if n1 * d2 < n2 * d1 else '>'} {n2 * d1}, maka P {'<' if P < Q else '>'} Q."]
        tip = "Untuk pecahan positif a/b dengan a<b, menambah 1 pada pembilang dan penyebut membuat nilainya makin besar."
    if kind != "akar":
        ans = labels[2] if P == Q else labels[3] if P == 2 * Q else labels[0] if P > Q else labels[1]
    opts = labels[:]
    random.shuffle(opts)
    return _q("perbandingan_kuantitatif", "sulit", q, opts, ans,
              "Hitung P dan Q secara terpisah, lalu bandingkan. " + tip, steps, ["perbandingan_kuantitatif"])


# ------------------------------------------------------------ silogisme

_SETS = [
    ("pegawai yang disiplin", "pegawai yang mendapat tunjangan kinerja penuh", "pegawai Dinas Kominfo"),
    ("peserta yang lulus SKD", "peserta yang mengikuti SKB", "peserta dari Jawa Tengah"),
    ("aplikasi yang terenkripsi", "aplikasi yang lolos audit keamanan", "aplikasi milik pemerintah daerah"),
    ("penulis buku", "orang yang gemar membaca", "dokter"),
    ("atlet nasional", "orang yang rutin berlatih", "mahasiswa"),
    ("kendaraan listrik", "kendaraan bebas emisi gas buang", "kendaraan dinas"),
]
_IMPL = [
    ("hari hujan", "jalan licin"), ("anggaran disetujui", "proyek dimulai"),
    ("Raka lulus seleksi", "Raka mengikuti pelatihan dasar"), ("listrik padam", "server cadangan menyala"),
    ("harga BBM naik", "tarif angkutan naik"), ("dokumen lengkap", "berkas diproses"),
]


def silogisme_kategoris():
    A, B, C = random.choice(_SETS)
    form = random.choice(["sebagian", "negatif"])
    if form == "sebagian":
        q = f"Semua {A} adalah {B}.\nSebagian {C} adalah {A}.\nSimpulan yang PASTI benar adalah..."
        ans = f"Sebagian {C} adalah {B}"
        wrong = [f"Semua {C} adalah {B}", f"Semua {B} adalah {A}", f"Sebagian {C} bukan {B}", f"Semua {A} adalah {C}"]
        steps = ["Premis 1: A ⊂ B. Premis 2: sebagian C ∈ A.",
                 "Anggota C yang termasuk A pasti juga termasuk B.",
                 f"Jadi: sebagian {C} adalah {B}."]
    else:
        q = f"Tidak ada {B} yang tidak lulus uji.\nSemua {A} adalah {B}.\nSebagian {C} tidak lulus uji.\nSimpulan yang PASTI benar adalah..."
        ans = f"Sebagian {C} bukan {A}"
        wrong = [f"Semua {C} bukan {A}", f"Sebagian {C} adalah {B}", f"Semua {A} tidak lulus uji", f"Sebagian {B} bukan {A}"]
        steps = ["'Tidak ada B yang tidak lulus' = semua B lulus uji; semua A ⊂ B, jadi semua A lulus uji.",
                 "Sebagian C tidak lulus uji, sehingga C yang tidak lulus itu pasti bukan A.",
                 f"Jadi: sebagian {C} bukan {A}."]
    opts = [ans] + wrong
    random.shuffle(opts)
    return _q("silogisme", "sulit", q, opts, ans,
              "Kesimpulan harus berlaku pasti dari premis; gambarkan dengan diagram Venn.", steps, ["silogisme"])


def silogisme_implikasi():
    (p, q_), (q2, r) = random.sample(_IMPL, 2)
    form = random.choice(["tollens", "hipotetis", "fallacy"])
    if form == "tollens":
        q = f"Jika {p}, maka {q_}.\nTernyata tidak {q_}.\nSimpulan yang tepat adalah..."
        ans = f"Tidak {p}"
        wrong = [f"{p.capitalize()}", f"Mungkin {p}", f"Tidak dapat disimpulkan", f"{q_.capitalize()}"]
        steps = ["Bentuk modus tollens: p → q, ¬q ⟹ ¬p.", f"Karena tidak {q_}, pasti tidak {p}."]
        inti = "Modus tollens: jika akibatnya tidak terjadi, sebabnya pasti tidak terjadi."
    elif form == "hipotetis":
        q = f"Jika {p}, maka {q_}.\nJika {q_}, maka {r}.\nSimpulan yang tepat adalah..."
        ans = f"Jika {p}, maka {r}"
        wrong = [f"Jika {r}, maka {p}", f"Jika tidak {p}, maka tidak {r}", f"{r.capitalize()} hanya jika tidak {p}", "Tidak dapat disimpulkan"]
        steps = ["Silogisme hipotetis: p → q, q → r ⟹ p → r.",
                 f"Jebakan: 'Jika {r}, maka {p}' adalah konvers yang tidak sah."]
        inti = "Rantai implikasi menghasilkan implikasi dari sebab awal ke akibat akhir."
    else:
        q = f"Jika {p}, maka {q_}.\nTernyata {q_}.\nSimpulan yang tepat adalah..."
        ans = "Tidak dapat ditarik simpulan yang pasti"
        wrong = [f"{p.capitalize()}", f"Tidak {p}", f"Jika tidak {q_}, maka {p}", f"{p.capitalize()} dan {q_}"]
        steps = ["Bentuk p → q, q ⟹ p adalah sesat pikir (menegaskan konsekuen).",
                 f"'{q_.capitalize()}' bisa disebabkan hal lain selain '{p}'."]
        inti = "Mengiyakan akibat tidak membuktikan sebab."
    opts = [ans] + wrong
    random.shuffle(opts)
    return _q("silogisme", "sulit", q, opts, ans, inti, steps, ["silogisme"])


GENERATORS = [
    (deret_bertingkat, 2), (deret_dua_larik, 2), (deret_operasi_berulang, 2), (deret_fibonacci, 1),
    (deret_kuadrat, 1), (deret_huruf, 1), (kecepatan_berpapasan, 1), (kecepatan_rata_rata, 1),
    (pekerjaan_bersama, 1), (rata_rata_gabungan, 1), (diskon_bertingkat, 1), (perbandingan_tiga, 1),
    (peluang_bola, 1), (persen_berantai, 1), (hitung_cepat, 1), (kuantitatif, 2),
    (silogisme_kategoris, 2), (silogisme_implikasi, 2),
]
_WEIGHTED = [fn for fn, w in GENERATORS for _ in range(w)]


def generate_question(difficulty=None, subcategory=None):
    pool = _WEIGHTED
    if subcategory:
        pool = [fn for fn in _WEIGHTED if fn().get("subcategory") == subcategory] or _WEIGHTED
    for _ in range(10):
        q = random.choice(pool)()
        if len(set(q["options"])) == 5 and q["answer"] in q["options"]:
            return q
    return q
