import type { DalilLengkap } from '../components/dalil';
import shalat from '../data/shalat.json';
import puasa from '../data/puasa.json';
import zakat from '../data/zakat.json';
import haji from '../data/haji.json';
import syahadat from '../data/syahadat.json';
import doa from '../data/doa-harian.json';
import haditsLemah from '../data/hadits-lemah.json';

// Indeks semua dalil (ayat & hadits) dari seluruh modul untuk Jelajah Dalil: pencarian dan statistik sumber.
// Tidak ada teks baru: semua dari data modul yang sudah diverifikasi.

export type Modul = 'Akidah' | 'Shalat' | 'Puasa' | 'Zakat' | 'Haji' | 'Doa' | 'Pengganti hadits lemah';
export type Kelas = "Ayat Al-Qur'an" | 'Shahih' | 'Hasan' | 'Lainnya';
export type Entri = DalilLengkap & {
  kunci: string;
  modul: Modul;
  bab: { judul: string; ikon?: string; rute: string } | null;
  kitab: string;
  kelas: Kelas;
  surah: string | null;
  cari: string;
};

export const MODUL: { id: Modul; ikon: string; rute: string }[] = [
  { id: 'Akidah', ikon: '☝️', rute: '/rukun/syahadat' },
  { id: 'Shalat', ikon: '🕌', rute: '/rukun/shalat' },
  { id: 'Puasa', ikon: '🌙', rute: '/puasa' },
  { id: 'Zakat', ikon: '💰', rute: '/rukun/zakat' },
  { id: 'Haji', ikon: '🕋', rute: '/rukun/haji' },
  { id: 'Doa', ikon: '🤲', rute: '/doa' },
  { id: 'Pengganti hadits lemah', ikon: '⚠️', rute: '/hadits-lemah' },
];

export const normal = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['‘’`ʼ]/g, '').replace(/\s+/g, ' ').trim();

/** Kitab sumber utama dari teks rujukan. */
export function kitabDari(rujukan: string): string {
  const r = rujukan;
  if (/^\s*(QS|Q\.?S\.?)\b/i.test(r)) return "Al-Qur'an";
  const bukhari = /bukhari/i.test(r);
  const muslim = /muslim/i.test(r);
  if (bukhari && muslim) return 'Bukhari & Muslim';
  if (bukhari) return 'Shahih Al-Bukhari';
  if (muslim) return 'Shahih Muslim';
  if (/ab[iu] ?da[wu]u?d/i.test(r)) return 'Sunan Abu Dawud';
  if (/tirmi(dz|dh|z|d)i/i.test(r)) return "Jami' At-Tirmidzi";
  if (/nasa/i.test(r)) return "Sunan An-Nasa'i";
  if (/ibnu? majah|ibn majah/i.test(r)) return 'Sunan Ibnu Majah';
  if (/ahmad/i.test(r)) return 'Musnad Ahmad';
  if (/malik|muwaththa/i.test(r)) return "Muwaththa' Malik";
  return 'Lainnya';
}

export function kelasDari(derajat: string, rujukan: string): Kelas {
  if (/ayat/i.test(derajat) || /^\s*QS\b/i.test(rujukan)) return "Ayat Al-Qur'an";
  if (/hasan/i.test(derajat) && !/^\s*s[h]?ahih\b/i.test(derajat)) return 'Hasan';
  if (/s[h]?ahih/i.test(derajat)) return 'Shahih';
  if (/hasan/i.test(derajat)) return 'Hasan';
  return 'Lainnya';
}

/** Nama surah dari rujukan "QS Al-Baqarah: 183" / "QS. An-Nisa' 4:59". */
export function surahDari(rujukan: string): string | null {
  const m = /^\s*QS\.?\s+([A-Za-z'‘’\- ]+?)\s*[[:\d(]/i.exec(rujukan);
  return m ? m[1].replace(/['‘’]$/, '').trim() : null;
}

type DalilMentah = { judul: string; arab?: string; latin?: string; arti?: string; perawi?: string; rujukan: string; derajat: string; catatan?: string };
type BabMentah = { id: string; judul: string; ikon?: string; dalil?: string[] };

function dariModul(modul: Modul, kamus: Record<string, DalilMentah>, bab: BabMentah[], rute: (id: string) => string): Entri[] {
  const babDari = new Map<string, Entri['bab']>();
  for (const b of bab) for (const k of b.dalil ?? []) if (!babDari.has(k)) babDari.set(k, { judul: b.judul, ikon: b.ikon, rute: rute(b.id) });
  return Object.entries(kamus).map(([k, d]) => buat(`${modul}:${k}`, modul, d, babDari.get(k) ?? null));
}

function buat(kunci: string, modul: Modul, d: DalilMentah, bab: Entri['bab']): Entri {
  return {
    ...d,
    kunci,
    modul,
    bab,
    kitab: kitabDari(d.rujukan ?? ''),
    kelas: kelasDari(d.derajat ?? '', d.rujukan ?? ''),
    surah: surahDari(d.rujukan ?? ''),
    cari: normal(`${d.judul} ${d.arti ?? ''} ${d.latin ?? ''} ${d.perawi ?? ''} ${d.rujukan} ${bab?.judul ?? ''}`),
  };
}

let cache: Entri[] | null = null;

export function semuaDalil(): Entri[] {
  if (cache) return cache;
  const doaList = (doa as { doa: (DalilMentah & { id: string; kategori: string })[] }).doa;
  cache = [
    ...dariModul('Akidah', syahadat.dalil as Record<string, DalilMentah>, syahadat.bab as BabMentah[], (id) => `/rukun/syahadat/bab?id=${id}`),
    ...dariModul('Shalat', shalat.dalil as Record<string, DalilMentah>, shalat.bab as BabMentah[], (id) => `/rukun/shalat/bab/${id}`),
    ...dariModul('Puasa', puasa.dalil as Record<string, DalilMentah>, [], () => '/puasa'),
    ...dariModul('Zakat', zakat.dalil as Record<string, DalilMentah>, zakat.bab as BabMentah[], (id) => `/rukun/zakat/bab?id=${id}`),
    ...dariModul('Haji', haji.dalil as Record<string, DalilMentah>, haji.bab as BabMentah[], (id) => `/rukun/haji/bab?id=${id}`),
    ...doaList.map((d) => buat(`Doa:${d.id}`, 'Doa', d, { judul: d.kategori, rute: '/doa' })),
    ...dariModul('Pengganti hadits lemah', haditsLemah.dalil as Record<string, DalilMentah>, [], () => '/hadits-lemah'),
  ];
  return cache;
}

export type Saring = { kata: string; modul: Modul | null; kitab: string | null; kelas: Kelas | null };

export function saring(daftar: Entri[], s: Saring): Entri[] {
  const kata = normal(s.kata).split(' ').filter(Boolean);
  return daftar.filter((e) => (!s.modul || e.modul === s.modul) && (!s.kitab || e.kitab === s.kitab) && (!s.kelas || e.kelas === s.kelas) && kata.every((k) => e.cari.includes(k)));
}

/** Hitung per kelompok. Nama yang hanya beda apostrof/huruf besar ('Aisyah = Aisyah) digabung; tampil dengan ejaan terbanyak. */
const hitung = <T,>(xs: T[], f: (x: T) => string | null | undefined) => {
  const m = new Map<string, { n: number; ejaan: Map<string, number> }>();
  for (const x of xs) {
    const k = f(x);
    if (!k) continue;
    const kunci = normal(k);
    const g = m.get(kunci) ?? { n: 0, ejaan: new Map() };
    g.n++;
    g.ejaan.set(k, (g.ejaan.get(k) ?? 0) + 1);
    m.set(kunci, g);
  }
  return [...m.values()]
    .map((g) => [[...g.ejaan.entries()].sort((a, b) => b[1] - a[1])[0][0], g.n] as [string, number])
    .sort((a, b) => b[1] - a[1]);
};

/** Nama perawi yang dirapikan (tanpa keterangan dalam kurung). */
const perawiRapi = (p?: string) => (p ? p.replace(/\(.*?\)/g, '').split(/[,;]| dan /)[0].trim() : null);

export type Statistik = {
  total: number;
  unik: number;
  perKelas: [string, number][];
  perKitab: [string, number][];
  perModul: [string, number][];
  perPerawi: [string, number][];
  perSurah: [string, number][];
  hadits: number;
};

export function statistik(daftar: Entri[]): Statistik {
  const hadits = daftar.filter((e) => e.kelas !== "Ayat Al-Qur'an");
  return {
    total: daftar.length,
    unik: new Set(daftar.map((e) => normal(e.rujukan))).size,
    perKelas: hitung(daftar, (e) => e.kelas),
    perKitab: hitung(daftar, (e) => e.kitab),
    perModul: hitung(daftar, (e) => e.modul),
    perPerawi: hitung(hadits, (e) => perawiRapi(e.perawi)).filter(([p]) => p.length > 2 && !/^-|^nabi/i.test(p)),
    perSurah: hitung(daftar, (e) => e.surah),
    hadits: hadits.length,
  };
}
