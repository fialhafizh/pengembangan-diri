import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/hadits-lemah.json';
import type { DalilLengkap } from '../components/dalil';
import { DALIL_SHALAT } from './shalat';
import { DALIL_SYAHADAT } from './syahadat';
import type { Ebook, Sumber } from './zakat';

// Menu Hadits Lemah & Palsu: hadits populer yang tidak shahih, derajat dan penilaian ulama, penjelasan,
// dalil pengganti yang shahih, dan kaitan ke bab modul lain. Data: data/hadits-lemah.json.

export type HaditsLemah = {
  id: string;
  kategori: string;
  judul: string;
  arab: string;
  arti: string;
  derajat: string;
  penilaian: string[];
  penjelasan: string;
  terkait: string[]; // "shalat:<bab>", "haji:<bab>", "zakat:<bab>", "syahadat:<bab>", atau "puasa"
  gantinya: string[]; // "hl:<kunci>", "shalat:<kunci>", "syahadat:<kunci>"
};
export type Kategori = { id: string; judul: string; ikon: string };

export const DATA_HL = data;
export const HADITS_LEMAH = data.hadits as HaditsLemah[];
export const KATEGORI_HL = data.kategori as Kategori[];
export const ISTILAH_HL = data.istilah as { istilah: string; arti: string }[];
export const KAIDAH_HL = data.kaidah as string[];
export const SUMBER_HL = data.sumber as Sumber[];
export const EBOOK_HL = data.ebook as Ebook[];
const DALIL_HL = data.dalil as Record<string, DalilLengkap>;

export const cariHadits = (id: string) => HADITS_LEMAH.find((h) => h.id === id);
export const kategoriDari = (id: string) => KATEGORI_HL.find((k) => k.id === id);

// Derajat terberat (palsu, batil, tanpa asal) diberi warna merah tua; lemah biasa oranye; khilaf ungu.
export function warnaDerajat(derajat: string): string {
  if (/Palsu|Batil|Tidak ada asalnya|Bukan hadits/.test(derajat)) return '#991B1B';
  if (/Diperselisihkan/.test(derajat)) return '#6D28D9';
  if (/sekali/.test(derajat)) return '#C2410C';
  return '#B45309';
}

// Hadits lemah yang beredar seputar satu bab, misalnya terkaitDengan('shalat:9-qunut').
export const terkaitDengan = (kunci: string) => HADITS_LEMAH.filter((h) => h.terkait.includes(kunci));

// Dalil pengganti yang shahih, dari kamus menu ini atau dari menu Shalat dan Syahadat.
export function dalilGantinya(h: HaditsLemah): DalilLengkap[] {
  const kamus: Record<string, Record<string, DalilLengkap>> = { hl: DALIL_HL, shalat: DALIL_SHALAT, syahadat: DALIL_SYAHADAT };
  return h.gantinya
    .map((g) => {
      const [m, k] = g.split(':');
      return kamus[m]?.[k];
    })
    .filter((d): d is DalilLengkap => !!d);
}

const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ًͯ-ٰٟ']/g, '');

// Pencarian di judul, terjemah, dan penjelasan; kategori 'semua' berarti tanpa saringan.
export function saringHadits(kata: string, kategori: string): HaditsLemah[] {
  const q = normal(kata.trim());
  return HADITS_LEMAH.filter(
    (h) =>
      (kategori === 'semua' || h.kategori === kategori) &&
      (!q || normal(`${h.judul} ${h.arti} ${h.penjelasan} ${h.arab}`).includes(q))
  );
}

// ---------- Pilihan harian untuk notifikasi ----------

// Kategori yang didahulukan sesuai musimnya: bulan hijriah tertentu dan hari Jumat.
const MUSIM: Record<number, string[]> = { 1: ['bulan'], 7: ['bulan'], 8: ['bulan', 'puasa'], 9: ['puasa'], 12: ['haji'] };

// Satu hadits per hari, bergilir tanpa acak supaya bisa dijadwalkan jauh hari.
// Pada hari bermusim (Ramadhan, Rajab, Sya'ban, Muharram, Dzulhijjah, Jumat) selang-seling dengan kategori musimnya.
export function pilihHarian(tanggal: Date, bulanHijriah: number): HaditsLemah {
  const hariKe = Math.floor(Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) / 86_400_000);
  const musim = tanggal.getDay() === 5 ? ['jumat'] : MUSIM[bulanHijriah] ?? [];
  const kolam = HADITS_LEMAH.filter((h) => musim.includes(h.kategori));
  if (kolam.length && hariKe % 2 === 0) return kolam[Math.floor(hariKe / 2) % kolam.length];
  return HADITS_LEMAH[(hariKe * 7) % HADITS_LEMAH.length];
}

// ---------- Simpanan: pengingat harian & yang sudah dibaca ----------

export type SimpananHL = { versi: 1; aktif: boolean; jam: string; dibaca: string[] };
export const JAM_HL = ['06:30', '12:30', '16:00', '20:00'];
const KUNCI = 'haditsLemah.v1';
let cache: SimpananHL | null = null;
let memuat: Promise<SimpananHL> | null = null;
const pendengar = new Set<(s: SimpananHL) => void>();
const kosong = (): SimpananHL => ({ versi: 1, aktif: true, jam: '20:00', dibaca: [] });

export function muatHL(): Promise<SimpananHL> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        cache = raw ? { ...kosong(), ...(JSON.parse(raw) as SimpananHL) } : kosong();
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

async function ubah(fn: (s: SimpananHL) => void) {
  const s = await muatHL();
  const baru = { ...s, dibaca: [...s.dibaca] };
  fn(baru);
  cache = baru;
  await AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  for (const p of pendengar) p(cache);
  return cache;
}

export const tandaiDibacaHL = (id: string) =>
  ubah((s) => {
    if (!s.dibaca.includes(id)) s.dibaca.push(id);
  });
export const aturPengingatHL = (aktif: boolean, jam: string) =>
  ubah((s) => {
    s.aktif = aktif;
    s.jam = jam;
  });

export function useHL(): SimpananHL | null {
  const [s, setS] = useState<SimpananHL | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatHL().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}
