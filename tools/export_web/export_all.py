"""Ekspor seluruh data untuk versi web.

    python tools/export_web/export_all.py web/public/data [--only math cpns ...]

Nama untuk --only: gk ipa verbal math sejarah_pkn memori figural cpns personality.
"""
import argparse
import datetime
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))


def _ensure_hash_seed():
    """Urutan set string Python bergantung PYTHONHASHSEED; beberapa generator
    lama memakai set untuk opsi. Jalankan ulang proses dengan seed tetap
    supaya ekspor deterministik."""
    if os.environ.get("PYTHONHASHSEED") != "0":
        env = dict(os.environ, PYTHONHASHSEED="0")
        sys.exit(subprocess.run([sys.executable, *sys.argv], env=env).returncode)


def main(out_dir, only=None):
    sys.path[:0] = [HERE, ROOT]
    from export_cpns import export_cpns
    from export_figural import export_figural
    from export_general import export_all_general
    from export_personality import export_personality

    counts = export_all_general(out_dir, only)
    if not only or "figural" in only:
        counts.update(export_figural(out_dir))
    if not only or "cpns" in only:
        counts.update(export_cpns(out_dir))
    if not only or "personality" in only:
        counts.update(export_personality(out_dir))
    manifest_path = os.path.join(out_dir, "manifest.json")
    manifest = {"counts": {}}
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            manifest = json.load(f)
    manifest["counts"].update(counts)
    manifest["generatedAt"] = datetime.date.today().isoformat()
    manifest["version"] = manifest["generatedAt"]
    with open(manifest_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    return counts


if __name__ == "__main__":
    _ensure_hash_seed()
    p = argparse.ArgumentParser()
    p.add_argument("out_dir")
    p.add_argument("--only", nargs="*")
    a = p.parse_args()
    for k, v in main(a.out_dir, a.only).items():
        print(f"{k}: {v}")
