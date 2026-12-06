"""Generator algoritmik untuk soal geografi: ibu kota negara, tebak bendera,
serta pengetahuan Indonesia (provinsi, kota terbesar, plat nomor).

Data mentah (negara, provinsi, kota, plat) disimpan di data/countries.json
dan data/indonesia.json sebagai satu sumber kebenaran, lalu di sini
dirangkai jadi soal pilihan ganda dengan distractor acak -- soal & opsi
berbeda setiap kali dipanggil, tapi jawabannya selalu bisa diverifikasi
langsung dari data sumbernya.
"""
import io
import json
import os
import random
import urllib.request

from PIL import Image, ImageDraw, ImageFont

_DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
_FLAG_DIR = os.path.join(_DATA_DIR, "flags")

_FLAG_W, _FLAG_H = 160, 110
_FLAG_MARGIN = 10
_FLAG_LABELS = ["A", "B", "C", "D"]

try:
    _FLAG_FONT = ImageFont.truetype("arial.ttf", 22)
except OSError:
    _FLAG_FONT = ImageFont.load_default()

_CACHE = {}


def _load(filename):
    if filename not in _CACHE:
        with open(os.path.join(_DATA_DIR, filename), encoding="utf-8") as f:
            _CACHE[filename] = json.load(f)
    return _CACHE[filename]


def _countries():
    return _load("countries.json")["countries"]


def _indonesia():
    return _load("indonesia.json")


def _make_options(answer, pool, count=4):
    """Pilih `count`-1 distractor unik dari pool (tanpa duplikat dgn answer), gabung + acak."""
    candidates = [p for p in pool if p != answer]
    random.shuffle(candidates)
    options = [answer] + candidates[: count - 1]
    random.shuffle(options)
    return options


def _iso2_to_flag_emoji(iso2):
    return "".join(chr(0x1F1E6 + ord(ch) - ord("A")) for ch in iso2.upper())


# ---------------------------------------------------------------------------
# Gambar bendera asli (bukan emoji -- emoji bendera tidak tampil sebagai
# gambar di banyak client Windows/desktop, hanya muncul sebagai kode teks).
# Bendera diunduh sekali dari flagcdn.com lalu di-cache lokal di data/flags/,
# jadi setelah cache terisi tidak perlu koneksi internet lagi saat main.
# ---------------------------------------------------------------------------

def _flag_bytes(iso2):
    code = iso2.lower()
    path = os.path.join(_FLAG_DIR, f"{code}.png")
    if os.path.exists(path):
        with open(path, "rb") as f:
            return f.read()
    try:
        os.makedirs(_FLAG_DIR, exist_ok=True)
        url = f"https://flagcdn.com/w320/{code}.png"
        data = urllib.request.urlopen(url, timeout=6).read()
        with open(path, "wb") as f:
            f.write(data)
        return data
    except Exception:
        return None


def _flag_image_fit(data):
    img = Image.open(io.BytesIO(data)).convert("RGB")
    img.thumbnail((_FLAG_W - 8, _FLAG_H - 8), Image.LANCZOS)
    canvas = Image.new("RGB", (_FLAG_W, _FLAG_H), "white")
    x = (_FLAG_W - img.width) // 2
    y = (_FLAG_H - img.height) // 2
    canvas.paste(img, (x, y))
    ImageDraw.Draw(canvas).rectangle([0, 0, _FLAG_W - 1, _FLAG_H - 1], outline="black", width=1)
    return canvas


def _compose_flag_row(images, labels=None):
    n = len(images)
    label_h = 26 if labels else 0
    total_w = n * _FLAG_W + (n - 1) * _FLAG_MARGIN
    total_h = _FLAG_H + label_h
    strip = Image.new("RGB", (total_w, total_h), "white")
    d = ImageDraw.Draw(strip)
    x = 0
    for i, img in enumerate(images):
        strip.paste(img, (x, 0))
        if labels:
            bbox = d.textbbox((0, 0), labels[i], font=_FLAG_FONT)
            tw = bbox[2] - bbox[0]
            d.text((x + (_FLAG_W - tw) / 2, _FLAG_H + 2), labels[i], fill="black", font=_FLAG_FONT)
        x += _FLAG_W + _FLAG_MARGIN
    return strip


def _to_png_bytes(img):
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf.read()


# ---------------------------------------------------------------------------
# Ibu kota negara (dunia)
# ---------------------------------------------------------------------------

def generate_capital_question(difficulty="sedang"):
    countries = _countries()
    target = random.choice(countries)

    if difficulty == "sulit":
        same_continent = [c for c in countries if c["continent"] == target["continent"] and c is not target]
        pool_source = same_continent if len(same_continent) >= 3 else countries
    else:
        pool_source = countries

    direction = random.choice(["negara_ke_ibukota", "ibukota_ke_negara"])

    if direction == "negara_ke_ibukota":
        answer = target["capital"]
        distractor_pool = [c["capital"] for c in pool_source]
        options = _make_options(answer, distractor_pool)
        question = f"Apa ibu kota negara {target['name']}?"
        explanation = f"Ibu kota {target['name']} adalah {target['capital']}."
    else:
        answer = target["name"]
        distractor_pool = [c["name"] for c in pool_source]
        options = _make_options(answer, distractor_pool)
        question = f"Kota {target['capital']} adalah ibu kota negara?"
        explanation = f"{target['capital']} adalah ibu kota {target['name']}."

    return {
        "subcategory": "ibu_kota_dunia",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


# ---------------------------------------------------------------------------
# Tebak bendera
# ---------------------------------------------------------------------------

def _generate_flag_question_emoji_fallback(target, pool_source, difficulty, direction):
    """Cadangan kalau gambar bendera tidak bisa diambil (misal tidak ada koneksi
    internet saat cache lokal belum terisi) -- pakai emoji seperti sebelumnya
    supaya bot tetap bisa memberi soal, walau kurang ideal di sebagian client."""
    flag = _iso2_to_flag_emoji(target["iso2"])
    if direction == "bendera_ke_negara":
        answer = target["name"]
        options = _make_options(answer, [c["name"] for c in pool_source])
        question = f"Bendera {flag} adalah bendera negara?"
        explanation = f"Bendera {flag} adalah bendera {target['name']}."
    else:
        answer = flag
        options = _make_options(answer, [_iso2_to_flag_emoji(c["iso2"]) for c in pool_source])
        question = f"Manakah bendera negara {target['name']}?"
        explanation = f"Bendera {target['name']} adalah {flag}."
    return {
        "subcategory": "tebak_bendera",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


def generate_flag_question(difficulty="sedang"):
    countries = _countries()
    target = random.choice(countries)

    if difficulty == "sulit":
        same_continent = [c for c in countries if c["continent"] == target["continent"] and c is not target]
        pool_source = same_continent if len(same_continent) >= 3 else countries
    else:
        pool_source = countries

    direction = random.choice(["bendera_ke_negara", "negara_ke_bendera"])

    if direction == "bendera_ke_negara":
        flag_data = _flag_bytes(target["iso2"])
        if flag_data is None:
            return _generate_flag_question_emoji_fallback(target, pool_source, difficulty, direction)

        candidates = [c["name"] for c in pool_source if c["name"] != target["name"]]
        random.shuffle(candidates)
        options = [target["name"]] + candidates[:3]
        random.shuffle(options)

        return {
            "type": "image_text",
            "subcategory": "tebak_bendera",
            "difficulty": difficulty,
            "question": "Bendera pada gambar di atas adalah bendera negara?",
            "prompt_image": _to_png_bytes(_flag_image_fit(flag_data)),
            "options": options,
            "answer": target["name"],
            "explanation": f"Bendera pada gambar tersebut adalah bendera {target['name']}.",
        }
    else:
        distractor_pool = [c for c in pool_source if c["name"] != target["name"]]
        random.shuffle(distractor_pool)
        chosen_countries = [target] + distractor_pool[:3]
        flags_data = [_flag_bytes(c["iso2"]) for c in chosen_countries]
        if any(d is None for d in flags_data):
            return _generate_flag_question_emoji_fallback(target, pool_source, difficulty, direction)

        order = list(range(len(chosen_countries)))
        random.shuffle(order)
        shuffled_flags = [flags_data[i] for i in order]
        answer_index = order.index(0)

        images = [_flag_image_fit(d) for d in shuffled_flags]
        options_img = _compose_flag_row(images, labels=_FLAG_LABELS)

        return {
            "type": "image",
            "subcategory": "tebak_bendera",
            "difficulty": difficulty,
            "question": f"Manakah bendera negara {target['name']}?",
            "prompt_image": None,
            "options_image": _to_png_bytes(options_img),
            "answer_label": _FLAG_LABELS[answer_index],
            "explanation": f"Bendera {target['name']} adalah opsi {_FLAG_LABELS[answer_index]}.",
        }


# ---------------------------------------------------------------------------
# Provinsi & ibu kota provinsi Indonesia
# ---------------------------------------------------------------------------

def generate_province_question(difficulty="sedang"):
    provinces = _indonesia()["provinces"]
    target = random.choice(provinces)
    direction = random.choice(["provinsi_ke_ibukota", "ibukota_ke_provinsi"])

    if direction == "provinsi_ke_ibukota":
        answer = target["capital"]
        options = _make_options(answer, [p["capital"] for p in provinces])
        question = f"Apa ibu kota provinsi {target['name']}?"
        explanation = f"Ibu kota provinsi {target['name']} adalah {target['capital']}."
    else:
        answer = target["name"]
        options = _make_options(answer, [p["name"] for p in provinces])
        question = f"Kota {target['capital']} adalah ibu kota provinsi?"
        explanation = f"{target['capital']} adalah ibu kota provinsi {target['name']}."

    return {
        "subcategory": "provinsi_indonesia",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


# ---------------------------------------------------------------------------
# Kota terbesar di Indonesia
# ---------------------------------------------------------------------------

def generate_largest_city_question(difficulty="sedang"):
    cities = _indonesia()["cities_by_population"]

    min_gap = {"mudah": 8, "sedang": 4, "sulit": 2}.get(difficulty, 4)

    for _ in range(30):
        chosen = random.sample(cities, 4)
        ranks = sorted(c["rank"] for c in chosen)
        if all(b - a >= min_gap for a, b in zip(ranks, ranks[1:])):
            break

    best = min(chosen, key=lambda c: c["rank"])
    options = [c["city"] for c in chosen]
    random.shuffle(options)

    question = "Manakah kota dengan jumlah penduduk terbanyak di antara pilihan berikut?"
    explanation = (
        f"{best['city']} memiliki jumlah penduduk terbanyak di antara pilihan tersebut "
        f"(peringkat #{best['rank']} kota berpenduduk terbanyak di Indonesia)."
    )

    return {
        "subcategory": "kota_terbesar",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": best["city"],
        "explanation": explanation,
    }


# ---------------------------------------------------------------------------
# Kode plat nomor kendaraan
# ---------------------------------------------------------------------------

def generate_plate_code_question(difficulty="sedang"):
    plates = _indonesia()["plate_codes"]
    target = random.choice(plates)
    direction = random.choice(["kode_ke_wilayah", "wilayah_ke_kode"])

    if direction == "kode_ke_wilayah":
        answer = target["region"]
        options = _make_options(answer, [p["region"] for p in plates])
        question = f"Kode plat nomor kendaraan '{target['code']}' digunakan oleh wilayah?"
        explanation = f"Plat nomor berkode '{target['code']}' digunakan oleh wilayah {target['region']}."
    else:
        answer = target["code"]
        options = _make_options(answer, [p["code"] for p in plates])
        question = f"Apa kode plat nomor kendaraan untuk wilayah {target['region']}?"
        explanation = f"Wilayah {target['region']} menggunakan kode plat nomor '{target['code']}'."

    return {
        "subcategory": "plat_nomor",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


# ---------------------------------------------------------------------------
# Dispatcher utama
# ---------------------------------------------------------------------------

_SUBCATEGORY_GENERATORS = {
    "ibu_kota_dunia": generate_capital_question,
    "tebak_bendera": generate_flag_question,
    "provinsi_indonesia": generate_province_question,
    "kota_terbesar": generate_largest_city_question,
    "plat_nomor": generate_plate_code_question,
}


def generate_question(subcategory=None, difficulty="sedang"):
    if subcategory is None:
        subcategory = random.choice(list(_SUBCATEGORY_GENERATORS.keys()))
    fn = _SUBCATEGORY_GENERATORS[subcategory]
    return fn(difficulty)


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    for sub in _SUBCATEGORY_GENERATORS:
        for diff in ["mudah", "sedang", "sulit"]:
            q = generate_question(sub, diff)
            if q.get("type") == "image":
                assert q["answer_label"] in ["A", "B", "C", "D"], f"BUG: answer_label invalid -> {q}"
                print(f"[{sub}/{diff}] {q['question']} (gambar, jawaban: {q['answer_label']})")
            else:
                assert q["answer"] in q["options"], f"BUG: jawaban tidak ada di opsi -> {q}"
                print(f"[{sub}/{diff}] {q['question']}")
                print(f"   Opsi: {q['options']} | Jawaban: {q['answer']}")
            print(f"   Penjelasan: {q['explanation']}\n")
    print("Semua tipe soal tervalidasi.")
