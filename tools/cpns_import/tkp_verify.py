"""Cek kewajaran bobot skor TKP dengan kosakata sikap.

Opsi yang berisi sikap negatif (menolak, membiarkan, menyebarkan diam-diam,
marah, menunda ...) seharusnya berskor rendah, dan opsi yang proaktif,
sesuai prosedur, dan kolaboratif berskor tinggi. Korelasi peringkat (Spearman)
antara skor kosakata dan bobot dari arsip dipakai untuk menolak soal yang
bobotnya acak atau tertukar.
"""
import re

NEG = [
    r"menolak", r"membiarkan", r"mengabaikan", r"tidak peduli", r"acuh", r"diam saja", r"pura-pura",
    r"marah", r"membentak", r"menegur keras", r"memarahi", r"menyalahkan", r"mengeluh", r"protes",
    r"menyebarkan", r"memviralkan", r"media sosial", r"diam-diam", r"merekam", r"mempermalukan",
    r"menunda", r"nanti saja", r"besok", r"kembali (besok|lain)", r"menyerahkan (sepenuhnya )?kepada",
    r"menghindar", r"menjauhi", r"keluar dari", r"mengundurkan diri", r"meninggalkan", r"berhenti",
    r"menerima (uang|imbalan|hadiah|pemberian)", r"\bsuap\b", r"pungutan", r"titipan", r"mendahulukan (kenalan|kerabat|teman)",
    r"menyetujui begitu saja", r"menuruti", r"ikut(-ikutan)?", r"hanya mengerjakan", r"seadanya", r"asal",
    r"menyuruh", r"meminta (orang lain|rekan) (untuk )?menggantikan", r"melaporkan .*tanpa", r"mengancam",
    r"tidak (mau|ingin|perlu|bersedia)", r"enggan", r"malas", r"memaksakan", r"memaksa", r"menutup",
]
POS = [
    r"sesuai (prosedur|sop|aturan|ketentuan|standar)", r"berkoordinasi", r"koordinasi", r"berdiskusi", r"musyawarah",
    r"membantu", r"menjelaskan", r"solusi", r"empati", r"ramah", r"sopan", r"tenang", r"objektif", r"terbuka",
    r"proaktif", r"inisiatif", r"inovasi", r"inovatif", r"evaluasi", r"memperbaiki", r"meningkatkan",
    r"melaporkan .*(atasan|pihak berwenang|saluran resmi|inspektorat)", r"menolak (pemberian|gratifikasi|suap|imbalan)",
    r"melayani", r"prioritas", r"segera", r"tuntas", r"bertanggung jawab", r"profesional", r"integritas",
    r"menghargai", r"menghormati", r"toleransi", r"keberagaman", r"persatuan", r"kolaborasi", r"bekerja sama",
    r"mempelajari", r"belajar", r"pelatihan", r"memanfaatkan (teknologi|aplikasi|sistem)", r"digital", r"keamanan data",
    r"meluruskan", r"klarifikasi", r"memverifikasi", r"cek fakta", r"mendengarkan", r"transparan", r"akuntabel",
]
NEG_RE = [re.compile(p, re.I) for p in NEG]
POS_RE = [re.compile(p, re.I) for p in POS]


def lexical(option):
    o = option.lower()
    pos = sum(1 for r in POS_RE if r.search(o))
    neg = sum(1 for r in NEG_RE if r.search(o))
    # "menolak pemberian/suap" positif: jangan dihitung negatif dua kali
    if re.search(r"menolak (pemberian|gratifikasi|suap|imbalan)", o):
        neg -= 1
    return pos - 1.5 * neg + min(len(o), 220) / 220  # opsi lebih rinci sedikit lebih tinggi


def _ranks(xs):
    order = sorted(range(len(xs)), key=lambda i: xs[i])
    r = [0.0] * len(xs)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and xs[order[j + 1]] == xs[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2
        i = j + 1
    return r


def spearman(a, b):
    ra, rb = _ranks(a), _ranks(b)
    ma, mb = sum(ra) / len(ra), sum(rb) / len(rb)
    cov = sum((x - ma) * (y - mb) for x, y in zip(ra, rb))
    va = sum((x - ma) ** 2 for x in ra) ** 0.5
    vb = sum((y - mb) ** 2 for y in rb) ** 0.5
    return cov / (va * vb) if va and vb else 0.0


def plausibility(options, scores):
    """Korelasi skor kosakata vs bobot arsip, dan apakah opsi berskor 5 tidak
    termasuk yang paling negatif."""
    lex = [lexical(o) for o in options]
    rho = spearman(lex, scores)
    best = scores.index(max(scores))
    best_ok = lex[best] > min(lex)
    return rho, best_ok
