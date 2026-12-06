import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")

# key kategori -> (label tampilan, nama file JSON statis atau None jika di-generate)
_STANDARD_FIXED = {"fixed": True, "fixed_count": 30, "fixed_difficulty": "campuran"}

CATEGORIES = {
    "gk": {"label": "Pengetahuan Umum", "file": "general_knowledge.json", "type": "hybrid", "generator": "geography", "icon": "🌍", "desc": "Seputar geografi, negara, ibu kota, dan bendera dunia, plus wawasan Indonesia.", **_STANDARD_FIXED},
    "ipa": {"label": "IPA Dasar", "file": "ipa_dasar.json", "type": "static", "icon": "🧪", "desc": "Konsep dasar biologi dan kimia, termasuk tabel periodik unsur.", **_STANDARD_FIXED},
    "verbal": {"label": "Verbal Reasoning", "file": "verbal_reasoning.json", "type": "static", "icon": "💬", "desc": "Mengasah kepekaan bahasa lewat sinonim, antonim, dan analogi kata.", **_STANDARD_FIXED},
    "math": {"label": "Matematika/Logika", "file": "math_logic.json", "type": "hybrid", "generator": "math_logic", "icon": "🔢", "desc": "Aritmatika, deret angka, sandi, dan soal logika berpikir.", **_STANDARD_FIXED},
    "figural": {"label": "Figural/Spasial", "file": None, "type": "generated_image", "icon": "🧩", "desc": "Melatih kepekaan pola lewat rotasi bentuk dan mencari gambar yang berbeda sendiri.", **_STANDARD_FIXED},
    "sejarah_pkn": {"label": "Sejarah Indonesia & PKN", "file": "sejarah_pkn.json", "type": "static", "icon": "📜", "desc": "Menyusuri sejarah Indonesia dari kerajaan kuno sampai reformasi, dilengkapi materi PKN.", **_STANDARD_FIXED},
    "memori": {
        "label": "Latihan Memori", "file": None, "type": "generated_study", "generator": "memory",
        "icon": "🗃️", "desc": "Delapan cara berbeda melatih daya ingat: hafalkan dulu, baru dijawab.",
        **_STANDARD_FIXED,
    },
    "personality": {"label": "Tes Kepribadian (DISC)", "file": None, "type": "personality", "icon": "🧭", "desc": "Profil kepribadian, tanpa skor benar/salah"},
    "mbti": {"label": "Tes MBTI (16 Tipe Kepribadian)", "file": None, "type": "mbti", "icon": "🧬", "desc": "Tipe kepribadian, saran karier & tokoh terkait"},
    "iq": {
        "label": "Tes IQ (TIU-style)", "file": None, "type": "combined", "fixed": True,
        "sources": ["verbal", "math", "figural"],
        "fixed_count": 35, "fixed_difficulty": "campuran",
        "icon": "🧠",
        "desc": (
            "Format mengikuti TIU (Tes Intelegensia Umum) yang dipakai di seleksi CPNS/BUMN: "
            "35 soal, 3 domain (Verbal, Numerik, Figural), tanpa pilihan kesulitan/jumlah soal."
        ),
    },
}

# Peta subkategori -> domain, dipakai untuk membangun matriks hasil per domain
# pada Tes IQ gabungan (lihat bot/question_bank.py: compute_domain_matrix).
# Dijaga eksplisit (bukan introspeksi ke modul generator) supaya mudah diverifikasi.
DOMAIN_SUBCATEGORIES = {
    "gk": [
        "benua_samudra", "danau_terluas", "gunung_tertinggi", "gurun_terluas", "hutan_terluas",
        "ibu_kota", "negara_fakta", "sejarah_dunia", "sungai_terpanjang",
        "ibu_kota_dunia", "kota_terbesar", "plat_nomor", "provinsi_indonesia", "tebak_bendera",
    ],
    "ipa": ["biologi_umum", "nama_latin_hewan", "nama_latin_tumbuhan", "nomor_atom", "rumus_kimia"],
    "verbal": ["analitika", "analogi", "antonim", "pengelompokan_kata", "silogisme", "sinonim"],
    "math": ["aritmatika", "aritmatika_cerita", "deret_angka", "logika_cerita", "logika_perbandingan", "sandi"],
    "figural": ["ganjil_beda", "pola_jumlah", "rotasi"],
}

# batas waktu per soal (detik) berdasarkan tingkat kesulitan -- tiap soal
# tetap membawa tag kesulitannya sendiri (dipakai di sini & ditampilkan di
# UI) walau semua sesi sekarang selalu "campuran" (lihat CATEGORIES di atas).
TIME_LIMITS = {
    "mudah": 30,
    "sedang": 45,
    "sulit": 60,
    "campuran": 45,
}
