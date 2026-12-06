"""Mengganti nama tokoh asing (pemain bola, tokoh anime, presiden AS, dll.)
di skenario soal impor dengan nama Indonesia yang netral, secara konsisten
di dalam satu soal (soal, opsi, dan pembahasan memakai pemetaan yang sama).

Daftar KEEP berisi kata berhuruf kapital yang BUKAN nama tokoh skenario
(kata umum di awal kalimat, nama tempat, istilah sejarah/kenegaraan) dan
harus dibiarkan apa adanya.
"""
import hashlib
import re

KEEP = set("""
Indonesia Pancasila Pilihlah Perhatikan Faktanya Dr Agustus Selasa Rabu Jumat Kamis Sabtu Minggu Senin
Oktober Memblokir Cermati Disempurnakan Perppu Bacalah Prof Kn Sishankamrata Sadar Jakarta Setia Belanda
Membicarakan Tuhan Italia Jepang Juni Juli Mpu Tantular Python Yogyakarta Ir Hum Makassar Ide Inggris Esa
Tipikor Perpres Anoa Si Mei Komcad Substitusi Tap Sentralisasi Surabaya Sebelahkampus Subtes Lanjutkan
Jaring Tinjauan Ekasila Kisi Penalaran Analitis Hindu Siwa Prolog Polri Bapak Indische Partij Hindia
Akibatnya Jumlahkan Tarsius Bekantan Anosmia Trisila Buddha Direktorat Sosio Wapres Cendrawasih Arab
Jayapura Gudeg Identifikasi Bandung Indo Katalis Beta Epsilon Delta Gamma Alpha Prancis Den Haag Roma
Milan Mengumumkan Islam Pasifik Kran Amati Manado Yurisprudensi Eliminasi Royen Roem Rusa Bawean Melati
Ambisi Rawon Rendang Kemenpanrb Soepomo Kalimantan Mohammad Hatta Mengapa Relativisme Kosmopolitanisme
Bukittinggi Maluku Eropa Rasionalisasi Walaupun Berdiam Penerbit Tokyo Ketidakpercayaan Pengambilalihan
Garuda Nopember Komodo Maleo Kasuari Viktimologi Sutasoma Kurangkan Palembang Semarang Mr Sekularisme
Douwes Dekker Tjipto Mangoenkoesoemo Suwardi Suryaningrat Tritura Malaysia Loyal Berhitung Ayah Yamin
Madura Drs Dia Pelumas Astagrata Astagatra Penggantian Majapahit Afrika Dasasila Notonagoro Asia Sukarni
Wikana Anemia Menginternalisasi Aristoteles Keharusan Ketiadaan Jong Java Sumatranen Bond Celebes Mengimbau
Palu Mendatangi Memarahi Mengonfirmasi September November Desember Januari Februari Maret April Intensitas
Eksklusivitas Indiers Menuruti Sumatra Sumatera Isolasionisme Kalikan Aceh Papua Proteksionisme Leksikograf
Rengasdengklok Babirusa Sulawesi Kuskus Permesta Dihapuskannya Kenanga Va Ph Soekarno Hatta Habibie
Megawati Prabowo Susilo Joko Soeharto Abdurrahman Wahid Bambang Yudhoyono Widodo Sjahrir Syahrir Linggarjati
Renville Kaliurang Baden Powell Ki Hajar Dewantara Budi Utomo Sarekat Muhammadiyah Taman Siswa Konstituante
Masyumi Nahdlatul Ulama Murba Golkar Irian Barat Timor Timur Dili Batavia Bogor Bali Lombok Ternate Tidore
Banten Mataram Demak Sriwijaya Kutai Tarumanegara Singasari Kediri Samudera Pasai Malaka Portugis Spanyol
Amerika Serikat Australia Uni Soviet Rusia Tiongkok Cina India Mesir Filipina Thailand Singapura Brunei
Dekrit Supersemar Nawacita Repelita Trikora Dwikora Ganefo Nasakom Manipol Usdek Jawa Hokokai Putera Peta
Heiho Seinendan Keibodan Fujinkai Chuo Sangi Gunseikanbu Dokuritsu Junbi Cosakai Inkai Gunseikan
""".split())

# Tokoh Indonesia yang dipakai sebagai karakter skenario (bukan sejarah):
# diganti hanya bila diawali sapaan, atau bila muncul di soal TIU.
LEADERS = {"Soekarno", "Hatta", "Habibie", "Megawati", "Prabowo", "Susilo", "Joko", "Soeharto", "Abdurrahman"}

POOL = """
Raka Pratama|Dimas Saputra|Nadia Putri|Fajar Nugroho|Sinta Maharani|Bagas Wicaksono|Laras Ayuningtyas
Yoga Permana|Tiara Anggraini|Rizky Ramadhan|Intan Permatasari|Galih Prasetyo|Ayu Lestari|Bima Aditya
Citra Kirana|Hendra Gunawan|Wulan Sari|Arif Hidayat|Dewi Kartika|Andi Firmansyah|Maya Safitri
Rendra Kusuma|Putri Handayani|Agus Setiawan|Rina Oktaviani|Yudha Pamungkas|Salsa Nabila|Irfan Maulana
Kartika Dewi|Teguh Santoso|Nisa Rahmawati|Bayu Herlambang|Fitri Wulandari|Damar Satria|Indah Puspita
Eko Wibowo|Rahma Aulia|Lukman Hakim|Sekar Arum|Wahyu Hidayat|Anisa Fitriani|Satria Nugraha|Melinda Sari
Gilang Ramadhan|Asih Purwanti|Faisal Akbar|Ratna Juwita|Adit Kurniawan|Yuni Astuti|Haris Munandar
Lestari Widya|Danu Prakoso|Novi Andriani|Rafi Alamsyah|Tari Puspasari|Imam Fauzi|Diah Ayu|Krisna Putra
Hanum Salsabila|Rudi Hartono|Mira Kumalasari|Arman Siregar|Rosa Simanjuntak|Made Wirawan|Komang Ayu
Ilham Nasution|Fera Lubis|Kevin Wijaya|Grace Tampubolon|Daeng Rahman|Andini Pasaribu|Tigor Harahap
Nyoman Sudarsa|Ketut Arimbawa|Fransiska Lopa|Yohanes Lewa|Marlina Taebenu|Ahmad Fauzan|Zahra Kamila
""".replace("\n", "|").split("|")
POOL = [p.strip() for p in POOL if p.strip()]

_CAND_RE = re.compile(r"\b[A-Z][a-z]+(?:[ ]+(?:(?:de|van|del|di|da|von)[ ]+)?[A-Z][a-z]+){0,2}\b")
_GREET_RE = re.compile(r"\b(Pak|Bu|Bapak|Ibu|Sdr\.|Saudara|Saudari)\s+(" + "|".join(LEADERS) + r")\b")


def build_blacklist(candidate_lines):
    """candidate_lines: baris 'N Nama' hasil name_candidates.py."""
    black = set()
    for line in candidate_lines:
        parts = line.strip().split(" ", 1)
        if len(parts) != 2 or not parts[0].isdigit() or int(parts[0]) < 2:
            continue
        words = parts[1].split()
        if any(w in KEEP for w in words):
            continue
        black.add(parts[1])
        black.update(w for w in words if w[0].isupper() and len(w) > 2)
    return black


def _pick(seed, used_first):
    """Nama dari POOL yang nama depannya belum dipakai di soal ini."""
    h = int(hashlib.md5(seed.encode("utf-8")).hexdigest(), 16)
    for k in range(len(POOL)):
        cand = POOL[(h + k) % len(POOL)]
        if cand.split()[0] not in used_first:
            return cand
    return POOL[h % len(POOL)]


_POOL_FIRST = {p.split()[0] for p in POOL}


def replace_names(texts, blacklist, section):
    """texts: list string (soal, opsi..., pembahasan). Return list baru.

    Setiap nama sumber yang berbeda dipetakan ke nama depan yang BERBEDA,
    diganti dalam satu kali lintasan (tidak berantai), dan tidak bentrok
    dengan nama POOL yang sudah ada di teks aslinya.
    """
    joined = "\n".join(t or "" for t in texts)
    found = set()
    for m in _CAND_RE.finditer(joined):
        words = m.group(0).split()
        while len(words) > 1 and words[0] not in blacklist:
            words = words[1:]
        s = " ".join(words)
        if s in blacklist or all(w in blacklist for w in words):
            found.add(s)
        elif len(words) > 1 and any(w in blacklist for w in words) and not any(w in KEEP for w in words):
            found.add(s)
        else:
            found.update(w for w in words if w in blacklist)
    if section == "TIU":
        found.update(w for w in LEADERS if re.search(r"\b" + w + r"\b", joined))
    # nama POOL yang sudah ada di teks dan TIDAK akan diganti -> jangan dipakai lagi
    replaced_words = {w for s in found for w in s.split()}
    used_first = {w for w in re.findall(r"\b[A-Z][a-z]+\b", joined) if w in _POOL_FIRST and w not in replaced_words}
    mapping, part_map = {}, {}
    for s in sorted(found, key=lambda x: (-len(x.split()), -len(x), x)):
        words = s.split()
        if len(words) > 1:
            full = _pick(s, used_first)
            used_first.add(full.split()[0])
            mapping[s] = full
            for w in words:
                part_map.setdefault(w, full.split()[0])
        elif s not in part_map:
            full = _pick(s, used_first)
            used_first.add(full.split()[0])
            part_map[s] = full.split()[0]
    mapping.update({k: v for k, v in part_map.items() if k not in mapping})
    greet = {}
    pattern = re.compile(r"\b(" + "|".join(re.escape(k) for k in sorted(mapping, key=len, reverse=True)) + r")\b") if mapping else None

    def greet_sub(m):
        name = m.group(2)
        if name not in greet:
            greet[name] = mapping.get(name) or _pick(name, used_first).split()[0]
            used_first.add(greet[name].split()[0])
        return m.group(1) + " " + greet[name].split()[0]

    def apply(t):
        if not t:
            return t
        t = _GREET_RE.sub(greet_sub, t)
        if pattern:
            t = pattern.sub(lambda m: mapping[m.group(1)], t)
        # rapikan glitch sumber "Xavi Xavi" -> satu nama (hanya pengulangan identik)
        t = re.sub(r"\b([A-Z][a-z]+)(?: \1\b)+", r"\1", t)
        # sisa partikel nama asing di depan nama baru: "Del Agus" / "De Adit" -> "Agus" / "Adit"
        t = re.sub(r"\b(?:De|Del|Van|Von|Da|Dos|Di|Le|La|Mc) (?=(?:%s)\b)" % "|".join(_POOL_FIRST), "", t)
        return t

    return [apply(t) for t in texts]
