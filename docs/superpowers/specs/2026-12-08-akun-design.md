# Rancangan: Satu Akun untuk Pengembangan Diri & Ibadah Produktif

Tanggal: 8 Desember 2026 · Status: menunggu persetujuan owner (revisi 2)

## 1. Maksud dan alasan

Kedua situs, **Pengembangan Diri** (`https://fialhafizh.github.io/pengembangan-diri/`, React + Vite di `web/`) dan **Ibadah & Produktif** (`/pengembangan-diri/ibadah/`, Expo web di `ibadah-web/`), sekarang menyimpan semua data hanya di browser: progres latihan CPNS, hasil MBTI/DISC, catatan siklus haid, keuangan, habit, dan lainnya. Data hilang kalau browser dibersihkan atau perangkat diganti, dan tidak bisa dibuka di perangkat lain.

Owner ingin **satu akun** (username + kata sandi) yang berlaku untuk kedua situs, supaya data tersimpan aman di server dan sama di semua perangkat. Penggunanya terutama keluarga dan saudara owner, jadi owner ingin bisa membantu pemulihan dengan cepat.

## 2. Tujuan

1. Daftar & masuk cukup dengan **username + kata sandi**, tanpa email/nomor HP. Satu akun untuk dua situs.
2. Data kedua situs **tersimpan di server** dan **tersinkron** antar perangkat.
3. **Akun wajib** untuk memakai kedua situs (keputusan owner). Pengguna lama yang membuka situs diminta daftar/masuk dulu; setelah itu **langsung kembali ke halaman yang tadi dibuka**, data lamanya utuh dan otomatis terunggah ke server. Setelah masuk sekali, situs tetap jalan tanpa internet.
4. **Ganti kata sandi** dari dalam aplikasi (perlu kata sandi lama).
5. **Reset kata sandi** lewat tiga jalan: kode pemulihan, Telegram, atau minta ke owner.
6. **Telegram opsional:** di form daftar hanya ada ajakan ringan ("Hubungkan Telegram agar akun bisa dipulihkan"). Tombol hubungkan juga ada di halaman Akun di dalam aplikasi.
7. **Halaman admin** untuk owner: melihat daftar akun **beserta kata sandinya**, dan mereset kata sandi dengan cepat.
8. Login tersimpan ±1 tahun per perangkat. Ada **Keluar** dan **Keluar dari semua perangkat**.
9. Pengaman tebak kata sandi: **5 kali salah → perangkat/jaringan itu terkunci 15 menit untuk username tersebut** (bukan akunnya, supaya orang iseng tidak bisa mengunci akun orang lain).
10. Cadangan database tersedia bila terjadi kerusakan.
11. **Iklan kecil silang:** kartu kecil yang mengenalkan situs lainnya di kedua situs (Pengembangan Diri ↔ Ibadah & Produktif).
12. **Bagian Kontak** di kedua situs: "Ada kendala akun atau lupa kata sandi? Hubungi owner, owner bisa membantu memulihkan akunmu." WhatsApp `https://wa.me/628127380460`, Telegram `https://t.me/dafsk`. Tidak ada halaman Privasi (keputusan owner).

## 3. Bukan tujuan

- Email atau OTP WhatsApp/SMS (berbayar, perlu verifikasi bisnis, rawan disalahgunakan). Ditolak owner.
- Enkripsi ujung-ke-ujung ("terkunci total"). Owner memilih server bisa membuka data supaya pemulihan oleh owner mungkin.
- Kolaborasi waktu-nyata. Sinkron cukup saat situs dibuka, saat kembali ke tab, dan beberapa detik setelah ada perubahan.
- Mengubah aplikasi iPhone di `Downloads/aplikasi-produktif` (wajib utuh).
- Login dengan Google/pihak ketiga.

## 4. Anti-tujuan (gagal walau "jalan")

- **Ada data pengguna yang hilang** saat pertama login, saat sinkron, atau saat dua perangkat dipakai bergantian.
- Daftar terasa ribet, sehingga orang malas membuat akun.
- Kata sandi tersimpan **polos** di database: kalau database bocor sendirian, kata sandi ikut terbaca.
- Biaya bulanan muncul. Semuanya harus muat di paket gratis Cloudflare.

## 5. Batasan

- Hosting situs: GitHub Pages (statis). Keduanya **satu origin** (`fialhafizh.github.io`), jadi `localStorage` dipakai bersama. Token sesi yang disimpan satu situs otomatis terbaca situs lainnya: **sekali masuk, dua situs ikut masuk**.
- Server: Cloudflare Workers + D1 (gratis). **Batas CPU 10 ms per permintaan** di paket gratis. Hash kata sandi yang lambat (PBKDF2 ratusan ribu putaran) tidak muat di server, sehingga perlu strategi di bagian 7.3.
- Bot Telegram @up_grademe_bot sudah berjalan di Worker `ibadah-pengingat` (webhook, D1 `ibadah-bot`, rahasia `BOT_TOKEN`, `WEBHOOK_SECRET`, `KUNCI_UTAMA`). Bot tidak lagi jadi pusat, hanya untuk pemulihan dan opsional.
- Aturan kode owner: maksimal 1000 baris per berkas, dipisah per fungsi. Semua teks antarmuka dalam bahasa Indonesia.
- Data yang sudah ada di perangkat pengguna (kunci `localStorage` dan IndexedDB yang terdaftar di Lampiran A) harus tetap terbaca oleh kode lama.

## 6. Pendekatan yang dipertimbangkan

| | Pendekatan | Untung / rugi | Keputusan |
|---|---|---|---|
| Cara masuk | Google · Telegram · **username + kata sandi** · OTP WA/SMS | Google perlu setup Google Cloud; Telegram tidak semua orang punya; OTP berbayar & rawan; username+kata sandi gratis & tanpa pihak ketiga | **Username + kata sandi** (pilihan owner) |
| Keamanan data | A. terkunci total (hanya pemilik bisa baca) · **B. terenkripsi di server** | A paling aman, tapi lupa kata sandi + kode = data hilang dan owner tak bisa bantu; B memungkinkan owner membantu | **B** (pilihan owner) |
| Kata sandi untuk owner | Owner hanya bisa reset · **owner bisa melihat & reset** | Melihat lebih cepat untuk keluarga; risiko bila kata sandi dipakai ulang di tempat lain | **Melihat & reset** (pilihan owner), dengan kata sandi disimpan terkunci, bukan polos |
| Letak server akun | Worker baru terpisah · **modul baru di Worker `ibadah-pengingat`** | Terpisah lebih rapi, tapi menautkan Telegram butuh webhook bot yang sama → dua Worker harus saling panggil | **Modul baru di Worker yang sama** (keputusan perancang): webhook, token bot, D1, dan kunci enkripsi sudah ada |
| Letak halaman akun | Dibangun di dua situs · **halaman lengkap di Pengembangan Diri, Ibadah memakai yang sama** | Membangun dua kali = kerja ganda & tampilan bisa beda | **Halaman akun di `web/` (rute `/akun/...`)**; Ibadah menampilkan kartu Akun yang membuka halaman itu lalu kembali (keputusan perancang) |

## 7. Rancangan

### 7.1 Gambaran umum

```
Browser (situs mana pun)  ──HTTPS + token──►  Worker ibadah-pengingat
  localStorage / IndexedDB                      src/akun/*  (API akun & sinkron)
  mesin sinkron per situs                       D1 ibadah-bot (tabel baru akun_*)
                                                 Telegram Bot API (kirim kode pemulihan)
```

### 7.2 Akun

- **Username:** 3–30 karakter, huruf kecil/angka/titik/garis bawah, unik, tidak peka huruf besar. **Kata sandi:** minimal 6 karakter (keluarga, jangan dipersulit).
- **Daftar:** username + kata sandi (+ ulangi kata sandi). Setelah berhasil, tampilkan:
  1. **Kode pemulihan** (mis. `K7QF-29XD-M3PA-8HZT`) dengan tombol Salin / Unduh .txt dan centang "Sudah saya simpan". Bisa dilewati.
  2. Ajakan opsional **"Hubungkan Telegram"**. Bisa dilewati.
  3. Data perangkat ini langsung diunggah (bagian 7.5).
- **Masuk:** username + kata sandi. 5 kali salah berturut-turut dari satu alamat IP untuk satu username → IP itu terkunci 15 menit untuk username tersebut. Ditambah batas kasar per IP untuk semua username (angka diserahkan ke pembangun).
- **Sesi:** token acak 256-bit dikirim di header `Authorization: Bearer`. Di server disimpan hanya **hash**-nya. Berlaku 365 hari, diperpanjang otomatis saat dipakai. Disimpan di `localStorage` kunci `akun.v1` (bersama oleh dua situs). Tidak memakai cookie (lintas origin ke workers.dev, sering diblokir browser).
- **Keluar:** hapus token di perangkat. Dialog bertanya "Hapus juga data dari perangkat ini?" (default: tidak, untuk perangkat pribadi; disarankan ya untuk perangkat bersama).
- **Keluar dari semua perangkat:** hapus semua sesi akun itu.
- **Hapus akun:** dari halaman Akun, perlu kata sandi. Menghapus semua data akun di server.

### 7.3 Penyimpanan kata sandi

Dua salinan, keduanya tidak polos:

1. **Untuk verifikasi:** browser menghitung `pra = PBKDF2-SHA256(kata sandi, garam = "pd-akun:" + username, 150.000 putaran)` (kerja berat di perangkat pengguna). Server menyimpan `HMAC-SHA256(KUNCI_UTAMA, pra ‖ garam acak per akun)`. Pengecekan di server cukup satu HMAC, jadi muat batas 10 ms.
2. **Untuk owner melihat:** kata sandi asli dikirim bersama saat daftar/ganti/reset, lalu disimpan **terenkripsi AES-GCM** dengan kunci turunan `KUNCI_UTAMA` (info `akun-sandi`). Hanya dibuka di endpoint admin.

Bila database bocor tanpa rahasia Worker, keduanya tidak terbaca.

### 7.4 Pemulihan

1. **Kode pemulihan:** username + kode → buat kata sandi baru. Kode lama hangus, kode baru ditampilkan. Disimpan sebagai hash.
2. **Telegram:**
   - *Menghubungkan:* tombol membuka `https://t.me/up_grademe_bot?start=akun_<token sekali pakai, 10 menit>`. Webhook bot mengenali awalan `akun_`, menyimpan `chat_id` (terenkripsi) ke akun, lalu membalas "Akun <username> terhubung ✅". Halaman Akun memeriksa status. Ada tombol **Putuskan**.
   - *Memulihkan:* username → bot mengirim kode 6 angka (berlaku 10 menit, maks 5 percobaan, maks 3 kiriman per jam) → kode + kata sandi baru.
   - Bila username tak punya Telegram, tampilkan pesan yang sama netralnya (jangan bocorkan apakah username ada).
3. **Minta ke owner:** halaman "Lupa kata sandi" menampilkan **"Hubungi owner"** dengan tautan kontak owner (lihat bagian 9). Owner mereset dari halaman admin.

Semua reset: semua sesi lain akun itu ikut keluar. Reset oleh owner memasang tanda **wajib ganti kata sandi** saat masuk berikutnya.

### 7.5 Sinkron data

**Satuan sinkron = satu "catatan"** = `(situs, kunci)` dengan nilai JSON, waktu ubah, dan nomor versi server.
- Pengembangan Diri: satu catatan per kunci `pd.*` (Lampiran A).
- Ibadah: satu catatan per kunci AsyncStorage/localStorage (Lampiran A), dan **satu catatan per baris** keuangan IndexedDB (`keu:<tabel>:<id>`) supaya transaksi dari dua perangkat tidak saling menimpa.
- Tidak disinkron: preferensi perangkat (`pd.theme`, `pd.zoom`, `ukuran-teks.v1`), data bot (`telegram.*`), token akun.

**Aturan gabung per kunci** (dipilih per kunci, Lampiran A):
- `gabung`: memakai fungsi gabung yang sudah ada atau yang sejenis (riwayat latihan digabung per id percobaan; review, bookmark, log checklist digabung per hari/per item; baris keuangan per id). Hasil gabungan dikirim balik.
- `terbaru`: versi dengan waktu ubah paling baru menang (pengaturan, lokasi, target).

**Alur:**
1. *Pertama kali masuk di perangkat:* tarik semua catatan akun → gabung dengan data lokal menurut aturan di atas → tulis ke lokal → kirim hasil gabungan ke server. Tidak ada data yang dibuang.
2. *Selanjutnya:* saat situs dibuka, saat tab kembali terlihat, dan ±4 detik setelah perubahan lokal: kirim antrean perubahan lokal, tarik catatan yang berubah sejak versi terakhir yang diketahui, lalu terapkan.
3. *Konflik versi:* server menolak tulis bila versi dasar sudah usang. Klien menarik versi terbaru, menggabung, lalu mengirim ulang.
4. Antrean perubahan bertahan di `localStorage` saat offline.

**Di server:** tabel `akun_data(akun, situs, kunci, isi_terenkripsi, diubah, versi)`. Isi dienkripsi AES-GCM dengan kunci per akun (HKDF dari `KUNCI_UTAMA` + garam akun), pola yang sama dengan bot (`src/inti/kripto.js`). Batas ukuran per catatan dan per akun ditentukan pembangun (cukup untuk riwayat bertahun-tahun; gambar tidak disimpan).

**Pemilik data di perangkat (keputusan perancang):** perangkat menyimpan penanda `pemilik` (id akun) di `akun.v1`.
- Data lokal yang **belum pernah dimiliki akun** (dibuat sebelum masuk) digabung ke akun pertama yang masuk.
- Bila yang masuk **akun lain** dari pemilik data di perangkat, data lokal **tidak digabung**: data itu sudah aman di server milik akun lamanya. Perangkat diganti dengan data akun yang baru masuk (data lokal milik akun lama dihapus dari perangkat setelah dipastikan sudah tersinkron; bila ada perubahan yang belum terkirim, kirim dulu ke akun lama).

**Penghapusan ikut tersinkron (keputusan perancang):** untuk setiap kunci beraturan `gabung`, klien mencatat **tanda hapus per item** (id/hari + waktu) di kunci samping `akun.hapus.v1`, tanpa mengubah format kunci data yang ada. Tanda hapus ikut dikirim ke server sebagai catatan tersendiri per situs dan dihormati saat menggabung. Tanda hapus lebih tua dari 180 hari boleh dibuang.

**PIN keuangan & preferensi perangkat (keputusan perancang):** PIN keuangan (`pin` di `kv` keuangan) tetap **per perangkat** dan tidak disinkron, sama seperti Face ID.

**Bot Telegram:** sinkron bot-situs yang sudah ada (`/sinkron` dengan kode perangkat) tetap berjalan apa adanya. Menggabungkan data bot ke akun **di luar cakupan** tahap ini. Keduanya berjalan berdampingan (keputusan perancang): perubahan yang ditarik dari bot dianggap perubahan lokal dan masuk antrean akun; perubahan yang diterapkan **dari akun** dibungkus `tanpaAntrean` supaya tidak dikirim ulang ke bot. Penerapan di kedua jalur idempoten per id, jadi tidak ada data ganda.

### 7.5b Gerbang akun (wajib)

- Kedua situs memeriksa token di `akun.v1` saat dibuka. Tidak ada token → arahkan ke `/akun/masuk?kembali=<alamat sekarang>` (dari Ibadah: alamat Ibadah yang sedang dibuka). Halaman Masuk punya tautan Daftar yang membawa `kembali` yang sama.
- Pengguna lama (data lokal ada, belum punya akun) melihat sapaan khusus di halaman Daftar: "Datamu di perangkat ini aman dan akan ikut tersimpan ke akunmu." Setelah daftar, data lokal diunggah (alur 7.5 langkah 1) lalu kembali ke alamat `kembali`.
- Token ada tapi server tak terjangkau (offline) → situs tetap jalan dengan data lokal; sinkron menunggu.
- Server menolak token (dikeluarkan/kata sandi direset) → kembali ke halaman Masuk; data lokal tidak dihapus sampai pengguna masuk lagi dengan akun yang sama atau memilih menghapus.

### 7.6 Tampilan

Halaman akun di situs Pengembangan Diri (`web/`), mengikuti gaya situs:
- `/akun/masuk`, `/akun/daftar`, `/akun/lupa` (tiga cara pemulihan), dan `/akun` (profil: username, status sinkron & waktu terakhir, Hubungkan/Putuskan Telegram, Ganti kata sandi, Buat kode pemulihan baru, Keluar, Keluar dari semua perangkat, Hapus akun).
- Tombol/ikon akun di kepala situs: "Masuk" atau nama pengguna + indikator sinkron.
- Parameter `?kembali=<alamat>` supaya setelah masuk dari situs Ibadah, pengguna kembali ke Ibadah.

Situs Ibadah (`ibadah-web/`):
- Kartu **Akun** di Beranda/Pengaturan: belum masuk → "Masuk / Daftar untuk menyimpan data di semua perangkat" (membuka halaman akun dengan `kembali`); sudah masuk → username, status sinkron, tautan "Kelola akun".
- Mesin sinkron berjalan bila token ada.

```
┌ Masuk ─────────────────────┐   ┌ Akun ──────────────────────────┐
│ Username  [__________]     │   │ 👤 daffi        ● Tersinkron   │
│ Kata sandi[__________] 👁  │   │ Terakhir: 2 menit lalu          │
│ [        Masuk        ]    │   │ Telegram: belum  [Hubungkan]    │
│ Lupa kata sandi?           │   │ [Ganti kata sandi]              │
│ Belum punya akun? Daftar   │   │ [Kode pemulihan baru]           │
└────────────────────────────┘   │ [Keluar] [Keluar semua perangkat]│
                                 │ Hapus akun                       │
                                 └──────────────────────────────────┘
```

### 7.7 Halaman admin

- Rute `/akun/admin` di situs Pengembangan Diri. Hanya untuk username yang ditetapkan di variabel Worker `ADMIN_USERNAME`.
- **Konfirmasi dua langkah:** setelah masuk sebagai admin, bot mengirim kode 6 angka ke Telegram owner (akun admin wajib sudah terhubung Telegram). Sesi admin berlaku 12 jam.
- **Cadangan bila Telegram admin terputus (keputusan perancang):** README Worker memuat perintah `wrangler d1 execute` untuk menautkan ulang atau melewati 2 langkah sekali. Hanya owner yang punya akses akun Cloudflare.
- Isi: tabel akun (username, tanggal daftar, aktif terakhir, Telegram terhubung ya/tidak, ukuran data, **kata sandi** tersembunyi dengan tombol 👁 Lihat), cari username.
- Aksi: **Lihat kata sandi**, **Reset** (owner mengetik kata sandi baru atau dibuatkan acak; tanda wajib ganti opsional), **Buka kunci**, **Keluarkan semua sesi**, **Hapus akun** (konfirmasi ketik username).
- Setiap aksi admin dicatat (`akun_log`: waktu, aksi, akun sasaran).

### 7.8 Keterbukaan

- Tidak ada halaman Privasi (keputusan owner). Bagian **Kontak** (tujuan 12) menyebut bahwa owner bisa membantu memulihkan akun. Form daftar tetap ringkas.
- Teks privasi Telegram di Ibadah yang sudah ada tetap.

### 7.9 Cadangan

- D1 Time Travel (pemulihan titik waktu bawaan Cloudflare) untuk kerusakan.
- Perintah ekspor manual didokumentasikan di README Worker (`wrangler d1 export`).
- Pengguna tetap bisa memakai fitur ekspor/QR yang sudah ada di masing-masing situs.

### 7.10 Rahasia & konfigurasi

- Rahasia baru: tidak ada. Memakai `KUNCI_UTAMA` yang sudah ada dengan label turunan berbeda.
- Variabel baru: `ADMIN_USERNAME`.
- CORS: asal `https://fialhafizh.github.io` (sudah ada di `ASAL_SITUS`).
- Migrasi D1 `0002_akun.sql`: `akun`, `akun_sesi`, `akun_data`, `akun_kode` (token Telegram & kode OTP sekali pakai), `akun_log`.

## 8. Diserahkan ke pembangun

- Struktur berkas di `telegram-bot-ibadah/src/akun/` dan modul klien di kedua situs (berkas bersama boleh disalin, dua proyek berbeda build).
- Batas ukuran data, batas laju per IP, format kode pemulihan.
- Detail aturan gabung untuk tiap kunci di Lampiran A, selama tidak membuang data.
- Bentuk komponen antarmuka, mengikuti gaya masing-masing situs.
- Tes: unit untuk hash/verifikasi, gabung, konflik versi; uji alur ujung-ke-ujung lokal (`wrangler dev` + situs lokal) sebelum terbit.

## 9. Masih terbuka (untuk owner)

- Terjawab: kontak owner WhatsApp 08127380460 / Telegram @dafsk; username admin `dafsk` (`ADMIN_USERNAME`, bisa diganti).
- Tidak ada lagi yang terbuka.

## Lampiran A. Kunci data yang disinkron

| Situs | Kunci | Aturan |
|---|---|---|
| Pengembangan Diri | `pd.history` (riwayat latihan) | gabung per id percobaan |
| | `pd.review` | gabung per item |
| | `pd.bookmarks` | gabung per id |
| | `pd.seen` | gabung (himpunan) |
| | `pd.goal` | terbaru |
| | sesi latihan berjalan (`sessionStore`) | tidak disinkron (sementara) |
| Ibadah | `checklist.item.v1` | terbaru |
| | `checklist.log.v1` | gabung per hari per item |
| | `siklus.v1` | gabung per catatan bila berbentuk daftar, selain itu terbaru (pembangun memeriksa bentuknya) |
| | `puasa.v1`, `ramadhan.v1`, `hafalan.v1`, `zakat.v1`, `syahadat.v1`, `bookmark.v1` | gabung bila berupa daftar/peta, selain itu terbaru |
| | `lokasi.v1`, `metode.v1`, `jam-air.v1` | terbaru |
| | IndexedDB `keuangan` (dompet, kategori, transaksi, anggaran, templat, pencocokan, kv) | per baris, terbaru per id; penghapusan dicatat sebagai tanda hapus |
| | `ukuran-teks.v1`, `telegram.*` | tidak disinkron |
