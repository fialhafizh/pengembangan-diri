import data from '../data/haji.json';
import type { DalilLengkap } from '../components/dalil';
import type { Bab, Ebook, Sumber, Video } from './zakat';

// Menu Haji & Umrah: data/haji.json (rujukan utama Ibnu Baz, dalil dicek di sunnah.com).

export type Langkah = { judul: string; isi: string; dalil: string[] };
export type HariHaji = { tanggal: string; nama: string; tempat: string; amalan: string[]; dalil: string[] };
export type Larangan = { larangan: string; untuk: string; akibat: string };
export type Dam = { sebab: string; jenis: string; isi: string; dalil: string };
export type Kesalahan = { fase: string; salah: string; benar: string };
export type Rukun = { rukun: string[]; wajib: string[]; sunnah: string[] };

export const DATA_HAJI = data;
export const DALIL_HAJI = data.dalil as Record<string, DalilLengkap>;
export const BAB_HAJI = data.bab as Bab[];
export const MANASIK_UMRAH = data.manasikUmrah as Langkah[];
export const HARI_HAJI = data.hariHaji as HariHaji[];
export const RUKUN_HAJI = data.rukun as { haji: Rukun; umrah: Rukun; catatan: string };
export const LARANGAN = data.larangan as Larangan[];
export const DAM = data.dam as Dam[];
export const DOA_HAJI = data.doa as string[];
export const KESALAHAN = data.kesalahan as Kesalahan[];
export const JABIR = data.jabir as string[];
export const VIDEO_HAJI = data.video as Video[];
export const SUMBER_HAJI = data.sumber as Sumber[];
export const EBOOK_HAJI = data.ebook as Ebook[];

// Kelompokkan kesalahan per fase, urutan sesuai kemunculan.
export function kesalahanPerFase(): { fase: string; daftar: Kesalahan[] }[] {
  const urut: { fase: string; daftar: Kesalahan[] }[] = [];
  for (const k of KESALAHAN) {
    let g = urut.find((x) => x.fase === k.fase);
    if (!g) urut.push((g = { fase: k.fase, daftar: [] }));
    g.daftar.push(k);
  }
  return urut;
}
