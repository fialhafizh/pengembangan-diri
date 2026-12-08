import data from '../../data/siklus/pustaka.json';

// Pustaka ilmiah menu Siklus. Sumber: riset/siklus/01 (kode S) dan riset/siklus/03 (kode P).

export type Sumber = {
  id: string;
  singkat: string;
  judul: string;
  terbitan: string;
  jenis: 'MA' | 'RCT' | 'K' | 'P' | 'T' | 'I';
  topik: string;
  temuan: string;
  url?: string;
};

export type Wawasan = { id: string; ikon: string; judul: string; ringkas: string; isi: string[]; sumber: string[] };

export const SUMBER = data.sumber as Sumber[];
export const WAWASAN = data.wawasan as Wawasan[];

const PER_ID = new Map(SUMBER.map((x) => [x.id, x]));
export const sumberId = (id: string) => PER_ID.get(id);

// Rujukan di luar pustaka (dalil)
const DALIL: Record<string, string> = {
  'QS 2:222': 'QS Al-Baqarah: 222',
  'Muslim 335c': 'Shahih Muslim 335c',
  'Bukhari 321': 'Shahih Al-Bukhari 321',
};

export function namaSumber(id: string): string {
  const s = PER_ID.get(id);
  if (s) return s.terbitan && s.terbitan !== '-' ? `${s.singkat} — ${s.terbitan}` : s.singkat;
  return DALIL[id] ?? id;
}

export const JENIS: Record<Sumber['jenis'], { label: string; warna: string; urut: number }> = {
  MA: { label: 'Meta-analisis', warna: '#7C3AED', urut: 1 },
  RCT: { label: 'Uji acak', warna: '#2563EB', urut: 2 },
  P: { label: 'Pedoman', warna: '#0F766E', urut: 3 },
  K: { label: 'Kohort/observasi', warna: '#B45309', urut: 4 },
  T: { label: 'Tinjauan', warna: '#6B7280', urut: 5 },
  I: { label: 'Info kesehatan resmi', warna: '#DB2777', urut: 6 },
};

export const TOPIK = [...new Set(SUMBER.filter((x) => x.id !== 'umum').map((x) => x.topik))].sort();
