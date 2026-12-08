// Waktu lokal pengguna. Indonesia tidak memakai musim panas, jadi cukup selisih jam tetap:
// WIB +7, WITA +8, WIT +9. Worker berjalan dalam UTC.

export const JAM = 3_600_000;
export const HARI = 86_400_000;
export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const NAMA_ZONA = { 7: 'WIB', 8: 'WITA', 9: 'WIT' };

/** Provinsi (kode BPS) → selisih jam. */
export function zonaProvinsi(prov) {
  const p = Number(prov);
  if ([51, 52, 53, 63, 64, 65].includes(p) || (p >= 71 && p <= 76)) return 8;
  if (p >= 81) return 9;
  return 7;
}

const dua = (n) => String(n).padStart(2, '0');

/** Komponen waktu lokal dari epoch ms. */
export function lokal(tz, w = Date.now()) {
  const d = new Date(w + tz * JAM);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), j: d.getUTCHours(), mn: d.getUTCMinutes(), hari: d.getUTCDay() };
}

/** 'YYYY-MM-DD' lokal. */
export const kunciHari = (tz, w = Date.now()) => {
  const l = lokal(tz, w);
  return `${l.y}-${dua(l.m + 1)}-${dua(l.d)}`;
};
export const kunciBulan = (hari) => hari.slice(0, 7);

/** Epoch ms untuk jam lokal pada tanggal 'YYYY-MM-DD'. */
export function epochLokal(tz, hari, jam = 0, menit = 0) {
  const [y, m, d] = hari.split('-').map(Number);
  return Date.UTC(y, m - 1, d, jam, menit) - tz * JAM;
}

export function geserHari(hari, n) {
  const [y, m, d] = hari.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${dua(t.getUTCMonth() + 1)}-${dua(t.getUTCDate())}`;
}

export const hariDalamMinggu = (hari) => new Date(`${hari}T00:00:00Z`).getUTCDay();

export const jamMenit = (tz, w) => {
  const l = lokal(tz, w);
  return `${dua(l.j)}.${dua(l.mn)}`;
};

export function tanggalPanjang(hari) {
  const [y, m, d] = hari.split('-').map(Number);
  return `${NAMA_HARI[hariDalamMinggu(hari)]}, ${d} ${NAMA_BULAN[m - 1]} ${y}`;
}
export function tanggalPendek(hari) {
  const [, m, d] = hari.split('-').map(Number);
  return `${d} ${BULAN_PENDEK[m - 1]}`;
}
export function namaBulan(kb) {
  const [y, m] = kb.split('-').map(Number);
  return `${NAMA_BULAN[m - 1]} ${y}`;
}

export function durasi(ms) {
  const menit = Math.max(0, Math.round(ms / 60_000));
  const j = Math.floor(menit / 60);
  return j ? `${j} jam ${menit % 60} menit` : `${menit} menit`;
}

// ---------- Hijriah (kalender Ummul Qura bawaan browser/V8, ditambah koreksi pengguna) ----------

export const BULAN_HIJRIAH = ['Muharram', 'Shafar', "Rabi'ul Awwal", "Rabi'ul Akhir", 'Jumadil Ula', 'Jumadil Akhir', 'Rajab', "Sya'ban", 'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah'];
const fmtHijriah = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** Tanggal hijriah untuk hari masehi 'YYYY-MM-DD' (perkiraan; bisa beda ±1 hari dengan penetapan pemerintah). */
export function hijriah(hari, koreksi = 0) {
  const t = new Date(`${geserHari(hari, koreksi)}T12:00:00Z`);
  const bagian = Object.fromEntries(fmtHijriah.formatToParts(t).map((p) => [p.type, p.value]));
  const bulan = Number(bagian.month);
  return { hari: Number(bagian.day), bulan, tahun: parseInt(bagian.year, 10), namaBulan: BULAN_HIJRIAH[bulan - 1] };
}
export const formatHijriah = (h) => `${h.hari} ${h.namaBulan} ${h.tahun} H`;
