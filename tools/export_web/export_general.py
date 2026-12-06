"""Ekspor kuis umum: soal statis + hasil generator (geografi, matematika,
memori) ke bank/<kategori>.json. Soal bendera dibuat langsung dari daftar
negara supaya web bisa menampilkan gambar bendera sebagai opsi."""
import os
import random
import shutil

from schema import DIFFICULTIES, ROOT, fingerprint, from_text, load_data, make_question, seed_for, write_json

from generators import geography, math_logic, memory

STATIC_FILES = {
    "gk": "general_knowledge.json", "ipa": "ipa_dasar.json", "verbal": "verbal_reasoning.json",
    "math": "math_logic.json", "sejarah_pkn": "sejarah_pkn.json",
}
GK_TEXT_SUBS = ["ibu_kota_dunia", "provinsi_indonesia", "kota_terbesar", "plat_nomor"]
GENERATED_TARGET = {"gk": 600, "math": 900}
MEMORY_PER_TYPE = 75


def _static(category):
    out = []
    for raw in load_data(STATIC_FILES[category])["questions"]:
        q = from_text(raw, id=f"{category}-s-{raw['id']}", category=category, source="legacy")
        if q:
            out.append(q)
    return out


def _flag_questions(out_dir):
    """Dua arah per negara: bendera -> nama negara, dan nama negara -> 4 bendera."""
    countries = load_data("countries.json")["countries"]
    flag_src = os.path.join(ROOT, "data", "flags")
    os.makedirs(os.path.join(out_dir, "img", "flags"), exist_ok=True)
    qs = []
    for n, c in enumerate(countries):
        code = c["iso2"].lower()
        src = os.path.join(flag_src, f"{code}.png")
        if not os.path.exists(src):
            continue
        shutil.copyfile(src, os.path.join(out_dir, "img", "flags", f"{code}.png"))
        diff = DIFFICULTIES[n % 3]
        same = [x for x in countries if x["continent"] == c["continent"] and x is not c
                and os.path.exists(os.path.join(flag_src, f"{x['iso2'].lower()}.png"))]
        pool = same if diff == "sulit" and len(same) >= 3 else [x for x in countries if x is not c
                                                                and os.path.exists(os.path.join(flag_src, f"{x['iso2'].lower()}.png"))]
        others = random.sample(pool, 3)
        names = [c["name"]] + [o["name"] for o in others]
        random.shuffle(names)
        qs.append(make_question(
            id=f"gk-flag-{code}-a", kind="text", category="gk", subcategory="tebak_bendera", difficulty=diff,
            prompt="Bendera pada gambar di atas adalah bendera negara?", options=names,
            answer=names.index(c["name"]), source="generated", promptImage=f"img/flags/{code}.png",
            explanation={"inti": f"Bendera pada gambar tersebut adalah bendera {c['name']} ({c['continent']})."},
        ))
        group = [c] + random.sample(pool, 3)
        random.shuffle(group)
        qs.append(make_question(
            id=f"gk-flag-{code}-b", kind="text", category="gk", subcategory="tebak_bendera",
            difficulty=DIFFICULTIES[(n + 1) % 3], prompt=f"Manakah bendera negara {c['name']}?",
            options=["A", "B", "C", "D"], answer=group.index(c), source="generated",
            optionImages=[f"img/flags/{x['iso2'].lower()}.png" for x in group],
            explanation={"inti": f"Pilihan yang benar adalah bendera {c['name']} ({c['continent']})."},
        ))
    return qs


def _generate_unique(category, gen_fn, subs, target, seen, start=0):
    """Panggil generator sampai `target` soal unik terkumpul (dibagi rata per
    kesulitan & subkategori). Batas percobaan mencegah loop tanpa akhir."""
    out, attempts = [], 0
    per_diff = target // len(DIFFICULTIES)
    for diff in DIFFICULTIES:
        got = 0
        while got < per_diff and attempts < target * 60:
            attempts += 1
            sub = subs[(got + attempts) % len(subs)] if subs else None
            raw = gen_fn(sub, diff)
            if raw.get("type") in ("image", "image_text"):
                continue
            q = from_text(raw, id=f"{category}-g-{start + len(out):04d}", category=category, source="generated")
            if not q or fingerprint(q) in seen:
                continue
            seen.add(fingerprint(q))
            out.append(q)
            got += 1
    return out


def export_category(category, out_dir):
    seed_for(category)
    qs = _static(category) if category in STATIC_FILES else []
    seen = {fingerprint(q) for q in qs}
    if category == "gk":
        flags = _flag_questions(out_dir)
        qs += flags
        qs += _generate_unique("gk", lambda s, d: geography.generate_question(s, d), GK_TEXT_SUBS,
                               GENERATED_TARGET["gk"] - len(flags), seen)
    elif category == "math":
        qs += _generate_unique("math", lambda s, d: math_logic.generate_question(s, d),
                               list(math_logic._SUBCATEGORY_GENERATORS), GENERATED_TARGET["math"], seen)
    elif category == "memori":
        for t, sub in enumerate(memory._SUBCATEGORY_GENERATORS):
            qs += _generate_unique("memori", lambda s, d, sub=sub: memory.generate_question(sub, d), [],
                                   MEMORY_PER_TYPE, seen, start=t * 1000)
    write_json(os.path.join(out_dir, "bank", f"{category}.json"), {"questions": qs})
    return len(qs)


def export_all_general(out_dir, only=None):
    counts = {}
    for cat in ["gk", "ipa", "verbal", "math", "sejarah_pkn", "memori"]:
        if only and cat not in only:
            continue
        counts[f"bank/{cat}.json"] = export_category(cat, out_dir)
    return counts
