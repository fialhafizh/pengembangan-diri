// Jadwal shalat, sama dengan versi web: kriteria Kemenag (Subuh -20°, Isya -18°, Ashar Syafi'i, ihtiyat 2 menit,
// imsak = Subuh − 10 menit, dhuha 15 menit setelah terbit s.d. 10 menit sebelum Dzuhur).
import { CalculationParameters, Coordinates, Madhab, PrayerTimes } from 'adhan';
import { epochLokal, geserHari } from '../inti/waktu.js';

const METODE = {
  'sihat-indonesia': { subuh: 20, isya: 18 },
  'mwl': { subuh: 18, isya: 17 },
};
const IHTIYAT = 2;

export const WAKTU = [
  ['imsak', 'Imsak'],
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dhuhaMulai', 'Dhuha'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
];
export const WAJIB = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];

/** Jadwal (epoch ms) untuk hari lokal 'YYYY-MM-DD' di lokasi {lat, lng, tz}. */
export function jadwal(lokasi, hari, metode = 'sihat-indonesia') {
  const m = METODE[metode] ?? METODE['sihat-indonesia'];
  const p = new CalculationParameters('Other', m.subuh, m.isya);
  p.madhab = Madhab.Shafi;
  p.adjustments = { fajr: IHTIYAT, sunrise: -IHTIYAT, dhuhr: IHTIYAT, asr: IHTIYAT, maghrib: IHTIYAT, isha: IHTIYAT };
  const [y, mo, d] = hari.split('-').map(Number);
  // adhan memakai komponen tanggal lokal dari objek Date. Worker berjalan dalam UTC, jadi cukup Date(y, m, d).
  const t = new PrayerTimes(new Coordinates(lokasi.lat, lokasi.lng), new Date(y, mo - 1, d), p);
  const subuh = t.fajr.getTime();
  const terbit = t.sunrise.getTime();
  const dzuhur = t.dhuhr.getTime();
  return {
    hari,
    imsak: subuh - 10 * 60_000,
    subuh,
    terbit,
    dhuhaMulai: terbit + 15 * 60_000,
    dhuhaAkhir: dzuhur - 10 * 60_000,
    dzuhur,
    ashar: t.asr.getTime(),
    maghrib: t.maghrib.getTime(),
    isya: t.isha.getTime(),
    tengahMalam: epochLokal(lokasi.tz, geserHari(hari, 1)),
  };
}

/** Shalat wajib berikutnya setelah `w` (melewati Terbit), termasuk Subuh besok. */
export function berikutnya(lokasi, hariIni, w, metode) {
  const j = jadwal(lokasi, hariIni, metode);
  for (const [k, n] of WAJIB) if (j[k] > w) return { kunci: k, nama: n, w: j[k], j };
  const besok = jadwal(lokasi, geserHari(hariIni, 1), metode);
  return { kunci: 'subuh', nama: 'Subuh', w: besok.subuh, j: besok };
}

/** Shalat wajib yang waktunya sedang berjalan (untuk "sudah shalat?"). */
export function sedangBerjalan(lokasi, hariIni, w, metode) {
  const j = jadwal(lokasi, hariIni, metode);
  const urut = [['subuh', 'Subuh', j.subuh, j.terbit], ['dzuhur', 'Dzuhur', j.dzuhur, j.ashar], ['ashar', 'Ashar', j.ashar, j.maghrib], ['maghrib', 'Maghrib', j.maghrib, j.isya], ['isya', 'Isya', j.isya, j.tengahMalam]];
  const x = urut.find(([, , a, b]) => w >= a && w < b);
  return x ? { kunci: x[0], nama: x[1], mulai: x[2], selesai: x[3] } : null;
}
