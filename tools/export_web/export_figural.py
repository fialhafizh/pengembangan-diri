"""Ekspor soal figural: gambar dari generator lama disimpan sebagai WebP."""
import hashlib
import io
import os

from PIL import Image
from schema import DIFFICULTIES, make_question, seed_for, write_json

from generators import figural, figural_sulit

TARGET = 450
TARGET_SULIT = 360  # 90 per jenis figural sulit (5 opsi A–E)
LABELS = ["A", "B", "C", "D"]


def _save_webp(png_bytes, path):
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    img.save(path, "WEBP", quality=80, method=6)


def export_figural(out_dir):
    seed_for("figural")
    img_dir = os.path.join(out_dir, "img", "figural")
    os.makedirs(img_dir, exist_ok=True)
    subs = list(figural._SUBCATEGORY_GENERATORS)
    qs, seen, attempts = [], set(), 0
    per_diff = TARGET // len(DIFFICULTIES)
    for diff in DIFFICULTIES:
        got = 0
        while got < per_diff and attempts < TARGET * 40:
            attempts += 1
            raw = figural.generate_question(subs[(got + attempts) % len(subs)], diff)
            key = hashlib.sha1((raw.get("prompt_image") or b"") + raw["options_image"]).hexdigest()
            if key in seen:
                continue
            seen.add(key)
            qid = f"fig-{len(qs):04d}"
            extra = {"optionsImage": f"img/figural/{qid}-o.webp"}
            _save_webp(raw["options_image"], os.path.join(out_dir, extra["optionsImage"]))
            if raw.get("prompt_image"):
                extra["promptImage"] = f"img/figural/{qid}-p.webp"
                _save_webp(raw["prompt_image"], os.path.join(out_dir, extra["promptImage"]))
            qs.append(make_question(
                id=qid, kind="image", category="figural", subcategory=raw["subcategory"], difficulty=diff,
                prompt=raw["question"], options=LABELS, answer=LABELS.index(raw["answer_label"]),
                explanation={"inti": raw["explanation"]}, source="generated", **extra,
            ))
            got += 1
    qs += _export_sulit(img_dir, out_dir, seen)
    write_json(os.path.join(out_dir, "bank", "figural.json"), {"questions": qs})
    return {"bank/figural.json": len(qs)}


def _export_sulit(img_dir, out_dir, seen):
    subs = list(figural_sulit.GENERATORS)
    out, attempts = [], 0
    while len(out) < TARGET_SULIT and attempts < TARGET_SULIT * 20:
        attempts += 1
        raw = figural_sulit.generate_question(subs[len(out) % len(subs)])
        key = hashlib.sha1((raw.get("prompt_image") or b"") + raw["options_image"]).hexdigest()
        if key in seen:
            continue
        seen.add(key)
        qid = f"figs-{len(out):04d}"
        extra = {"optionsImage": f"img/figural/{qid}-o.webp", "fixedOrder": True}
        _save_webp(raw["options_image"], os.path.join(out_dir, extra["optionsImage"]))
        if raw.get("prompt_image"):
            extra["promptImage"] = f"img/figural/{qid}-p.webp"
            _save_webp(raw["prompt_image"], os.path.join(out_dir, extra["promptImage"]))
        out.append(make_question(
            id=qid, kind="image", category="figural", subcategory=raw["subcategory"], difficulty="sulit",
            prompt=raw["question"], options=raw["labels"], answer=raw["answer_index"],
            explanation={"inti": raw["explanation"], "langkah": raw["langkah"], "materi": ["figural_sulit"]},
            source="generated", **extra,
        ))
    return out
