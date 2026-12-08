// Kalender ibadah tahunan (murni): tanggal masehi dari hari-hari berdalil (tanggal hijriah). Diuji di tests/kalender-waktu.test.ts.
import { dariHijriah, keHijriah } from './hijriah.ts';

export type HariHijriah = { id: string; bulan: number; hari: number; sampai?: number };
export type Kejadian<T extends HariHijriah = HariHijriah> = T & { mulai: string; akhir: string; panjang: number; tahunHijriah: number };

const SEHARI = 86_400_000;
export const kunciTgl = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const keTgl = (s: string) => new Date(`${s}T00:00:00`);
const geser = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function satuKejadian<T extends HariHijriah>(e: T, th: number, koreksi: number): Kejadian<T> {
  const mulai = dariHijriah(th, e.bulan, e.hari, koreksi);
  let akhir = mulai;
  if (e.sampai) {
    // 'sampai' melewati panjang bulan (29/30) → berhenti di hari terakhir bulan itu
    const awalBulanBerikut = e.bulan === 12 ? dariHijriah(th + 1, 1, 1, koreksi) : dariHijriah(th, e.bulan + 1, 1, koreksi);
    const sampai = dariHijriah(th, e.bulan, e.sampai, koreksi);
    akhir = sampai < awalBulanBerikut ? sampai : geser(awalBulanBerikut, -1);
  }
  return { ...e, mulai: kunciTgl(mulai), akhir: kunciTgl(akhir), panjang: Math.round((akhir.getTime() - mulai.getTime()) / SEHARI) + 1, tahunHijriah: th };
}

/** Semua kejadian yang dimulai pada tahun masehi `tahun`, urut tanggal. */
export function kejadianTahun<T extends HariHijriah>(daftar: T[], tahun: number, koreksi = 0): Kejadian<T>[] {
  const h0 = keHijriah(new Date(tahun, 0, 1), koreksi).tahun;
  const h1 = keHijriah(new Date(tahun, 11, 31), koreksi).tahun;
  const hasil: Kejadian<T>[] = [];
  for (let th = h0; th <= h1; th++) for (const e of daftar) {
    const k = satuKejadian(e, th, koreksi);
    if (k.mulai.startsWith(`${tahun}-`)) hasil.push(k);
  }
  return hasil.sort((a, b) => a.mulai.localeCompare(b.mulai));
}

/** Tanggal Ayyamul Bidh (13–15 hijriah) dalam tahun masehi, tanpa Ramadhan & hari Tasyriq. */
export function ayyamulBidhTahun(tahun: number, koreksi = 0): string[] {
  const hasil: string[] = [];
  for (let d = new Date(tahun, 0, 1); d.getFullYear() === tahun; d = geser(d, 1)) {
    const h = keHijriah(d, koreksi);
    if (h.hari < 13 || h.hari > 15 || h.bulan === 9 || (h.bulan === 12 && h.hari === 13)) continue;
    hasil.push(kunciTgl(d));
  }
  return hasil;
}

/** Kejadian terdekat yang belum berakhir mulai `hariIni` (melintasi tahun). */
export function kejadianBerikut<T extends HariHijriah>(daftar: T[], hariIni: string, koreksi = 0): (Kejadian<T> & { selisih: number; berlangsung: boolean }) | null {
  const th = Number(hariIni.slice(0, 4));
  const semua = [...kejadianTahun(daftar, th - 1, koreksi), ...kejadianTahun(daftar, th, koreksi), ...kejadianTahun(daftar, th + 1, koreksi)];
  const k = semua.find((x) => x.akhir >= hariIni);
  if (!k) return null;
  return { ...k, selisih: Math.max(0, Math.round((keTgl(k.mulai).getTime() - keTgl(hariIni).getTime()) / SEHARI)), berlangsung: k.mulai <= hariIni };
}

/** Kejadian yang dimulai besok (pengingat H-1). */
export function besokMulai<T extends HariHijriah>(daftar: T[], hariIni: string, koreksi = 0): Kejadian<T>[] {
  const besok = kunciTgl(geser(keTgl(hariIni), 1));
  const th = Number(besok.slice(0, 4));
  return kejadianTahun(daftar, th, koreksi).filter((k) => k.mulai === besok);
}
