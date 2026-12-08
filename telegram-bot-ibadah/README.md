# Bot Telegram interaktif: Ibadah & Produktif

Bot di **Cloudflare Workers + D1 (paket gratis)**. Semua bisa dari Telegram tanpa membuka situs:

- 🏠 **Hari ini**: shalat berikutnya, progres habit, jendela amalan yang sedang berjalan (tombol ✓ cepat), uang hari ini, puasa sunnah terdekat, hadits lemah hari ini.
- ✅ **Habit**: centang dengan ketuk, pilih rakaat, isi angka (ketik langsung atau tombol +1/+5), kelola & tambah habit, mundur s.d. 6 hari.
- 💸 **Keuangan**: ketik `25rb makan siang`, `+5jt gaji`, `15k kopi pakai gopay` → langsung tercatat (kategori & dompet ditebak, bisa dikoreksi/dibatalkan dengan tombol). Saldo, ringkasan bulan, riwayat, dompet.
- 📊 **Grafik (gambar PNG)**: habit 7/30 hari, kalender habit, per kebiasaan, pengeluaran per kategori, harian, arus kas 6 bulan.
- 🕌 **Shalat**: jadwal hari ini/besok/7 hari (kriteria Kemenag), pengingat tiap waktu shalat.
- 📿 **Ibadah**: dzikir pagi-petang per bacaan, doa harian, puasa sunnah 30 hari, hafalan & murajaah Juz 'Amma, hadits lemah. Semua teks dari data terverifikasi di situs (`alat/siapkan-data.mjs`).
- ⏰ **Pengingat**: waktu shalat, amalan habit saat jendelanya tiba (digabung satu pesan + tombol ✅), ringkasan malam (opsional).
- 🔄 **Sinkron dengan situs** (opsional): habit & keuangan dua arah lewat `/sinkron`.
- ⏳ **15 menit sebelum shalat**, 🕌 **rangkaian Jumat** (Kamis Maghrib + Al-Kahfi, Jumat pagi, sebelum Dzuhur, waktu mustajab), 🪔 **Pelita pagi** (`/pelita`: ayat, hadits, sunnah kecil), 📊 **rapor Ahad 20.00** (`/rapor`), 🗓 **kalender ibadah H-1** (hanya hari berdalil). Semua bisa dimatikan di ⚙️ Pengaturan.
- 🔔 **Notifikasi web** untuk situs (Web Push, VAPID; isi diambil service worker lewat `/akun/push/ambil`).
- 👨‍👩‍👧 **Grup keluarga** (opsional, API `/akun/keluarga/*`): hanya ringkasan habit, Al-Kahfi, latihan yang dipilih anggota.

## Privasi

- Isi data (habit, keuangan, hafalan, lokasi, pengaturan) disimpan **terenkripsi AES-GCM** dengan kunci per pengguna (HKDF dari rahasia `KUNCI_UTAMA` + garam acak per pengguna). Database saja tidak cukup untuk membaca isinya.
- Ini enkripsi saat disimpan, bukan ujung-ke-ujung: server perlu membuka data untuk menghitung ringkasan & grafik. Pesan Telegram juga tidak terenkripsi ujung-ke-ujung.
- Tidak ada fitur melihat data pengguna lain. `/hapusdata` menghapus semua data pengguna permanen; `/stop` mematikan pengingat.
- **Cadangkan `KUNCI_UTAMA`.** Bila hilang, semua data tidak bisa dibuka lagi.

## Pemasangan

```
npm install
npx wrangler login
npx wrangler d1 create ibadah-bot            # salin database_id ke wrangler.toml
npx wrangler d1 migrations apply ibadah-bot --remote
npx wrangler secret put BOT_TOKEN            # token dari @BotFather (diketik sendiri, jangan dibagikan)
npx wrangler secret put WEBHOOK_SECRET       # 40+ huruf/angka acak
npx wrangler secret put KUNCI_UTAMA          # 64 karakter hex acak; simpan cadangannya
npx wrangler deploy
```

Lalu buka sekali `https://<worker>.workers.dev/siapkan?rahasia=<WEBHOOK_SECRET>` untuk memasang webhook, daftar perintah, dan deskripsi bot.

## Uji

- `npm test`: tes logika (parser uang, waktu, hijriah, pengingat).
- Uji alur lokal tanpa Telegram asli: jalankan `node alat/tg-palsu.mjs <log.jsonl>`, lalu
  `npx wrangler dev --var BOT_TOKEN:palsu --var TG_BASIS:http://127.0.0.1:8790`, lalu
  `node alat/uji-alur.mjs <log.jsonl> '[["t","/start"],["t","25rb makan"],["b","g:h7",true]]'`.
  Grafik yang "terkirim" disimpan sebagai PNG di sebelah berkas log. Rute `/__uji_cron?w=<epoch ms>` hanya aktif bila `TG_BASIS` diisi.
  Variabel `CHAT=<angka>` memilih chat uji lain (data uji lama terenkripsi kunci berbeda).
- Uji akun/push/keluarga ujung-ke-ujung (worker lokal di 127.0.0.1:8788): `node alat/uji-akun.mjs <log>`, `node alat/uji-push.mjs <log>` (tg-palsu berperan sebagai layanan push), `node alat/uji-keluarga.mjs`.
- Rahasia `VAPID_JWK` di `.dev.vars` disimpan sebagai base64 dari JSON (parser `.dev.vars` merusak JSON mentah); di produksi boleh JSON langsung.

## Struktur

```
src/index.js        webhook, API situs (/status /jadwal /selesai /putus /uji /sinkron), cron
src/bot/            layar & tombol per menu, router.js
src/ranah/          logika: habit, uang, shalat, ibadah, lokasi, jumat, pelita, rapor, kalender
src/push/           Web Push (VAPID) untuk situs
src/akun/           akun, sinkron, pemulihan, admin, keluarga
src/grafik/         SVG → PNG (resvg-wasm + encoder PNG sendiri, cukup untuk batas CPU gratis)
src/inti/           D1, enkripsi, API Telegram, waktu
src/pengingat.js    jadwal pengingat & ringkasan malam
src/sinkron.js      sinkron dua arah dengan situs
migrasi/            skema D1
```

## Akun (satu akun untuk Pengembangan Diri & Ibadah)

Modul `src/akun/` di Worker yang sama. Halaman akun ada di situs Pengembangan Diri (`/pengembangan-diri/#/akun`); situs Ibadah memakai token yang sama (`localStorage` `akun.v1`, satu origin).

- **Kata sandi:** browser mengirim PBKDF2 (150.000 putaran); server menyimpan HMAC-nya + salinan terenkripsi (AES-GCM, kunci turunan `KUNCI_UTAMA`) supaya owner bisa melihat. Tidak pernah polos.
- **Data:** tabel `akun_data`, satu catatan per kunci (`pd`/`ibadah`), terenkripsi per akun, versi per akun untuk sinkron (ditolak bila versi dasar usang, klien menggabung ulang).
- **Batas:** 5 salah sandi per IP+username → terkunci 15 menit; 30 per IP. Sesi 365 hari.
- **Pemulihan:** kode pemulihan, kode Telegram (bila ditautkan, opsional), atau hubungi owner.
- **Owner/admin:** `ADMIN_USERNAME` di `wrangler.toml` (`dafsk`). Daftar akun dengan username itu di situs, tautkan Telegram di halaman Akun, lalu buka `#/akun/admin` (kode 6 angka dikirim ke Telegram, berlaku 12 jam).

Endpoint (semua `POST` kecuali disebut): `daftar`, `masuk`, `pulih/kode`, `pulih/kirim-otp`, `pulih/otp`; dengan `Authorization: Bearer`: `GET saya`, `keluar`, `keluar-semua`, `ganti-sandi`, `kode-baru`, `hapus`, `telegram/tautan`, `telegram/putus`, `sinkron`, `admin/kirim-otp`, `admin/masuk`; dengan tambahan header `X-Admin`: `GET admin/daftar`, `admin/sandi`, `admin/reset`, `admin/buka-kunci`, `admin/keluarkan`, `admin/hapus`. Semua di bawah `/akun/`.

### Cadangan

D1 punya Time Travel (pemulihan ke titik waktu: 7 hari terakhir di paket gratis, 30 hari di paket berbayar). Cadangan berkas tambahan:

```bash
npx wrangler d1 export ibadah-bot --remote --output cadangan.sql
```

`KUNCI_UTAMA` wajib ikut dicadangkan di tempat aman: tanpa itu isi data dan kata sandi tidak bisa dibuka.

### Darurat admin

Telegram owner hilang/berganti (kode admin tidak bisa diterima):

```bash
npx wrangler d1 execute ibadah-bot --remote --command "UPDATE akun SET tg_enc=NULL WHERE username='dafsk'"
```

lalu masuk sebagai `dafsk` dan tautkan Telegram yang baru dari halaman Akun.

Uji ujung-ke-ujung API: jalankan `node alat/tg-palsu.mjs <log>` dan `wrangler dev --var BOT_TOKEN:palsu --var TG_BASIS:http://127.0.0.1:8790`, lalu `node alat/uji-akun.mjs <log>`.
