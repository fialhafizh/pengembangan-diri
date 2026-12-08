import raw from '../../data/juz30.json';

// Data Juz 30. Dibangun oleh data/skrip/bangun_juz30.py, jangan diubah manual.

export type Surah = { no: number; nama: string; latin: string; arti: string; jumlah: number; tempat: string };
export type Ayat = { s: number; a: number; ar: string; lt: string; id: string; hal: number; baris: number };
// Satuan hafalan sekitar 1-2 baris mushaf. Blok = sekitar setengah halaman.
export type Segmen = { id: string; s: number; dari: number; sampai: number; hal: number; baris: number; blok: number };

export const SURAH = raw.surah as Surah[];
export const AYAT = raw.ayat as Ayat[];
export const SEGMEN = raw.segmen as Segmen[];
export const BASMALAH = raw.basmalah as string;
export const TOTAL_AYAT = AYAT.length;
export const FONT_ARAB = 'AmiriQuran_400Regular';

export const kunciAyat = (s: number, a: number) => `${s}:${a}`;

const AYAT_PER_SURAH = new Map<number, Ayat[]>();
for (const x of AYAT) {
  if (!AYAT_PER_SURAH.has(x.s)) AYAT_PER_SURAH.set(x.s, []);
  AYAT_PER_SURAH.get(x.s)!.push(x);
}
const SEGMEN_PER_SURAH = new Map<number, Segmen[]>();
for (const g of SEGMEN) {
  if (!SEGMEN_PER_SURAH.has(g.s)) SEGMEN_PER_SURAH.set(g.s, []);
  SEGMEN_PER_SURAH.get(g.s)!.push(g);
}
const SEGMEN_PER_ID = new Map(SEGMEN.map((g) => [g.id, g]));

export const surah = (no: number) => SURAH.find((x) => x.no === no);
export const ayatSurah = (no: number) => AYAT_PER_SURAH.get(no) ?? [];
export const segmenSurah = (no: number) => SEGMEN_PER_SURAH.get(no) ?? [];
export const segmenId = (id: string) => SEGMEN_PER_ID.get(id);

export function ayatSegmen(g: Segmen): Ayat[] {
  return ayatSurah(g.s).filter((x) => x.a >= g.dari && x.a <= g.sampai);
}

export const kunciSegmen = (g: Segmen) => ayatSegmen(g).map((x) => kunciAyat(x.s, x.a));

export function labelSegmen(g: Segmen): string {
  const nama = surah(g.s)?.latin ?? String(g.s);
  return g.dari === g.sampai ? `${nama} : ${g.dari}` : `${nama} : ${g.dari}–${g.sampai}`;
}

// Urutan hafalan mengikuti kaidah Syaikh Al-Qasim: dari An-Nas menuju An-Naba'.
// Di dalam satu surah tetap dari ayat pertama.
export const URUTAN_SURAH = [...SURAH].sort((a, b) => b.no - a.no);
export const SEGMEN_URUT = URUTAN_SURAH.flatMap((x) => segmenSurah(x.no));

// Jumlah baris teks Juz 30 (perkiraan). Setengah juz = kuota murajaah harian menurut buku.
export const TOTAL_BARIS = SEGMEN.reduce((a, g) => a + g.baris, 0);

// Huruf pertama tiap kata, untuk petunjuk saat menguji hafalan.
// Tanda baca (harakat) setelah huruf pertama ikut supaya bentuknya terbaca.
export function hurufAwal(teks: string): string {
  return teks
    .split(' ')
    .map((k) => {
      const m = k.match(/^[^ً-ٰٟۖ-ۭ][ً-ٰٟۖ-ۭ]*/);
      return m ? m[0] + '…' : k;
    })
    .join(' ');
}
