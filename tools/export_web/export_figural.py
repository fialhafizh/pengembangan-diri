"""Ekspor soal figural: gambar dari generator lama disimpan sebagai WebP."""
import hashlib
import io
import os

from PIL import Image
from schema import DIFFICULTIES, make_question, seed_for, write_json

from generators import figural, figural_serial, figural_sulit

TARGET = 450
TARGET_SULIT = 360  # 90 per jenis figural sulit (5 opsi A–E)
TARGET_SERIAL = 150  # serial gambar gaya CAT, versi lebih sulit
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
    qs += _export_sulit(img_dir, out_dir, seen, gens={"serial_gambar": figural_serial.serial_gambar}, target=TARGET_SERIAL, prefix="figc")
    write_json(os.path.join(out_dir, "bank", "figural.json"), {"questions": qs})
    return {"bank/figural.json": len(qs)}


def _export_sulit(img_dir, out_dir, seen, gens=None, target=TARGET_SULIT, prefix="figs"):
    gens = gens or figural_sulit.GENERATORS
    subs = list(gens)
    out, attempts = [], 0
    while len(out) < target and attempts < target * 20:
        attempts += 1
        raw = gens[subs[len(out) % len(subs)]]()
        key = hashlib.sha1((raw.get("prompt_image") or b"") + raw["options_image"]).hexdigest()
        if key in seen:
            continue
        seen.add(key)
        qid = f"{prefix}-{len(out):04d}"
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
