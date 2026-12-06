"""Generator soal Figural/Spasial: menghasilkan gambar (bukan hanya teks)
untuk soal rotasi bentuk, cari yang beda sendiri, dan pola jumlah bentuk.

Setiap fungsi generate_* mengembalikan dict berisi bytes PNG siap kirim
sebagai foto lewat Telegram, bukan path file, supaya bot tidak perlu
mengelola file sementara di disk.
"""
import io
import math
import random

from PIL import Image, ImageDraw, ImageFont


def _cos(deg):
    return math.cos(math.radians(deg))


def _sin(deg):
    return math.sin(math.radians(deg))


CANVAS = 120
MARGIN = 10
LABELS = ["A", "B", "C", "D"]

try:
    _FONT = ImageFont.truetype("arial.ttf", 22)
except OSError:
    _FONT = ImageFont.load_default()


# ---------------------------------------------------------------------------
# Primitif bentuk (digambar di kanvas transparan agar bisa dirotasi rapi)
# ---------------------------------------------------------------------------

def _draw_arrow(size=90):
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    w = h = size
    d.polygon(
        [
            (w * 0.10, h * 0.40), (w * 0.55, h * 0.40), (w * 0.55, h * 0.20),
            (w * 0.90, h * 0.50), (w * 0.55, h * 0.80), (w * 0.55, h * 0.60),
            (w * 0.10, h * 0.60),
        ],
        fill="black",
    )
    return img


def _draw_L(size=90):
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([size * 0.25, size * 0.15, size * 0.45, size * 0.80], fill="black")
    d.rectangle([size * 0.25, size * 0.60, size * 0.85, size * 0.80], fill="black")
    return img


def _draw_flag(size=90):
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([size * 0.45, size * 0.10, size * 0.55, size * 0.90], fill="black")
    d.polygon([(size * 0.55, size * 0.10), (size * 0.90, size * 0.25), (size * 0.55, size * 0.40)], fill="black")
    return img


def _draw_t(size=90):
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([size * 0.15, size * 0.15, size * 0.85, size * 0.35], fill="black")
    d.rectangle([size * 0.42, size * 0.35, size * 0.58, size * 0.85], fill="black")
    return img


_ROTATABLE_SHAPES = [_draw_arrow, _draw_L, _draw_flag, _draw_t]


def _shape_on_canvas(shape_img, canvas_size=CANVAS, bg="white"):
    canvas = Image.new("RGB", (canvas_size, canvas_size), bg)
    x = (canvas_size - shape_img.width) // 2
    y = (canvas_size - shape_img.height) // 2
    canvas.paste(shape_img, (x, y), shape_img)
    return canvas


def _rotated_shape(shape_fn, angle, canvas_size=CANVAS):
    base = shape_fn(size=int(canvas_size * 0.75))
    rotated = base.rotate(angle, expand=True, resample=Image.BICUBIC)
    return _shape_on_canvas(rotated, canvas_size)


def _draw_basic_shape(kind, size, filled=True, color="black"):
    img = Image.new("RGB", (size, size), "white")
    d = ImageDraw.Draw(img)
    pad = size * 0.15
    box = [pad, pad, size - pad, size - pad]
    kwargs = {"fill": color} if filled else {"outline": color, "width": 4}
    if kind == "circle":
        d.ellipse(box, **kwargs)
    elif kind == "square":
        d.rectangle(box, **kwargs)
    elif kind == "triangle":
        d.polygon([(size / 2, pad), (pad, size - pad), (size - pad, size - pad)], **kwargs)
    elif kind == "diamond":
        d.polygon([(size / 2, pad), (size - pad, size / 2), (size / 2, size - pad), (pad, size / 2)], **kwargs)
    elif kind == "pentagon":
        cx, cy, r = size / 2, size / 2, size / 2 - pad
        pts = [(cx + r * _cos(90 + i * 72), cy - r * _sin(90 + i * 72)) for i in range(5)]
        d.polygon(pts, **kwargs)
    return img


def _compose_row(images, labels=None):
    n = len(images)
    label_h = 26 if labels else 0
    total_w = n * CANVAS + (n - 1) * MARGIN
    total_h = CANVAS + label_h
    strip = Image.new("RGB", (total_w, total_h), "white")
    d = ImageDraw.Draw(strip)
    x = 0
    for i, img in enumerate(images):
        strip.paste(img, (x, 0))
        if labels:
            bbox = d.textbbox((0, 0), labels[i], font=_FONT)
            tw = bbox[2] - bbox[0]
            d.text((x + (CANVAS - tw) / 2, CANVAS + 2), labels[i], fill="black", font=_FONT)
        x += CANVAS + MARGIN
    return strip


def _to_png_bytes(img):
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf.read()


def _make_option_set(correct_img, distractor_imgs):
    images = [correct_img] + distractor_imgs
    order = list(range(len(images)))
    random.shuffle(order)
    shuffled = [images[i] for i in order]
    answer_index = order.index(0)
    return shuffled, answer_index


# ---------------------------------------------------------------------------
# 1. Soal rotasi bentuk
# ---------------------------------------------------------------------------

def generate_rotation(difficulty="sedang"):
    shape_fn = random.choice(_ROTATABLE_SHAPES)
    step = 90 if difficulty in ("mudah", "sedang") else random.choice([45, 60])
    start_angle = random.choice([0, 90, 180, 270])

    seq_angles = [(start_angle + step * i) % 360 for i in range(3)]
    answer_angle = (start_angle + step * 3) % 360

    seq_images = [_rotated_shape(shape_fn, a) for a in seq_angles]
    prompt_img = _compose_row(seq_images)

    wrong_angles = [a for a in range(0, 360, 15) if a != answer_angle and a not in seq_angles]
    distractor_angles = random.sample(wrong_angles, 3)
    correct_img = _rotated_shape(shape_fn, answer_angle)
    distractor_imgs = [_rotated_shape(shape_fn, a) for a in distractor_angles]

    options, answer_index = _make_option_set(correct_img, distractor_imgs)
    options_img = _compose_row(options, labels=LABELS)

    return {
        "subcategory": "rotasi",
        "difficulty": difficulty,
        "question": (
            "Perhatikan pola rotasi bentuk berikut (bergerak dari kiri ke kanan). "
            f"Bentuk berputar tetap {step} derajat setiap langkah. "
            "Manakah gambar yang tepat melanjutkan pola tersebut?"
        ),
        "prompt_image": _to_png_bytes(prompt_img),
        "options_image": _to_png_bytes(options_img),
        "answer_index": answer_index,
        "answer_label": LABELS[answer_index],
        "explanation": f"Pola berputar konsisten {step} derajat setiap langkah, sehingga jawaban benar adalah opsi {LABELS[answer_index]}.",
    }


# ---------------------------------------------------------------------------
# 2. Soal cari yang berbeda sendiri
# ---------------------------------------------------------------------------

def generate_odd_one_out(difficulty="sedang"):
    shapes = ["circle", "square", "triangle", "diamond", "pentagon"]
    size = 90

    if difficulty == "mudah":
        # beda jenis bentuk
        base_kind = random.choice(shapes)
        odd_kind = random.choice([s for s in shapes if s != base_kind])
        images = [_draw_basic_shape(base_kind, size, filled=True) for _ in range(4)]
        odd_pos = random.randint(0, 3)
        images[odd_pos] = _draw_basic_shape(odd_kind, size, filled=True)
        rule = "tiga bentuk memiliki jenis yang sama, satu bentuk jenisnya berbeda"
    elif difficulty == "sedang":
        # beda isi (solid vs outline)
        kind = random.choice(shapes)
        images = [_draw_basic_shape(kind, size, filled=True) for _ in range(4)]
        odd_pos = random.randint(0, 3)
        images[odd_pos] = _draw_basic_shape(kind, size, filled=False)
        rule = "tiga bentuk terisi penuh (solid), satu bentuk hanya berupa garis luar (outline)"
    else:
        # beda ukuran
        kind = random.choice(shapes)
        images = [_draw_basic_shape(kind, size, filled=True) for _ in range(4)]
        odd_pos = random.randint(0, 3)
        images[odd_pos] = _draw_basic_shape(kind, int(size * 0.6), filled=True)
        # tempel ke kanvas ukuran sama supaya sejajar
        canvas = Image.new("RGB", (size, size), "white")
        off = (size - int(size * 0.6)) // 2
        canvas.paste(images[odd_pos], (off, off))
        images[odd_pos] = canvas
        rule = "tiga bentuk berukuran sama, satu bentuk berukuran lebih kecil"

    options_img = _compose_row(images, labels=LABELS)

    return {
        "subcategory": "ganjil_beda",
        "difficulty": difficulty,
        "question": "Manakah bentuk yang berbeda sendiri dibandingkan tiga bentuk lainnya?",
        "prompt_image": None,
        "options_image": _to_png_bytes(options_img),
        "answer_index": odd_pos,
        "answer_label": LABELS[odd_pos],
        "explanation": f"Aturan polanya: {rule}, sehingga jawaban benar adalah opsi {LABELS[odd_pos]}.",
    }


# ---------------------------------------------------------------------------
# 3. Soal pola jumlah bentuk (deret gambar bertambah)
# ---------------------------------------------------------------------------

def _dots_image(count, size=CANVAS, dot_r=10):
    img = Image.new("RGB", (size, size), "white")
    d = ImageDraw.Draw(img)
    cols = min(count, 3)
    rows = (count + cols - 1) // cols
    spacing_x = size / (cols + 1)
    spacing_y = size / (rows + 1)
    n = 0
    for r in range(rows):
        for c in range(cols):
            if n >= count:
                break
            cx = spacing_x * (c + 1)
            cy = spacing_y * (r + 1)
            d.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill="black")
            n += 1
    return img


def generate_count_pattern(difficulty="sedang"):
    if difficulty == "mudah":
        start = random.randint(1, 3)
        step = 1
    elif difficulty == "sedang":
        start = random.randint(1, 4)
        step = random.choice([1, 2])
    else:
        start = random.randint(1, 3)
        step = random.choice([2, 3])

    seq_counts = [start + step * i for i in range(3)]
    answer_count = start + step * 3

    seq_images = [_dots_image(c) for c in seq_counts]
    prompt_img = _compose_row(seq_images)

    distractor_counts = set()
    while len(distractor_counts) < 3:
        d = answer_count + random.choice([-2, -1, 1, 2])
        if d > 0 and d != answer_count:
            distractor_counts.add(d)

    correct_img = _dots_image(answer_count)
    distractor_imgs = [_dots_image(c) for c in distractor_counts]
    options, answer_index = _make_option_set(correct_img, distractor_imgs)
    options_img = _compose_row(options, labels=LABELS)

    return {
        "subcategory": "pola_jumlah",
        "difficulty": difficulty,
        "question": (
            "Perhatikan pola jumlah titik berikut (dari kiri ke kanan). "
            "Manakah gambar yang tepat melanjutkan pola tersebut?"
        ),
        "prompt_image": _to_png_bytes(prompt_img),
        "options_image": _to_png_bytes(options_img),
        "answer_index": answer_index,
        "answer_label": LABELS[answer_index],
        "explanation": f"Jumlah titik bertambah {step} setiap langkah ({', '.join(map(str, seq_counts))}, ...), sehingga jawaban benar {answer_count} titik, yaitu opsi {LABELS[answer_index]}.",
    }


# ---------------------------------------------------------------------------
# Dispatcher utama
# ---------------------------------------------------------------------------

_SUBCATEGORY_GENERATORS = {
    "rotasi": generate_rotation,
    "ganjil_beda": generate_odd_one_out,
    "pola_jumlah": generate_count_pattern,
}


def generate_question(subcategory=None, difficulty="sedang"):
    if subcategory is None:
        subcategory = random.choice(list(_SUBCATEGORY_GENERATORS.keys()))
    fn = _SUBCATEGORY_GENERATORS[subcategory]
    return fn(difficulty)


if __name__ == "__main__":
    import os
    out_dir = os.path.join(os.path.dirname(__file__), "..", "_figural_preview")
    os.makedirs(out_dir, exist_ok=True)
    for sub in _SUBCATEGORY_GENERATORS:
        for diff in ["mudah", "sedang", "sulit"]:
            q = generate_question(sub, diff)
            if q["prompt_image"]:
                with open(os.path.join(out_dir, f"{sub}_{diff}_prompt.png"), "wb") as f:
                    f.write(q["prompt_image"])
            with open(os.path.join(out_dir, f"{sub}_{diff}_options.png"), "wb") as f:
                f.write(q["options_image"])
            print(f"[{sub}/{diff}] {q['question']} -> jawaban: {q['answer_label']}")
            print(f"   {q['explanation']}")
