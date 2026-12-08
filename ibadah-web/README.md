# Ibadah & Produktif: versi web

Salinan web dari aplikasi iPhone di `Downloads/aplikasi-produktif/mobile`. Aplikasi aslinya **tidak diubah**. Situs ini terbit gratis di <https://fialhafizh.github.io/pengembangan-diri/ibadah/>, bersama situs Pengembangan Diri, lewat workflow `.github/workflows/pages.yml`.

- `npm start`: jalankan di browser untuk pengembangan
- `npm run build`: ekspor ke `dist/`
- `npm run typecheck`: periksa tipe

## Perbedaan dari versi iPhone

| Versi iPhone | Versi web |
|---|---|
| Notifikasi terjadwal | Bot Telegram, opsional (`src/web/telegram.ts`, layanannya di `../telegram-bot-ibadah`) |
| Face ID untuk Keuangan | Kunci PIN; yang disimpan hanya hash SHA-256 bergaram |
| SQLite (Keuangan) | IndexedDB (`src/lib/keuangan/idb.ts`) |
| Unduh audio ke berkas | Cache Storage browser |
| Kompas iOS | Sensor arah browser; iPhone perlu ketuk "Aktifkan kompas" |
| Alert bawaan | Dialog sendiri (`src/web/alert.tsx`), karena Alert bawaan tidak jalan di browser |
| Bagikan ke berkas | Unduh berkas / salin teks |
| — | Cadangan & pulihkan semua data (Pengaturan › Cadangan data) |
| — | Bisa dibuka tanpa internet (`public/sw.js`) dan dipasang ke layar utama |

Semua data tetap tersimpan di browser perangkat masing-masing. Tidak ada akun.
