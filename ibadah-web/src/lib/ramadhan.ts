import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/ramadhan.json';
import { geserHari } from './statistik';
import { dariHijriah, type TanggalHijriah } from './hijriah';
import { kunciHari } from './checklist';

// Menu Ramadhan: bab-bab keutamaan & amalan (data/ramadhan.json), agenda harian, dan target.

export type BabRamadhan = { id: string; ikon: string; judul: string; ringkas: string; poin: string[]; dalil: string[] };
export type Amalan = { id: string; teks: string; dalil: string | null };
export type Agenda = { waktu: string; ikon: string; amalan: Amalan[] };

export const DATA_RAMADHAN = data;
export const BAB_RAMADHAN = data.bab as BabRamadhan[];
export const AGENDA = data.agenda as Agenda[];
export const JUMLAH_AMALAN = AGENDA.reduce((a, g) => a + g.amalan.length, 0);

export type SimpananRamadhan = {
  versi: 1;
  agenda: Record<string, string[]>; // tanggal -> id amalan selesai
  juz: Record<string, number>; // tanggal -> juz dibaca
  sedekah: Record<string, number>; // tanggal -> rupiah
  buka: Record<string, number>; // tanggal -> porsi buka dibagikan
  target: { khatam: number; sedekah: number; buka: number };
};

const KUNCI = 'ramadhan.v1';
let cache: SimpananRamadhan | null = null;
let memuat: Promise<SimpananRamadhan> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const pendengar = new Set<(s: SimpananRamadhan) => void>();

const kosong = (): SimpananRamadhan => ({ versi: 1, agenda: {}, juz: {}, sedekah: {}, buka: {}, target: { khatam: 1, sedekah: 10000, buka: 10 } });

export function muatRamadhan(): Promise<SimpananRamadhan> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        cache = raw ? { ...kosong(), ...(JSON.parse(raw) as SimpananRamadhan) } : kosong();
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

export async function ubahRamadhan(fn: (s: SimpananRamadhan) => void): Promise<SimpananRamadhan> {
  const s = await muatRamadhan();
  fn(s);
  cache = { ...s };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    if (cache) AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  }, 300);
  for (const p of pendengar) p(cache);
  return cache;
}

export function useRamadhan(): SimpananRamadhan | null {
  const [s, setS] = useState<SimpananRamadhan | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatRamadhan().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}

export function toggleAmalan(hari: string, id: string) {
  return ubahRamadhan((s) => {
    const daftar = new Set(s.agenda[hari] ?? []);
    if (daftar.has(id)) daftar.delete(id);
    else daftar.add(id);
    s.agenda = { ...s.agenda, [hari]: [...daftar] };
  });
}

// ---------------------------------------------------------------------------
// Status Ramadhan untuk tanggal tertentu

export type StatusRamadhan =
  | { jenis: 'ramadhan'; hari: number; sisa: number; malamGanjil: boolean; sepuluhAkhir: boolean; awal: string; akhir: string }
  | { jenis: 'menunggu'; tahun: number; mulai: string; hariLagi: number };

// h = tanggal hijriah hari ini. Malam ke-n dimulai saat Maghrib hari ke-(n−1); malam nanti = malam ke-(hari+1).
export function statusRamadhan(hariIni: string, h: TanggalHijriah, koreksi: number): StatusRamadhan {
  if (h.bulan === 9) {
    const awal = kunciHari(dariHijriah(h.tahun, 9, 1, koreksi));
    const akhir = geserHari(kunciHari(dariHijriah(h.tahun, 10, 1, koreksi)), -1);
    const malamNanti = h.hari + 1;
    return {
      jenis: 'ramadhan',
      hari: h.hari,
      sisa: h.panjangBulan - h.hari,
      malamGanjil: malamNanti >= 21 && malamNanti % 2 === 1 && malamNanti <= h.panjangBulan,
      sepuluhAkhir: h.hari >= 20,
      awal,
      akhir,
    };
  }
  const tahun = h.bulan > 9 ? h.tahun + 1 : h.tahun;
  const mulai = kunciHari(dariHijriah(tahun, 9, 1, koreksi));
  let n = 0;
  for (let d = hariIni; d < mulai && n < 400; d = geserHari(d, 1)) n++;
  return { jenis: 'menunggu', tahun, mulai, hariLagi: n };
}

// Rekap bulan Ramadhan berjalan: total juz, sedekah, porsi buka, rata-rata agenda
export function rekapRamadhan(s: SimpananRamadhan, awal: string, sampai: string) {
  let juz = 0;
  let sedekah = 0;
  let buka = 0;
  let agenda = 0;
  let hari = 0;
  for (let d = awal; d <= sampai; d = geserHari(d, 1)) {
    juz += s.juz[d] ?? 0;
    sedekah += s.sedekah[d] ?? 0;
    buka += s.buka[d] ?? 0;
    agenda += (s.agenda[d]?.length ?? 0) / JUMLAH_AMALAN;
    hari++;
  }
  return { juz, khatam: juz / 30, sedekah, buka, agendaRata: hari ? Math.round((agenda / hari) * 100) : 0 };
}
