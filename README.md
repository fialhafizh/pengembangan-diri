# Pengembangan Diri: Latihan Tes Potensi & CPNS

**Situs:** https://fialhafizh.github.io/pengembangan-diri/

Website latihan statis (GitHub Pages) yang bisa dibuka di HP maupun laptop, tanpa akun dan tanpa papan skor. Riwayat soal dan sesi yang belum selesai disimpan di perangkat masing-masing, dan situs tetap bisa dibuka offline setelah kunjungan pertama (PWA, bisa ditambahkan ke layar utama).

## Fitur
- **Latihan per bidang** (30 soal, mudah sampai sulit, pembahasan setelah tiap jawaban): verbal, numerik, figural, memori, Sejarah & PKN, pengetahuan umum (termasuk tebak bendera), IPA.
- **Tes IQ** gaya TIU: 35 soal (verbal 12, numerik 12, figural 11) dengan peta kekuatan per domain.
- **Latihan CPNS (SKD)**:
  - Simulasi gaya CAT: SKD lengkap (TWK 30 + TIU 35, 60 menit), TWK saja (30 menit), TIU saja (35 menit).
  - Pindah nomor bebas, tanda ragu-ragu, dan timer yang tetap berjalan walau halaman dimuat ulang.
  - Skor benar ×5, dengan ambang batas TWK 65 dan TIU 80.
  - Latihan per topik (15 soal) dengan pembahasan yang langsung terbuka.
  - Pembahasan per opsi, langkah penyelesaian, cara mengingat, kartu materi, dan peta kekuatan per topik.
- **Tes kepribadian**: DISC (20 pertanyaan) dan MBTI (60 pertanyaan).

## Struktur
- `web/`: aplikasi web (Vite + React + TypeScript + Tailwind). Bank soal berbentuk JSON di `web/public/data/`.
- `tools/export_web/`: mengekspor bank soal dan generator Python ke JSON untuk web.
- `.github/workflows/pages.yml`: setiap push ke `main` otomatis menjalankan tes, build, lalu terbit ke GitHub Pages.
- `bot/`, `dashboard/`, `generators/`, `data/`, `db/`: versi lama (bot Telegram + Flask) sekaligus sumber soal.

## Menjalankan web secara lokal
```bash
npm --prefix web ci
npm --prefix web run dev        # http://localhost:5173/pengembangan-diri/
npm --prefix web test -- --run  # tes
```

## Memperbarui bank soal
Setelah mengubah `data/` atau generator, ekspor ulang data, lalu commit hasilnya:
```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt     # Windows
.venv/Scripts/python tools/export_web/export_all.py web/public/data
.venv/Scripts/python -m pytest tools/export_web   # cek hasil ekspor
```
Hasil ekspor selalu sama untuk sumber yang sama (seed tetap). Kalau hanya ingin mengekspor satu bagian, tambahkan `--only cpns` (atau `gk`, `figural`, `personality`, dan seterusnya).

## Versi Flask + bot Telegram (opsional, lokal)
Versi lama masih bisa dijalankan di komputer sendiri:
```bash
cp .env.example .env                            # isi TELEGRAM_BOT_TOKEN bila ingin bot ikut jalan
.venv/Scripts/python run.py                     # dashboard: http://localhost:5000
```
