"""Modul tes kepribadian non-skor (model DISC sederhana).

Berbeda dari kategori lain, di sini tidak ada jawaban benar/salah.
Hasil akhirnya berupa profil kecenderungan gaya kerja berdasarkan
proporsi pilihan pada tiap dimensi D/I/S/C.
"""
import json
import os
import random

_DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "personality.json")

_TRAITS = ["D", "I", "S", "C"]


def load_personality_data():
    with open(_DATA_PATH, encoding="utf-8") as f:
        return json.load(f)


def get_session_items(shuffle_options=True):
    """Ambil seluruh item, opsional acak urutan opsi tiap item (bukan urutan item)
    supaya posisi trait tidak selalu sama sehingga tidak mudah dihafal."""
    data = load_personality_data()
    items = json.loads(json.dumps(data["items"]))  # deep copy
    if shuffle_options:
        for item in items:
            random.shuffle(item["options"])
    return items


def score_responses(items, chosen_traits):
    """items: list item yang sudah ditampilkan ke user (hasil get_session_items).
    chosen_traits: list trait ('D'/'I'/'S'/'C') sesuai pilihan user per item, urutannya
    sejajar dengan `items`.

    Mengembalikan dict berisi hitungan, persentase, trait dominan, dan deskripsinya.
    """
    if len(chosen_traits) != len(items):
        raise ValueError("Jumlah jawaban tidak sesuai jumlah item")

    counts = {t: 0 for t in _TRAITS}
    for trait in chosen_traits:
        counts[trait] += 1

    total = len(chosen_traits)
    percentages = {t: round(counts[t] / total * 100) for t in _TRAITS}
    max_count = max(counts.values())
    dominant = [t for t in _TRAITS if counts[t] == max_count]

    data = load_personality_data()
    descriptions = data["trait_descriptions"]

    return {
        "counts": counts,
        "percentages": percentages,
        "dominant_traits": dominant,
        "dominant_descriptions": [descriptions[t] for t in dominant],
        "all_descriptions": descriptions,
    }


def format_profile_text(result):
    """Format hasil score_responses menjadi teks ringkas untuk dikirim via bot."""
    lines = ["Profil kecenderungan gaya kerja Anda:\n"]
    for t in _TRAITS:
        bar_len = round(result["percentages"][t] / 5)
        bar = "#" * bar_len
        lines.append(f"{t} ({result['all_descriptions'][t]['name']}): {result['percentages'][t]}% {bar}")

    lines.append("\nDimensi paling menonjol:")
    for desc in result["dominant_descriptions"]:
        lines.append(f"- {desc['name']}: {desc['description']}")

    lines.append(
        "\nCatatan: hasil ini bukan penilaian benar/salah, hanya gambaran "
        "kecenderungan gaya kerja yang bisa berbeda tergantung situasi."
    )
    return "\n".join(lines)


if __name__ == "__main__":
    items = get_session_items()
    print(f"Total item: {len(items)}")
    # simulasi jawaban acak untuk uji coba
    simulated = [random.choice(item["options"])["trait"] for item in items]
    result = score_responses(items, simulated)
    print(format_profile_text(result))
