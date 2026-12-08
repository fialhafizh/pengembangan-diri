import { kunciHari } from '../checklist';
import { geserHari } from '../statistik';
import kuisData from '../../data/siklus/kuis.json';
import { ubahSiklus, type SimpananSiklus } from './store';

export type Soal = { id: string; t: string; q: string; p: string[]; b: number; e: string; s: string };
export const SOAL = kuisData.soal as Soal[];

// Bilangan acak berbiji supaya urutan pilihan tetap sama untuk soal yang sama
function hash(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function acak<T>(xs: T[], biji: number): T[] {
  const a = [...xs];
  let x = biji || 1;
  for (let i = a.length - 1; i > 0; i--) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    const j = (x >>> 0) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pilihan diacak; jawaban benar dilacak lewat teksnya.
export function pilihanAcak(q: Soal): { teks: string; benar: boolean }[] {
  return acak(
    q.p.map((teks, i) => ({ teks, benar: i === q.b })),
    hash(q.id)
  );
}

// Soal hari ini: dipilih tetap per tanggal dari soal yang belum dijawab.
export function soalHariIni(s: SimpananSiklus, hari = kunciHari()): Soal | null {
  const sudahHariIni = Object.entries(s.kuis.dijawab).find(([, v]) => v.hari === hari);
  if (sudahHariIni) return SOAL.find((q) => q.id === sudahHariIni[0]) ?? null;
  const belum = SOAL.filter((q) => !s.kuis.dijawab[q.id]);
  const daftar = belum.length ? belum : SOAL;
  return daftar[hash(hari) % daftar.length];
}

// Soal tambahan setelah soal harian dijawab
export function soalTambahan(s: SimpananSiklus, kecuali: string[]): Soal | null {
  const belum = SOAL.filter((q) => !s.kuis.dijawab[q.id] && !kecuali.includes(q.id));
  return belum.length ? belum[Math.floor(Math.random() * belum.length)] : null;
}

export function jawab(id: string, benar: boolean) {
  const hari = kunciHari();
  return ubahSiklus((s) => {
    if (s.kuis.dijawab[id]) return;
    s.kuis.dijawab[id] = { hari, benar };
  });
}

export function statistikKuis(s: SimpananSiklus, hariIni = kunciHari()) {
  const semua = Object.values(s.kuis.dijawab);
  const benar = semua.filter((x) => x.benar).length;
  const hari = new Set(semua.map((x) => x.hari));
  let rantai = 0;
  let h = hari.has(hariIni) ? hariIni : geserHari(hariIni, -1);
  while (hari.has(h)) {
    rantai++;
    h = geserHari(h, -1);
  }
  return { dijawab: semua.length, benar, total: SOAL.length, rantai };
}
