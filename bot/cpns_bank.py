"""Bank soal CPNS (TWK & TIU): memuat semua sumber, menyeragamkan format,
memilih soal untuk satu sesi, dan menempelkan kartu materi ke pembahasan.

Sumber soal:
  TWK  - data/cpns/twk_*.json          (disusun sendiri, pembahasan per opsi)
       - data/cpns/imported_twk.json   (arsip latihan, kunci terverifikasi)
       - data/sejarah_pkn.json         (bank lama Sejarah & PKN)
  TIU  - data/cpns/imported_tiu.json   (arsip latihan, kunci terverifikasi)
       - generators/tiu_cpns.py        (generator numerik/deret/silogisme)
       - data/verbal_reasoning.json    (bank lama verbal)
       - generators/figural.py         (soal figural bergambar)
"""
import glob
import json
import os
import random
import re

from bot.config import DATA_DIR
from generators import figural, tiu_cpns

CPNS_DIR = os.path.join(DATA_DIR, "cpns")

CPNS_CATEGORIES = {
    "cpns_skd": {"label": "Simulasi SKD CPNS (TWK + TIU)", "icon": "🏛️"},
    "cpns_twk": {"label": "Latihan TWK CPNS", "icon": "🇮🇩"},
    "cpns_tiu": {"label": "Latihan TIU CPNS", "icon": "🧠"},
    "cpns_topik": {"label": "Belajar CPNS per Topik", "icon": "📚"},
}

SUBCATEGORY_LABELS = {
    "sejarah": "Sejarah Indonesia", "pilar_negara": "Pilar Negara (Pancasila, UUD, NKRI)",
    "integritas": "Integritas & Antikorupsi", "nasionalisme": "Nasionalisme",
    "bela_negara": "Bela Negara", "bahasa_negara": "Bahasa Negara",
    "analogi": "Analogi & Verbal", "silogisme": "Silogisme", "analitis": "Penalaran Analitis",
    "deret": "Deret Angka/Huruf", "numerik": "Berhitung & Soal Cerita",
    "perbandingan_kuantitatif": "Perbandingan Kuantitatif", "figural": "Figural",
}

# Komposisi satu paket (mengikuti jumlah SKD: TWK 30, TIU 35). Porsi sejarah
# & pilar negara dibuat lebih besar sesuai fokus belajar pengguna.
TWK_BLUEPRINT = {"sejarah": 9, "pilar_negara": 7, "integritas": 4, "nasionalisme": 4, "bela_negara": 3, "bahasa_negara": 3}
TIU_BLUEPRINT = {"analogi": 5, "silogisme": 5, "analitis": 5, "deret": 6, "numerik": 7, "perbandingan_kuantitatif": 2, "figural": 5}

PASSING = {"TWK": 65, "TIU": 80}
POINT_PER_CORRECT = 5

_LEGACY_TWK_SUB = {"pkn": "pilar_negara"}
_LEGACY_VERBAL_SUB = {"sinonim": "analogi", "antonim": "analogi", "analogi": "analogi", "pengelompokan_kata": "analogi",
                      "silogisme": "silogisme", "analitika": "analitis"}
_GENERATED_SUBS = {"deret", "numerik", "perbandingan_kuantitatif", "silogisme"}

_CACHE = {}


def _load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _norm(raw, section, source, subcategory=None):
    pemb = raw.get("pembahasan") or {"inti": raw.get("explanation", "")}
    analisis = pemb.get("analisis")
    options = list(raw["options"])
    notes = analisis if analisis and len(analisis) == len(options) else [""] * len(options)
    return {
        "id": raw.get("id") or raw["question"][:40],
        "type": "text",
        "section": section,
        "subcategory": subcategory or raw.get("subcategory"),
        "difficulty": raw.get("difficulty", "sedang"),
        "question": raw["question"],
        "options": options,
        "notes": notes,
        "answer": raw["answer"],
        "inti": pemb.get("inti", ""),
        "langkah": pemb.get("langkah") or [],
        "kunci_ingat": pemb.get("kunci_ingat", ""),
        "materi": raw.get("materi") or [],
        "source": source,
    }


def _bank():
    if _CACHE:
        return _CACHE
    twk, tiu = [], []
    for path in sorted(glob.glob(os.path.join(CPNS_DIR, "twk_*.json"))):
        twk.extend(_norm(q, "TWK", "authored") for q in _load_json(path)["questions"])
    imp_twk = os.path.join(CPNS_DIR, "imported_twk.json")
    if os.path.exists(imp_twk):
        twk.extend(_norm(q, "TWK", "imported") for q in _load_json(imp_twk)["questions"])
    for q in _load_json(os.path.join(DATA_DIR, "sejarah_pkn.json"))["questions"]:
        twk.append(_norm(q, "TWK", "legacy", _LEGACY_TWK_SUB.get(q["subcategory"], "sejarah")))
    imp_tiu = os.path.join(CPNS_DIR, "imported_tiu.json")
    if os.path.exists(imp_tiu):
        tiu.extend(_norm(q, "TIU", "imported") for q in _load_json(imp_tiu)["questions"])
    for q in _load_json(os.path.join(DATA_DIR, "verbal_reasoning.json"))["questions"]:
        sub = _LEGACY_VERBAL_SUB.get(q["subcategory"])
        if sub:
            tiu.append(_norm(q, "TIU", "legacy", sub))
    cards = {}
    for path in sorted(glob.glob(os.path.join(CPNS_DIR, "materi_*.json"))):
        for c in _load_json(path)["cards"]:
            cards[c["id"]] = c
    _CACHE.update({"TWK": twk, "TIU": tiu, "cards": cards})
    return _CACHE


def bank_stats():
    b = _bank()
    out = {}
    for section in ("TWK", "TIU"):
        per = {}
        for q in b[section]:
            per[q["subcategory"]] = per.get(q["subcategory"], 0) + 1
        out[section] = {"total": len(b[section]), "per_sub": per,
                        "authored": sum(1 for q in b[section] if q["source"] == "authored")}
    return out


def materi_cards(section=None):
    cards = list(_bank()["cards"].values())
    return [c for c in cards if section is None or c["section"] == section]


def _attach_materi(q):
    cards = _bank()["cards"]
    chosen = [cards[m] for m in q["materi"] if m in cards]
    if len(chosen) < 2:
        text = (q["question"] + " " + q["answer"]).lower()
        scored = []
        for c in cards.values():
            if c["section"] != q["section"] or c in chosen:
                continue
            hits = sum(1 for k in c["keywords"] if k in text)
            if hits:
                scored.append((hits, c))
        scored.sort(key=lambda x: -x[0])
        chosen += [c for _, c in scored[: 2 - len(chosen)]]
    return [{"title": c["title"], "points": c["points"], "jebakan": c.get("jebakan", [])} for c in chosen[:2]]


def _finalize(q):
    """Acak urutan opsi (catatan per opsi ikut terbawa) dan tempel materi."""
    q = dict(q)
    if q["type"] == "text":
        pairs = list(zip(q["options"], q["notes"]))
        random.shuffle(pairs)
        q["options"] = [p[0] for p in pairs]
        q["notes"] = [p[1] for p in pairs]
    q["cards"] = _attach_materi(q) if q["type"] == "text" else []
    return q


def _from_generator(sub):
    for _ in range(40):
        raw = tiu_cpns.generate_question()
        if raw["subcategory"] == sub:
            return _norm(raw, "TIU", "generated")
    return _norm(tiu_cpns.generate_question(), "TIU", "generated")


def _figural_question():
    raw = figural.generate_question(difficulty=random.choice(["sedang", "sulit"]))
    return {
        "id": "fig", "type": "image", "section": "TIU", "subcategory": "figural",
        "difficulty": raw["difficulty"], "question": raw["question"],
        "prompt_image": raw.get("prompt_image"), "options_image": raw["options_image"],
        "options": ["A", "B", "C", "D"], "notes": ["", "", "", ""], "answer": raw["answer_label"],
        "inti": raw["explanation"], "langkah": [], "kunci_ingat": "", "materi": [], "source": "generated",
    }


def _pick(pool, n, seen, prefer_authored=True):
    unseen = [q for q in pool if q["question"] not in seen]
    rest = [q for q in pool if q["question"] in seen]
    random.shuffle(unseen)
    random.shuffle(rest)
    if prefer_authored:  # soal susunan sendiri (pembahasan per opsi) didahulukan ±40%
        authored = [q for q in unseen if q["source"] == "authored"]
        others = [q for q in unseen if q["source"] != "authored"]
        k = min(len(authored), max(1, round(n * 0.4)))
        unseen = authored[:k] + others + authored[k:]
    return (unseen + rest)[:n]


def build_section(section, seen=frozenset(), count=None):
    """Satu paket TWK (30) atau TIU (35) sesuai blueprint."""
    b = _bank()
    blueprint = TWK_BLUEPRINT if section == "TWK" else TIU_BLUEPRINT
    chosen, used = [], set()
    for sub, n in blueprint.items():
        if sub == "figural":
            chosen.extend(_figural_question() for _ in range(n))
            continue
        pool = [q for q in b[section] if q["subcategory"] == sub]
        n_static = n
        n_gen = 0
        if section == "TIU" and sub in _GENERATED_SUBS:
            n_gen = n // 2 if pool else n
            n_static = n - n_gen
        picks = []
        for q in _pick(pool, len(pool), seen):
            if len(picks) == n_static:
                break
            if q["question"] not in used:
                picks.append(q)
                used.add(q["question"])
        for _ in range(n_gen * 10):
            if len(picks) == n:
                break
            g = _from_generator(sub)
            if g["question"] not in used:
                picks.append(g)
                used.add(g["question"])
        chosen.extend(picks)
    random.shuffle(chosen)
    if count:
        chosen = chosen[:count]
    return [_finalize(q) for q in chosen]


def build_topic(section, subcategory, count, seen=frozenset()):
    """Paket belajar satu subtopik (mode belajar)."""
    if subcategory == "figural":
        return [_finalize(_figural_question()) for _ in range(count)]
    pool = [q for q in _bank()[section] if q["subcategory"] == subcategory]
    gen_ok = section == "TIU" and subcategory in _GENERATED_SUBS
    # soal generator mengisi sepertiga paket supaya selalu ada soal baru
    n_static = count - max(1, count // 3) if gen_ok else count
    picks, used = [], set()
    for q in _pick(pool, len(pool), seen):
        if len(picks) == n_static:
            break
        if q["question"] not in used:
            picks.append(q)
            used.add(q["question"])
    for _ in range(count * 10 if gen_ok else 0):
        if len(picks) == count:
            break
        g = _from_generator(subcategory)
        if g["question"] not in used:
            picks.append(g)
            used.add(g["question"])
    random.shuffle(picks)
    return [_finalize(q) for q in picks[:count]]


def is_correct(q, choice):
    if choice is None:
        return False
    if q["type"] == "image":
        return q["options"][choice] == q["answer"]
    return q["options"][choice] == q["answer"]


def grade(questions, answers):
    """answers: list index opsi (atau None). Return ringkasan per subtes & subtopik."""
    res = {"TWK": {"benar": 0, "total": 0}, "TIU": {"benar": 0, "total": 0}, "per_sub": {}}
    for q, a in zip(questions, answers):
        ok = is_correct(q, a)
        sec = res[q["section"]]
        sec["total"] += 1
        sec["benar"] += int(ok)
        key = (q["section"], q["subcategory"])
        ps = res["per_sub"].setdefault(key, {"benar": 0, "total": 0})
        ps["total"] += 1
        ps["benar"] += int(ok)
    for s in ("TWK", "TIU"):
        r = res[s]
        r["skor"] = r["benar"] * POINT_PER_CORRECT
        r["maks"] = r["total"] * POINT_PER_CORRECT
        # ambang batas diskalakan bila jumlah soal berbeda dari paket resmi
        full = 30 if s == "TWK" else 35
        r["ambang"] = round(PASSING[s] * r["total"] / full) if r["total"] else 0
        r["lulus"] = r["total"] > 0 and r["skor"] >= r["ambang"]
    return res


def sub_label(sub):
    return SUBCATEGORY_LABELS.get(sub, re.sub("_", " ", sub or "").title())
