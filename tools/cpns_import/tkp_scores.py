"""Baca bobot skor TKP (1-5 per opsi) dari wilayah kunci jawaban arsip.

Format yang dikenali (contoh nyata dari arsip):
    66. [TKP] Skor Tertinggi (5): B (A=1, B=5, C=3, D=2, E=4) — penjelasan
    No. 66 (TKP - Pelayanan Publik) — Kunci: B [B=5, E=4, C=3, A=2, D=1] penjelasan
    66 Pelayanan Publik A:3 | B:5 | C:2 | D:1 | E:4
    66 TKP B (5) | C (4) | D (3) | A (2) | E (1)     / C(5) • E(4) / B (Skor 5)
    67 B (A:2 C:2 D:1 E:1)          <- opsi kunci tidak ditulis: bernilai 5
Teks dipotong per nomor soal 66-110; satu potongan harus memuat >= 4 pasangan
"huruf=angka" supaya dianggap entri kunci (baris soal tidak memuatnya).
Nomor yang turun (110 -> 66) menandai bab berikutnya.
"""
import re

ENTRY = re.compile(r"(?:(?<=\s)|^)(?:No\.?\s*)?(6[6-9]|[7-9]\d|10\d|110)(?=[\s.)])")
PAIR = re.compile(r"\b([A-E])\s*(?:[=:]\s*([1-5])\b|\(\s*(?:Skor\s*)?([1-5])\s*(?:poin)?\s*\))")
KEYLET = re.compile(r"(?:Kunci|Terbaik|Tertinggi[^:]*|Opsi Terbaik)\s*:?\s*([A-E])\b|^\s*\.?\s*(?:TKP\s*)?(?:\([^)]*\)\s*)?([A-E])\b(?!\s*[=:(])")
ASPECTS = [
    ("pelayanan_publik", r"pelayanan publik|pelayanan"),
    ("jejaring_kerja", r"jejaring kerja|jejaring|kerja sama|kerjasama"),
    ("sosial_budaya", r"sosial budaya|sosial-budaya|sosbud"),
    ("tik", r"\btik\b|teknologi informasi"),
    ("profesionalisme", r"profesionalisme|profesional"),
    ("anti_radikalisme", r"anti[- ]?radikalisme|radikalisme"),
]


def aspect_of_label(text):
    head = text[:90].lower()
    for key, pat in ASPECTS:
        if re.search(pat, head):
            return key
    return None


def _segments(text):
    """(nomor, potongan teks) berurutan untuk seluruh berkas."""
    flat = re.sub(r"\s+", " ", text)
    marks = [(m.start(), int(m.group(1))) for m in ENTRY.finditer(flat)]
    for i, (pos, n) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else min(len(flat), pos + 700)
        yield n, flat[pos:end]


def parse_entry(n, seg):
    body = re.sub(r"^(?:No\.?\s*)?\d{2,3}[.)]?\s*", "", seg)
    pairs = PAIR.findall(body[:260])
    letters = {}
    for a, v1, v2 in pairs:
        letters.setdefault(a, int(v1 or v2))
    if len(letters) < 4:
        return None
    m = KEYLET.search(body[:120])
    key = (m.group(1) or m.group(2)) if m else None
    if len(letters) == 4:
        missing = next(x for x in "ABCDE" if x not in letters)
        letters[missing] = 5 if 5 not in letters.values() else 1
    scores = [letters[x] for x in "ABCDE"]
    if max(scores) != 5:
        return None
    best = "ABCDE"[scores.index(5)]
    if key and key != best and scores.count(5) == 1:
        return None  # kunci tertulis tidak sama dengan skor 5: entri rusak
    last_pair = list(PAIR.finditer(body))
    expl = body[last_pair[-1].end():] if last_pair else ""
    expl = re.sub(r"^[\s\]\)\.|•,;:—–-]+", "", expl).strip()
    first = PAIR.search(body)
    label = body[: first.start()] if first else body[:60]
    return {"n": n, "scores": scores, "best": best, "aspect": aspect_of_label(label), "expl": expl[:600]}


def extract(text):
    """Daftar bab; tiap bab = {nomor: entri}."""
    babs, cur, last = [], {}, 0
    for n, seg in _segments(text):
        e = parse_entry(n, seg)
        if not e:
            continue
        if n <= last and cur:
            babs.append(cur)
            cur = {}
        cur[n] = e
        last = n
    if cur:
        babs.append(cur)
    return babs
