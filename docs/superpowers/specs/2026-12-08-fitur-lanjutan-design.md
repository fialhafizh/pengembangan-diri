# Fitur lanjutan: pengingat, Jumat, Pelita Harian, notifikasi web, rapor, kalender, keluarga

Disetujui owner 8 Des 2026 ("ya lakukan, lakukan semuanya sekarang").

## Tujuan
Membuat kedua situs + bot lebih bermanfaat setiap hari, tanpa keluar dari manhaj proyek: **setiap dalil diambil dari korpus yang sudah dicocokkan ke sunnah.com, atau dicek ulang di sunnah.com / Dorar.net saat ini; tidak ada hadits yang ditulis dari ingatan.**

## Tahap 1 — Pengingat shalat & Hari Jumat
- Bot: pengingat **15 menit sebelum** 5 shalat wajib (`atur.sebelum`, default nyala), terpisah dari pengingat waktu shalat. Jadwal /shalat menampilkan **akhir Dhuha**.
- Bot (`atur.jumat`, default nyala):
  - **Kamis saat Maghrib**: "Malam Jumat telah tiba" + ajakan Al-Kahfi + hadits keutamaan (Mishkat 2175, hasan Al-Albani; riwayat "malam Jumat" Ad-Darimi 3312, Shahih At-Targhib 736) + tombol baca Al-Kahfi di situs + shalawat (Abu Dawud 1047).
  - **Jumat 30 menit setelah Terbit**: daftar sunnah Jumat (mandi, wangi, pakaian terbaik, datang awal, Al-Kahfi, shalawat, waktu mustajab) dengan dalil dari korpus (Muslim 854, Bukhari 879/881/883/935, Abu Dawud 1047, QS Al-Jumu'ah 9–10, QS Al-A'raf 31).
  - **Jumat 60 menit sebelum Dzuhur**: berangkat lebih awal (Bukhari 881).
  - **Jumat 60 menit sebelum Maghrib**: waktu mustajab, perbanyak doa (Bukhari 935).
- Situs Ibadah: kartu **Hari Jumat** di Beranda (Kamis Maghrib s/d Jumat Maghrib), halaman `/jumat` (sunnah + dalil + checklist harian `jumat.v1` yang ikut akun), halaman `/quran/kahfi` (110 ayat, equran.id/Kemenag).

## Tahap 2 — Pelita Harian
- Data `pelita.json` (dipakai situs & bot): **ayat** (200 dari korpus), **hadits** (sahih/hasan pendek dari korpus), **sunnah kecil** (±100, dicek di sunnah.com/Dorar 8 Des 2026; derajat dha'if dikeluarkan, mis. Tirmidzi 586, 3451, 2317).
- Pilihan harian deterministik dari tanggal (semua orang sama).
- Beranda Ibadah: kartu **Pelita Hari Ini** di atas (hijau terang); kartu **hadits palsu** dipindah ke bawah dengan gaya peringatan merah/kuning yang kontras.
- Bot: pesan pagi (`atur.pelita`, default nyala) 30 menit setelah Terbit (digabung dengan pesan Jumat pada hari Jumat). Perintah `/pelita`.

## Tahap 3 — Notifikasi web, rapor, perkembangan gabungan
- **Web Push** (VAPID, RFC 8291 aes128gcm dengan WebCrypto di Worker). Langganan per perangkat terikat akun. Isi sama dengan pengingat bot (shalat, 15 menit sebelum, Jumat, Pelita). iPhone: wajib "Tambahkan ke Layar Utama" (iOS 16.4+), panduan ditampilkan.
- **Rapor mingguan** Ahad 20.00 waktu lokal: bot (habit, keuangan, + latihan PD bila akun tertaut ke chat itu) dan halaman `#/akun/rapor` di situs (dihitung di browser dari data kedua situs, satu origin).
- **Perkembangan gabungan** di halaman Akun: ringkasan ibadah + belajar.

## Tahap 4 — Kalender ibadah & keluarga
- **Kalender ibadah** `/kalender-ibadah` (Ibadah): hanya hari yang punya dalil dari korpus puasa/ramadhan/haji (Ramadhan, 10 malam terakhir, Syawal, 10 Dzulhijjah, Arafah, Idul Adha & tasyriq, Muharram, Tasu'a–Asyura, Sya'ban, Ayyamul Bidh, Senin–Kamis, Jumat). Hari tanpa dalil tidak dimasukkan. Bot: pengingat H-1 (`atur.kalender`).
- **Grup keluarga (opsional)**: buat grup → kode undangan; anggota memilih apa yang dibagikan (streak habit, Al-Kahfi Jumat ini, latihan minggu ini). Keuangan & siklus tidak pernah dibagikan. Ringkasan dikirim klien saat sinkron.

## Batasan
- Maks 1000 baris per berkas; berkas per fungsi. Bahasa Indonesia.
- Worker gratis: 10 ms CPU; pengiriman push dibatch dalam cron yang sudah ada.
- Aplikasi iPhone di `Downloads/aplikasi-produktif` tidak disentuh.
