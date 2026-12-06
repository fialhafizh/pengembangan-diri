"""Bangun bank soal impor (data/cpns/imported_twk.json & imported_tiu.json)
dari hasil parse_sources.py.

    python tools/cpns_import/build_bank.py <parsed.json> <folder_output>

Hanya soal yang kuncinya lolos verifikasi (verify.verdict) yang dipakai.
Arsip Bab 39-48 dibuang total: isinya template berulang dengan kunci acak.
"""
import collections
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from name_candidates import candidates  # noqa: E402
from names import build_blacklist, replace_names  # noqa: E402
from verify import score_options, verdict  # noqa: E402

EXCLUDED_SOURCES = ("39_40_41",)
IMAGE_HINT = re.compile(
    r"(?i)\b(gambar|figur|kubus|jaring-jaring|bayangan cermin|cermin|diputar|rotasi|simbol berikut|"
    r"bentuk berikut|pola berikut ini|tabel berikut|grafik|diagram)\b|[■□▲△●○◆◇★☆▶◀▷◁⬛⬜]"
)
BROKEN_FRACTION = re.compile(r"=\s*\d+\s+\d+\s*[,.]")
JUNK_EXPL = re.compile(r"(?i)\btunggu\b|\bkoreksi\b|salah ketik|\?\s*tidak,|hmm|ralat|seharusnya opsi")
PREFIX = re.compile(r"^\[[^\]]{3,90}\]\s*")

TWK_RULES = [
    ("bahasa_negara", r"kalimat efektif|kata baku|ejaan|eyd|puebi|kbbi|penulisan kata|huruf kapital|pleonasme|imbuhan|tanda baca|paragraf"),
    ("sejarah", r"bpupki|ppki|piagam jakarta|renville|linggar|roem|meja bundar|\bkmb\b|budi utomo|boedi|sumpah pemuda|kongres pemuda|indische|sarekat|orde baru|orde lama|demokrasi terpimpin|demokrasi liberal|dekrit|g30s|supersemar|tritura|kolonial|voc|pendudukan jepang|proklamasi|reformasi 1998|pemilu 1955|agresi militer|konstituante|\bris\b|rengasdengklok|pergerakan nasional|tahun 19[0-6]\d"),
    ("integritas", r"gratifikasi|korupsi|integritas|suap|konflik kepentingan|benturan kepentingan|pungli|\bkpk\b|\bupg\b"),
    ("bela_negara", r"bela negara|ancaman|ketahanan nasional|sishankamrata|komponen cadangan|wawasan nusantara|pertahanan|hoaks"),
    ("pilar_negara", r"pancasila|uud|pasal|mahkamah|\bmpr\b|\bdpr\b|\bdpd\b|nkri|bhinneka|konstitusi|amandemen|lembaga negara|otonomi|undang-undang"),
    ("nasionalisme", r"."),
]
TIU_RULES = [
    ("perbandingan_kuantitatif", r"hubungan (antara )?[pxa] dan [qyb]|\bp\s*[<>=]\s*q\b"),
    ("deret", r"deret|barisan|pola bilangan|bilangan (yang tepat )?(untuk )?(melanjutkan|selanjutnya|berikutnya)|melengkapi pola|huruf berikutnya"),
    ("silogisme", r"\bsemua\b.*\b(adalah|tidak)|\bsebagian\b|\bjika\b.*\bmaka\b|simpulan|kesimpulan|premis"),
    ("analitis", r"duduk|urutan|posisi|jadwal|berdasarkan informasi|tingkat ke|lantai|antre"),
    ("analogi", r"analogi|sinonim|antonim|lawan kata|padanan|persamaan kata|\w+\s*:\s*\w+\s*=|berbanding"),
    ("numerik", r"."),
]


def classify(item):
    text = (item["question"] + " " + " ".join(item["options"])).lower()
    rules = TWK_RULES if item["section"] == "TWK" else TIU_RULES
    for name, pattern in rules:
        if re.search(pattern, text):
            return name
    return rules[-1][0]


def accept(item):
    if item["section"] not in ("TWK", "TIU") or item["source"].startswith(EXCLUDED_SOURCES):
        return False
    q = item["question"]
    if len(q) < 25 or any(len(o) == 0 for o in item["options"]):
        return False
    if item["section"] == "TIU" and (IMAGE_HINT.search(q) or BROKEN_FRACTION.search(q)):
        return False
    if len(set(o.lower() for o in item["options"])) < 5:
        return False
    if JUNK_EXPL.search(item.get("source_explanation") or ""):
        return False
    v, scores = verdict(item)
    if v == "ok":
        return True
    if v == "weak" and scores:
        k = "ABCDE".index(item["key"])
        return scores[k] == max(scores) and scores[k] > 0
    return False


def signature(item):
    stem = PREFIX.sub("", item["question"]).lower()
    stem = re.sub(r"\b[a-z]*\d+[a-z]*\b", "", stem)
    words = [w for w in re.findall(r"[a-z]+", stem) if len(w) > 3][:18]
    ans = re.sub(r"[^a-z0-9]", "", item["options"]["ABCDE".index(item["key"])].lower())[:60]
    return " ".join(words) + "|" + ans


def difficulty_of(item):
    d = (item.get("difficulty") or "").lower()
    if d in ("mudah", "sedang", "sulit"):
        return d
    return "sulit" if len(item["question"]) > 260 else "sedang"


def tidy(text):
    text = PREFIX.sub("", text or "").strip()
    text = re.sub(r"\s+([,.;:?])", r"\1", text)
    return re.sub(r"\s{2,}", " ", text)


def main():
    parsed_path, out_dir = sys.argv[1], sys.argv[2]
    items = json.load(open(parsed_path, encoding="utf-8"))
    blacklist = build_blacklist(candidates(items))
    seen, bank = set(), {"TWK": [], "TIU": []}
    stats = collections.Counter()
    for it in items:
        if not accept(it):
            stats["rejected"] += 1
            continue
        sig = signature(it)
        if sig in seen:
            stats["duplicate"] += 1
            continue
        seen.add(sig)
        texts = [it["question"]] + it["options"] + [it.get("source_explanation") or ""]
        texts = replace_names(texts, blacklist, it["section"])
        question, options, expl = tidy(texts[0]), [tidy(o) for o in texts[1:6]], tidy(texts[6])
        answer = options["ABCDE".index(it["key"])]
        # pembahasan sumber kadang diawali teks opsi kunci (format tabel) -> buang duplikasinya
        if expl.lower().startswith(answer.lower()[:40]) and len(expl) > len(answer) + 20:
            expl = expl[len(answer):].lstrip(" .:-—")
        section = it["section"]
        sub = classify({"question": question, "options": options, "section": section})
        idx = len(bank[section]) + 1
        bank[section].append({
            "id": f"imp-{section.lower()}-{idx:04d}",
            "section": section,
            "subcategory": sub,
            "difficulty": difficulty_of(it),
            "question": question,
            "options": options,
            "answer": answer,
            "pembahasan": {"inti": expl},
            "source": "Arsip Latihan Soal CPNS 2026 (XCOM/Sebelahkampus), kunci terverifikasi",
        })
        stats[f"{section}:{sub}"] += 1
    os.makedirs(out_dir, exist_ok=True)
    for section, rows in bank.items():
        path = os.path.join(out_dir, f"imported_{section.lower()}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"section": section, "questions": rows}, f, ensure_ascii=False, indent=1)
        print(section, len(rows), "->", path)
    for k, v in sorted(stats.items()):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
