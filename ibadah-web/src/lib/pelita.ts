// Pelita Hari Ini: ayat, hadits, dan sunnah kecil harian — urutan sama dengan bot Telegram.
import data from '../data/pelita.json';
import type { DalilLengkap } from '../components/dalil';
import { indeksHarian, kunciTanggal } from './jumat-waktu';

export type SunnahKecil = { id: string; kat: string; judul: string; isi: string; dalil: DalilLengkap[] };
export const PELITA = data as unknown as { ayat: DalilLengkap[]; hadits: DalilLengkap[]; sunnah: SunnahKecil[] };

export const KATEGORI_SUNNAH: { id: string; nama: string; ikon: string }[] = [
  { id: 'shalat', nama: 'Gerakan shalat', ikon: '🧎' },
  { id: 'dzikir', nama: 'Setelah shalat', ikon: '📿' },
  { id: 'masjid', nama: 'Adzan & masjid', ikon: '🕌' },
  { id: 'sunnah', nama: 'Shalat sunnah', ikon: '🌙' },
  { id: 'wudhu', nama: 'Wudhu & kebersihan', ikon: '💧' },
  { id: 'makan', nama: 'Makan & minum', ikon: '🍽' },
  { id: 'tidur', nama: 'Tidur', ikon: '🛏' },
  { id: 'harian', nama: 'Keseharian', ikon: '☀️' },
  { id: 'sosial', nama: 'Sesama', ikon: '🤝' },
];

export function pelitaHari(d: Date = new Date()) {
  const t = kunciTanggal(d);
  return {
    ayat: PELITA.ayat[indeksHarian(t, PELITA.ayat.length)],
    hadits: PELITA.hadits[indeksHarian(t, PELITA.hadits.length)],
    sunnah: PELITA.sunnah[indeksHarian(t, PELITA.sunnah.length)],
  };
}
