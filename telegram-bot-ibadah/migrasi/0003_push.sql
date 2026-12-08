-- Notifikasi web (Web Push) per perangkat, terikat akun. Isi pesan dijadwalkan situs (sudah dirapikan server).
CREATE TABLE push_langganan (
  id TEXT PRIMARY KEY,          -- SHA-256 endpoint
  akun TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  dibuat INTEGER NOT NULL
);
CREATE INDEX push_langganan_akun ON push_langganan(akun);

CREATE TABLE push_jadwal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  langganan TEXT NOT NULL,
  w INTEGER NOT NULL,
  isi TEXT NOT NULL,            -- {w, j, i, u?}
  terkirim INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX push_jadwal_w ON push_jadwal(w);
CREATE INDEX push_jadwal_langganan ON push_jadwal(langganan, w);

-- Nilai kecil milik server (mis. versi daftar perintah bot yang sudah dipasang).
CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v TEXT
);
