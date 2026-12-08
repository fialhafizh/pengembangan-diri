import { jadwalHari, type JadwalHari, type Lokasi, type MethodId } from './prayer';

// Jadwal shalat sepanjang tahun untuk grafik & fakta menarik. Semua dihitung di perangkat dari koordinat.

export const WAKTU = [
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
] as const;
export type KunciWaktu = (typeof WAKTU)[number][0];

export type HariJadwal = { tanggal: Date; menit: Record<KunciWaktu | 'imsak', number>; siang: number; puasa: number };

/** Menit sejak tengah malam (zona waktu perangkat). */
export const menitDari = (d: Date) => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
export const formatMenit = (m: number) => {
  const r = Math.round(m);
  return `${String(Math.floor(r / 60) % 24).padStart(2, '0')}.${String(r % 60).padStart(2, '0')}`;
};
export const formatDurasi = (m: number) => {
  const r = Math.round(m);
  const j = Math.floor(r / 60);
  return j ? `${j} j ${r % 60} m` : `${r} m`;
};

function ringkas(t: Date, j: JadwalHari): HariJadwal {
  const menit = {
    imsak: menitDari(j.imsak), subuh: menitDari(j.subuh), terbit: menitDari(j.terbit), dzuhur: menitDari(j.dzuhur),
    ashar: menitDari(j.ashar), maghrib: menitDari(j.maghrib), isya: menitDari(j.isya),
  };
  return { tanggal: t, menit, siang: menit.maghrib - menit.terbit, puasa: menit.maghrib - menit.imsak };
}

/** Satu entri per hari, 1 Januari s.d. 31 Desember tahun `tahun`. */
export function jadwalSetahun(tahun: number, lokasi: Lokasi, metode: MethodId): HariJadwal[] {
  const hasil: HariJadwal[] = [];
  for (let d = new Date(tahun, 0, 1, 12); d.getFullYear() === tahun; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    hasil.push(ringkas(d, jadwalHari(d, lokasi, metode)));
  }
  return hasil;
}

/** Jadwal tiap hari dalam satu bulan (untuk tabel). */
export function jadwalSebulan(tahun: number, bulan: number, lokasi: Lokasi, metode: MethodId): { tanggal: Date; j: JadwalHari }[] {
  const hasil = [];
  for (let d = new Date(tahun, bulan, 1, 12); d.getMonth() === bulan; d = new Date(tahun, bulan, d.getDate() + 1, 12)) hasil.push({ tanggal: d, j: jadwalHari(d, lokasi, metode) });
  return hasil;
}

export type Ekstrem = { nilai: number; tanggal: Date };
const ekstrem = (data: HariJadwal[], f: (h: HariJadwal) => number, maks: boolean): Ekstrem =>
  data.reduce<Ekstrem>((a, h) => {
    const v = f(h);
    return (maks ? v > a.nilai : v < a.nilai) ? { nilai: v, tanggal: h.tanggal } : a;
  }, { nilai: maks ? -Infinity : Infinity, tanggal: data[0].tanggal });

export type Fakta = {
  rentang: Record<KunciWaktu, { min: Ekstrem; maks: Ekstrem }>;
  siang: { min: Ekstrem; maks: Ekstrem; rata: number };
  puasa: { min: Ekstrem; maks: Ekstrem };
};

export function faktaTahun(data: HariJadwal[]): Fakta {
  const rentang = Object.fromEntries(
    WAKTU.map(([k]) => [k, { min: ekstrem(data, (h) => h.menit[k], false), maks: ekstrem(data, (h) => h.menit[k], true) }]),
  ) as Fakta['rentang'];
  return {
    rentang,
    siang: { min: ekstrem(data, (h) => h.siang, false), maks: ekstrem(data, (h) => h.siang, true), rata: data.reduce((s, h) => s + h.siang, 0) / data.length },
    puasa: { min: ekstrem(data, (h) => h.puasa, false), maks: ekstrem(data, (h) => h.puasa, true) },
  };
}

/** Jeda antarwaktu shalat hari ini (menit), untuk batang "berapa lama ke shalat berikutnya". */
export function jedaHarian(j: JadwalHari): { dari: string; ke: string; menit: number }[] {
  const urut: [string, Date][] = [['Subuh', j.subuh], ['Dzuhur', j.dzuhur], ['Ashar', j.ashar], ['Maghrib', j.maghrib], ['Isya', j.isya]];
  const hasil = urut.slice(0, -1).map(([n, t], i) => ({ dari: n, ke: urut[i + 1][0], menit: (urut[i + 1][1].getTime() - t.getTime()) / 60000 }));
  const subuhBesok = j.subuh.getTime() + 24 * 3600_000;
  hasil.push({ dari: 'Isya', ke: 'Subuh', menit: (subuhBesok - j.isya.getTime()) / 60000 });
  return hasil;
}
