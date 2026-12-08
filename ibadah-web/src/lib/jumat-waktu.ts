// Logika waktu Hari Jumat & pilihan harian (murni, tanpa penyimpanan) — diuji di tests/jumat-waktu.test.ts.
// Hari Jumat dalam syariat dimulai sejak Maghrib hari Kamis dan berakhir saat Maghrib hari Jumat.

export type FaseJumat = 'malam' | 'siang' | null;

/** maghribHariIni = waktu Maghrib pada tanggal `kini` (lokal). */
export function fasePekanJumat(kini: Date, maghribHariIni: Date): FaseJumat {
  const hari = kini.getDay();
  if (hari === 4 && kini >= maghribHariIni) return 'malam';
  if (hari === 5 && kini < maghribHariIni) return 'siang';
  return null;
}

const kunci = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Tanggal Jumat terdekat ke depan (hari ini bila Jumat) — kunci checklist & bacaan Al-Kahfi pekan ini. */
export function kunciJumat(kini: Date): string {
  const d = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return kunci(d);
}

/** Indeks harian yang sama dengan bot: hari sejak 1970 dari tanggal lokal 'YYYY-MM-DD', mod n. */
export function indeksHarian(tanggal: string, n: number): number {
  return Math.floor(Date.parse(`${tanggal}T00:00:00Z`) / 86_400_000) % n;
}

export const kunciTanggal = kunci;
