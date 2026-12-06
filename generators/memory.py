"""Generator soal latihan memori/ingatan -- 8 jenis latihan, masing-masing
berbasis paradigma berbeda dari riset psikologi kognitif memori.

Berbeda dari kategori lain, tiap soal di sini punya dua fase: HAFALKAN
(stimulus ditampilkan beberapa detik, tanpa bisa dijawab) lalu INGAT
(soal pilihan ganda seperti biasa, setelah stimulus disembunyikan).
Field "study_content" dan "study_seconds" dipakai bot/web untuk
menampilkan fase hafalan sebelum soal pilihan ganda muncul.

Referensi tiap jenis soal:
- rentang_angka (Digit Span): subtes inti WAIS/WISC sejak Jacobs (1887);
  rentang maju rata-rata 7+-2 digit (Miller, 1956, "The Magical Number
  Seven"); rentang mundur biasanya 1-2 digit lebih pendek karena melibatkan
  manipulasi eksekutif (working memory, bukan cuma penyimpanan pasif).
- daftar_kata (Word Recognition): disederhanakan dari RAVLT (Rey Auditory
  Verbal Learning Test), instrumen neuropsikologi standar utk memori verbal.
- pasangan_kata (Paired Associates): paradigma klasik verbal learning
  (model Atkinson-Shiffrin, 1968).
- rentang_warna (Color Span): memori kerja visual punya kapasitas &
  mekanisme berbeda dari memori verbal (Luck & Vogel, 1997, "The capacity
  of visual working memory for features and conjunctions", Nature) --
  kapasitas rata-rata cuma sekitar 3-4 item, lebih sedikit dari digit span.
- pola_spasial (Spatial Span): terinspirasi Corsi Block-Tapping Task
  (Corsi, 1972) -- menguji "visuospatial sketchpad" dalam model memori
  kerja Baddeley & Hitch (1974), sistem yang terpisah dari memori verbal.
- urutan_terkini (Running/Updating Span): terinspirasi "running memory
  span" (Pollack, Johnson & Knaff, 1959) dan konsep "updating" pada model
  memori kerja Baddeley -- menguji kemampuan membuang info lama & hanya
  menyimpan info terbaru, bukan sekadar kapasitas total.
- memori_cerita (Logical/Narrative Memory): terinspirasi subtes Logical
  Memory pada Wechsler Memory Scale (WMS) -- menguji memori untuk prosa
  yang bermakna & terhubung logis, berbeda dari memori hafalan/rote.
- profil_berlapis (Feature Binding): menguji "binding problem" -- proses
  mengikat beberapa atribut (nama+pekerjaan+hobi) jadi satu representasi
  utuh, fungsi yang dijelaskan lewat konsep episodic buffer (Baddeley, 2000)
  sebagai komponen keempat model memori kerja.
"""
import random

_WORD_BANK = [
    "BUKU", "MEJA", "KURSI", "LAMPU", "PINTU", "BUNGA", "SEPATU", "PAYUNG",
    "GELAS", "SENDOK", "GARPU", "BANTAL", "SELIMUT", "JENDELA", "CERMIN",
    "PENSIL", "DOMPET", "SISIR", "KERTAS", "JALAN", "TAMAN", "PASAR",
    "SUNGAI", "SAWAH", "HUTAN", "PELANGI", "BINTANG", "MATAHARI", "REMBULAN",
    "KOMPUTER", "GUNUNG", "LAUTAN", "AWAN", "BATU", "PASIR", "DAUN", "AKAR",
    "BURUNG", "KUCING", "ANJING", "GAJAH", "HARIMAU", "KELINCI", "SINGA",
    "KOPI", "TEH", "GULA", "GARAM", "ROTI", "NASI", "SAYUR", "BUAH",
    "MOBIL", "SEPEDA", "KAPAL", "PESAWAT", "KERETA", "JAM", "KALENDER",
    "TELEPON", "RADIO", "TELEVISI", "KIPAS", "SAPU", "EMBER", "HANDUK",
]

_DIGIT_LENGTHS = {
    "mudah": {"forward": 4, "backward": 3},
    "sedang": {"forward": 6, "backward": 5},
    "sulit": {"forward": 8, "backward": 7},
}
_WORD_LIST_SIZES = {"mudah": 6, "sedang": 8, "sulit": 10}
_PAIR_COUNTS = {"mudah": 3, "sedang": 4, "sulit": 5}

_STUDY_SECONDS_PER_DIGIT = 1.5
_STUDY_SECONDS_PER_WORD = 1.8
_STUDY_SECONDS_PER_PAIR = 2.2

# kapasitas memori kerja visual (warna) lebih kecil dari verbal (Luck & Vogel, 1997)
_COLOR_BANK = [
    ("Merah", "🔴"), ("Biru", "🔵"), ("Hijau", "🟢"), ("Kuning", "🟡"),
    ("Ungu", "🟣"), ("Oranye", "🟠"), ("Coklat", "🟤"), ("Hitam", "⚫"),
    ("Putih", "⚪"), ("Merah Muda", "💗"),
]
_COLOR_LENGTHS = {"mudah": 3, "sedang": 4, "sulit": 5}
_STUDY_SECONDS_PER_COLOR = 1.8

# Corsi block-tapping-style: papan 3x3, posisi diberi nomor 1-9 (kiri-atas ke kanan-bawah)
_GRID_LEGEND = "Peta posisi:\n1 2 3\n4 5 6\n7 8 9"
_SPATIAL_LENGTHS = {"mudah": 3, "sedang": 4, "sulit": 5}
_STUDY_SECONDS_PER_SPATIAL_STEP = 2.0

_RUNNING_LENGTHS = {"mudah": (10, 2), "sedang": (12, 3), "sulit": (14, 4)}  # (total, recall_last_k)
_STUDY_SECONDS_PER_RUNNING_DIGIT = 1.3

_STORY_NAMES = ["Budi", "Siti", "Andi", "Rina", "Dedi", "Fitri", "Agus", "Maya", "Joko", "Wati", "Rudi", "Dewi"]
_STORY_PLACES = ["pasar", "kantor pos", "stasiun", "perpustakaan", "apotek", "bank", "sekolah", "rumah sakit", "warung", "kantor"]
_STORY_ITEMS = ["beras", "buku", "obat", "surat", "tiket", "roti", "susu", "payung", "sepatu", "tas"]
_STORY_TIMES = ["07.00", "08.30", "09.15", "10.00", "11.30", "13.00", "14.15", "15.30", "16.00", "17.45"]
_STORY_ACTIONS = ["menunggu bus", "membaca koran", "memperbaiki sepeda", "menjual sayur", "mengantre di loket"]

_PROFILE_NAMES = ["Rina", "Dedi", "Sari", "Bayu", "Nina", "Fajar", "Lina", "Doni", "Eka", "Vina", "Rian", "Yuni"]
_PROFILE_JOBS = ["Guru", "Dokter", "Insinyur", "Petani", "Koki", "Polisi", "Wartawan", "Arsitek", "Perawat", "Sopir"]
_PROFILE_HOBBIES = ["melukis", "memancing", "bersepeda", "berkebun", "memasak", "membaca", "mendaki gunung", "fotografi", "berenang", "menari"]


def _make_options(answer, pool, count=4):
    candidates = [p for p in pool if p != answer]
    random.shuffle(candidates)
    options = [answer] + candidates[: count - 1]
    random.shuffle(options)
    return options


def generate_digit_span(difficulty="sedang", direction=None):
    direction = direction or random.choice(["forward", "backward"])
    length = _DIGIT_LENGTHS.get(difficulty, _DIGIT_LENGTHS["sedang"])[direction]
    digits = [str(random.randint(0, 9)) for _ in range(length)]
    study_content = " - ".join(digits)
    study_seconds = round(length * _STUDY_SECONDS_PER_DIGIT, 1)

    if direction == "forward":
        answer_digits = digits
        question = "Urutan angka yang TADI ditampilkan (dari kiri ke kanan) adalah?"
        explanation = f"Urutan yang ditampilkan tadi adalah {' - '.join(digits)}."
    else:
        answer_digits = list(reversed(digits))
        question = "Tuliskan urutan angka yang tadi ditampilkan secara TERBALIK (dari kanan ke kiri)?"
        explanation = (
            f"Urutan asli adalah {' - '.join(digits)}, sehingga dibalik menjadi "
            f"{' - '.join(answer_digits)}."
        )

    answer = " - ".join(answer_digits)

    # distraktor: urutan sama panjang tapi berbeda -- tukar 2 posisi, ubah 1 digit, atau acak total
    decoys = set()
    attempts = 0
    while len(decoys) < 3 and attempts < 30:
        attempts += 1
        variant = list(answer_digits)
        kind = random.choice(["swap", "change_one", "shuffle"])
        if kind == "swap" and length >= 2:
            i, j = random.sample(range(length), 2)
            variant[i], variant[j] = variant[j], variant[i]
        elif kind == "change_one":
            i = random.randrange(length)
            variant[i] = str(random.randint(0, 9))
        else:
            random.shuffle(variant)
        text = " - ".join(variant)
        if text != answer:
            decoys.add(text)
    options = [answer] + list(decoys)[:3]
    while len(options) < 4:
        options.append(" - ".join(str(random.randint(0, 9)) for _ in range(length)))
    random.shuffle(options)

    return {
        "subcategory": "rentang_angka",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


def generate_word_list(difficulty="sedang"):
    size = _WORD_LIST_SIZES.get(difficulty, _WORD_LIST_SIZES["sedang"])
    pool = _WORD_BANK.copy()
    random.shuffle(pool)
    studied = pool[:size]
    not_studied = pool[size:]

    study_content = ", ".join(studied)
    study_seconds = round(size * _STUDY_SECONDS_PER_WORD, 1)

    answer = random.choice(studied)
    decoy_pool = [w for w in not_studied if w not in studied]
    options = _make_options(answer, decoy_pool)

    return {
        "subcategory": "daftar_kata",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": "Manakah kata yang TADI muncul dalam daftar?",
        "options": options,
        "answer": answer,
        "explanation": f"'{answer}' adalah salah satu kata yang tadi ditampilkan dalam daftar.",
    }


def generate_paired_associates(difficulty="sedang"):
    n_pairs = _PAIR_COUNTS.get(difficulty, _PAIR_COUNTS["sedang"])
    pool = _WORD_BANK.copy()
    random.shuffle(pool)
    needed = n_pairs * 2 + 3  # +3 cadangan buat distraktor unik
    chosen = pool[:needed]
    pairs = [(chosen[2 * i], chosen[2 * i + 1]) for i in range(n_pairs)]
    extra_words = chosen[n_pairs * 2:]

    study_content = "; ".join(f"{a} - {b}" for a, b in pairs)
    study_seconds = round(n_pairs * _STUDY_SECONDS_PER_PAIR, 1)

    target_idx = random.randrange(n_pairs)
    prompt_word, answer = pairs[target_idx]

    other_pair_words = [b for i, (a, b) in enumerate(pairs) if i != target_idx]
    decoy_pool = other_pair_words + extra_words
    options = _make_options(answer, decoy_pool)

    return {
        "subcategory": "pasangan_kata",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": f"Kata apa yang tadi berpasangan dengan '{prompt_word}'?",
        "options": options,
        "answer": answer,
        "explanation": f"Pasangan yang tadi ditampilkan adalah '{prompt_word} - {answer}'.",
    }


def generate_color_sequence(difficulty="sedang"):
    length = _COLOR_LENGTHS.get(difficulty, _COLOR_LENGTHS["sedang"])
    # warna boleh berulang dalam urutan (lebih menantang & realistis, seperti digit span)
    sequence = [random.choice(_COLOR_BANK) for _ in range(length)]

    study_content = " - ".join(f"{emoji} {name}" for name, emoji in sequence)
    study_seconds = round(length * _STUDY_SECONDS_PER_COLOR, 1)

    answer_names = [name for name, _ in sequence]
    answer = " - ".join(answer_names)

    decoys = set()
    attempts = 0
    while len(decoys) < 3 and attempts < 30:
        attempts += 1
        variant = list(answer_names)
        kind = random.choice(["swap", "change_one", "shuffle"])
        if kind == "swap" and length >= 2:
            i, j = random.sample(range(length), 2)
            variant[i], variant[j] = variant[j], variant[i]
        elif kind == "change_one":
            i = random.randrange(length)
            variant[i] = random.choice(_COLOR_BANK)[0]
        else:
            random.shuffle(variant)
        text = " - ".join(variant)
        if text != answer:
            decoys.add(text)
    options = [answer] + list(decoys)[:3]
    while len(options) < 4:
        options.append(" - ".join(random.choice(_COLOR_BANK)[0] for _ in range(length)))
    random.shuffle(options)

    return {
        "subcategory": "rentang_warna",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": "Urutan warna yang TADI ditampilkan adalah?",
        "options": options,
        "answer": answer,
        "explanation": f"Urutan warna yang ditampilkan tadi adalah {answer}.",
    }


def _spatial_frame(active_pos):
    """Gambar papan 3x3 dalam bentuk teks/emoji, dengan satu posisi menyala."""
    rows = []
    for r in range(3):
        cells = []
        for c in range(3):
            pos = r * 3 + c + 1
            cells.append("🟦" if pos == active_pos else "⬜")
        rows.append("".join(cells))
    return "\n".join(rows)


def generate_spatial_pattern(difficulty="sedang"):
    length = _SPATIAL_LENGTHS.get(difficulty, _SPATIAL_LENGTHS["sedang"])
    sequence = [random.randint(1, 9) for _ in range(length)]
    # hindari posisi sama berturut-turut (tidak menarik & susah dibedakan visual)
    for i in range(1, length):
        while sequence[i] == sequence[i - 1]:
            sequence[i] = random.randint(1, 9)

    frames = "\n\n".join(f"Langkah {i + 1}:\n{_spatial_frame(pos)}" for i, pos in enumerate(sequence))
    study_content = f"{_GRID_LEGEND}\n\nUrutan kotak yang menyala:\n\n{frames}"
    study_seconds = round(length * _STUDY_SECONDS_PER_SPATIAL_STEP, 1)

    answer = " - ".join(str(p) for p in sequence)
    decoys = set()
    attempts = 0
    while len(decoys) < 3 and attempts < 30:
        attempts += 1
        variant = list(sequence)
        kind = random.choice(["swap", "change_one", "shuffle"])
        if kind == "swap" and length >= 2:
            i, j = random.sample(range(length), 2)
            variant[i], variant[j] = variant[j], variant[i]
        elif kind == "change_one":
            i = random.randrange(length)
            variant[i] = random.randint(1, 9)
        else:
            random.shuffle(variant)
        text = " - ".join(str(p) for p in variant)
        if text != answer:
            decoys.add(text)
    options = [answer] + list(decoys)[:3]
    while len(options) < 4:
        options.append(" - ".join(str(random.randint(1, 9)) for _ in range(length)))
    random.shuffle(options)

    return {
        "subcategory": "pola_spasial",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": "Urutan nomor posisi kotak yang TADI menyala (sesuai peta posisi di atas) adalah?",
        "options": options,
        "answer": answer,
        "explanation": f"Urutan posisi yang menyala tadi adalah {answer} (lihat peta posisi 1-9).",
    }


def generate_running_span(difficulty="sedang"):
    total_length, recall_k = _RUNNING_LENGTHS.get(difficulty, _RUNNING_LENGTHS["sedang"])
    digits = [str(random.randint(0, 9)) for _ in range(total_length)]
    study_content = " - ".join(digits)
    study_seconds = round(total_length * _STUDY_SECONDS_PER_RUNNING_DIGIT, 1)

    last_k = digits[-recall_k:]
    answer = " - ".join(last_k)
    question = (
        f"Deretan angka tadi cukup panjang ({total_length} digit) -- kamu TIDAK perlu ingat semuanya. "
        f"Sebutkan {recall_k} digit TERAKHIR (berurutan) yang tadi ditampilkan!"
    )

    decoys = set()
    attempts = 0
    while len(decoys) < 3 and attempts < 30:
        attempts += 1
        kind = random.choice(["shift_window", "reverse", "change_one", "random"])
        if kind == "shift_window" and total_length > recall_k:
            shift = random.randint(1, min(3, total_length - recall_k))
            variant = digits[-(recall_k + shift):total_length - shift] if total_length - shift - recall_k >= 0 else digits[:recall_k]
        elif kind == "reverse":
            variant = list(reversed(last_k))
        elif kind == "change_one":
            variant = list(last_k)
            i = random.randrange(recall_k)
            variant[i] = str(random.randint(0, 9))
        else:
            variant = [str(random.randint(0, 9)) for _ in range(recall_k)]
        text = " - ".join(variant)
        if text != answer:
            decoys.add(text)
    options = [answer] + list(decoys)[:3]
    while len(options) < 4:
        options.append(" - ".join(str(random.randint(0, 9)) for _ in range(recall_k)))
    random.shuffle(options)

    return {
        "subcategory": "urutan_terkini",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": f"{recall_k} digit terakhir dari deret tadi adalah {answer} (digit-digit sebelumnya sengaja tidak relevan lagi).",
    }


def generate_story_memory(difficulty="sedang"):
    name, name2 = random.sample(_STORY_NAMES, 2)
    place = random.choice(_STORY_PLACES)
    item = random.choice(_STORY_ITEMS)
    time_ = random.choice(_STORY_TIMES)
    qty = random.randint(2, 9)
    action = random.choice(_STORY_ACTIONS)

    story = (
        f"{name} pergi ke {place} pada pukul {time_} untuk membeli {qty} {item}. "
        f"Di sana, {name} bertemu {name2} yang sedang {action}."
    )
    n_facts = {"mudah": 2, "sedang": 3, "sulit": 4}.get(difficulty, 3)
    fact_bank = [
        ("place", f"Ke mana {name} pergi?", place, [p for p in _STORY_PLACES if p != place]),
        ("time", f"Pukul berapa {name} pergi ke {place}?", time_, [t for t in _STORY_TIMES if t != time_]),
        ("qty", f"Berapa {item} yang dibeli {name}?", str(qty), [str(q) for q in range(2, 10) if q != qty]),
        ("item", f"Apa yang dibeli {name} di {place}?", item, [it for it in _STORY_ITEMS if it != item]),
        ("name2", f"Siapa yang ditemui {name} di {place}?", name2, [n for n in _STORY_NAMES if n not in (name, name2)]),
        ("action", f"Apa yang sedang dilakukan {name2} saat ditemui {name}?", action, [a for a in _STORY_ACTIONS if a != action]),
    ]
    chosen_fact = random.choice(fact_bank[:max(n_facts, 3)])
    _, question, answer, decoy_pool = chosen_fact
    options = _make_options(answer, decoy_pool)

    return {
        "subcategory": "memori_cerita",
        "difficulty": difficulty,
        "study_content": story,
        "study_seconds": round(len(story.split()) * 0.6, 1),
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": f"Berdasarkan cerita tadi: \"{story}\"",
    }


def generate_profile_binding(difficulty="sedang"):
    n_profiles = {"mudah": 2, "sedang": 3, "sulit": 4}.get(difficulty, 3)
    names = random.sample(_PROFILE_NAMES, n_profiles)
    jobs = random.sample(_PROFILE_JOBS, n_profiles)
    hobbies = random.sample(_PROFILE_HOBBIES, n_profiles)
    profiles = list(zip(names, jobs, hobbies))

    study_content = "; ".join(f"{n} - {j} - suka {h}" for n, j, h in profiles)
    study_seconds = round(n_profiles * 3.0, 1)

    target = random.choice(profiles)
    query_type = random.choice(["job_to_name", "name_to_hobby", "hobby_to_name"])
    t_name, t_job, t_hobby = target

    extra_names = [n for n in _PROFILE_NAMES if n not in names]
    extra_hobbies = [h for h in _PROFILE_HOBBIES if h not in hobbies]

    if query_type == "job_to_name":
        question = f"Siapa yang pekerjaannya {t_job}?"
        answer = t_name
        decoy_pool = [n for n in names if n != t_name] + extra_names
    elif query_type == "name_to_hobby":
        question = f"Apa hobi {t_name}?"
        answer = t_hobby
        decoy_pool = [h for n, j, h in profiles if n != t_name] + extra_hobbies
    else:
        question = f"Siapa yang hobinya {t_hobby}?"
        answer = t_name
        decoy_pool = [n for n in names if n != t_name] + extra_names

    options = _make_options(answer, decoy_pool)

    return {
        "subcategory": "profil_berlapis",
        "difficulty": difficulty,
        "study_content": study_content,
        "study_seconds": study_seconds,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": f"Profil yang dimaksud: {t_name} - {t_job} - suka {t_hobby}.",
    }


_SUBCATEGORY_GENERATORS = {
    "rentang_angka": generate_digit_span,
    "daftar_kata": generate_word_list,
    "pasangan_kata": generate_paired_associates,
    "rentang_warna": generate_color_sequence,
    "pola_spasial": generate_spatial_pattern,
    "urutan_terkini": generate_running_span,
    "memori_cerita": generate_story_memory,
    "profil_berlapis": generate_profile_binding,
}


def generate_question(subcategory=None, difficulty="sedang"):
    if subcategory is None:
        subcategory = random.choice(list(_SUBCATEGORY_GENERATORS.keys()))
    fn = _SUBCATEGORY_GENERATORS[subcategory]
    return fn(difficulty)


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    for sub in _SUBCATEGORY_GENERATORS:
        for diff in ["mudah", "sedang", "sulit"]:
            q = generate_question(sub, diff)
            assert q["answer"] in q["options"], f"BUG: jawaban tidak ada di opsi -> {q}"
            assert len(set(q["options"])) == len(q["options"]), f"BUG: opsi duplikat -> {q}"
            print(f"[{sub}/{diff}] hafalkan ({q['study_seconds']}s): {q['study_content']}")
            print(f"   {q['question']}")
            print(f"   Opsi: {q['options']} | Jawaban: {q['answer']}\n")
    print("Semua tipe soal memori tervalidasi: jawaban selalu ada di antara opsi, tanpa opsi duplikat.")
