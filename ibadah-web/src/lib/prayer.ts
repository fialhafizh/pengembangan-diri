import {
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';

import metode from '../data/metode-perhitungan.json';

export type MethodId = (typeof metode.metode)[number]['id'];

export type Lokasi = {
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  lat: number;
  lng: number;
  sumber: 'geonames' | 'kabupaten' | 'gps';
  // Ketinggian lokasi di atas permukaan laut (meter). Diisi otomatis dari GPS atau manual.
  elevasi?: number;
};

export const IHTIYAT_MENIT = 2;
// Imsak = Subuh dikurangi 10 menit (kriteria Kemenag)
export const IMSAK_MENIT = 10;

// Koreksi ketinggian (DPL) untuk Maghrib (ditambah) dan Terbit (dikurangi), menit
export function koreksiDpl(elevasiM: number): number {
  if (elevasiM <= 250) return 0;
  if (elevasiM <= 700) return 1;
  if (elevasiM <= 1000) return 2;
  if (elevasiM <= 1300) return 3;
  if (elevasiM <= 1700) return 4;
  if (elevasiM <= 2000) return 5;
  if (elevasiM <= 2500) return 6;
  return 7;
}

function parameterMetode(id: MethodId) {
  const m = metode.metode.find((x) => x.id === id);
  if (!m) throw new Error('Metode tidak dikenal: ' + id);

  const params = new CalculationParameters('Other');
  // Sudut null berarti belum diverifikasi. Jangan dipakai sebagai hasil final.
  if (typeof m.sudut_subuh === 'number') params.fajrAngle = m.sudut_subuh;
  if (typeof m.sudut_isya === 'number') params.ishaAngle = m.sudut_isya;
  params.madhab = Madhab.Shafi;
  params.adjustments = {
    fajr: IHTIYAT_MENIT,
    sunrise: -IHTIYAT_MENIT,
    dhuhr: IHTIYAT_MENIT,
    asr: IHTIYAT_MENIT,
    maghrib: IHTIYAT_MENIT,
    isha: IHTIYAT_MENIT,
  };
  return { params, nama: m.nama, status: m.status };
}

// Dhuha dimulai saat matahari setinggi tombak, sekitar 15 menit setelah terbit (Rumaysho, Muslim.or.id).
export const DHUHA_MULAI_MENIT = 15;
// Dhuha berakhir 10 menit sebelum Dzuhur (Utsaimin via Rumaysho menyebut 5-10 menit sebelum zawal).
export const DHUHA_AKHIR_MENIT = 10;

export type JadwalHari = {
  imsak: Date;
  subuh: Date;
  terbit: Date;
  dhuhaMulai: Date;
  dhuhaAkhir: Date;
  dzuhur: Date;
  ashar: Date;
  maghrib: Date;
  isya: Date;
  catatan: string[];
};

export function jadwalHari(tanggal: Date, lokasi: Lokasi, methodId: MethodId, elevasiM = lokasi.elevasi ?? 0): JadwalHari {
  const { params, status } = parameterMetode(methodId);
  const coords = new Coordinates(lokasi.lat, lokasi.lng);
  const t = new PrayerTimes(coords, tanggal, params);

  const dpl = koreksiDpl(elevasiM);
  const maghrib = new Date(t.maghrib.getTime() + dpl * 60_000);
  const terbit = new Date(t.sunrise.getTime() - dpl * 60_000);
  const imsak = new Date(t.fajr.getTime() - IMSAK_MENIT * 60_000);

  const dhuhaMulai = new Date(terbit.getTime() + DHUHA_MULAI_MENIT * 60_000);
  // Dhuha berakhir 10 menit sebelum waktu Dzuhur yang tampil di jadwal
  const dhuhaAkhir = new Date(t.dhuhr.getTime() - DHUHA_AKHIR_MENIT * 60_000);

  const catatan: string[] = [];
  if (status !== 'terverifikasi_sumber_sekunder' && status !== 'terverifikasi_sumber_umum') {
    catatan.push('Metode ini belum diverifikasi. Jadwal mungkin belum tepat.');
  }
  if (lokasi.elevasi === undefined) {
    catatan.push('Koreksi ketinggian belum dihitung karena ketinggian lokasi belum diisi.');
  }

  return {
    imsak,
    subuh: t.fajr,
    terbit,
    dhuhaMulai,
    dhuhaAkhir,
    dzuhur: t.dhuhr,
    ashar: t.asr,
    maghrib,
    isya: t.isha,
    catatan,
  };
}

export const DAFTAR_METODE = metode.metode.map((m) => ({ id: m.id as MethodId, nama: m.nama, status: m.status }));
export const METODE_DEFAULT = metode.default as MethodId;
