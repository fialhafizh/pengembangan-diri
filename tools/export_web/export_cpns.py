"""Ekspor bank CPNS (TWK, TIU, kartu materi) memakai loader bot/cpns_bank,
ditambah soal hasil generator TIU (generators/tiu_cpns)."""
import json
import os
import re

from schema import ROOT, fingerprint, make_question, seed_for, write_json

from bot import cpns_bank
from generators import tiu_cpns, tiu_kecukupan, tiu_logika, tiu_perkalian, tiu_sandi, tiu_sandi2

TIU_GENERATED = 1200
# Soal TIU tingkat sulit (standar di atas rata-rata): jumlah per generator.
TIU_SULIT = {"tiu:kd": (tiu_kecukupan, 240), "tiu:sd": (tiu_sandi, 300), "tiu:lg": (tiu_logika, 360), "tiu:pk": (tiu_perkalian, 240),
             "tiu:sdb": (tiu_sandi, 300), "tiu:s2": (tiu_sandi2, 400)}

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


def _load(name):
    with open(os.path.join(ROOT, "data", "cpns", name), encoding="utf-8") as f:
        return json.load(f)


def _tkp_question(qid, raw, explanation, source):
    scores = list(raw["scores"])
    return make_question(
        id=qid, kind="text", category="tkp", subcategory=raw["subcategory"],
        difficulty=raw.get("difficulty", "sedang"), prompt=raw["question"], options=list(raw["options"]),
        answer=scores.index(5), explanation=explanation, source=source, scores=scores,
    )


def export_tkp():
    """Soal TKP: susunan sendiri (dengan analisis per opsi) + arsip berbobot."""
    authored = _load("tkp_authored.json")
    out, seen = [], set()
    for raw in authored["questions"]:
        expl = {"inti": raw["inti"], "analisis": list(raw["analisis"])}
        if raw.get("kunci_ingat"):
            expl["kunciIngat"] = raw["kunci_ingat"]
        out.append(_tkp_question(f"tkp:au-{raw['id']}", raw, expl, "authored"))
    for raw in _load("imported_tkp.json")["questions"]:
        out.append(_tkp_question(f"tkp:{raw['id']}", raw, {"inti": raw["pembahasan"]["inti"]}, "imported"))
    uniq = []
    for q in out:
        if fingerprint(q) not in seen and q["scores"].count(5) == 1:
            seen.add(fingerprint(q))
            uniq.append(q)
    return uniq, authored["cards"]


def _generate_hard(mod, target, prefix, seen):
    """Soal sulit dari generator; pilihan berbentuk A–E tetap (kecukupan data) tidak diacak di web."""
    out, attempts = [], 0
    while len(out) < target and attempts < target * 30:
        attempts += 1
        raw = mod.generate_question()
        q = _convert(cpns_bank._norm(raw, "TIU", "generated"), f"{prefix}-{len(out):04d}")
        if not q or fingerprint(q) in seen:
            continue
        if raw.get("fixed_order"):
            q["fixedOrder"] = True
        seen.add(fingerprint(q))
        out.append(q)
    return out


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
    for prefix, (mod, target) in TIU_SULIT.items():
        tiu += _generate_hard(mod, target, prefix, seen)
    write_json(os.path.join(out_dir, "cpns", "twk.json"), {"questions": twk})
    write_json(os.path.join(out_dir, "cpns", "tiu.json"), {"questions": tiu})
    tkp, tkp_cards = export_tkp()
    write_json(os.path.join(out_dir, "cpns", "tkp.json"), {"questions": tkp})
    write_json(os.path.join(out_dir, "cpns", "materi.json"), {"cards": list(bank["cards"].values()) + tkp_cards})
    return {"cpns/twk.json": len(twk), "cpns/tiu.json": len(tiu), "cpns/tkp.json": len(tkp)}
