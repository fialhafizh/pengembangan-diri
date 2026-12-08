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

## Struktur

```
src/index.js        webhook, API situs (/status /jadwal /selesai /putus /uji /sinkron), cron
src/bot/            layar & tombol per menu, router.js
src/ranah/          logika: habit, uang, shalat, ibadah, lokasi
src/grafik/         SVG → PNG (resvg-wasm + encoder PNG sendiri, cukup untuk batas CPU gratis)
src/inti/           D1, enkripsi, API Telegram, waktu
src/pengingat.js    jadwal pengingat & ringkasan malam
src/sinkron.js      sinkron dua arah dengan situs
migrasi/            skema D1
```
