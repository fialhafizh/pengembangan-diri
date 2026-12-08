"""Validasi hasil ekspor data untuk versi web (GitHub Pages)."""
import filecmp
import json
import re
import os
import subprocess
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
EXPORT = os.path.join(HERE, "export_all.py")
VALID_KINDS = {"text", "image", "study"}


@pytest.fixture(scope="module")
def out(tmp_path_factory):
    d = tmp_path_factory.mktemp("data")
    subprocess.run([sys.executable, EXPORT, str(d)], check=True)
    return d


def _question_files(out):
    for sub in ("bank", "cpns"):
        for name in sorted(os.listdir(out / sub)):
            if name.endswith(".json") and name != "materi.json":
                yield sub + "/" + name, json.loads((out / sub / name).read_text(encoding="utf-8"))["questions"]


def test_every_question_valid(out):
    ids = set()
    for name, qs in _question_files(out):
        for q in qs:
            assert q["kind"] in VALID_KINDS, (name, q["id"])
            assert 0 <= q["answer"] < len(q["options"]), (name, q["id"])
            assert len(set(q["options"])) == len(q["options"]), (name, q["id"])
            assert q["id"] not in ids, (name, q["id"])
            ids.add(q["id"])
            an = q["explanation"].get("analisis")
            if an is not None:
                assert len(an) == len(q["options"]), (name, q["id"])
            if q["kind"] == "study":
                assert q["study"]["content"] and q["study"]["seconds"] > 0


def test_counts(out):
    n = {name: len(qs) for name, qs in _question_files(out)}
    assert n["bank/gk.json"] >= 600
    assert n["bank/math.json"] >= 900
    assert n["bank/memori.json"] == 600
    assert n["bank/figural.json"] == 450 + 360 + 150
    assert n["cpns/twk.json"] >= 1235  # 1245 dikurangi duplikat lintas sumber
    assert n["cpns/tiu.json"] >= 960 + 1200 + 900 + 240 + 700  # statis dikurangi duplikat + generator + soal sulit
    assert n["cpns/tkp.json"] >= 1100  # arsip berbobot + susunan sendiri
    manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["counts"]["bank/gk.json"] == n["bank/gk.json"]


def test_images_exist(out):
    for name, qs in _question_files(out):
        for q in qs:
            for p in [q.get("promptImage"), q.get("optionsImage"), *(q.get("optionImages") or [])]:
                if p:
                    assert (out / p).is_file(), (name, q["id"], p)


def test_materi_and_personality(out):
    cards = json.loads((out / "cpns/materi.json").read_text(encoding="utf-8"))["cards"]
    assert len(cards) >= 20 and all(c["section"] in ("TWK", "TIU", "TKP") for c in cards)
    assert (out / "personality/disc.json").is_file() and (out / "personality/mbti.json").is_file()


def test_deterministic(tmp_path):
    a, b = tmp_path / "a", tmp_path / "b"
    for d in (a, b):
        subprocess.run([sys.executable, EXPORT, str(d), "--only", "math"], check=True)
    assert filecmp.cmp(a / "bank/math.json", b / "bank/math.json", shallow=False)


LETTER_REF = r"\b(opsi|pilihan)\s*\(?[A-E]\)?\b"


def test_letter_references_keep_fixed_order(out):
    import re
    for name, qs in _question_files(out):
        for q in qs:
            if q.get("optionsImage"):
                continue
            if re.search(LETTER_REF, json.dumps(q["explanation"], ensure_ascii=False), re.I):
                assert q.get("fixedOrder") is True, (name, q["id"])


def test_no_tkp_leftovers(out):
    for name, qs in _question_files(out):
        if name == "cpns/tkp.json":
            continue
        for q in qs:
            s = json.dumps(q, ensure_ascii=False)
            assert "[TKP]" not in s and "Tes Karakteristik Pribadi" not in s and "Rasionalisasi Indikator TKP" not in s, (name, q["id"])


def test_flag_explanations_do_not_name_letters(out):
    qs = json.loads((out / "bank/gk.json").read_text(encoding="utf-8"))["questions"]
    flags = [q for q in qs if q["subcategory"] == "tebak_bendera"]
    assert flags and not any(q.get("fixedOrder") for q in flags)


def test_no_answer_key_headings_in_explanations(out):
    for name, qs in _question_files(out):
        for q in qs:
            inti = q["explanation"].get("inti", "")
            assert "Kunci Jawaban" not in inti and not inti.rstrip().endswith("Kunci"), (name, q["id"])


ASPECTS = {"pelayanan_publik", "jejaring_kerja", "sosial_budaya", "tik", "profesionalisme", "anti_radikalisme"}


def test_tkp_scores(out):
    qs = json.loads((out / "cpns/tkp.json").read_text(encoding="utf-8"))["questions"]
    seen_aspects = set()
    for q in qs:
        s = q["scores"]
        assert q["category"] == "tkp" and q["subcategory"] in ASPECTS, q["id"]
        assert len(s) == len(q["options"]) == 5 and all(1 <= x <= 5 for x in s), q["id"]
        assert s[q["answer"]] == 5 and s.count(5) == 1, q["id"]
        assert not q.get("fixedOrder"), q["id"]  # pembahasan tidak menyebut huruf opsi
        assert len(q["explanation"]["inti"]) >= 15, q["id"]
        seen_aspects.add(q["subcategory"])
    assert seen_aspects == ASPECTS
    authored = [q for q in qs if q["id"].startswith("tkp:au-")]
    assert len(authored) >= 36 and all(len(q["explanation"]["analisis"]) == 5 for q in authored)


def test_tkp_materi_cards(out):
    cards = json.loads((out / "cpns/materi.json").read_text(encoding="utf-8"))["cards"]
    tkp = [c for c in cards if c["section"] == "TKP"]
    assert len(tkp) == 6 and all(c["points"] and c["keywords"] for c in tkp)


MBTI_TYPES = [a + b + c + d for a in "IE" for b in "SN" for c in "TF" for d in "JP"]
TRAITS = {"visi", "empati", "logika", "ketelitian", "kepemimpinan", "kreativitas", "spontanitas", "sosial"}
HEX = re.compile(r"^#[0-9a-f]{6}$")


def _lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def _contrast(a, b):
    x, y = sorted((_lum(a), _lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def test_mbti_profiles(out):
    index = json.loads((out / "personality/mbti/index.json").read_text(encoding="utf-8"))
    assert sorted(index["types"]) == sorted(MBTI_TYPES)
    assert set(index["groups"]) == {"analis", "diplomat", "penjaga", "penjelajah"}
    for t in MBTI_TYPES:
        p = json.loads((out / f"personality/mbti/{t}.json").read_text(encoding="utf-8"))
        assert p["type"] == t and p["title"] and p["nickname"], t
        assert len(p["superpowers"]) == 5 and len(p["functions"]) == 4, t
        assert set(p["traits"]) == TRAITS and all(0 <= v <= 100 for v in p["traits"].values()), t
        assert len(p["careers"]) >= 8 and all(c["why"] for c in p["careers"]), t
        assert len(p["famous"]) >= 10 and {f["kind"] for f in p["famous"]} <= {"nyata", "fiksi", "anime"}, t
        assert all(c["type"] in MBTI_TYPES for c in p["compatible"]), t
        light, dark = p["accent"]
        assert HEX.match(light) and HEX.match(dark), t
        assert _contrast(light, "#ffffff") >= 4.5, (t, "aksen terang kurang kontras")
        assert _contrast(dark, "#172042") >= 4.5, (t, "aksen gelap kurang kontras")
        assert index["types"][t]["nickname"] == p["nickname"]


def test_disc_profiles(out):
    d = json.loads((out / "personality/disc_profiles.json").read_text(encoding="utf-8"))
    assert set(d["styles"]) == {"D", "I", "S", "C"}
    assert set(d["blends"]) == {"DI", "DS", "DC", "IS", "IC", "SC"}
    for k, p in d["styles"].items():
        assert len(p["superpowers"]) == 5 and len(p["careers"]) >= 8 and len(p["famous"]) >= 8, k
        assert all(c["why"] for c in p["careers"]) and {f["kind"] for f in p["famous"]} <= {"nyata", "fiksi", "anime"}, k
        assert len(p["communicate"]["do"]) >= 3 and len(p["blindspots"]) >= 3 and p["team"] and p["pressure"], k
        light, dark = p["accent"]
        assert _contrast(light, "#ffffff") >= 4.5 and _contrast(dark, "#172042") >= 4.5, k


def test_disc2_dan_rujukan(out):
    d = json.loads((out / "personality/disc2.json").read_text(encoding="utf-8"))
    items = d["items"]
    assert len(items) == 32
    jenis = {}
    for it in items:
        jenis[it["jenis"]] = jenis.get(it["jenis"], 0) + 1
        assert len(it["options"]) == 4
        if it["jenis"] == "prioritas":
            assert len({o["prioritas"] for o in it["options"]}) == 4
        else:
            assert sorted(o["trait"] for o in it["options"]) == ["C", "D", "I", "S"]
    assert jenis == {"kerja": 10, "sifat": 6, "tekanan": 8, "prioritas": 6, "ulangan": 2}
    hitung = {}
    for it in items:
        for o in it["options"]:
            if "prioritas" in o:
                hitung[o["prioritas"]] = hitung.get(o["prioritas"], 0) + 1
    assert hitung == {p: 3 for p in d["prioritas"]} and len(hitung) == 8
    ids = {it["id"] for it in items}
    assert all(it["ulangan_dari"] in ids for it in items if it["jenis"] == "ulangan")
    assert set(d["tekanan"]) == set("DISC") and len(d["gaya12"]) == 12
    r = json.loads((out / "personality/rujukan.json").read_text(encoding="utf-8"))
    for kunci in ("disc", "mbti"):
        assert r[kunci] and all(x["url"].startswith("https://") and x["jenis"] in r["jenis_urut"] for x in r[kunci])
