import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Data menu Siklus. Hanya tersimpan di perangkat (kunci siklus.v1).

export type Aliran = 'bercak' | 'ringan' | 'sedang' | 'deras' | 'sangatDeras';

// Satu periode haid. `selesai` kosong berarti masih berlangsung.
export type Haid = { mulai: string; selesai?: string };

export type CatatanHari = {
  aliran?: Aliran;
  // id kelompok (gejala, mood, mental, energi, tidur, keputihan, aktivitas, intim, tes, lain) -> id pilihan
  pilih: Record<string, string[]>;
  tidurJam?: number;
  berat?: number;
  suhu?: number;
  teks?: string;
};

export type Jawaban = string | string[] | number | null;

export type Pengaturan = {
  uzur: boolean; // tandai shalat di checklist sebagai uzur saat haid
  pengingat: string | null; // jam pengingat catat harian, "HH:MM"
  pengingatHaid: boolean; // pengingat 2 hari sebelum perkiraan haid
  tampilkanIntim: boolean;
};

export type SimpananSiklus = {
  versi: 1;
  onboarding: { selesai: boolean; jawaban: Record<string, Jawaban> };
  haid: Haid[];
  catatan: Record<string, CatatanHari>;
  kuis: { dijawab: Record<string, { hari: string; benar: boolean }> };
  pengaturan: Pengaturan;
};

const KUNCI = 'siklus.v1';

export const PENGATURAN_DEFAULT: Pengaturan = {
  uzur: false,
  pengingat: '20:00',
  pengingatHaid: true,
  tampilkanIntim: true,
};

export function kosongSiklus(): SimpananSiklus {
  return {
    versi: 1,
    onboarding: { selesai: false, jawaban: {} },
    haid: [],
    catatan: {},
    kuis: { dijawab: {} },
    pengaturan: { ...PENGATURAN_DEFAULT },
  };
}

let cache: SimpananSiklus | null = null;
let memuat: Promise<SimpananSiklus> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const pendengar = new Set<(s: SimpananSiklus) => void>();

export function muatSiklus(): Promise<SimpananSiklus> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        const s = raw ? (JSON.parse(raw) as SimpananSiklus) : kosongSiklus();
        s.pengaturan = { ...PENGATURAN_DEFAULT, ...s.pengaturan };
        cache = s;
      } catch {
        cache = kosongSiklus();
      }
      return cache;
    })();
  }
  return memuat;
}

function tulisNanti() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    if (cache) AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  }, 300);
}

export async function ubahSiklus(fn: (s: SimpananSiklus) => void): Promise<SimpananSiklus> {
  const s = await muatSiklus();
  fn(s);
  cache = { ...s };
  tulisNanti();
  for (const p of pendengar) p(cache);
  return cache;
}

export function useSiklus(): SimpananSiklus | null {
  const [s, setS] = useState<SimpananSiklus | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatSiklus().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}

export async function hapusSemuaSiklus() {
  cache = kosongSiklus();
  memuat = Promise.resolve(cache);
  await AsyncStorage.removeItem(KUNCI).catch(() => {});
  for (const p of pendengar) p(cache);
}
