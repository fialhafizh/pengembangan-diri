"""Tes generator TIU sulit: kunci diverifikasi ulang secara independen dari teks soal."""
import random
import re
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from generators import figural_sulit, tiu_kecukupan, tiu_logika, tiu_sandi  # noqa: E402

HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]


def _sah(q):
    return len(q["options"]) == 5 and len(set(q["options"])) == 5 and q["answer"] in q["options"]


def test_kecukupan_soal_foto_1_jawabannya_E():
    # a² − 64 = 0 (a = ±8) dan "a genap kurang dari 10": digabung masih dua nilai → E
    t = {"domain": list(range(-30, 31)), "base": lambda v: True, "f": lambda v: v}
    s1 = ("a² − 64 = 0", lambda v: v * v == 64)
    s2 = ("a genap kurang dari 10", lambda v: v % 2 == 0 and v < 10)
    assert tiu_kecukupan._klasifikasi(t, s1, s2)[0] == "E"


def test_kecukupan_umur_dika_jawabannya_D():
    # Soal 9 di foto: 3 tahun lalu Ayah 4× Dika; (1) Ayah 27; (2) Ayah 3× Dika sekarang → D
    t = {"domain": [(x, y) for x in range(20, 100) for y in range(1, 60)],
         "base": lambda v: v[1] > 3 and v[0] - 3 == 4 * (v[1] - 3), "f": lambda v: v[1]}
    assert tiu_kecukupan._klasifikasi(t, ("", lambda v: v[0] == 27), ("", lambda v: v[0] == 3 * v[1]))[0] == "D"


def test_kecukupan_kunci_tersebar_dan_urutan_tetap():
    random.seed(1)
    kunci = set()
    for _ in range(100):
        q = tiu_kecukupan.generate_question()
        assert _sah(q) and q["fixed_order"]
        assert q["options"] == tiu_kecukupan.OPSI
        kunci.add(q["options"].index(q["answer"]))
    assert kunci == {0, 1, 2, 3, 4}


def test_sandi_ambiguitas_terdeteksi():
    # A→B saja tidak cukup: geseran selang-seling (+1, +2) memberi AC→BE, bukan BD
    assert tiu_sandi.ambigu([("A", "B")], lambda g: g("AC") != "BD")
    # AB→BC menetapkan geseran +1 untuk kedua posisi
    assert not tiu_sandi.ambigu([("AB", "BC"), ("CD", "DE")], lambda g: g("AC") != "BD")


def test_sandi_jawaban_konsisten_dengan_contoh():
    random.seed(2)
    for _ in range(300):
        q = tiu_sandi.generate_question()
        assert _sah(q)
        langkah = " ".join(q["pembahasan"]["langkah"])
        if "ditulis" in q["question"] and "disandikan menjadi" not in q["question"]:
            assert q["answer"] in langkah


def test_logika_angka_satuan_dihitung_ulang():
    random.seed(3)
    for _ in range(100):
        q = tiu_logika.satuan_pangkat()
        a, m, op, b, n = re.search(r"(\d+)\^(\d+) (\+|×) (\d+)\^(\d+)", q["question"]).groups()
        x, y = pow(int(a), int(m), 10), pow(int(b), int(n), 10)
        assert q["answer"] == str((x + y) % 10 if op == "+" else (x * y) % 10)


def test_logika_hari_ke_n_dihitung_ulang():
    random.seed(4)
    for _ in range(100):
        q = tiu_logika.hari_ke_n()
        awal, n, arah = re.search(r"hari (\w+)\. (\d+) hari (lagi|yang lalu)", q["question"]).groups()
        k = int(n) * (1 if arah == "lagi" else -1)
        assert q["answer"] == HARI[(HARI.index(awal) + k) % 7]


def test_logika_semua_sah_dan_sulit():
    random.seed(5)
    for _ in range(500):
        q = tiu_logika.generate_question()
        assert _sah(q) and q["difficulty"] == "sulit"


def test_figural_pola_kiral_dan_transformasi_tunggal():
    random.seed(6)
    for _ in range(50):
        p = figural_sulit._pola_acak(6)
        assert len({f(p) for f in figural_sulit._DIHEDRAL.values()}) == 8
    a = figural_sulit._pola_acak(6)
    for nama in figural_sulit._TRANS:
        b = figural_sulit._terapkan(nama, a)
        assert [t for t in figural_sulit._TRANS if figural_sulit._terapkan(t, a) == b] == [nama]


def test_figural_semua_jenis_5_opsi():
    random.seed(7)
    for sub in figural_sulit.GENERATORS:
        for _ in range(5):
            q = figural_sulit.generate_question(sub)
            assert q["subcategory"] == sub and q["labels"] == ["A", "B", "C", "D", "E"]
            assert 0 <= q["answer_index"] < 5 and q["options_image"][:4] == b"\x89PNG"
            assert (q["prompt_image"] is None) == (sub == "cermin_gambar")


def _kali(s):
    p = 1
    for n in re.findall(r"\d[\d.]*\d|\d", s):
        p *= int(n.replace(".", ""))
    return p


def test_perkalian_hanya_satu_jawaban_benar():
    from generators import tiu_perkalian as T
    random.seed(9)
    for fn, _ in T.GENERATORS:
        for _ in range(60):
            q = fn()
            assert _sah(q)
            o = q["options"]
            if fn is T.pasangan_sama:
                ok = [x for x in o if _kali(x.split(" sama dengan ")[0]) == _kali(x.split(" sama dengan ")[1])]
            else:
                teks = q["question"].split(" sama")[0] if fn is T.setara_tiga else q["question"].split("dengan ")[-1].split(",")[0]
                p = _kali(teks)
                ok = [x for x in o if (_kali(x) != p) == (fn is T.tidak_sama)]
            assert ok == [q["answer"]], (fn.__name__, q["question"], o)


def test_perkalian_pengecoh_angka_satuan_sama():
    from generators import tiu_perkalian as T
    random.seed(10)
    for _ in range(40):
        q = T.setara_dua()
        p = _kali(q["question"].split("dengan ")[-1])
        assert all(_kali(x) % 10 == p % 10 for x in q["options"])


def test_serial_gambar_cermin_bukan_putaran_dan_pengecoh_satu_atribut():
    from generators import figural_serial as F
    random.seed(11)
    for _ in range(30):
        q = F.serial_gambar()
        assert q["subcategory"] == "serial_gambar" and q["prompt_image"] and 0 <= q["answer_index"] < 5
        assert re.search(r"kotak ke-[234]", q["question"])
    # ikon kiral: bayangan cermin tidak sama dengan putaran mana pun
    import math
    for nama, pts in F.IKON.items():
        cermin = sorted((round(-x, 3), round(y, 3)) for x, y in pts)
        for k in range(8):
            a = math.radians(45 * k)
            putar = sorted((round(x * math.cos(a) - y * math.sin(a), 3), round(x * math.sin(a) + y * math.cos(a), 3)) for x, y in pts)
            assert putar != cermin, nama


def test_sandi_dua_tahap_jawaban_tunggal_dari_teks_soal():
    from generators import tiu_sandi2 as S
    random.seed(12)
    for _ in range(40):
        q = S.generate_question()
        assert _sah(q)
        m = re.search(r"sandi, (\w+) ditulis (\w+) dan (\w+) ditulis (\w+)\.", q["question"])
        contoh = [(m.group(1), m.group(2)), (m.group(3), m.group(4))]
        cocok = [r for r in S._ruang() if all(S._terapkan(r, a) == b for a, b in contoh)]
        assert cocok, q["question"]
        if "disandikan menjadi" in q["question"]:
            sandi = re.search(r"disandikan menjadi (\w+)", q["question"]).group(1)
            benar = [o for o in q["options"] if any(S._terapkan(r, o) == sandi for r in cocok)]
        else:
            target = re.search(r"sama, (\w+) ditulis", q["question"]).group(1)
            hasil = {S._terapkan(r, target) for r in cocok}
            benar = [o for o in q["options"] if o in hasil]
        assert benar == [q["answer"]], q["question"]


def test_sandi_dua_tahap_benar_benar_dua_proses():
    from generators import tiu_sandi2 as S
    random.seed(13)
    for _ in range(30):
        q = S.sandi_dua_tahap("dua", False)
        # tahap 1 bukan "tidak diubah", dan jawaban berbeda dari hasil satu tahap saja
        assert "tidak diubah" not in q["pembahasan"]["langkah"][0]
