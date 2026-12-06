"""Ekspor bank CPNS (TWK, TIU, kartu materi) memakai loader bot/cpns_bank,
ditambah soal hasil generator TIU (generators/tiu_cpns)."""
import os

from schema import fingerprint, make_question, seed_for, write_json

from bot import cpns_bank
from generators import tiu_cpns

TIU_GENERATED = 1200


def _convert(item, qid):
    """Item ternormalisasi cpns_bank._norm -> format web. None bila rusak."""
    options = list(item["options"])
    if item["answer"] not in options or len(set(options)) != len(options):
        return None
    expl = {"inti": item.get("inti", "")}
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
