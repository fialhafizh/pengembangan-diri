"""Generator algoritmik untuk soal Matematika & Logika.

Semua soal dihitung dari nilai acak lalu jawabannya diturunkan langsung
dari perhitungan yang sama, sehingga selalu benar dan variasinya nyaris
tak terbatas tanpa perlu database statis atau panggilan LLM.
"""
import random

DIFFICULTIES = ["mudah", "sedang", "sulit"]


def _make_options(answer, distractor_fn, count=4, max_attempts=50):
    options = {answer}
    attempts = 0
    while len(options) < count and attempts < max_attempts:
        d = distractor_fn()
        if d != answer:
            options.add(d)
        attempts += 1
    options = list(options)
    random.shuffle(options)
    return options


# ---------------------------------------------------------------------------
# Aritmatika
# ---------------------------------------------------------------------------

def _op_tambah(difficulty):
    if difficulty == "mudah":
        a, b = random.randint(2, 30), random.randint(2, 30)
    elif difficulty == "sedang":
        a, b = random.randint(20, 200), random.randint(10, 200)
    else:
        a, b = random.randint(100, 999), random.randint(100, 999)
    answer = a + b
    return f"{a} + {b} = ?", answer


def _op_kurang(difficulty):
    if difficulty == "mudah":
        a, b = random.randint(2, 30), random.randint(2, 30)
    elif difficulty == "sedang":
        a, b = random.randint(20, 200), random.randint(10, 200)
    else:
        a, b = random.randint(100, 999), random.randint(100, 999)
    if a < b:
        a, b = b, a
    answer = a - b
    return f"{a} - {b} = ?", answer


def _op_kali(difficulty):
    if difficulty == "mudah":
        a, b = random.randint(2, 12), random.randint(2, 12)
    elif difficulty == "sedang":
        a, b = random.randint(5, 30), random.randint(2, 20)
    else:
        a, b = random.randint(12, 50), random.randint(11, 30)
    answer = a * b
    return f"{a} x {b} = ?", answer


def _op_bagi(difficulty):
    if difficulty == "mudah":
        divisor = random.randint(2, 10)
        quotient = random.randint(2, 10)
    elif difficulty == "sedang":
        divisor = random.randint(2, 15)
        quotient = random.randint(5, 30)
    else:
        divisor = random.randint(3, 25)
        quotient = random.randint(10, 50)
    dividend = divisor * quotient
    return f"{dividend} : {divisor} = ?", quotient


def _op_persen(difficulty):
    if difficulty == "mudah":
        pct = random.choice([10, 20, 50])
        base = random.randint(2, 20) * 10
    elif difficulty == "sedang":
        pct = random.choice([15, 25, 40, 60, 75])
        base = random.randint(4, 50) * 4
    else:
        pct = random.choice([12, 35, 45, 65, 85])
        base = random.randint(20, 200)
        # pastikan hasil bulat
        while (pct * base) % 100 != 0:
            base += 1
    answer = pct * base // 100
    return f"{pct}% dari {base} = ?", answer


def _op_pangkat_akar(difficulty):
    if difficulty == "mudah":
        n = random.randint(2, 10)
        return f"{n}^2 = ?", n * n
    elif difficulty == "sedang":
        n = random.randint(4, 15)
        if random.random() < 0.5:
            return f"{n}^2 = ?", n * n
        return f"Akar kuadrat dari {n * n} = ?", n
    else:
        n = random.randint(2, 6)
        return f"{n}^3 = ?", n ** 3


_ARITMATIKA_BY_DIFFICULTY = {
    "mudah": [_op_tambah, _op_kurang, _op_kali, _op_bagi],
    "sedang": [_op_tambah, _op_kurang, _op_kali, _op_bagi, _op_persen, _op_pangkat_akar],
    "sulit": [_op_kali, _op_bagi, _op_persen, _op_pangkat_akar],
}


def generate_arithmetic(difficulty="sedang"):
    op_fn = random.choice(_ARITMATIKA_BY_DIFFICULTY.get(difficulty, _ARITMATIKA_BY_DIFFICULTY["sedang"]))
    question, answer = op_fn(difficulty)
    spread = max(2, abs(answer) // 10)
    distractor_fn = lambda: answer + random.choice([-3, -2, -1, 1, 2, 3]) * random.randint(1, spread)
    options = _make_options(answer, distractor_fn)
    return {
        "subcategory": "aritmatika",
        "difficulty": difficulty,
        "question": question,
        "options": [str(o) for o in options],
        "answer": str(answer),
        "explanation": f"Hasil perhitungan yang benar adalah {answer}.",
    }


# ---------------------------------------------------------------------------
# Deret angka
# ---------------------------------------------------------------------------

def generate_number_series(difficulty="sedang"):
    length = 6
    if difficulty == "mudah":
        pattern = "arithmetic"
    elif difficulty == "sedang":
        pattern = random.choice(["arithmetic", "geometric", "alternating"])
    else:
        pattern = random.choice(["geometric", "fibonacci", "alternating", "squares"])

    if pattern == "arithmetic":
        start = random.randint(1, 20)
        diff = random.choice([2, 3, 4, 5, 6, -2, -3, -4])
        seq = [start + diff * i for i in range(length)]
    elif pattern == "geometric":
        start = random.randint(1, 5)
        ratio = random.choice([2, 3])
        seq = [start * (ratio ** i) for i in range(length)]
    elif pattern == "fibonacci":
        a, b = random.randint(1, 5), random.randint(1, 5)
        seq = [a, b]
        for _ in range(length - 2):
            seq.append(seq[-1] + seq[-2])
    elif pattern == "squares":
        start = random.randint(1, 5)
        seq = [(start + i) ** 2 for i in range(length)]
    else:  # alternating: dua pola berselang-seling
        start1, d1 = random.randint(1, 10), random.choice([2, 3, 4])
        start2, d2 = random.randint(1, 10), random.choice([2, 3, 4])
        seq = []
        for i in range(length):
            if i % 2 == 0:
                seq.append(start1 + d1 * (i // 2))
            else:
                seq.append(start2 + d2 * (i // 2))

    answer = seq[-1]
    shown = seq[:-1]
    question = ", ".join(str(x) for x in shown) + ", ... ?"
    spread = max(2, abs(answer) // 10 or 2)
    distractor_fn = lambda: answer + random.choice([-3, -2, -1, 1, 2, 3]) * random.randint(1, spread)
    options = _make_options(answer, distractor_fn)
    return {
        "subcategory": "deret_angka",
        "difficulty": difficulty,
        "question": f"Lanjutkan deret berikut: {question}",
        "options": [str(o) for o in options],
        "answer": str(answer),
        "explanation": f"Pola deret tersebut menghasilkan angka berikutnya {answer}.",
    }


# ---------------------------------------------------------------------------
# Sandi sederhana
# ---------------------------------------------------------------------------

_WORD_BANK = ["BUKU", "MEJA", "KURSI", "LAMPU", "PINTU", "BUNGA", "SEKOLAH",
             "KANTOR", "MOTOR", "SEPATU", "AWAN", "HUJAN", "GUNUNG", "LAUT",
             "JENDELA", "CERMIN", "PENSIL", "DOMPET", "PAYUNG", "SISIR",
             "KERTAS", "GELAS", "SENDOK", "GARPU", "BANTAL", "SELIMUT",
             "JALAN", "TAMAN", "PASAR", "SUNGAI", "SAWAH", "HUTAN",
             "PELANGI", "BINTANG", "MATAHARI", "REMBULAN", "KOMPUTER"]


def generate_cipher(difficulty="sedang"):
    word = random.choice(_WORD_BANK)

    if difficulty == "mudah":
        idx = random.randint(0, len(word) - 1)
        letter = word[idx]
        answer = ord(letter) - ord("A") + 1
        question = f"Jika A=1, B=2, C=3, dan seterusnya, berapa nilai huruf '{letter}' pada kata '{word}'?"
        distractor_fn = lambda: max(1, answer + random.choice([-3, -2, -1, 1, 2, 3]))
        explanation = f"Huruf '{letter}' adalah huruf ke-{answer} dalam alfabet, jadi nilainya {answer}."
    elif difficulty == "sedang":
        answer = sum(ord(c) - ord("A") + 1 for c in word)
        question = f"Jika A=1, B=2, C=3, dan seterusnya, berapa jumlah total nilai seluruh huruf pada kata '{word}'?"
        distractor_fn = lambda: max(1, answer + random.choice([-5, -3, -2, -1, 1, 2, 3, 5]))
        explanation = f"Jumlah nilai setiap huruf pada '{word}' menurut urutan alfabet adalah {answer}."
    else:
        shift = random.randint(1, 5)
        encoded = "".join(chr((ord(c) - ord("A") + shift) % 26 + ord("A")) for c in word)
        question = (f"Kata '{encoded}' disandikan dengan menggeser setiap huruf kata aslinya "
                    f"maju {shift} huruf (A menjadi huruf ke-{1 + shift} dalam alfabet). "
                    f"Apa kata aslinya?")
        answer = word
        distractor_fn = lambda: random.choice(_WORD_BANK)
        explanation = f"Menggeser mundur {shift} huruf dari '{encoded}' menghasilkan kata asli '{word}'."

    options = _make_options(answer, distractor_fn)
    return {
        "subcategory": "sandi",
        "difficulty": difficulty,
        "question": question,
        "options": [str(o) for o in options],
        "answer": str(answer),
        "explanation": explanation,
    }


# ---------------------------------------------------------------------------
# Logika (perbandingan usia/urutan, dan soal cerita sederhana)
# ---------------------------------------------------------------------------

_NAMES = ["Andi", "Budi", "Citra", "Dedi", "Eka", "Fira", "Gita", "Hadi"]


def _generate_comparison_puzzle(difficulty):
    n = 3 if difficulty != "sulit" else 4
    names = random.sample(_NAMES, n)
    ages = random.sample(range(15, 60), n)
    order = sorted(zip(names, ages), key=lambda x: -x[1])  # termuda ke tertua descending age

    statements = []
    for i in range(len(order) - 1):
        statements.append(f"{order[i][0]} lebih tua dari {order[i + 1][0]}.")
    ask_oldest = random.random() < 0.5
    if ask_oldest:
        answer = order[0][0]
        question_tail = "Siapa yang paling tua?"
    else:
        answer = order[-1][0]
        question_tail = "Siapa yang paling muda?"

    question = " ".join(statements) + " " + question_tail
    distractor_fn = lambda: random.choice(names)
    options = _make_options(answer, distractor_fn)
    explanation = f"Berdasarkan urutan pernyataan, urutan dari paling tua ke paling muda adalah {', '.join(o[0] for o in order)}."
    return {
        "subcategory": "logika_perbandingan",
        "difficulty": difficulty,
        "question": question,
        "options": options,
        "answer": answer,
        "explanation": explanation,
    }


def _generate_speed_distance_puzzle(difficulty):
    if difficulty == "mudah":
        speed = random.choice([20, 30, 40, 50, 60])
        time = random.randint(2, 5)
    elif difficulty == "sedang":
        speed = random.choice([40, 50, 60, 70, 80, 90])
        time = random.randint(2, 6)
    else:
        speed = random.choice([45, 55, 65, 75, 85, 95, 105])
        time = random.randint(3, 8)
    distance = speed * time
    question = f"Sebuah mobil melaju dengan kecepatan {speed} km/jam selama {time} jam. Berapa jarak yang ditempuh?"
    answer = distance
    distractor_fn = lambda: answer + random.choice([-40, -20, -10, 10, 20, 40])
    options = _make_options(answer, distractor_fn)
    explanation = f"Jarak = kecepatan x waktu = {speed} x {time} = {distance} km."
    return {
        "subcategory": "logika_cerita",
        "difficulty": difficulty,
        "question": question,
        "options": [str(o) for o in options],
        "answer": str(answer),
        "explanation": explanation,
    }


def _generate_work_rate_puzzle(difficulty):
    if difficulty == "mudah":
        workers_a, workers_b, factor = random.randint(2, 4), None, random.randint(2, 4)
    elif difficulty == "sedang":
        workers_a, workers_b, factor = random.randint(3, 6), None, random.randint(2, 6)
    else:
        workers_a, workers_b, factor = random.randint(4, 10), None, random.randint(2, 8)
    workers_b = workers_a
    while workers_b == workers_a:
        workers_b = random.randint(2, workers_a + 6)
    # total_work dikonstruksi sebagai kelipatan workers_a x workers_b x factor
    # sehingga days_a dan days_b selalu bilangan bulat tanpa perlu mencari pembagi.
    days_a = workers_b * factor
    days_b = workers_a * factor
    total_work = workers_a * days_a
    question = (f"Jika {workers_a} pekerja dapat menyelesaikan suatu pekerjaan dalam {days_a} hari, "
                f"berapa hari yang dibutuhkan {workers_b} pekerja untuk menyelesaikan pekerjaan yang sama "
                f"(dengan asumsi kecepatan kerja setiap pekerja sama)?")
    answer = days_b
    distractor_fn = lambda: max(1, answer + random.choice([-3, -2, -1, 1, 2, 3]))
    options = _make_options(answer, distractor_fn)
    explanation = f"Total kerja = {workers_a} x {days_a} = {total_work} orang-hari, sehingga {workers_b} pekerja butuh {total_work} / {workers_b} = {days_b} hari."
    return {
        "subcategory": "logika_cerita",
        "difficulty": difficulty,
        "question": question,
        "options": [str(o) for o in options],
        "answer": str(answer),
        "explanation": explanation,
    }


def generate_logic(difficulty="sedang"):
    generators = [_generate_comparison_puzzle, _generate_speed_distance_puzzle, _generate_work_rate_puzzle]
    fn = random.choice(generators)
    return fn(difficulty)


# ---------------------------------------------------------------------------
# Dispatcher utama
# ---------------------------------------------------------------------------

_SUBCATEGORY_GENERATORS = {
    "aritmatika": generate_arithmetic,
    "deret_angka": generate_number_series,
    "sandi": generate_cipher,
    "logika": generate_logic,
}


def generate_question(subcategory=None, difficulty="sedang"):
    """Hasilkan satu soal matematika/logika secara acak.

    subcategory: salah satu dari 'aritmatika', 'deret_angka', 'sandi', 'logika'.
                 Jika None, dipilih acak.
    difficulty: 'mudah', 'sedang', atau 'sulit'.
    """
    if subcategory is None:
        subcategory = random.choice(list(_SUBCATEGORY_GENERATORS.keys()))
    fn = _SUBCATEGORY_GENERATORS[subcategory]
    return fn(difficulty)


if __name__ == "__main__":
    for sub in _SUBCATEGORY_GENERATORS:
        for diff in DIFFICULTIES:
            q = generate_question(sub, diff)
            print(f"[{sub}/{diff}] {q['question']}")
            print(f"   Opsi: {q['options']} | Jawaban: {q['answer']}")
            print(f"   Penjelasan: {q['explanation']}\n")
