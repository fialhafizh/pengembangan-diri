"""Parser arsip soal CPNS (teks hasil ekstraksi PDF) -> kandidat soal JSON.

Pemakaian:
    python tools/cpns_import/parse_sources.py <folder_txt> <output.json>

Alur:
1. Bersihkan footer/penanda halaman.
2. Pisahkan wilayah "soal" dan wilayah "kunci jawaban".
3. Soal dikelompokkan per bab (nomor kembali ke 1 = bab baru); kunci juga.
4. Bab soal ke-k dipasangkan dengan bab kunci ke-k.
Verifikasi kunci-vs-pembahasan dilakukan terpisah (verify.py) -- file ini
hanya mengumpulkan kandidat apa adanya.
"""
import json
import os
import re
import sys

NOISE_PATTERNS = [
    r"^=== page \d+",
    r"^XCOM/SEBELAHKAMPUS\s*[•·]?\s*$",
    r"Arsip Latihan Soal CPNS 2026.*Halaman \d+",
    r"^Halaman \d+ dari \d+",
    r"^\d{2}(_\d{2})* Arsip Latihan Soal CPNS 2026 [—-] XCOM",
]
NOISE_RE = [re.compile(p) for p in NOISE_PATTERNS]
TABLE_HEADER = {
    "no", "no.", "subtes", "kunci", "kunci / bobot skor", "intisari pembahasan",
    "kunci / urutan skor", "pembahasan", "sub-materi", "kunci jawaban",
}

Q_START = re.compile(r"^(\d{1,3})\.\s+(\S.*)$")
Q_SOAL = re.compile(r"^(?:Soal(?:\s+No\.)?|Nomor)\s+0*(\d{1,3})\s*$|^(\d{1,3})\.?$", re.I)
OPT = re.compile(r"^([A-E])\.\s*(.*)$")
LONE_LETTER = re.compile(r"^([A-E])\.\s*$")
FOOTER_TAIL = re.compile(r"\s*\d{2}(?:_\d{2})*\s+Arsip Latihan Soal CPNS.*$|\s*XCOM/SEBELAHKAMPUS.*$|\s*SOAL \d+\s*•.*$")
DIFF_WORDS = {"mudah", "sedang", "sulit", "hots", "sulit/hots", "sangat sulit"}

KEY_HDR = re.compile(r"(KUNCI JAWABAN|^Kunci Jawaban\s*&|^Kunci Jawaban [—-])")
KEY_HDR_EXCLUDE = re.compile(r"(?i)(tersedia|dilengkapi|disertai|di setiap|di bagian akhir)")
BAB_HDR = re.compile(r"^BAB\s+\d+\s*[—–-]")
SEC_TWK = re.compile(r"(?i)(tes wawasan kebangsaan|\(twk\b|bagian i\b.*twk)")
SEC_TIU = re.compile(r"(?i)(tes intelegensi|tes inteligensi|\(tiu\b|bagian ii\b.*tiu)")
SEC_TKP = re.compile(r"(?i)(karakteristik pribadi|\(tkp\b|bagian iii\b.*tkp)")

K_INLINE = re.compile(r"^(\d{1,3})\.\s+([A-E])(?:\s+(TWK|TIU|TKP)\b|\s*$)")
K_JAWABAN = re.compile(r"^(\d{1,3})\.\s*\[(TWK|TIU|TKP)\]\s*Jawaban:\s*([A-E])\s*[—–-]?\s*(.*)$")
K_NO = re.compile(r"^No\.\s*(\d{1,3})(?:\s*:\s*(?:Opsi\s+)?([A-E])\b.*|\s*(?:\(.*\))?\s*)$")
K_KUNCI = re.compile(r"^Kunci:\s*([A-E])\b")
K_NUM = re.compile(r"^(\d{1,3})\.?$")
K_LETTER = re.compile(r"^([A-E])(?:$|[\s.(:])(.*)$")


def clean_lines(text):
    out = []
    for raw in text.splitlines():
        line = raw.strip().replace(" ", " ")
        if not line:
            continue
        if any(r.search(line) for r in NOISE_RE):
            continue
        out.append(line)
    return out


def is_key_header(line):
    return bool(KEY_HDR.search(line)) and not KEY_HDR_EXCLUDE.search(line)


def section_of(line):
    if len(line) > 160:
        return None
    if SEC_TKP.search(line) and ("BAGIAN" in line.upper() or "TKP" in line):
        return "TKP"
    if SEC_TIU.search(line) and ("BAGIAN" in line.upper() or "TIU" in line):
        return "TIU"
    if SEC_TWK.search(line) and ("BAGIAN" in line.upper() or "TWK" in line):
        return "TWK"
    return None


# ---------------------------------------------------------------- soal

def _finish_question(q):
    """Ubah blok baris mentah jadi stem + opsi. Return None kalau gagal."""
    lines = q.pop("lines")
    stem, options, cur = [], [], None
    for ln in lines:
        m = OPT.match(ln)
        if m and len(options) < 5 and m.group(1) == "ABCDE"[len(options)]:
            options.append(m.group(2).strip())
            cur = len(options) - 1
            continue
        if cur is None:
            stem.append(ln)
        else:
            options[cur] = (options[cur] + " " + ln).strip()
    if len(options) != 5 or not all(options):
        # format tanpa huruf: opsi = 5 baris sesudah kalimat tanya terakhir
        plain = [ln for ln in lines if not LONE_LETTER.match(ln) and ln not in ("A.", "B.", "C.", "D.", "E.")]
        cut = None
        for i, ln in enumerate(plain):
            if ln.rstrip().endswith(("...", "…", "?", ":")):
                cut = i
        if cut is None or len(plain) - cut - 1 != 5:
            return None
        stem, options = plain[: cut + 1], plain[cut + 1:]
    q["question"] = re.sub(r"\s+", " ", " ".join(stem)).strip()
    q["options"] = [FOOTER_TAIL.sub("", re.sub(r"\s+", " ", o)).strip() for o in options]
    return q if q["question"] else None


def parse_questions(lines):
    babs, cur_bab, cur_q = [], [], None
    section, last_n, pending_soal = None, 0, None

    def close_q():
        nonlocal cur_q
        if cur_q is not None:
            done = _finish_question(cur_q)
            if done:
                cur_bab.append(done)
        cur_q = None

    def start_q(n, first_text, sec):
        nonlocal cur_q, cur_bab, last_n
        close_q()
        if n == 1 and last_n >= 20:
            babs.append(cur_bab)
            cur_bab = []
        last_n = n
        cur_q = {"n": n, "section": sec, "lines": [first_text] if first_text else [], "difficulty": None, "topic": None}

    for line in lines:
        sec = section_of(line)
        if sec:
            section = sec
            close_q()
            continue
        m = Q_SOAL.match(line)
        if m:
            n = int(m.group(1) or m.group(2))
            if n == last_n + 1 or (n == 1 and last_n >= 20) or last_n == 0:
                start_q(n, None, section)
                pending_soal = 2  # dua baris berikut biasanya label materi & tingkat
                continue
        m = Q_START.match(line)
        if m:
            n = int(m.group(1))
            if n == last_n + 1 or (n == 1 and (last_n >= 20 or last_n == 0)):
                start_q(n, m.group(2), section)
                pending_soal = None
                continue
        if cur_q is None:
            continue
        if pending_soal:
            low = line.lower()
            if low in DIFF_WORDS:
                cur_q["difficulty"] = "sulit" if "sulit" in low or "hots" in low else low
                pending_soal -= 1
                continue
            if len(line) < 60 and not line.endswith((".", "?", "...")) and cur_q["topic"] is None and not cur_q["lines"]:
                cur_q["topic"] = line
                pending_soal -= 1
                continue
            pending_soal = None
        cur_q["lines"].append(line)
    close_q()
    if cur_bab:
        babs.append(cur_bab)
    return babs


# ---------------------------------------------------------------- kunci

def parse_keys(lines):
    babs, cur = [], {}
    i, n_lines = 0, len(lines)

    def put(n, letter, sub, expl):
        nonlocal cur
        if n in cur:
            old = cur[n]
            if old["answer"] == letter and not old["explanation"] and expl:
                old["explanation"] = expl
                return
            if n == 1 or old["explanation"]:
                babs.append(cur)
                cur = {}
        cur[n] = {"answer": letter, "subtest": sub, "explanation": expl}

    while i < n_lines:
        line = lines[i]
        m = K_NO.match(line)
        if m:
            n, letter, j = int(m.group(1)), m.group(2), i + 1
            if not letter and j < n_lines:
                km = K_KUNCI.match(lines[j])
                if km:
                    letter, j = km.group(1), j + 1
            if letter:
                expl = []
                while j < n_lines and not K_NO.match(lines[j]) and not is_key_header(lines[j]):
                    if not re.match(r"^\(.*\)$", lines[j]):
                        expl.append(re.sub(r"^\[[^\]]*\]\s*", "", lines[j]))
                    j += 1
                put(n, letter, None, " ".join(expl).strip())
                i = j; continue
        m = K_JAWABAN.match(line)
        if m:
            expl = [m.group(4)]
            j = i + 1
            while j < n_lines and not K_JAWABAN.match(lines[j]) and not is_key_header(lines[j]):
                expl.append(lines[j]); j += 1
            put(int(m.group(1)), m.group(3), m.group(2), " ".join(expl).strip())
            i = j; continue
        m = K_INLINE.match(line)
        if m:
            put(int(m.group(1)), m.group(2), m.group(3), "")
            i += 1; continue
        m = K_NUM.match(line)
        if m and 1 <= int(m.group(1)) <= 110:
            n = int(m.group(1))
            sub, j, letter, rest = None, i + 1, None, ""
            for _ in range(3):
                if j >= n_lines:
                    break
                lm = K_LETTER.match(lines[j])
                if lm:
                    letter, rest = lm.group(1), lm.group(2).strip()
                    j += 1
                    break
                if len(lines[j]) < 45:
                    sub = (sub + " " + lines[j]) if sub else lines[j]
                    j += 1
                else:
                    break
            if letter:
                expl = []
                if rest and not rest.startswith("("):
                    expl.append(rest)  # mis. "B. Patriotisme ..." -> teks opsi ikut disimpan
                while j < n_lines:
                    nxt = lines[j]
                    if K_NUM.match(nxt) and j + 1 < n_lines and (K_LETTER.match(lines[j + 1]) or len(lines[j + 1]) < 45):
                        break
                    if is_key_header(nxt) or nxt.lower() in TABLE_HEADER:
                        j += 1
                        if is_key_header(nxt):
                            break
                        continue
                    expl.append(nxt); j += 1
                put(n, letter, sub, " ".join(expl).strip())
                i = j; continue
        i += 1
    if cur:
        babs.append(cur)
    return babs


# ---------------------------------------------------------------- file

def split_regions(lines):
    q_lines, k_lines, mode = [], [], "q"
    for idx, line in enumerate(lines):
        if is_key_header(line):
            mode = "k"
            continue
        if mode == "k" and (BAB_HDR.match(line) or (section_of(line) == "TWK" and "BAGIAN" in line.upper())):
            mode = "q"
        (q_lines if mode == "q" else k_lines).append(line)
    return q_lines, k_lines


def parse_file(path):
    text = open(path, encoding="utf-8").read()
    lines = clean_lines(text)
    q_lines, k_lines = split_regions(lines)
    q_babs = parse_questions(q_lines)
    k_babs = [b for b in parse_keys(k_lines) if len(b) >= 20]
    items = []
    name = os.path.basename(path)
    for b_idx, qb in enumerate(q_babs):
        keys = k_babs[b_idx] if b_idx < len(k_babs) else {}
        for q in qb:
            k = keys.get(q["n"])
            sec = q["section"]
            if k and k.get("subtest"):
                for s in ("TWK", "TIU", "TKP"):
                    if s in k["subtest"]:
                        sec = s
            q.update({
                "source": name, "bab_index": b_idx, "section": sec,
                "key": k["answer"] if k else None,
                "source_explanation": k["explanation"] if k else "",
                "key_subtest": k.get("subtest") if k else None,
            })
            items.append(q)
    return items, len(q_babs), len(k_babs)


def main():
    src, out = sys.argv[1], sys.argv[2]
    all_items = []
    for f in sorted(os.listdir(src)):
        if not f.endswith(".txt") or not re.match(r"^(\d|Arsip)", f):
            continue
        items, nq, nk = parse_file(os.path.join(src, f))
        by = {}
        for it in items:
            by.setdefault(it["section"], [0, 0])
            by[it["section"]][0] += 1
            if it["key"]:
                by[it["section"]][1] += 1
        print(f"{f[:55]:55s} babQ={nq:2d} babK={nk:2d} " + " ".join(f"{s}={a}/{b}" for s, (a, b) in sorted(by.items(), key=lambda x: str(x[0]))))
        all_items.extend(items)
    json.dump(all_items, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("TOTAL", len(all_items))


if __name__ == "__main__":
    main()
