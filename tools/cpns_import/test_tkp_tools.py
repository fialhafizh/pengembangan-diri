"""Tes pembaca bobot TKP dan cek kewajaran (python -m pytest tools/cpns_import)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_tkp import explain  # noqa: E402
from tkp_scores import extract, parse_entry  # noqa: E402
from tkp_verify import plausibility  # noqa: E402


def test_formats():
    cases = [
        ("66. [TKP] Skor Tertinggi (5): B (A=1, B=5, C=3, D=2, E=4) — sikap proaktif", [1, 5, 3, 2, 4]),
        ("No. 66 (TKP - Pelayanan Publik) — Kunci: B [B=5, E=4, C=3, A=2, D=1] alasan", [2, 5, 3, 1, 4]),
        ("66 Pelayanan Publik A:3 | B:5 | C:2 | D:1 | E:4 Opsi B (5 poin) terbaik", [3, 5, 2, 1, 4]),
        ("66 TKP B (5) | C (4) | D (3) | A (2) | E (1) pelayanan inklusif", [2, 5, 4, 3, 1]),
        ("66 Pelayanan Publik C(5) • E(4) • A(3) • D(2) • B(1) kepuasan", [3, 1, 5, 2, 4]),
        ("66 TKP B (Skor 5) | E (Skor 4) | D (Skor 3) | A (Skor 2) | C (Skor 1) empati", [2, 5, 1, 3, 4]),
        ("67 B (A:2 C:3 D:1 E:4) opsi kunci tidak ditulis", [2, 5, 3, 1, 4]),
    ]
    for text, scores in cases:
        e = parse_entry(int(text.split()[1] if text.startswith("No") else text[:2]), text)
        assert e and e["scores"] == scores, text


def test_aspect_from_label_only():
    e = parse_entry(66, "66 Jejaring Kerja A:3 | B:5 | C:2 | D:1 | E:4 demi pelayanan publik")
    assert e["aspect"] == "jejaring_kerja"


def test_conflicting_key_rejected():
    assert parse_entry(66, "66. Kunci: A (A=1, B=5, C=3, D=2, E=4)") is None


def test_question_lines_are_not_entries():
    text = "66. Anda melihat rekan... A. Menolak B. Membantu C. Diam D. Lapor E. Pergi\n67. Soal lain"
    assert extract(text) == []


def test_new_bab_when_number_falls():
    text = " ".join(f"{n} A:1 | B:5 | C:2 | D:3 | E:4 ok" for n in (66, 67, 66, 67))
    assert [sorted(b) for b in extract(text)] == [[66, 67], [66, 67]]


def test_plausibility_detects_reversed_scores():
    opts = ["Membantu warga sesuai prosedur dan menjelaskan solusi", "Menolak dan menyuruh kembali besok",
            "Diam saja", "Berkoordinasi dengan rekan", "Memarahi warga"]
    good = plausibility(opts, [5, 2, 1, 4, 1])
    bad = plausibility(opts, [1, 5, 4, 2, 5])
    assert good[0] > 0.5 and good[1]
    assert bad[0] < 0


def test_explain_replaces_letters_and_drops_table_residue():
    opts = ["Menolak", "Membantu warga", "Diam", "Lapor", "Pergi"]
    out = explain("opsi B (5 poin) paling sesuai karena membantu warga secara langsung.", opts)
    assert "“Membantu warga”" in out and "opsi B" not in out.lower()
    assert explain("2 C 24 B 46 A", opts) == ""
