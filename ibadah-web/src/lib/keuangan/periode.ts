import { BULAN_PENDEK, NAMA_BULAN, dariHari, geser, keHari, selisihHari } from './format';

// Periode statistik: hari, minggu (Senin–Minggu), bulan (boleh mulai tanggal gajian), tahun, atau rentang sendiri.

export type JenisPeriode = 'hari' | 'minggu' | 'bulan' | 'tahun' | 'atur';
export type Periode = { jenis: JenisPeriode; mulai: string; akhir: string };

export function periodeDari(jenis: JenisPeriode, ref: string, awalBulan = 1): Periode {
  const d = dariHari(ref);
  if (jenis === 'hari' || jenis === 'atur') return { jenis, mulai: ref, akhir: ref };
  if (jenis === 'minggu') {
    const mulai = geser(ref, -((d.getDay() + 6) % 7));
    return { jenis, mulai, akhir: geser(mulai, 6) };
  }
  if (jenis === 'tahun') return { jenis, mulai: `${d.getFullYear()}-01-01`, akhir: `${d.getFullYear()}-12-31` };
  const awal = Math.min(Math.max(awalBulan, 1), 28);
  let m = d.getMonth(), y = d.getFullYear();
  if (d.getDate() < awal) {
    m -= 1;
    if (m < 0) { m = 11; y -= 1; }
  }
  const mulai = keHari(new Date(y, m, awal));
  const akhir = geser(keHari(new Date(y, m + 1, awal)), -1);
  return { jenis, mulai, akhir };
}

export const panjang = (p: Periode) => selisihHari(p.mulai, p.akhir) + 1;

export function geserPeriode(p: Periode, arah: 1 | -1, awalBulan = 1): Periode {
  if (p.jenis === 'atur') {
    const n = panjang(p) * arah;
    return { jenis: 'atur', mulai: geser(p.mulai, n), akhir: geser(p.akhir, n) };
  }
  return periodeDari(p.jenis, arah > 0 ? geser(p.akhir, 1) : geser(p.mulai, -1), awalBulan);
}

export const daftarHari = (p: Periode): string[] => Array.from({ length: panjang(p) }, (_, i) => geser(p.mulai, i));
export const dalam = (p: Periode, waktu: string) => waktu.slice(0, 10) >= p.mulai && waktu.slice(0, 10) <= p.akhir;

// Hari yang sudah berjalan dalam periode (untuk rata-rata). Periode lampau: semua hari; periode depan: 0.
export function hariBerjalan(p: Periode, hariIni: string): number {
  if (hariIni < p.mulai) return 0;
  if (hariIni > p.akhir) return panjang(p);
  return selisihHari(p.mulai, hariIni) + 1;
}

export function judulPeriode(p: Periode): string {
  const a = dariHari(p.mulai), b = dariHari(p.akhir);
  const tgl = (d: Date) => `${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
  if (p.jenis === 'hari') return `${tgl(a)} ${a.getFullYear()}`;
  if (p.jenis === 'tahun') return `${a.getFullYear()}`;
  if (p.jenis === 'bulan' && a.getDate() === 1) return `${NAMA_BULAN[a.getMonth()]} ${a.getFullYear()}`;
  return `${tgl(a)} – ${tgl(b)} ${b.getFullYear()}`;
}

export const namaPembanding: Record<JenisPeriode, string> = {
  hari: 'kemarin', minggu: 'minggu lalu', bulan: 'bulan lalu', tahun: 'tahun lalu', atur: 'periode sebelumnya',
};
