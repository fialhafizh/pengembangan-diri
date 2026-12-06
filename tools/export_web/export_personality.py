"""Ekspor data tes kepribadian (DISC & MBTI) apa adanya, plus fixture uji:
jawaban acak (seed tetap) beserta hasil skoring versi Python, supaya port
TypeScript bisa dicek setara (web/tests/fixtures/*_cases.json)."""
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


def export_personality(out_dir):
    write_json(os.path.join(out_dir, "personality", "disc.json"), load_data("personality.json"))
    write_json(os.path.join(out_dir, "personality", "mbti.json"), load_data("mbti.json"))
    write_json(os.path.join(FIXTURE_DIR, "disc_cases.json"), _disc_cases())
    write_json(os.path.join(FIXTURE_DIR, "mbti_cases.json"), _mbti_cases())
    return {}
