"""Daftar kandidat nama orang di skenario soal: kata berhuruf kapital yang
bentuk huruf kecilnya tidak pernah muncul di korpus (jadi bukan kata umum).
Dipakai names.build_blacklist(); bisa juga dijalankan langsung untuk audit:
    python name_candidates.py parsed.json [jumlah]
"""
import collections
import json
import re
import sys

_SEQ = re.compile(r"\b[A-Z][a-z]+(?:\s+(?:de|van|del|di|da|von)?\s*[A-Z][a-z]+){0,2}\b")


def candidates(items):
    texts = []
    for it in items:
        if it.get("section") in ("TWK", "TIU"):
            texts.append(it["question"])
            texts.extend(it["options"])
            texts.append(it.get("source_explanation") or "")
    corpus = " \n ".join(texts)
    lower_words = set(re.findall(r"\b[a-z][a-z\-]+\b", corpus))
    upper_words = set(re.findall(r"\b[A-Z]{3,}\b", corpus))  # istilah yang ditulis KAPITAL semua bukan nama
    seq = collections.Counter(_SEQ.findall(corpus))
    # hitung kemunculan di TENGAH kalimat; kata yang hanya muncul di awal kalimat bukan nama
    mid = collections.Counter(m.group(1) for m in re.finditer(r"[a-z,;)]\s+(" + _SEQ.pattern + r")", corpus))
    cand = collections.Counter()
    for s, n in seq.items():
        words = [w for w in s.split() if w[0].isupper()]
        if any(w.lower() in lower_words or w.upper() in upper_words for w in words):
            continue
        if mid[s] == 0 and len(words) == 1:
            continue
        cand[s] += n
    return [f"{n} {s}" for s, n in cand.most_common()]


if __name__ == "__main__":
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    limit = int(sys.argv[2]) if len(sys.argv) > 2 else 400
    print("\n".join(candidates(data)[:limit]))
