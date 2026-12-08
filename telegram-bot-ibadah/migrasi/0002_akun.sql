-- Akun situs (satu akun untuk Pengembangan Diri & Ibadah Produktif).
CREATE TABLE akun (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  garam TEXT NOT NULL,          -- garam acak (base64): verifier, kunci data, kunci salinan sandi
  verifikasi TEXT NOT NULL,     -- HMAC(KUNCI_UTAMA, pra|garam)
  sandi_enc TEXT NOT NULL,      -- salinan kata sandi terenkripsi untuk owner
  kode_hash TEXT,               -- SHA-256 kode pemulihan
  tg_enc TEXT,                  -- chat id Telegram terenkripsi (opsional)
  wajib_ganti INTEGER NOT NULL DEFAULT 0,
  versi_data INTEGER NOT NULL DEFAULT 0,
  dibuat INTEGER NOT NULL,
  aktif INTEGER NOT NULL
);

CREATE TABLE akun_sesi (
  hash TEXT PRIMARY KEY,        -- SHA-256 token
  akun TEXT NOT NULL,
  jenis TEXT NOT NULL,          -- 'biasa' | 'admin'
  kedaluwarsa INTEGER NOT NULL,
  dipakai INTEGER NOT NULL
);
CREATE INDEX akun_sesi_akun ON akun_sesi (akun);

CREATE TABLE akun_data (
  akun TEXT NOT NULL,
  situs TEXT NOT NULL,          -- 'pd' | 'ibadah'
  kunci TEXT NOT NULL,
  isi TEXT,                     -- AES-GCM; NULL = dihapus
  versi INTEGER NOT NULL,
  PRIMARY KEY (akun, situs, kunci)
);
CREATE INDEX akun_data_versi ON akun_data (akun, situs, versi);

CREATE TABLE akun_kode (
  kunci TEXT PRIMARY KEY,       -- jenis:hash (tautan Telegram) atau jenis:akun (OTP)
  akun TEXT NOT NULL,
  jenis TEXT NOT NULL,          -- 'tautan-tg' | 'otp-pulih' | 'otp-admin'
  nilai TEXT,                   -- hash OTP
  kedaluwarsa INTEGER NOT NULL,
  percobaan INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE akun_gagal (
  kunci TEXT PRIMARY KEY,       -- ip|username, atau kirim:username
  n INTEGER NOT NULL,
  sampai INTEGER NOT NULL
);

CREATE TABLE akun_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  w INTEGER NOT NULL,
  aksi TEXT NOT NULL,
  akun TEXT
);
