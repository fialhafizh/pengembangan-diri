import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/puasa.json';
import { kunciHari } from './checklist';
import { geserHari, tanggalDari } from './statistik';
import { keHijriah, type TanggalHijriah } from './hijriah';
import { hariHaidTercatat } from './siklus/prediksi';
import type { SimpananSiklus } from './siklus/store';

// Modul Puasa: data dalil (data/puasa.json), aturan tanggal puasa sunnah, utang puasa, dan pengingat.

export type Dalil = { judul: string; arab?: string; latin?: string; arti?: string; perawi?: string; rujukan: string; derajat: string };
export type Kapan = { hari?: number[]; tanggal?: number[]; bulan?: number; dari?: number; selang?: boolean; bebas?: boolean };
export type Sunnah = { id: string; nama: string; kapan: Kapan; ikon: string; ringkas: string; dalil: string[]; fikih: string[]; notif: string | null };

export const DATA = data;
export const DALIL = data.dalil as Record<string, Dalil>;
export const SUNNAH = data.sunnah as Sunnah[];

// ---------------------------------------------------------------------------
// Penyimpanan

export type JenisPuasa = 'ramadhan' | 'qadha' | 'sunnah' | 'nazar' | 'kafarat';
export type AlasanUtang = 'haid' | 'nifas' | 'sakit' | 'safar' | 'hamil' | 'menyusui' | 'lain';

export type PengaturanPuasa = {
  pengingat: Record<string, boolean>; // id puasa sunnah -> aktif
  jam: string; // pengingat malam sebelumnya, HH:MM
  sahur: boolean; // pengingat sahur untuk hari puasa sunnah yang diingatkan
  sahurRamadhan: boolean;
  lailatulQadar: boolean; // pengingat malam-malam ganjil sepuluh terakhir
  koreksiHijriah: number; // −2..+2 hari, mengikuti keputusan pemerintah
};

export type SimpananPuasa = {
  versi: 1;
  catatan: Record<string, { jenis: JenisPuasa; sunnah?: string[] }>;
  // Utang puasa manual per tahun hijriah Ramadhan, per alasan (selain haid yang dihitung otomatis)
  utang: Record<string, Partial<Record<AlasanUtang, number>>>;
  pengaturan: PengaturanPuasa;
};

export const PENGATURAN_DEFAULT: PengaturanPuasa = {
  pengingat: { senin: true, kamis: true, 'ayyamul-bidh': true, arafah: true, dzulhijjah: false, tasua: true, asyura: true, syawal: true },
  jam: '20:30',
  sahur: false,
  sahurRamadhan: true,
  lailatulQadar: true,
  koreksiHijriah: 0,
};

const KUNCI = 'puasa.v1';
let cache: SimpananPuasa | null = null;
let memuat: Promise<SimpananPuasa> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const pendengar = new Set<(s: SimpananPuasa) => void>();

function kosong(): SimpananPuasa {
  return { versi: 1, catatan: {}, utang: {}, pengaturan: { ...PENGATURAN_DEFAULT, pengingat: { ...PENGATURAN_DEFAULT.pengingat } } };
}

export function muatPuasa(): Promise<SimpananPuasa> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        const s = raw ? (JSON.parse(raw) as SimpananPuasa) : kosong();
        s.pengaturan = { ...PENGATURAN_DEFAULT, ...s.pengaturan, pengingat: { ...PENGATURAN_DEFAULT.pengingat, ...s.pengaturan?.pengingat } };
        cache = s;
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

export async function ubahPuasa(fn: (s: SimpananPuasa) => void): Promise<SimpananPuasa> {
  const s = await muatPuasa();
  fn(s);
  cache = { ...s };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    if (cache) AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  }, 300);
  for (const p of pendengar) p(cache);
  return cache;
}

export function usePuasa(): SimpananPuasa | null {
  const [s, setS] = useState<SimpananPuasa | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatPuasa().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}

// ---------------------------------------------------------------------------
// Aturan tanggal

export const hijriahDari = (hari: string, koreksi: number) => keHijriah(tanggalDari(hari), koreksi);

export type Larangan = { id: string; nama: string; haram: boolean };

// Hari terlarang berpuasa (haram), atau makruh bila Jumat saja.
export function laranganPada(hari: string, h: TanggalHijriah): Larangan | null {
  if (h.bulan === 10 && h.hari === 1) return { id: 'id', nama: 'Idul Fitri', haram: true };
  if (h.bulan === 12 && h.hari === 10) return { id: 'id', nama: 'Idul Adha', haram: true };
  if (h.bulan === 12 && h.hari >= 11 && h.hari <= 13) return { id: 'tasyriq', nama: 'Hari tasyriq', haram: true };
  if (h.bulan === 8 && h.hari >= 29) return { id: 'mendahului', nama: 'Sehari sebelum Ramadhan (hari syak)', haram: false };
  return null;
}

// Puasa sunnah yang jatuh pada tanggal tertentu (urut dari yang paling utama)
export function sunnahPada(hari: string, h: TanggalHijriah): Sunnah[] {
  if (laranganPada(hari, h)?.haram) return [];
  if (h.bulan === 9) return []; // Ramadhan: puasa wajib
  const hariMinggu = tanggalDari(hari).getDay();
  const urut = ['arafah', 'asyura', 'tasua', 'dzulhijjah', 'syawal', 'ayyamul-bidh', 'senin', 'kamis'];
  const cocok = SUNNAH.filter((s) => {
    const k = s.kapan;
    if (k.selang || k.bebas) return false;
    if (k.hari) return k.hari.includes(hariMinggu);
    if (k.bulan && k.bulan !== h.bulan) return false;
    if (k.tanggal) return k.tanggal.includes(h.hari);
    if (k.dari) return h.hari >= k.dari;
    return false; // bulan Muharram/Sya'ban umum tidak dijadikan pengingat harian
  });
  return cocok.sort((a, b) => urut.indexOf(a.id) - urut.indexOf(b.id));
}

// Tanggal berikutnya (mulai hari ini) untuk satu jenis puasa sunnah, dalam 400 hari
export function tanggalBerikut(id: string, koreksi: number, mulai = kunciHari()): string | null {
  for (let i = 0; i < 400; i++) {
    const hari = geserHari(mulai, i);
    const h = hijriahDari(hari, koreksi);
    if (sunnahPada(hari, h).some((s) => s.id === id)) return hari;
  }
  return null;
}

export const isRamadhan = (h: TanggalHijriah) => h.bulan === 9;

// ---------------------------------------------------------------------------
// Utang puasa Ramadhan

export type Utang = {
  tahun: number; // tahun hijriah Ramadhan
  haid: number; // otomatis dari menu Siklus
  manual: Partial<Record<AlasanUtang, number>>;
  total: number;
  diqadha: number;
  sisa: number;
  batas: string | null; // perkiraan 1 Ramadhan berikutnya
};

export function hitungUtang(p: SimpananPuasa, siklus: SimpananSiklus | null, tahun: number, awalRamadhan: string, akhirRamadhan: string, batas: string | null): Utang {
  let haid = 0;
  if (siklus) {
    const hariHaid = hariHaidTercatat(siklus);
    for (let d = awalRamadhan; d <= akhirRamadhan; d = geserHari(d, 1)) if (hariHaid.has(d)) haid++;
  }
  const manual = p.utang[String(tahun)] ?? {};
  const total = haid + Object.values(manual).reduce((a, b) => a + (b ?? 0), 0);
  const diqadha = Object.entries(p.catatan).filter(([d, c]) => c.jenis === 'qadha' && d > akhirRamadhan && (!batas || d < batas)).length;
  return { tahun, haid, manual, total, diqadha, sisa: Math.max(0, total - diqadha), batas };
}

export const NAMA_ALASAN: Record<AlasanUtang, string> = {
  haid: 'Haid',
  nifas: 'Nifas',
  sakit: 'Sakit',
  safar: 'Safar (bepergian)',
  hamil: 'Hamil',
  menyusui: 'Menyusui',
  lain: 'Lainnya',
};

// Fidyah: 1 mud ≈ 625 g (Almanhaj) dan ½ sha' ≈ 1,5 kg (Ibnu Baz)
export function hitungFidyah(hari: number) {
  return { mudKg: (hari * data.fidyah.mudGram) / 1000, setengahShaKg: (hari * data.fidyah.setengahShaGram) / 1000 };
}
