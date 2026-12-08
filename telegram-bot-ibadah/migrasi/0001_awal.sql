-- Basis data bot Ibadah & Produktif. Semua kolom "isi"/"data" berisi JSON terenkripsi (AES-GCM, kunci per pengguna).

-- Satu baris per akun Telegram.
CREATE TABLE IF NOT EXISTS pengguna (
  chat INTEGER PRIMARY KEY,
  garam TEXT NOT NULL,          -- garam acak untuk menurunkan kunci enkripsi pengguna
  data TEXT NOT NULL,           -- profil terenkripsi: lokasi, pengaturan, langkah percakapan
  dibuat INTEGER NOT NULL,
  aktif INTEGER NOT NULL,       -- terakhir berinteraksi (epoch ms)
  jadwal_sampai INTEGER NOT NULL DEFAULT 0  -- pengingat buatan bot sudah dibuat sampai kapan
);

-- Dokumen per pengguna: 'habit', 'log:YYYY-MM', 'keu', 'trx:YYYY-MM', 'ibadah'.
CREATE TABLE IF NOT EXISTS dok (
  chat INTEGER NOT NULL,
  kunci TEXT NOT NULL,
  isi TEXT NOT NULL,
  diubah INTEGER NOT NULL,
  PRIMARY KEY (chat, kunci)
);

-- Perangkat (situs) yang terhubung: kode acak 128-bit dari browser.
CREATE TABLE IF NOT EXISTS tautan (
  kode TEXT PRIMARY KEY,
  chat INTEGER NOT NULL,
  dibuat INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tautan_chat ON tautan (chat);

-- Pengingat terjadwal. sumber: 'web' (dikirim situs) atau 'bot' (dibuat bot dari lokasi & habit).
CREATE TABLE IF NOT EXISTS pengingat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat INTEGER NOT NULL,
  w INTEGER NOT NULL,
  sumber TEXT NOT NULL,
  isi TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pengingat_w ON pengingat (w);
CREATE INDEX IF NOT EXISTS pengingat_chat ON pengingat (chat, sumber);

-- Perubahan dari bot yang belum ditarik situs (sinkron): centang habit, transaksi, dll.
CREATE TABLE IF NOT EXISTS ops (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  chat INTEGER NOT NULL,
  w INTEGER NOT NULL,
  isi TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ops_chat ON ops (chat, seq);
