import { kunciHari } from '../checklist';
import { geserHari, tanggalDari } from '../statistik';
import { SURAH, TOTAL_AYAT } from './data';
import {
  kunciSurah,
  ringkasTingkat,
  SEMUA_KUNCI,
  surahHafal,
  tingkat,
  ubahHafalan,
  type Harian,
  type Simpanan,
} from './hafalan';

// ---------------------------------------------------------------------------
// Level: makin tinggi makin banyak XP yang dibutuhkan.
// Level 2 = 250 XP, level 3 = 750, level 4 = 1.500, level 5 = 2.500, dan seterusnya.

const xpUntukLevel = (n: number) => (250 * (n - 1) * n) / 2;

export function level(xp: number) {
  let n = 1;
  while (xp >= xpUntukLevel(n + 1)) n++;
  const bawah = xpUntukLevel(n);
  const atas = xpUntukLevel(n + 1);
  return { level: n, xpLevel: xp - bawah, xpButuh: atas - bawah, kemajuan: (xp - bawah) / (atas - bawah) };
}

// ---------------------------------------------------------------------------
// Rekap periode

export type Rekap = { baru: number; murajaah: number; xp: number; hariAktif: number };

function rekap(s: Simpanan, hari: string[]): Rekap {
  const r = { baru: 0, murajaah: 0, xp: 0, hariAktif: 0 };
  for (const h of hari) {
    const x: Harian | undefined = s.harian[h];
    if (!x) continue;
    r.baru += x.baru;
    r.murajaah += x.murajaah;
    r.xp += x.xp;
    if (x.xp > 0) r.hariAktif++;
  }
  return r;
}

// Senin minggu ini sampai hari ini
function hariMingguIni(hariIni: string): string[] {
  const ke = (tanggalDari(hariIni).getDay() + 6) % 7;
  return Array.from({ length: ke + 1 }, (_, i) => geserHari(hariIni, i - ke));
}

function hariBulanIni(hariIni: string): string[] {
  const tgl = tanggalDari(hariIni).getDate();
  return Array.from({ length: tgl }, (_, i) => geserHari(hariIni, i - tgl + 1));
}

export function rekapPeriode(s: Simpanan, hariIni = kunciHari()) {
  return {
    hariIni: rekap(s, [hariIni]),
    mingguIni: rekap(s, hariMingguIni(hariIni)),
    bulanIni: rekap(s, hariBulanIni(hariIni)),
  };
}

// Rantai hari murajaah berturut-turut (hari ini belum murajaah tidak memutus rantai).
export function rantaiMurajaah(s: Simpanan, hariIni = kunciHari()) {
  const aktif = (h: string) => (s.harian[h]?.murajaah ?? 0) > 0 || (s.harian[h]?.baru ?? 0) > 0;
  let h = aktif(hariIni) ? hariIni : geserHari(hariIni, -1);
  let n = 0;
  while (aktif(h)) {
    n++;
    h = geserHari(h, -1);
  }
  // Rekor terbaik dari seluruh riwayat
  const hariAda = Object.keys(s.harian).sort();
  let terbaik = 0;
  let jalan = 0;
  let sebelum = '';
  for (const x of hariAda) {
    if (!aktif(x)) {
      jalan = 0;
    } else {
      jalan = sebelum && geserHari(sebelum, 1) === x && aktif(sebelum) ? jalan + 1 : 1;
    }
    terbaik = Math.max(terbaik, jalan);
    sebelum = x;
  }
  return { sekarang: n, terbaik: Math.max(terbaik, n) };
}

// Nilai tertinggi dalam jendela berjalan sepanjang riwayat (misalnya ayat baru dalam 7 hari).
function maksJendela(s: Simpanan, panjang: number, ambil: (h: Harian) => number): number {
  const hari = Object.keys(s.harian).sort();
  let maks = 0;
  for (const akhir of hari) {
    let n = 0;
    for (let i = 0; i < panjang; i++) {
      const x = s.harian[geserHari(akhir, -i)];
      if (x) n += ambil(x);
    }
    maks = Math.max(maks, n);
  }
  return maks;
}

// ---------------------------------------------------------------------------
// Capaian

export type CapaianHafalan = {
  id: string;
  ikon: string;
  judul: string;
  syarat: string;
  nilai: number;
  target: number;
  tercapai: boolean;
  tanggal?: string;
};

export function hitungCapaian(s: Simpanan): CapaianHafalan[] {
  const juz = ringkasTingkat(s, SEMUA_KUNCI);
  const surahSelesai = SURAH.filter((x) => surahHafal(s, x.no)).length;
  const surahKokoh = SURAH.filter((x) => kunciSurah(x.no).every((k) => tingkat(s, k) >= 4)).length;
  const tigaQul = [112, 113, 114].filter((no) => surahHafal(s, no)).length;
  const rantai = rantaiMurajaah(s).terbaik;
  const maksHari = maksJendela(s, 1, (h) => h.baru);
  const maksMinggu = maksJendela(s, 7, (h) => h.baru);
  const maksBulan = maksJendela(s, 30, (h) => h.baru);
  const disetor = Object.keys(s.disetor).length;

  const daftar: Omit<CapaianHafalan, 'tercapai' | 'tanggal'>[] = [
    { id: 'ayat-1', ikon: '🌱', judul: 'Ayat Pertama', syarat: 'Hafal 1 ayat', nilai: juz.hafal, target: 1 },
    { id: 'ayat-10', ikon: '🌿', judul: '10 Ayat', syarat: 'Hafal 10 ayat', nilai: juz.hafal, target: 10 },
    { id: 'ayat-50', ikon: '🍃', judul: '50 Ayat', syarat: 'Hafal 50 ayat', nilai: juz.hafal, target: 50 },
    { id: 'ayat-100', ikon: '🌳', judul: '100 Ayat', syarat: 'Hafal 100 ayat', nilai: juz.hafal, target: 100 },
    { id: 'ayat-250', ikon: '🏞️', judul: '250 Ayat', syarat: 'Hafal 250 ayat', nilai: juz.hafal, target: 250 },
    { id: 'surah-1', ikon: '📗', judul: 'Surah Pertama', syarat: 'Hafal satu surah penuh', nilai: surahSelesai, target: 1 },
    { id: 'tiga-qul', ikon: '🛡️', judul: 'Tiga Qul', syarat: 'Hafal Al-Ikhlas, Al-Falaq, An-Nas', nilai: tigaQul, target: 3 },
    { id: 'surah-10', ikon: '📚', judul: '10 Surah', syarat: 'Hafal 10 surah', nilai: surahSelesai, target: 10 },
    { id: 'setengah', ikon: '🌓', judul: "Setengah Juz 'Amma", syarat: `Hafal ${Math.ceil(TOTAL_AYAT / 2)} ayat`, nilai: juz.hafal, target: Math.ceil(TOTAL_AYAT / 2) },
    { id: 'juz-30', ikon: '🏆', judul: "Khatam Juz 'Amma", syarat: `Hafal ${TOTAL_AYAT} ayat (37 surah)`, nilai: juz.hafal, target: TOTAL_AYAT },
    { id: 'hari-5', ikon: '☀️', judul: 'Semangat Hari Ini', syarat: '5 ayat baru dalam sehari', nilai: maksHari, target: 5 },
    { id: 'minggu-20', ikon: '📅', judul: 'Pekan Produktif', syarat: '20 ayat baru dalam 7 hari', nilai: maksMinggu, target: 20 },
    { id: 'bulan-50', ikon: '🗓️', judul: 'Bulan Berkah', syarat: '50 ayat baru dalam 30 hari', nilai: maksBulan, target: 50 },
    { id: 'rantai-7', ikon: '🔥', judul: 'Sepekan Istiqamah', syarat: 'Murajaah 7 hari berturut-turut', nilai: rantai, target: 7 },
    { id: 'rantai-30', ikon: '💎', judul: 'Sebulan Istiqamah', syarat: 'Murajaah 30 hari berturut-turut', nilai: rantai, target: 30 },
    { id: 'rantai-100', ikon: '👑', judul: '100 Hari Istiqamah', syarat: 'Murajaah 100 hari berturut-turut', nilai: rantai, target: 100 },
    { id: 'kokoh-1', ikon: '🧱', judul: 'Hafalan Kokoh', syarat: 'Satu surah mencapai tingkat Kokoh', nilai: surahKokoh, target: 1 },
    { id: 'kokoh-juz', ikon: '🕌', judul: "Juz 'Amma Kokoh", syarat: 'Semua surah tingkat Kokoh', nilai: surahKokoh, target: SURAH.length },
    { id: 'setor-1', ikon: '🤝', judul: 'Setoran Pertama', syarat: 'Satu surah disetor ke guru', nilai: disetor, target: 1 },
  ];

  return daftar.map((c) => {
    const tanggal = s.capaian[c.id];
    const tercapai = !!tanggal || c.nilai >= c.target;
    return { ...c, nilai: Math.min(c.nilai, c.target), tercapai, tanggal };
  });
}

// Mencatat capaian yang baru terbuka. Capaian yang sudah terbuka tidak hilang walau hafalan turun.
// Mengembalikan daftar capaian baru untuk diumumkan.
export async function periksaCapaian(s: Simpanan): Promise<CapaianHafalan[]> {
  const baru = hitungCapaian(s).filter((c) => c.tercapai && !s.capaian[c.id]);
  if (baru.length) {
    const hari = kunciHari();
    await ubahHafalan((x) => {
      for (const c of baru) x.capaian[c.id] = hari;
    });
  }
  return baru;
}
