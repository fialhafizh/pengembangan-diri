# Fitur lanjutan — rencana kerja

Spec: docs/superpowers/specs/2026-12-08-fitur-lanjutan-design.md. Eksekusi native (inline), satu cabang `fitur-lanjutan`, terbit per tahap.

1. **Bot pengingat & Jumat** — `telegram-bot-ibadah/src/pengingat.js`, `src/ranah/jumat.js` (baru), `src/bot/shalat.js`, `src/bot/atur.js`, `src/inti/db.js` (atur.sebelum/jumat/pelita/kalender). Tes: `test/jumat.test.js` (jadwal Kamis Maghrib/Jumat, 15 menit sebelum, toggle mati → tidak ada).
2. **Data Pelita & Jumat** — `ibadah-web/scripts/bangun-pelita.mjs` → `ibadah-web/src/data/pelita.json` + salinan `telegram-bot-ibadah/src/data/pelita.json`; `src/data/jumat.json`. Tes: skrip memvalidasi tiap entri punya rujukan+derajat, tanpa dha'if.
3. **Situs Ibadah** — kartu Jumat, `/jumat`, `/quran/kahfi`, kartu Pelita (atas) & hadits palsu (bawah, kontras). Verifikasi: tsc + export + Chrome.
4. **Bot Pelita** — pesan pagi + `/pelita`. Tes di `test/jumat.test.js`.
5. **Web Push** — `src/push/{vapid,kirim}.js`, migrasi 0003, rute `/akun/push/*`, cron kirim; klien `web/src/akun/push.ts` + sw.
6. **Rapor & perkembangan** — bot `src/ranah/rapor.js` (Ahad 20.00), situs `#/akun/rapor`.
7. **Kalender ibadah** — `ibadah-web/app/kalender-ibadah.tsx`, `src/lib/kalender-ibadah.ts` (+tes logika di bot `test/kalender.test.js` dengan salinan logika).
8. **Grup keluarga** — migrasi 0003, `src/akun/keluarga.js`, `web/src/features/akun/Keluarga.tsx`.
9. **Terbit** — migrasi remote, deploy, merge main, README, memori.
