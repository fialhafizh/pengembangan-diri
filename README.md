# Pengembangan Diri: Latihan Tes Potensi & CPNS

**Situs:** https://fialhafizh.github.io/pengembangan-diri/

Website latihan statis (GitHub Pages) yang bisa dibuka di HP maupun laptop, tanpa akun dan tanpa papan skor. Riwayat soal dan sesi yang belum selesai disimpan di perangkat masing-masing, dan situs tetap bisa dibuka offline setelah kunjungan pertama (PWA, bisa ditambahkan ke layar utama).

## Fitur
- **Latihan per bidang** (30 soal, mudah sampai sulit, pembahasan setelah tiap jawaban): verbal, numerik, figural, memori, Sejarah & PKN, pengetahuan umum (termasuk tebak bendera), IPA.
- **Tes IQ** gaya TIU: 35 soal (verbal 12, numerik 12, figural 11) dengan peta kekuatan per domain.
- **Latihan CPNS (SKD)**:
  - Simulasi gaya CAT: SKD lengkap (TWK 30 + TIU 35 + TKP 45, 100 menit), TWK saja (30 menit), TIU saja (35 menit), TKP saja (40 menit).
  - Pindah nomor bebas, tanda ragu-ragu, dan timer yang tetap berjalan walau halaman dimuat ulang.
  - TWK/TIU: benar ×5; TKP: tiap opsi berbobot 1–5. Ambang batas TWK 65, TIU 80, TKP 166.
  - TIU berstandar tinggi: ±60% soal tiap subtopik TIU diambil dari tingkat sulit. Ada 900 soal sulit hasil generator (`generators/tiu_kecukupan.py`, `tiu_sandi.py`, `tiu_logika.py`) dengan kunci yang dihitung otomatis, terdiri dari kecukupan data A–E, persandian bertingkat (selang-seling, geseran bertambah, dibalik, tukar pasangan, cermin, kata kunci, sandi angka; dicek tidak ambigu), dan logika matematika (angka satuan, operasi buatan, inklusi-eksklusi, kombinasi bersyarat, keran, campuran, fungsi komposisi, posisi duduk). Ada juga 360 soal figural sangat sulit dengan 5 opsi (`generators/figural_sulit.py`): seri 4 atribut, matriks 3×3, analogi transformasi, dan gambar cermin.
  - Bank TKP ±1.190 soal di enam aspek (pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, anti radikalisme): 36 soal susunan sendiri dengan alasan per opsi, sisanya dari arsip latihan yang bobotnya dibaca dari kunci dan dicek kewajarannya (`tools/cpns_import/build_tkp.py`).
  - Latihan per topik (15 soal) dengan pembahasan yang langsung terbuka.
  - Pembahasan per opsi, langkah penyelesaian, cara mengingat, kartu materi, dan peta kekuatan per topik.
- **Perkembangan**: semua hasil latihan tercatat di perangkat; grafik skor TWK/TIU/TKP dari waktu ke waktu dengan garis ambang, topik terlemah beserta trennya (tombol "Latih" langsung membuka latihan topik itu), daftar riwayat, target soal harian dengan runtunan dan kalender belajar, prediksi skor & peluang lolos SKD, serta pindah perangkat lewat kode QR beranimasi atau berkas cadangan.
- **Latihan pintar**: antrean ulang soal salah/ragu (sistem kotak: muncul lagi 1, 3, 7 hari; benar 3 kali = dikuasai), paket "latih kelemahanku" dari 3 subtopik terlemah, dan soal favorit beserta pembahasannya.
- **Mode ujian CAT**: kisi nomor soal, ragu-ragu, peringatan sisa waktu 10/5/1 menit, progres per bagian, ukuran huruf, dan lompat ke soal kosong/ragu sebelum selesai.
- **Kepribadian**: profil MBTI 16 tipe dan DISC lengkap dengan tema warna sendiri, radar, kartu hasil siap dibagikan (1080×1350), dan cek kecocokan dua tipe MBTI.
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
