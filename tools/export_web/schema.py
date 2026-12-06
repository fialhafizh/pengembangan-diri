"""Format soal untuk versi web + konversi dari format lama.

Format web (lihat web/src/types.ts): kunci jawaban berupa INDEKS opsi,
pembahasan berupa objek {inti, langkah?, analisis?, kunciIngat?, materi?}.
"""
import json
import os
import random
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EXPORT_SEED = 20261206
DIFFICULTIES = ("mudah", "sedang", "sulit")


def seed_for(name):
    """Seed tetap per eksportir, supaya hasil satu kategori tidak bergantung
    pada kategori lain yang ikut diekspor."""
    random.seed(f"{EXPORT_SEED}-{name}")


def explanation_of(raw):
    """Ambil pembahasan dari format lama (string `explanation` atau objek
    `pembahasan` milik bank CPNS)."""
    pemb = raw.get("pembahasan")
    if isinstance(pemb, dict):
        out = {"inti": pemb.get("inti", "")}
        if pemb.get("langkah"):
            out["langkah"] = list(pemb["langkah"])
        if pemb.get("analisis") and any(pemb["analisis"]):
            out["analisis"] = list(pemb["analisis"])
        if pemb.get("kunci_ingat"):
            out["kunciIngat"] = pemb["kunci_ingat"]
        return out
    return {"inti": raw.get("explanation", "") or ""}


LETTER_REF = re.compile(r"\b(opsi|pilihan)\s*\(?[A-E]\)?\b", re.I)


def make_question(*, id, kind, category, subcategory, difficulty, prompt, options, answer,
                  explanation, source, **extra):
    if difficulty not in DIFFICULTIES:
        difficulty = "sedang"
    q = {
        "id": id, "kind": kind, "category": category, "subcategory": subcategory,
        "difficulty": difficulty, "prompt": prompt, "options": list(options),
        "answer": answer, "explanation": explanation, "source": source,
    }
    q.update({k: v for k, v in extra.items() if v not in (None, [], {})})
    # Pembahasan yang menyebut huruf opsi ("Opsi C ...") hanya benar bila
    # urutan opsi tidak diacak di web.
    if not q.get("optionsImage") and LETTER_REF.search(json.dumps(explanation, ensure_ascii=False)):
        q["fixedOrder"] = True
    return q


def from_text(raw, *, id, category, source, subcategory=None):
    """Soal teks format lama (kunci berupa teks) -> format web.
    Return None bila kunci tidak ada di opsi atau opsi kembar."""
    options = list(raw["options"])
    if raw["answer"] not in options or len(set(options)) != len(options):
        return None
    extra = {}
    if raw.get("study_content"):
        extra["study"] = {"content": raw["study_content"], "seconds": int(raw.get("study_seconds") or 15)}
    return make_question(
        id=id, kind="study" if extra else "text", category=category,
        subcategory=subcategory or raw.get("subcategory") or "umum",
        difficulty=raw.get("difficulty", "sedang"), prompt=raw["question"], options=options,
        answer=options.index(raw["answer"]), explanation=explanation_of(raw), source=source, **extra,
    )


def fingerprint(q):
    return q["prompt"].strip().lower() + "||" + "|".join(sorted(o.strip().lower() for o in q["options"]))


def load_data(name):
    with open(os.path.join(ROOT, "data", name), encoding="utf-8") as f:
        return json.load(f)


def write_json(path, payload):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
