# Bot pengingat Telegram: Ibadah & Produktif

Layanan kecil di **Cloudflare Workers (paket gratis)**. Situs mengirim daftar pengingat (jam, judul, isi), lalu layanan ini mengirimkannya sebagai pesan Telegram tepat waktunya. Layanan memeriksa jadwal setiap menit.

**Yang disimpan:** chat id Telegram, kode acak perangkat, dan daftar pengingat beberapa hari ke depan.

**Yang tidak disimpan:** lokasi, isi checklist, catatan keuangan, data siklus, nama, maupun nomor HP. Ketik `/stop` di bot untuk menghapus semuanya.

## Pemasangan (sekali saja, ±10 menit)

1. **Buat bot.**
   1. Di Telegram, buka **@BotFather**, kirim `/newbot`, lalu beri nama dan username (misal `IbadahProduktifBot`).
   2. Simpan **token** yang diberikan. Jangan bagikan ke siapa pun.
2. **Buat akun Cloudflare** gratis di <https://dash.cloudflare.com/sign-up>.
3. **Masuk dari terminal** di folder ini:
   ```
   npm install
   npx wrangler login
   ```
4. **Buat penyimpanan:**
   ```
   npx wrangler kv namespace create DATA
   ```
   Salin `id` yang muncul ke `wrangler.toml`, menggantikan `ISI_ID_KV`.
5. **Pasang rahasia.** Isinya diketik saat diminta; tidak ditulis di berkas mana pun.
   ```
   npx wrangler secret put BOT_TOKEN
   npx wrangler secret put WEBHOOK_SECRET
   ```
   `WEBHOOK_SECRET` bebas, misal 40 huruf/angka acak.
6. **Terbitkan:**
   ```
   npx wrangler deploy
   ```
   Catat alamatnya, misal `https://ibadah-pengingat.<nama-akun>.workers.dev`.
7. **Sambungkan bot ke layanan.** Buka sekali di browser:
   `https://ibadah-pengingat.<nama-akun>.workers.dev/siapkan?rahasia=<WEBHOOK_SECRET>`
   Hasilnya harus berisi `"ok":true`.
8. **Aktifkan di situs.** Di GitHub, buka repo › Settings › Secrets and variables › Actions › tab **Variables**, lalu tambah:
   - `TG_API` = alamat layanan dari langkah 6, tanpa `/` di akhir
   - `TG_BOT` = username bot, tanpa `@`

   Setelah itu jalankan ulang workflow "Deploy ke GitHub Pages", atau push apa saja.

Setelah selesai: buka situs › Pengaturan & Tentang › **Hubungkan Telegram**.

## Uji

```
npm test
```
