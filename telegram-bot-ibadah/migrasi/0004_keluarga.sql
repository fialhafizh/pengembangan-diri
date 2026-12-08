-- Grup keluarga (opsional). Satu akun hanya di satu grup. Ringkasan hanya berisi angka yang dipilih anggota
-- untuk dibagikan (habit, Al-Kahfi, latihan); keuangan & siklus tidak pernah dikirim ke sini.
CREATE TABLE keluarga (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  kode TEXT NOT NULL UNIQUE,     -- kode undangan 8 huruf (tanpa tanda hubung)
  pemilik TEXT NOT NULL,         -- akun
  dibuat INTEGER NOT NULL
);
CREATE TABLE keluarga_anggota (
  id TEXT PRIMARY KEY,           -- id acak (akun asli tidak diperlihatkan ke anggota lain)
  keluarga TEXT NOT NULL,
  akun TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,            -- nama tampil
  bagikan TEXT NOT NULL,         -- JSON {habit, kahfi, latihan}
  ringkasan TEXT,                -- JSON hanya berisi bagian yang dibagikan
  diperbarui INTEGER,
  bergabung INTEGER NOT NULL
);
CREATE INDEX keluarga_anggota_k ON keluarga_anggota (keluarga);
