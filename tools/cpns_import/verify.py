"""Verifikasi kunci jawaban hasil parse terhadap pembahasan sumbernya.

Kunci di arsip sumber terbukti sering tidak cocok dengan pembahasannya
sendiri (mis. kunci A padahal pembahasan menjelaskan opsi E). Modul ini
memberi skor kecocokan tiap opsi dengan teks pembahasan, lalu menandai:
  - "ok"        : opsi kunci adalah yang paling cocok dengan pembahasan
  - "mismatch"  : ada opsi lain yang jauh lebih cocok -> buang
  - "unverified": tidak ada pembahasan / sinyal terlalu lemah
"""
import re

STOP = set("""
yang dan di ke dari untuk dengan dalam pada adalah sebagai atau oleh karena tidak
ini itu agar serta juga akan dapat bagi secara lebih para setiap tersebut harus
bukan hanya telah sudah demi tanpa melalui menjadi antara sesuai maupun yaitu
merupakan sehingga terhadap seluruh semua tetap atas guna namun jika hal
""".split())


LETTER_REF = re.compile(r"\b(?:[Oo]psi|[Pp]ilihan|[Jj]awaban|[Kk]alimat|[Hh]uruf)\s*\(?([A-E])\)?(?![a-z])")


def tokens(text):
    words = re.findall(r"[a-zA-Z0-9]+", (text or "").lower())
    return {w for w in words if len(w) >= 4 and w not in STOP}


def numbers(text):
    return set(re.findall(r"\d+(?:[.,]\d+)?", text or ""))


def score_options(options, explanation):
    et = tokens(explanation)
    en = numbers(explanation)
    scores = []
    for opt in options:
        ot = tokens(opt)
        on = numbers(opt)
        s = len(ot & et) / (len(ot) ** 0.5) if ot else 0.0
        if on and on <= en:
            s += 1.5  # semua angka di opsi muncul di pembahasan
        scores.append(round(s, 3))
    return scores


def _norm_num(s):
    s = (s or "").replace("⁄", "/").replace(" ", "")
    s = re.sub(r"(?i)^rp", "", s)
    return s.rstrip(".").lower()


def numeric_check(item, expl):
    """Soal hitungan: cocokkan nilai opsi kunci dengan angka hasil akhir di
    pembahasan. Return True/False, atau None kalau bukan soal numerik."""
    opts = [_norm_num(o) for o in item["options"]]
    if not all(re.fullmatch(r"[\d.,/%:]+(?:juta|ribu|cm|m|km|kg|jam|menit|hari|orang|tahun)?", o) for o in opts):
        return None
    full = _norm_num(expl).replace("=", " = ")
    tail = full[-90:]

    def has(text, o):
        return re.search(r"(?<![\d.,/])" + re.escape(o) + r"(?![\d/]|[.,]\d)", text) is not None

    k = "ABCDE".index(item["key"])
    if has(tail, opts[k]):
        return True
    # kunci tidak disebut sama sekali, tapi nilai opsi lain jadi hasil akhir
    if not has(full, opts[k]) and any(has(tail, o) for i, o in enumerate(opts) if i != k):
        return False
    return None


def verdict(item):
    key = item.get("key")
    if not key or len(item.get("options", [])) != 5:
        return "nokey", None
    expl = item.get("source_explanation") or ""
    if len(expl) >= 10:
        nc = numeric_check(item, expl)
        if nc is not None:
            return ("ok" if nc else "mismatch"), None
    if len(expl) < 25:
        return "unverified", None
    m = LETTER_REF.search(expl)
    if m:  # pembahasan menyebut huruf opsi secara eksplisit, mis. "Kalimat D ..."
        return ("ok" if m.group(1) == key else "mismatch"), None
    scores = score_options(item["options"], expl)
    k = "ABCDE".index(key)
    best = max(range(5), key=lambda i: scores[i])
    ks, bs = scores[k], scores[best]
    if best == k and ks > 0:
        second = sorted(scores, reverse=True)[1]
        return ("ok" if ks - second >= 0.25 or ks >= 2 * max(second, 0.01) else "weak"), scores
    if bs - ks >= 0.6:
        return "mismatch", scores
    return "weak", scores
