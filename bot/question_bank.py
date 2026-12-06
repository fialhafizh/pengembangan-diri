"""Menyatukan sumber soal statis (JSON terkurasi) dan generator algoritmik
(matematika/logika, figural) menjadi format soal seragam untuk dipakai bot.
"""
import hashlib
import json
import os
import random

from bot.config import CATEGORIES, DATA_DIR, DOMAIN_SUBCATEGORIES
from db import database as db
from generators import math_logic, figural, geography, memory

_GENERATOR_MODULES = {
    "math_logic": math_logic,
    "figural": figural,
    "geography": geography,
    "memory": memory,
}

_STATIC_CACHE = {}


def _load_static_file(filename):
    if filename not in _STATIC_CACHE:
        path = os.path.join(DATA_DIR, filename)
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        _STATIC_CACHE[filename] = data["questions"]
    return _STATIC_CACHE[filename]


def _normalize_static(raw_q):
    options = list(raw_q["options"])
    random.shuffle(options)
    return {
        "type": "text",
        "subcategory": raw_q["subcategory"],
        "difficulty": raw_q["difficulty"],
        "question": raw_q["question"],
        "options": options,
        "answer": raw_q["answer"],
        "explanation": raw_q["explanation"],
    }


def _normalize_generated_text(raw_q):
    return {
        "type": "text",
        "subcategory": raw_q["subcategory"],
        "difficulty": raw_q["difficulty"],
        "question": raw_q["question"],
        "options": raw_q["options"],
        "answer": raw_q["answer"],
        "explanation": raw_q["explanation"],
    }


def _normalize_generated_study_text(raw_q):
    return {
        "type": "study_text",
        "subcategory": raw_q["subcategory"],
        "difficulty": raw_q["difficulty"],
        "study_content": raw_q["study_content"],
        "study_seconds": raw_q["study_seconds"],
        "question": raw_q["question"],
        "options": raw_q["options"],
        "answer": raw_q["answer"],
        "explanation": raw_q["explanation"],
    }


def _normalize_generated_image_text(raw_q):
    options = list(raw_q["options"])
    random.shuffle(options)
    return {
        "type": "image_text",
        "subcategory": raw_q["subcategory"],
        "difficulty": raw_q["difficulty"],
        "question": raw_q["question"],
        "prompt_image": raw_q["prompt_image"],
        "options": options,
        "answer": raw_q["answer"],
        "explanation": raw_q["explanation"],
    }


def _normalize_generated_auto(raw_q):
    """Beberapa generator (mis. geography) bisa menghasilkan lebih dari satu
    tipe soal (teks biasa, gambar+pilihan teks, atau gambar+pilihan gambar)
    tergantung data yang tersedia saat itu -- pilih normalizer yang sesuai."""
    kind = raw_q.get("type")
    if kind == "image_text":
        return _normalize_generated_image_text(raw_q)
    if kind == "image":
        return _normalize_generated_image(raw_q)
    return _normalize_generated_text(raw_q)


def _normalize_generated_image(raw_q):
    return {
        "type": "image",
        "subcategory": raw_q["subcategory"],
        "difficulty": raw_q["difficulty"],
        "question": raw_q["question"],
        "prompt_image": raw_q.get("prompt_image"),
        "options_image": raw_q["options_image"],
        "answer_label": raw_q["answer_label"],
        "explanation": raw_q["explanation"],
    }


def _pick_difficulty(difficulty):
    if difficulty == "campuran":
        return random.choice(["mudah", "sedang", "sulit"])
    return difficulty


def _question_fingerprint(raw_q):
    """Soal bergambar (figural, bendera) sering memakai kalimat pembuka yang
    sama walau gambarnya beda-beda (mis. "Manakah bentuk yang berbeda
    sendiri..." selalu identik), jadi dedup berbasis teks saja salah untuk
    tipe ini -- pakai hash isi gambar supaya soal dianggap beda kalau
    gambarnya memang beda, walau kalimatnya sama."""
    if raw_q.get("options_image") is not None:
        h = hashlib.md5()
        if raw_q.get("prompt_image"):
            h.update(raw_q["prompt_image"])
        h.update(raw_q["options_image"])
        return h.hexdigest()
    if raw_q.get("prompt_image") is not None and "options" in raw_q:
        h = hashlib.md5()
        h.update(raw_q["prompt_image"])
        h.update(str(sorted(raw_q["options"])).encode("utf-8"))
        h.update(str(raw_q["answer"]).encode("utf-8"))
        return h.hexdigest()
    if raw_q.get("study_content") is not None:
        # soal memori (rentang angka/daftar kata/pasangan kata) sering pakai
        # kalimat soal yang sama persis walau isi hafalannya beda -- fingerprint
        # harus ikut isi study_content supaya dianggap beda soal.
        return raw_q["study_content"] + "|" + raw_q["question"] + "|" + str(raw_q["answer"])
    return raw_q["question"]


def _generate_unique_batch(generate_fn, difficulty, count, exclude_texts=None):
    """Panggil `generate_fn(difficulty=...)` berulang kali sampai terkumpul
    `count` soal yang unik satu sama lain di dalam batch ini (dan tidak
    bentrok dengan `exclude_texts`, mis. soal statis yang sudah dipilih di
    batch yang sama). Ini yang menjamin satu set kuis tidak berisi soal
    kembar walau soalnya digenerate acak setiap kali."""
    seen = set(exclude_texts) if exclude_texts else set()
    result = []
    max_attempts = count * 12 + 20
    attempts = 0
    while len(result) < count and attempts < max_attempts:
        attempts += 1
        raw = generate_fn(difficulty=_pick_difficulty(difficulty))
        fp = _question_fingerprint(raw)
        if fp in seen:
            continue
        seen.add(fp)
        result.append(raw)
    # kalau ruang soal generator terlalu sempit untuk sepenuhnya unik
    # (jarang terjadi), isi sisanya supaya jumlah soal tetap sesuai diminta
    while len(result) < count:
        result.append(generate_fn(difficulty=_pick_difficulty(difficulty)))
    return result


def _select_static_pool(pool, seen_texts, target_count):
    """Prioritaskan soal yang belum pernah dijawab user supaya sesi
    berikutnya tidak mengulang soal yang sama. Soal yang sudah pernah
    dijawab hanya dipakai sebagai cadangan kalau soal baru tidak cukup."""
    if not seen_texts:
        pool = pool.copy()
        random.shuffle(pool)
        return pool

    unseen = [q for q in pool if q["question"] not in seen_texts]
    seen = [q for q in pool if q["question"] in seen_texts]
    random.shuffle(unseen)
    random.shuffle(seen)
    return unseen + seen


def sample_questions(category_key, difficulty, count, db_user_id=None):
    """Hasilkan `count` soal untuk kategori & kesulitan yang diminta.
    Untuk kategori statis/hybrid, soal yang belum pernah dijawab user
    (kalau db_user_id diisi) diprioritaskan supaya tidak cepat berulang
    antar sesi. Untuk kategori generated, soal dibuat baru setiap kali.
    """
    meta = CATEGORIES[category_key]
    # kategori 'iq' juga diikutsertakan supaya soal yang sudah pernah muncul lewat
    # Tes IQ gabungan tidak terulang lagi saat main kategori tunggal, dan sebaliknya
    history_categories = [category_key] if category_key == "iq" else [category_key, "iq"]
    seen_texts = db.get_answered_question_texts(db_user_id, categories=history_categories) if db_user_id else set()

    if meta["type"] == "static":
        pool = _load_static_file(meta["file"])
        if difficulty != "campuran":
            pool = [q for q in pool if q["difficulty"] == difficulty]
        pool = _select_static_pool(pool, seen_texts, count)
        chosen = pool[:count]
        return [_normalize_static(q) for q in chosen]

    if meta["type"] == "hybrid":
        static_pool = _load_static_file(meta["file"])
        if difficulty != "campuran":
            static_pool = [q for q in static_pool if q["difficulty"] == difficulty]
        static_pool = _select_static_pool(static_pool, seen_texts, count)[:count]
        static_texts = {q["question"] for q in static_pool}

        generator_module = _GENERATOR_MODULES[meta["generator"]]
        raws = _generate_unique_batch(generator_module.generate_question, difficulty, count, exclude_texts=static_texts)
        generated = [_normalize_generated_auto(raw) for raw in raws]

        combined = [_normalize_static(q) for q in static_pool] + generated
        random.shuffle(combined)
        return combined[:count]

    if meta["type"] == "generated":
        raws = _generate_unique_batch(math_logic.generate_question, difficulty, count)
        return [_normalize_generated_text(raw) for raw in raws]

    if meta["type"] == "generated_image":
        raws = _generate_unique_batch(figural.generate_question, difficulty, count)
        return [_normalize_generated_image(raw) for raw in raws]

    if meta["type"] == "generated_study":
        generator_module = _GENERATOR_MODULES[meta["generator"]]
        raws = _generate_unique_batch(generator_module.generate_question, difficulty, count)
        return [_normalize_generated_study_text(raw) for raw in raws]

    if meta["type"] == "combined":
        sources = meta["sources"]
        n = len(sources)
        base, remainder = divmod(count, n)
        counts_per_source = {s: base for s in sources}
        for s in random.sample(sources, remainder):
            counts_per_source[s] += 1

        combined_questions = []
        for s in sources:
            n_for_source = counts_per_source[s]
            if n_for_source == 0:
                continue
            combined_questions.extend(sample_questions(s, difficulty, n_for_source, db_user_id=db_user_id))
        random.shuffle(combined_questions)
        return combined_questions

    raise ValueError(f"Kategori tidak dikenal: {category_key}")


_SUBCATEGORY_TO_DOMAIN = {
    sub: domain for domain, subs in DOMAIN_SUBCATEGORIES.items() for sub in subs
}


def compute_domain_matrix(session_id, domains=None, db_path=None):
    """Bangun matriks hasil per domain dari jawaban satu sesi Tes IQ gabungan
    (default: domain milik kategori 'iq', mengikuti struktur TIU -- Verbal,
    Numerik, Figural). Dipakai untuk menampilkan rincian kekuatan/kelemahan
    per domain, bukan cuma satu angka skor total."""
    domains = domains or CATEGORIES["iq"]["sources"]
    answers = db.get_session_answers(session_id, db_path=db_path or db.DB_PATH)
    tally = {domain: {"correct": 0, "total": 0} for domain in domains}
    for a in answers:
        domain = _SUBCATEGORY_TO_DOMAIN.get(a["subcategory"])
        if domain is None or domain not in tally:
            continue
        tally[domain]["total"] += 1
        if a["is_correct"]:
            tally[domain]["correct"] += 1

    matrix = []
    for domain in domains:
        t = tally[domain]
        accuracy = round(t["correct"] / t["total"] * 100, 1) if t["total"] else None
        matrix.append({
            "domain": domain,
            "label": CATEGORIES[domain]["label"],
            "correct": t["correct"],
            "total": t["total"],
            "accuracy": accuracy,
        })
    return matrix
