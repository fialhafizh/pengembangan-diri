"""Ekspor data tes kepribadian (DISC & MBTI) apa adanya, plus fixture uji:
jawaban acak (seed tetap) beserta hasil skoring versi Python, supaya port
TypeScript bisa dicek setara (web/tests/fixtures/*_cases.json)."""
import glob
import json
import os
import random

from schema import ROOT, load_data, write_json

from generators import mbti, personality

FIXTURE_DIR = os.path.join(ROOT, "web", "tests", "fixtures")
CASES = 5


def _disc_cases():
    random.seed("disc-fixture")
    cases = []
    for n in range(CASES):
        items = personality.get_session_items()
        if n == CASES - 1:
            items = items[:8]  # subset: persentase dengan pembulatan .5
        chosen = [random.choice(it["options"])["trait"] for it in items]
        cases.append({"items": items, "chosen": chosen, "expected": personality.score_responses(items, chosen)})
    return cases


def _mbti_cases():
    random.seed("mbti-fixture")
    cases = []
    for n in range(CASES):
        items = mbti.get_session_items()
        if n == CASES - 1:
            items = items[:9]
        chosen = [random.randint(0, 4) for _ in items]
        if n == 0:
            chosen = [2] * len(items)  # semua netral: seri 50/50 di tiap dikotomi
        cases.append({"items": items, "chosen": chosen, "expected": mbti.score_responses(items, chosen)})
    return cases


GROUPS = {
    "analis": {"label": "Analis", "desc": "Rasional, strategis, haus pengetahuan."},
    "diplomat": {"label": "Diplomat", "desc": "Empatik, idealis, penggerak kebaikan."},
    "penjaga": {"label": "Penjaga", "desc": "Setia, teliti, pilar yang bisa diandalkan."},
    "penjelajah": {"label": "Penjelajah", "desc": "Spontan, praktis, hidup di saat ini."},
}


def _mbti_profiles(out_dir):
    """Profil lengkap per tipe (data/mbti_profiles/*.json) digabung judul &
    ringkasan dari mbti.json; satu berkas per tipe supaya halaman hasil ringan."""
    base = load_data("mbti.json")["types"]
    index = {}
    for path in sorted(glob.glob(os.path.join(ROOT, "data", "mbti_profiles", "*.json"))):
        with open(path, encoding="utf-8") as f:
            for code, prof in json.load(f).items():
                full = {"type": code, "title": base[code]["title"], "summary": base[code]["summary"], **prof}
                write_json(os.path.join(out_dir, "personality", "mbti", f"{code}.json"), full)
                index[code] = {k: prof[k] for k in ("nickname", "group", "icon", "accent", "tagline", "population")}
    write_json(os.path.join(out_dir, "personality", "mbti", "index.json"), {"groups": GROUPS, "types": index})


def export_personality(out_dir):
    write_json(os.path.join(out_dir, "personality", "disc.json"), load_data("personality.json"))
    write_json(os.path.join(out_dir, "personality", "mbti.json"), load_data("mbti.json"))
    write_json(os.path.join(out_dir, "personality", "disc2.json"), load_data("disc2.json"))  # DISC paling/kurang (web)
    write_json(os.path.join(out_dir, "personality", "rujukan.json"), load_data("rujukan.json"))
    _mbti_profiles(out_dir)
    with open(os.path.join(ROOT, "data", "disc_profiles.json"), encoding="utf-8") as f:
        write_json(os.path.join(out_dir, "personality", "disc_profiles.json"), json.load(f))
    write_json(os.path.join(FIXTURE_DIR, "disc_cases.json"), _disc_cases())
    write_json(os.path.join(FIXTURE_DIR, "mbti_cases.json"), _mbti_cases())
    return {}
