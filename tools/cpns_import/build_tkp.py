"""Bangun bank soal TKP impor (data/cpns/imported_tkp.json) dari arsip.

    python tools/cpns_import/build_tkp.py <parsed.json> <folder_txt> <folder_output>

<parsed.json> hasil parse_sources.py (teks soal + 5 opsi), <folder_txt> teks
arsip yang sama (untuk membaca bobot skor 1-5 per opsi, lihat tkp_scores.py).
Soal dibuang bila: opsi tidak lengkap/kembar, bobot tidak terbaca, bobot
tampak terbalik menurut kosakata sikap (tkp_verify.py), atau soal kembar
(nama tokoh diabaikan saat membandingkan).
"""
import collections
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from name_candidates import candidates  # noqa: E402
from names import build_blacklist, replace_names  # noqa: E402
from tkp_scores import extract  # noqa: E402
from tkp_verify import plausibility  # noqa: E402

PREFIX = re.compile(r"^\[[^\]]{3,120}\]\s*")
JUNK_TAIL = re.compile(r"\s*(XCOM/SEBELAHKAMPUS|\d{2}(?:_\d{2})*\s+Arsip Latihan Soal|Halaman \d+ dari|=== page|No\.?\s+Sub|BAGIAN [IVX]+|KUNCI JAWABAN).*$", re.S | re.I)
LETTER = re.compile(r"\b(?:Opsi|Pilihan|Jawaban)\s+([A-E])\b(\s*\(\s*\d\s*poin\s*\))?", re.I)
PLACEHOLDER = re.compile(r"\{[a-z0-9_]+\}|\[\[|\]\]")
MIN_RHO = -0.3

ASPECT_RULES = [
    ("anti_radikalisme", r"radikal|intoleran|ekstrem|ideologi|khilafah|teror|ujaran kebencian|provokasi|provokatif|kelompok (keyakinan|agama|aliran)|\bsara\b|anti-?pancasila|separatis|propaganda"),
    ("tik", r"aplikasi|digital|sistem informasi|teknologi|siber|email|e-mail|online|daring|website|situs|komputer|kata sandi|password|data pribadi|perangkat lunak|software|internet|media sosial kantor|dashboard|\be-[a-z]+"),
    ("sosial_budaya", r"budaya|adat|suku|tradisi|bahasa daerah|keberagaman|beragam|daerah terpencil|ditempatkan di|mutasi ke|lingkungan baru|kearifan lokal|perbedaan (agama|latar)"),
    ("pelayanan_publik", r"pemohon|masyarakat|warga|pelanggan|loket|layanan|melayani|keluhan|antre|antrian|pengunjung|pasien|penerima manfaat"),
    ("jejaring_kerja", r"rekan|tim\b|kerja sama|kerjasama|koordinasi|mitra|instansi lain|lintas (unit|bidang|instansi)|jejaring|relasi|kolaborasi"),
    ("profesionalisme", r"."),
]


def classify(text):
    t = text.lower()
    for name, pat in ASPECT_RULES:
        if re.search(pat, t):
            return name
    return "profesionalisme"


def tidy(text):
    text = PREFIX.sub("", text or "").strip()
    text = re.sub(r"\s+([,.;:?])", r"\1", text)
    return re.sub(r"\s{2,}", " ", text)


def signature(question, options, best):
    """Abaikan nama (kata berhuruf kapital) dan angka supaya varian templat sama."""
    stem = re.sub(r"\b[A-Z][a-z]+\b", "", PREFIX.sub("", question))
    stem = re.sub(r"\d+", "", stem).lower()
    words = [w for w in re.findall(r"[a-z]+", stem) if len(w) > 3][:22]
    ans = re.sub(r"[^a-z]", "", options[best].lower())[:60]
    return " ".join(words) + "|" + ans


def explain(expl, options):
    """Rapikan pembahasan sumber; rujukan huruf opsi diganti kutipan teksnya
    supaya tetap benar setelah opsi diacak di web."""
    expl = JUNK_TAIL.sub("", expl or "").strip()

    def quote(m):
        opt = options["ABCDE".index(m.group(1).upper())]
        short = opt if len(opt) <= 70 else opt[:67].rsplit(" ", 1)[0] + "…"
        return f"pilihan “{short}”"

    if len(re.findall(r"[a-z]{4,}", expl)) < 5:
        return ""  # sisa tabel kunci, bukan kalimat pembahasan
    expl = LETTER.sub(quote, expl)
    if expl:
        expl = expl[0].upper() + expl[1:]
    return expl


ASPECT_LABEL = {
    "pelayanan_publik": "pelayanan publik", "jejaring_kerja": "jejaring kerja", "sosial_budaya": "sosial budaya",
    "tik": "teknologi informasi dan komunikasi", "profesionalisme": "profesionalisme", "anti_radikalisme": "anti radikalisme",
}


def _short(text, n=90):
    return text if len(text) <= n else text[: n - 3].rsplit(" ", 1)[0] + "…"


def fallback_explanation(aspect, options, scores):
    """Pembahasan pengganti bila arsip tidak menuliskan alasan."""
    best, worst = options[scores.index(5)], options[scores.index(min(scores))]
    return (f"Pada aspek {ASPECT_LABEL[aspect]}, sikap terbaik (skor 5) adalah “{_short(best)}”: "
            f"menyelesaikan masalah secara langsung, sesuai aturan, dan tetap menjaga kepentingan bersama. "
            f"Sikap terendah (skor {min(scores)}) adalah “{_short(worst)}”, karena menghindari tanggung jawab "
            f"atau berpotensi merugikan pihak lain.")


def main():
    parsed_path, txt_dir, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    items = json.load(open(parsed_path, encoding="utf-8"))
    babs = {os.path.basename(f): extract(open(f, encoding="utf-8", errors="replace").read())
            for f in glob.glob(os.path.join(txt_dir, "*.txt"))}
    tkp = [it for it in items if it.get("section") == "TKP"]
    blacklist = build_blacklist(candidates([{**it, "section": "TWK"} for it in tkp]))
    stats = collections.Counter()
    seen, rows = set(), []
    for it in tkp:
        opts = it.get("options") or []
        if len(opts) != 5 or len({o.strip().lower() for o in opts}) < 5 or any(len(o.strip()) < 3 for o in opts):
            stats["opsi tidak lengkap"] += 1
            continue
        if PLACEHOLDER.search(" ".join([it["question"], *opts])):
            stats["sisa templat {..}"] += 1
            continue
        b = babs.get(it["source"], [])
        entry = b[it["bab_index"]].get(it["n"]) if it["bab_index"] < len(b) else None
        if not entry:
            stats["bobot tidak terbaca"] += 1
            continue
        scores = entry["scores"]
        rho, best_ok = plausibility(opts, scores)
        if rho < MIN_RHO or not best_ok:
            stats["bobot janggal"] += 1
            continue
        best = scores.index(5)
        sig = signature(it["question"], opts, best)
        if sig in seen:
            stats["kembar"] += 1
            continue
        seen.add(sig)
        texts = replace_names([it["question"]] + opts + [entry["expl"]], blacklist, "TKP")
        question, options = tidy(texts[0]), [tidy(o) for o in texts[1:6]]
        aspect = entry["aspect"] or classify(question + " " + " ".join(options))
        rows.append({
            "id": f"imp-tkp-{len(rows) + 1:04d}",
            "section": "TKP",
            "subcategory": aspect,
            "difficulty": "sulit" if len(question) > 260 else "sedang",
            "question": question,
            "options": options,
            "scores": scores,
            "pembahasan": {"inti": explain(tidy(texts[6]), options) or fallback_explanation(aspect, options, scores)},
            "source": "Arsip Latihan Soal CPNS 2026 (XCOM/Sebelahkampus), bobot skor dari kunci arsip",
        })
        stats[f"aspek:{aspect}"] += 1
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "imported_tkp.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"section": "TKP", "questions": rows}, f, ensure_ascii=False, indent=1)
    print("TKP", len(rows), "->", path)
    for k, v in sorted(stats.items()):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
