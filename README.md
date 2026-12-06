# Pengembangan Diri: Latihan Tes Potensi & CPNS

Website latihan (Flask), mode latihan tanpa akun & tanpa papan skor. Bot Telegram opsional (jalan bila TELEGRAM_BOT_TOKEN diisi).

## Fitur
- **Kuis tes potensi**: verbal, numerik, figural, Sejarah & PKN, memori, tes IQ (35 soal).
- **Latihan CPNS (SKD)** di `/cpns/`:
  - Simulasi SKD: TWK 30 + TIU 35, 60 menit, gaya CAT (navigasi bebas, tanda ragu-ragu, ambang batas TWK 65 / TIU 80).
  - Latihan TWK / TIU dan mode belajar per topik (pembahasan langsung muncul).
  - Pembahasan per opsi, cara mengingat, kartu materi, dan peta kekuatan per topik.
- **Tes kepribadian**: DISC dan MBTI.

## Menjalankan secara lokal
```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt   # Windows
cp .env.example .env                           # isi TELEGRAM_BOT_TOKEN
.venv/Scripts/python run.py                     # dashboard: http://localhost:5000
```

## Struktur
- `dashboard/`: aplikasi Flask (`app.py`, `cpns_routes.py`) dan template.
- `bot/`: bot Telegram, konfigurasi, bank soal (`cpns_bank.py`).
- `generators/`: generator soal (figural, TIU CPNS, dll.).
- `data/`: bank soal JSON (`data/cpns/` untuk TWK/TIU dan materi).
- `tools/cpns_import/`: skrip impor soal dari PDF.
- `db/`: skema & akses SQLite.

## Online gratis di Render
Mode latihan saja: tanpa akun, tanpa papan skor, bot Telegram tidak ikut jalan.
1. Masuk ke https://render.com dengan akun GitHub.
2. **New +** → **Blueprint** → pilih repo ini → **Apply** (memakai `render.yaml`).
3. Tunggu build selesai, lalu buka alamat `https://<nama>.onrender.com`.

Catatan paket gratis: server tidur setelah ±15 menit tanpa pengunjung, jadi pembukaan pertama butuh ±1 menit.
