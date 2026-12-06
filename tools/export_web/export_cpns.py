"""Ekspor bank CPNS (TWK, TIU, kartu materi) memakai loader bot/cpns_bank,
ditambah soal hasil generator TIU (generators/tiu_cpns)."""
import os
import re

from schema import fingerprint, make_question, seed_for, write_json

from bot import cpns_bank
from generators import tiu_cpns

TIU_GENERATED = 1200

# Sisa judul bagian TKP yang ikut terbawa parser ke pembahasan soal terakhir TIU.
TKP_TAIL = re.compile(
    r"\s*(?:\d+\.\s*)?(?:[A-D]\.\s+)?(?:Pembobotan Skor|Kunci Jawaban\s*&\s*Pembahasan TKP|Jawaban\s*&\s*Pemetaan Skor"
    r"|Urutan Skor\s*\(5|Tes Karakteristik Pribadi|Rasionalisasi Indikator TKP).*$", re.S)
# Judul bagian kunci jawaban berikutnya ("B. Kunci Jawaban & Pembahasan TIU ...",
# "C. Kunci") yang terbawa ke ujung pembahasan. Wajib berawalan huruf bagian,
# supaya kata "kunci" biasa di tengah pembahasan tidak ikut terpotong.
KEY_TAIL = re.compile(
    r"\s*(?:[A-D]\.\s+Kunci(?:\s+Jawaban)?\b|Kunci Jawaban\s*(?:&\s*Pembahasan\s*)?(?:TWK|TIU|TKP)\b).*$", re.S)
FOOTER = re.compile(r"\s*\d*\s*Arsip Latihan Soal CPNS.*$", re.S)


def _clean(text):
    return FOOTER.sub("", KEY_TAIL.sub("", TKP_TAIL.sub("", text or ""))).strip()


def _convert(item, qid):
    """Item ternormalisasi cpns_bank._norm -> format web. None bila rusak."""
    options = list(item["options"])
    if "[TKP]" in (item.get("inti") or ""):
        return None  # soal TKP (skor 1-5 per opsi) bukan bagian TWK/TIU
    if item["answer"] not in options or len(set(options)) != len(options):
        return None
    expl = {"inti": _clean(item.get("inti", ""))}
    if item.get("langkah"):
        expl["langkah"] = list(item["langkah"])
    notes = item.get("notes") or []
    if len(notes) == len(options) and any(notes):
        expl["analisis"] = list(notes)
    if item.get("kunci_ingat"):
        expl["kunciIngat"] = item["kunci_ingat"]
    if item.get("materi"):
        expl["materi"] = list(item["materi"])
    return make_question(
        id=qid, kind="text", category=item["section"].lower(), subcategory=item["subcategory"],
        difficulty=item.get("difficulty", "sedang"), prompt=item["question"], options=options,
        answer=options.index(item["answer"]), explanation=expl, source=item["source"],
    )


def _section(items, prefix):
    out, seen, used_ids = [], set(), set()
    for n, item in enumerate(items):
        base = item.get("id") or f"{n:05d}"
        qid = f"{prefix}:{base}"
        if qid in used_ids:
            qid = f"{prefix}:{base}-{n}"
        q = _convert(item, qid)
        if not q or fingerprint(q) in seen:
            continue
        seen.add(fingerprint(q))
        used_ids.add(qid)
        out.append(q)
    return out, seen


def export_cpns(out_dir):
    seed_for("cpns")
    bank = cpns_bank._bank()
    twk, _ = _section(bank["TWK"], "twk")
    tiu, seen = _section(bank["TIU"], "tiu")
    gen, attempts = [], 0
    while len(gen) < TIU_GENERATED and attempts < TIU_GENERATED * 30:
        attempts += 1
        raw = cpns_bank._norm(tiu_cpns.generate_question(), "TIU", "generated")
        q = _convert(raw, f"tiu:gen-{len(gen):04d}")
        if q and fingerprint(q) not in seen:
            seen.add(fingerprint(q))
            gen.append(q)
    tiu += gen
    write_json(os.path.join(out_dir, "cpns", "twk.json"), {"questions": twk})
    write_json(os.path.join(out_dir, "cpns", "tiu.json"), {"questions": tiu})
    write_json(os.path.join(out_dir, "cpns", "materi.json"), {"cards": list(bank["cards"].values())})
    return {"cpns/twk.json": len(twk), "cpns/tiu.json": len(tiu)}
