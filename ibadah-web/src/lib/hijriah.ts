// Kalender Hijriah dengan hisab imkanur rukyat kriteria MABIMS baru (dipakai Kemenag sejak 2022):
// tinggi hilal ≥ 3° dan elongasi ≥ 6,4° saat matahari terbenam.
//
// Ini PERKIRAAN. Awal Ramadhan, Syawal, dan Dzulhijjah mengikuti keputusan pemerintah (sidang isbat),
// sesuai hadits "Puasa adalah hari ketika kalian berpuasa..." (HR. Tirmidzi 697, hasan). Pengguna bisa
// mengoreksi ±hari di pengaturan.
//
// Posisi matahari dan bulan memakai rumus presisi rendah (Meeus, Astronomical Algorithms; ketelitian
// bulan ±0,3°), cukup untuk kriteria 3° kecuali kasus yang sangat dekat batas.

const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const norm = (d: number) => ((d % 360) + 360) % 360;
const sudut180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

// Titik evaluasi: Banda Aceh (ujung barat Indonesia, posisi hilal paling tinggi di wilayah Indonesia)
export const TITIK = { lat: 5.5483, lng: 95.3238, nama: 'Banda Aceh' };
const ZONA_WIB = 7; // jam
const TINGGI_MIN = 3;
const ELONGASI_MIN = 6.4;

export const NAMA_BULAN = [
  'Muharram', 'Safar', "Rabi'ul Awal", "Rabi'ul Akhir", 'Jumadil Awal', 'Jumadil Akhir',
  'Rajab', "Sya'ban", 'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah',
];

const jd = (ms: number) => ms / 86_400_000 + 2440587.5;
const msDariJd = (j: number) => (j - 2440587.5) * 86_400_000;

function matahari(j: number) {
  const n = j - 2451545;
  const L = norm(280.46 + 0.9856474 * n);
  const g = norm(357.528 + 0.9856003 * n);
  const lambda = norm(L + 1.915 * sin(g) + 0.02 * sin(2 * g));
  return { lambda, beta: 0 };
}

function bulan(j: number) {
  const T = (j - 2451545) / 36525;
  const lambda = norm(
    218.32 + 481267.881 * T +
      6.29 * sin(134.9 + 477198.85 * T) - 1.27 * sin(259.2 - 413335.38 * T) +
      0.66 * sin(235.7 + 890534.23 * T) + 0.21 * sin(269.9 + 954397.7 * T) -
      0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.6 + 966404.05 * T)
  );
  const beta =
    5.13 * sin(93.3 + 483202.03 * T) + 0.28 * sin(228.2 + 960400.87 * T) -
    0.28 * sin(318.3 + 6003.18 * T) - 0.17 * sin(217.6 - 407332.2 * T);
  const paralaks =
    0.9508 + 0.0518 * cos(134.9 + 477198.85 * T) + 0.0095 * cos(259.2 - 413335.38 * T) +
    0.0078 * cos(235.7 + 890534.23 * T) + 0.0028 * cos(269.9 + 954397.7 * T);
  return { lambda, beta, paralaks };
}

// Tinggi benda langit (derajat) dari koordinat ekliptika
function tinggi(j: number, lambda: number, beta: number, lat: number, lng: number) {
  const eps = 23.439 - 0.0000004 * (j - 2451545);
  const x = cos(beta) * cos(lambda);
  const y = cos(eps) * cos(beta) * sin(lambda) - sin(eps) * sin(beta);
  const z = sin(eps) * cos(beta) * sin(lambda) + cos(eps) * sin(beta);
  const ra = Math.atan2(y, x) / RAD;
  const dek = Math.asin(z) / RAD;
  const gmst = norm(280.46061837 + 360.98564736629 * (j - 2451545));
  const ha = gmst + lng - ra;
  return Math.asin(sin(lat) * sin(dek) + cos(lat) * cos(dek) * cos(ha)) / RAD;
}

// Saat ijtima' (konjungsi) terdekat sebelum/sesudah jd awal, lewat iterasi Newton pada selisih bujur
function ijtima(k: number): number {
  let j = 2451550.09766 + 29.530588861 * k;
  for (let i = 0; i < 8; i++) {
    const d = sudut180(bulan(j).lambda - matahari(j).lambda);
    j -= d / 12.19;
  }
  return j;
}

// Waktu terbenam matahari (jd) pada tanggal lokal tertentu di titik evaluasi (tinggi −0,833°)
function terbenam(tahun: number, bulanKe: number, tgl: number, lat: number, lng: number): number {
  const tengahLokal = Date.UTC(tahun, bulanKe, tgl, 12 - lng / 15);
  let a = jd(tengahLokal) + 2 / 24;
  let b = jd(tengahLokal) + 9 / 24;
  const f = (j: number) => tinggi(j, matahari(j).lambda, 0, lat, lng) + 0.833;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (f(m) > 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export type DataHilal = { tanggal: string; tinggi: number; elongasi: number; memenuhi: boolean; ijtima: Date };

const kunci = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const tanggalLokal = (j: number) => new Date(msDariJd(j) + ZONA_WIB * 3_600_000);

function cekHilal(jIjtima: number, tglLokal: Date): DataHilal {
  const { lat, lng } = TITIK;
  const jt = terbenam(tglLokal.getUTCFullYear(), tglLokal.getUTCMonth(), tglLokal.getUTCDate(), lat, lng);
  const m = bulan(jt);
  const s = matahari(jt);
  const tGeo = tinggi(jt, m.lambda, m.beta, lat, lng);
  const tTopo = tGeo - m.paralaks * cos(tGeo);
  const elong = Math.acos(cos(m.beta) * cos(m.lambda - s.lambda)) / RAD;
  const setelahIjtima = jt > jIjtima;
  return {
    tanggal: kunci(tglLokal),
    tinggi: tTopo,
    elongasi: elong,
    memenuhi: setelahIjtima && tTopo >= TINGGI_MIN && elong >= ELONGASI_MIN,
    ijtima: new Date(msDariJd(jIjtima)),
  };
}

const tambahHari = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

// Awal bulan hijriah (tanggal masehi WIB, dalam UTC-tengah malam) untuk lunasi ke-k
type AwalBulan = { k: number; awal: Date; hilal: DataHilal };
const cacheAwal = new Map<number, AwalBulan>();

function awalLunasi(k: number): AwalBulan {
  const ada = cacheAwal.get(k);
  if (ada) return ada;
  const jI = ijtima(k);
  const lokal = tanggalLokal(jI);
  let tgl = new Date(Date.UTC(lokal.getUTCFullYear(), lokal.getUTCMonth(), lokal.getUTCDate()));
  // Bila ijtima' terjadi setelah terbenam, pengamatan baru mungkin besok sore
  const jt0 = terbenam(tgl.getUTCFullYear(), tgl.getUTCMonth(), tgl.getUTCDate(), TITIK.lat, TITIK.lng);
  if (jI > jt0) tgl = tambahHari(tgl, 1);
  const hilal = cekHilal(jI, tgl);
  const awal = tambahHari(tgl, hilal.memenuhi ? 1 : 2);
  const hasil = { k, awal, hilal };
  cacheAwal.set(k, hasil);
  return hasil;
}

// Jangkar penomoran: 1 Ramadhan 1447 H = 19 Februari 2026 (penetapan pemerintah)
const JANGKAR_TGL = Date.UTC(2026, 1, 19);
const JANGKAR_INDEKS = 1447 * 12 + 8; // Ramadhan (indeks bulan 8, mulai dari 0)
let kJangkar: number | null = null;

function cariKJangkar(): number {
  if (kJangkar !== null) return kJangkar;
  const kKira = Math.round((jd(JANGKAR_TGL) - 2451550.09766) / 29.530588861) - 1;
  let terbaik = kKira;
  let selisih = Infinity;
  for (let k = kKira - 2; k <= kKira + 2; k++) {
    const s = Math.abs(awalLunasi(k).awal.getTime() - JANGKAR_TGL);
    if (s < selisih) {
      selisih = s;
      terbaik = k;
    }
  }
  kJangkar = terbaik;
  return terbaik;
}

export type TanggalHijriah = { hari: number; bulan: number; tahun: number; namaBulan: string; panjangBulan: number };

// Tanggal hijriah untuk tanggal masehi (berlaku mulai Maghrib sebelumnya; di sini dihitung per siang hari).
// `koreksi` = penyesuaian hari dari pengguna (misal −1 bila pemerintah menetapkan sehari lebih awal).
export function keHijriah(tanggal: Date, koreksi = 0): TanggalHijriah {
  const t = Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) - koreksi * 86_400_000;
  const kJ = cariKJangkar();
  let k = kJ + Math.floor((t - JANGKAR_TGL) / (29.530588861 * 86_400_000));
  while (awalLunasi(k).awal.getTime() > t) k--;
  while (awalLunasi(k + 1).awal.getTime() <= t) k++;
  const awal = awalLunasi(k).awal.getTime();
  const indeks = JANGKAR_INDEKS + (k - kJ);
  const bulanKe = ((indeks % 12) + 12) % 12;
  return {
    hari: Math.round((t - awal) / 86_400_000) + 1,
    bulan: bulanKe + 1,
    tahun: Math.floor(indeks / 12),
    namaBulan: NAMA_BULAN[bulanKe],
    panjangBulan: Math.round((awalLunasi(k + 1).awal.getTime() - awal) / 86_400_000),
  };
}

// Tanggal masehi (lokal) dari tanggal hijriah
export function dariHijriah(tahun: number, bulanKe: number, hari: number, koreksi = 0): Date {
  const kJ = cariKJangkar();
  const k = kJ + (tahun * 12 + (bulanKe - 1) - JANGKAR_INDEKS);
  const awal = awalLunasi(k).awal.getTime() + (hari - 1 + koreksi) * 86_400_000;
  const u = new Date(awal);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
}

// Data hisab hilal untuk awal bulan hijriah tertentu (ditampilkan di layar kalender)
export function dataHilal(tahun: number, bulanKe: number): DataHilal {
  const kJ = cariKJangkar();
  return awalLunasi(kJ + (tahun * 12 + (bulanKe - 1) - JANGKAR_INDEKS)).hilal;
}

export function formatHijriah(h: TanggalHijriah): string {
  return `${h.hari} ${h.namaBulan} ${h.tahun} H`;
}
