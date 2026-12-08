// Puasa sunnah, hadits lemah harian, dan hafalan (murajaah) untuk bot.
import HL from '../data/hadits-lemah.json';
import SURAH from '../data/surah.json';
import SUNNAH from '../data/sunnah.json';
import { dok, simpanDok, tambahOps } from '../inti/db.js';
import { geserHari, hariDalamMinggu, hijriah } from '../inti/waktu.js';

// ---------- Puasa (aturan sama dengan modul Puasa di web) ----------

/** Larangan puasa pada hari itu (haram), atau null. */
export function larangan(h) {
  if (h.bulan === 10 && h.hari === 1) return 'Idul Fitri';
  if (h.bulan === 12 && h.hari === 10) return 'Idul Adha';
  if (h.bulan === 12 && h.hari >= 11 && h.hari <= 13) return 'Hari Tasyrik';
  return null;
}

/** Puasa sunnah yang dianjurkan pada hari masehi 'YYYY-MM-DD'. */
export function sunnahPada(hari, koreksi = 0) {
  const h = hijriah(hari, koreksi);
  if (larangan(h) || h.bulan === 9) return [];
  const d = hariDalamMinggu(hari);
  const ids = [];
  if (h.bulan === 12 && h.hari === 9) ids.push('arafah');
  if (h.bulan === 1 && h.hari === 10) ids.push('asyura');
  if (h.bulan === 1 && h.hari === 9) ids.push('tasua');
  if (h.bulan === 12 && h.hari <= 8) ids.push('dzulhijjah');
  if (h.bulan === 10 && h.hari >= 2) ids.push('syawal');
  if (h.hari >= 13 && h.hari <= 15) ids.push('ayyamul-bidh');
  if (d === 1) ids.push('senin');
  if (d === 4) ids.push('kamis');
  // Data & dalil dari modul Puasa (sudah dicek di sunnah.com)
  const hasil = ids.map((id) => [SUNNAH[id].ikon, SUNNAH[id].nama, `${SUNNAH[id].ringkas} (${SUNNAH[id].rujukan.join('; ')})`]);
  return hasil;
}

/** Puasa sunnah terdekat mulai hari ini dalam `batas` hari. */
export function puasaBerikut(hariIni, koreksi = 0, batas = 30) {
  for (let i = 0; i <= batas; i++) {
    const hari = geserHari(hariIni, i);
    const s = sunnahPada(hari, koreksi);
    if (s.length) return { hari, selisih: i, sunnah: s };
  }
  return null;
}

// ---------- Hadits lemah harian (bergilir, sama dengan web) ----------

const MUSIM = { 1: ['bulan'], 7: ['bulan'], 8: ['bulan', 'puasa'], 9: ['puasa'], 12: ['haji'] };
export function haditsHarian(hari) {
  const hariKe = Math.floor(Date.parse(`${hari}T00:00:00Z`) / 86_400_000);
  const musim = hariDalamMinggu(hari) === 5 ? ['jumat'] : MUSIM[hijriah(hari).bulan] ?? [];
  const kolam = HL.filter((h) => musim.includes(h.kategori));
  if (kolam.length && hariKe % 2 === 0) return kolam[Math.floor(hariKe / 2) % kolam.length];
  return HL[(hariKe * 7) % HL.length];
}
export const haditsAcak = () => HL[Math.floor(Math.random() * HL.length)];
export const haditsDariId = (id) => HL.find((h) => h.id === id);

// ---------- Hafalan & murajaah Juz 'Amma ----------
// Dokumen 'ibadah' = { hafal: [noSurah], murajaah: { 'YYYY-MM-DD': [noSurah] }, dzikir: { 'YYYY-MM-DD': ['pagi'|'petang'] } }

export const DAFTAR_SURAH = SURAH; // [no, latin, arti, jumlahAyat]
export const surah = (no) => SURAH.find((s) => s[0] === no);

export async function ambilIbadah(env, P) {
  return (await dok(env, P, 'ibadah')) ?? { hafal: [], murajaah: {}, dzikir: {} };
}

export async function simpanIbadah(env, P, d) {
  // Simpan riwayat 400 hari saja
  const pangkas = (o) => Object.fromEntries(Object.entries(o ?? {}).sort().slice(-400));
  const isi = { ...d, murajaah: pangkas(d.murajaah), dzikir: pangkas(d.dzikir) };
  await simpanDok(env, P, 'ibadah', isi);
  await tambahOps(env, P, { t: 'ibadah', hafal: isi.hafal });
  return isi;
}

/** Surah hafal yang paling lama tidak dimurajaah (saran harian). */
export function saranMurajaah(d, hariIni, n = 3) {
  const terakhir = new Map();
  for (const [hari, daftar] of Object.entries(d.murajaah ?? {})) for (const no of daftar) if ((terakhir.get(no) ?? '') < hari) terakhir.set(no, hari);
  return [...(d.hafal ?? [])]
    .filter((no) => !(d.murajaah?.[hariIni] ?? []).includes(no))
    .sort((a, b) => (terakhir.get(a) ?? '').localeCompare(terakhir.get(b) ?? ''))
    .slice(0, n);
}

export const totalAyatHafal = (d) => (d.hafal ?? []).reduce((s, no) => s + (surah(no)?.[3] ?? 0), 0);
export const TOTAL_AYAT = SURAH.reduce((s, x) => s + x[3], 0);
