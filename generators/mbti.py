"""Modul tes kepribadian non-skor MBTI (Myers-Briggs Type Indicator).

Sama seperti tes DISC, di sini tidak ada jawaban benar/salah. Tiap soal
punya 5 pilihan berjenjang (bukan forced-choice biner) mewakili derajat
kecenderungan yang berbeda pada satu dikotomi (mis. "sangat E" s.d.
"sangat I" dengan 3 titik antara di tengahnya). Tiap pilihan punya bobot
pecahan ke kedua kutub (1.0/0.75/0.5/0.25/0.0), sehingga hasil akhirnya
berupa persentase yang jauh lebih variatif -- bukan sekadar hitung
menang-kalah dari pilihan biner.

Catatan penting soal keilmiahan: MBTI populer untuk refleksi diri, tapi
riset psikometri (National Academy of Sciences 1991; McCrae & Costa 1989,
Journal of Personality) menunjukkan reliabilitas tes-ulang yang rendah dan
bahwa keempat dimensinya sebenarnya bersifat kontinu, bukan kategori biner
yang tegas. Detail ini disimpan di data["note"] dan ditampilkan ke user.
"""
import json
import os
import random

_DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "mbti.json")

_DICHOTOMY_ORDER = ["EI", "SN", "TF", "JP"]


def load_mbti_data():
    with open(_DATA_PATH, encoding="utf-8") as f:
        return json.load(f)


def get_session_items(shuffle_order=True, flip_gradient=True):
    """Ambil seluruh 60 item. Tiap item punya 5 opsi berjenjang yang harus
    tetap berurutan (supaya gradiennya masuk akal secara visual), tapi
    `flip_gradient` membalik urutan tampil (kutub mana yang di atas) secara
    acak per soal supaya tidak selalu kutub yang sama ada di posisi
    pertama. `shuffle_order` mengacak urutan soal supaya dikotomi tidak
    selalu berkelompok berurutan."""
    data = load_mbti_data()
    items = json.loads(json.dumps(data["items"]))  # deep copy
    if flip_gradient:
        for item in items:
            if random.random() < 0.5:
                item["options"].reverse()
    if shuffle_order:
        random.shuffle(items)
    return items


def score_responses(items, chosen_indexes):
    """items: list item yang sudah ditampilkan (hasil get_session_items).
    chosen_indexes: list indeks opsi (0-4) yang dipilih user per item,
    urutannya sejajar dengan `items`.

    Mengembalikan dict berisi persentase (kontinu, bukan kelipatan kasar)
    & label kekuatan preferensi per dikotomi, tipe 4-huruf hasil akhir,
    dan profil lengkap tipe tersebut.
    """
    if len(chosen_indexes) != len(items):
        raise ValueError("Jumlah jawaban tidak sesuai jumlah item")

    data = load_mbti_data()
    dichotomies = data["dichotomies"]

    pole_sums = {}
    dich_counts = {}
    for item, idx in zip(items, chosen_indexes):
        weights = item["options"][idx]["weights"]
        dich = item["dichotomy"]
        dich_counts[dich] = dich_counts.get(dich, 0) + 1
        for pole, w in weights.items():
            pole_sums[pole] = pole_sums.get(pole, 0) + w

    dichotomy_results = {}
    result_letters = []
    for dich_key in _DICHOTOMY_ORDER:
        pole_a, pole_b = dichotomies[dich_key]["poles"]
        n = dich_counts.get(dich_key, 0)
        pct_a = round(pole_sums.get(pole_a, 0) / n * 100, 1) if n else 0.0
        pct_b = round(100 - pct_a, 1) if n else 0.0
        winner = pole_a if pct_a >= pct_b else pole_b
        winner_pct = pct_a if winner == pole_a else pct_b

        if winner_pct >= 75:
            strength = "Kuat"
        elif winner_pct >= 60:
            strength = "Sedang"
        else:
            strength = "Tipis (hampir seimbang)"

        result_letters.append(winner)
        dichotomy_results[dich_key] = {
            "percentages": {pole_a: pct_a, pole_b: pct_b},
            "winner": winner,
            "winner_percentage": winner_pct,
            "strength": strength,
            "labels": dichotomies[dich_key]["labels"],
        }

    mbti_type = "".join(result_letters)
    profile = data["types"][mbti_type]

    return {
        "type": mbti_type,
        "dichotomy_results": dichotomy_results,
        "profile": profile,
        "note": data["note"],
        "career_disclaimer": data["career_disclaimer"],
        "famous_examples_disclaimer": data["famous_examples_disclaimer"],
    }


def format_profile_text(result):
    """Format hasil score_responses menjadi teks ringkas untuk dikirim via bot."""
    t = result["type"]
    profile = result["profile"]
    lines = [f"Tipe kepribadian kamu: *{t} - {profile['title']}*\n", profile["summary"], ""]

    lines.append("Rincian tiap dimensi:")
    for dich_key, dr in result["dichotomy_results"].items():
        winner = dr["winner"]
        pct = dr["percentages"][winner]
        label = dr["labels"][winner]
        lines.append(f"- {label}: {pct}% ({dr['strength']})")

    lines.append("\nKekuatan:")
    for s in profile["strengths"]:
        lines.append(f"+ {s}")

    lines.append("\nArea pengembangan:")
    for g in profile["growth_areas"]:
        lines.append(f"- {g}")

    lines.append("\nSaran karier yang mungkin cocok:")
    lines.append(", ".join(profile["careers"]))
    lines.append(f"({result['career_disclaimer']})")

    lines.append("\nSering diasosiasikan dengan tokoh/karakter:")
    lines.append(", ".join(profile["famous_examples"]))
    lines.append(f"({result['famous_examples_disclaimer']})")

    lines.append(f"\nCatatan: {result['note']}")
    return "\n".join(lines)


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    items = get_session_items()
    print(f"Total item: {len(items)}")
    simulated = [random.randint(0, 4) for _ in items]
    result = score_responses(items, simulated)
    print(format_profile_text(result))

    # Validasi: semua 16 kombinasi tipe harus valid & lengkap
    data = load_mbti_data()
    for t, profile in data["types"].items():
        assert len(t) == 4, t
        for key in ("title", "summary", "strengths", "growth_areas", "careers", "famous_examples"):
            assert profile.get(key), f"{t} missing {key}"
    print(f"\nSemua {len(data['types'])} tipe tervalidasi lengkap.")

    # Validasi: setiap item punya persis 5 opsi dengan bobot 0..1 dan jumlah=1
    for item in data["items"]:
        assert len(item["options"]) == 5, item["id"]
        for opt in item["options"]:
            total_w = sum(opt["weights"].values())
            assert abs(total_w - 1.0) < 1e-6, f"{item['id']}: bobot tidak jumlah 1 -> {opt}"
    print("Semua 60 soal punya 5 opsi dengan bobot yang benar (jumlah = 1.0).")
