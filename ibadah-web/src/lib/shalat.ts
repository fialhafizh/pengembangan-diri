import data from '../data/shalat.json';
import videoLama from '../data/video-shalat.json';
import type { DalilLengkap } from '../components/dalil';
import type { Ebook, Sumber, Video } from './zakat';

// Menu Shalat & Thaharah (data/shalat.json versi 2): kamus dalil berteks Arab, bab per kelompok, kesalahan umum.

export type BabShalat = { id: string; ikon: string; judul: string; ringkasan: string; poin: string[]; dalil: string[] };
export type Kelompok = { id: string; judul: string; ikon: string; ket: string; bab: string[] };
export type Kesalahan = { fase: string; salah: string; benar: string };

export const DATA_SHALAT = data;
export const DALIL_SHALAT = data.dalil as Record<string, DalilLengkap>;
export const BAB_SHALAT = data.bab as BabShalat[];
export const KELOMPOK_SHALAT = data.kelompok as Kelompok[];
export const KESALAHAN_SHALAT = data.kesalahan as Kesalahan[];
export const SUMBER_SHALAT = data.sumber as Sumber[];
export const EBOOK_SHALAT = data.ebook as Ebook[];

// Video lama (2 judul) digabung dengan video baru, tanpa duplikat URL.
const lama = (videoLama.video as { judul: string; ustadz: string; url: string; bab: string; status: string }[]).map((v) => ({ ...v, kanal: v.ustadz }));
export const VIDEO_SHALAT: Video[] = [...(data.video as Video[]), ...lama.filter((v) => !(data.video as Video[]).some((x) => x.url === v.url))];

export const cariBab = (id: string) => BAB_SHALAT.find((b) => b.id === id);

// Bab berikutnya mengikuti urutan kelompok, untuk tombol "Bab berikutnya".
export function babBerikut(id: string): BabShalat | undefined {
  const urut = KELOMPOK_SHALAT.flatMap((k) => k.bab);
  const i = urut.indexOf(id);
  return i >= 0 && i < urut.length - 1 ? cariBab(urut[i + 1]) : undefined;
}

export function kesalahanPerFase(): { fase: string; daftar: Kesalahan[] }[] {
  const hasil: { fase: string; daftar: Kesalahan[] }[] = [];
  for (const k of KESALAHAN_SHALAT) {
    let g = hasil.find((x) => x.fase === k.fase);
    if (!g) hasil.push((g = { fase: k.fase, daftar: [] }));
    g.daftar.push(k);
  }
  return hasil;
}
