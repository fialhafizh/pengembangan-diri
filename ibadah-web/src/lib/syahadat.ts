import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/syahadat.json';
import type { DalilLengkap } from '../components/dalil';
import type { Ebook, Sumber, Video } from './zakat';

// Menu Syahadat: Tsalatsatul Ushul + Al-Ushul As-Sittah (rujukan utama), Al-Qawa'id Al-Arba', Nawaqidhul Islam,
// dan pelengkap akidah. Data: data/syahadat.json.

export type Matan = { arab: string; arti: string };
export type BabSyahadat = { id: string; kitab: string; ikon: string; judul: string; ringkas: string; matan: Matan[]; poin: string[]; dalil: string[] };
export type Kitab = { id: string; judul: string; arab: string; penulis: string; peran: string; ket: string };
export type ItemDalil = { nama: string; arab: string; makna: string; dalil: string[]; lawan?: string };
export type Pembatal = { no: number; arab: string; arti: string; dalil: string[] };
export type Soal = { tanya: string; pilihan: string[]; benar: number; jelas: string };

export const DATA_SYAHADAT = data;
export const DALIL_SYAHADAT = data.dalil as Record<string, DalilLengkap>;
export const KITAB = data.kitab as Kitab[];
export const BAB_SYAHADAT = data.bab as BabSyahadat[];
export const MACAM_IBADAH = data.macamIbadah as ItemDalil[];
export const SYARAT = data.syarat as ItemDalil[];
export const NAWAQIDH = data.nawaqidh as Pembatal[];
export const KUIS = data.kuis as Soal[];
export const VIDEO_SYAHADAT = data.video as Video[];
export const SUMBER_SYAHADAT = data.sumber as Sumber[];
export const EBOOK_SYAHADAT = data.ebook as Ebook[];

export const babPerKitab = (kitab: string) => BAB_SYAHADAT.filter((b) => b.kitab === kitab);

// Skor kuis: jumlah jawaban benar dari daftar indeks jawaban (null = belum dijawab).
export function nilaiKuis(jawaban: (number | null)[]): { benar: number; dijawab: number } {
  let benar = 0;
  let dijawab = 0;
  jawaban.forEach((j, i) => {
    if (j === null || j === undefined) return;
    dijawab++;
    if (KUIS[i] && KUIS[i].benar === j) benar++;
  });
  return { benar, dijawab };
}

// ---------- Simpanan: bab yang sudah dibaca & skor kuis terbaik ----------

export type SimpananSyahadat = { versi: 1; dibaca: string[]; skorTerbaik: number };
const KUNCI = 'syahadat.v1';
let cache: SimpananSyahadat | null = null;
let memuat: Promise<SimpananSyahadat> | null = null;
const pendengar = new Set<(s: SimpananSyahadat) => void>();
const kosong = (): SimpananSyahadat => ({ versi: 1, dibaca: [], skorTerbaik: 0 });

export function muatSyahadat(): Promise<SimpananSyahadat> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        cache = raw ? { ...kosong(), ...(JSON.parse(raw) as SimpananSyahadat) } : kosong();
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

async function ubah(fn: (s: SimpananSyahadat) => void) {
  const s = await muatSyahadat();
  fn(s);
  cache = { ...s, dibaca: [...s.dibaca] };
  await AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  for (const p of pendengar) p(cache);
  return cache;
}

export const tandaiDibaca = (id: string) =>
  ubah((s) => {
    if (!s.dibaca.includes(id)) s.dibaca.push(id);
  });

export const catatSkor = (skor: number) =>
  ubah((s) => {
    s.skorTerbaik = Math.max(s.skorTerbaik, skor);
  });

export function useSyahadat(): SimpananSyahadat | null {
  const [s, setS] = useState<SimpananSyahadat | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatSyahadat().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}
