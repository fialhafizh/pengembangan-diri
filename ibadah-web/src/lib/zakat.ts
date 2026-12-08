import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/zakat.json';
import type { DalilLengkap } from '../components/dalil';

// Menu Zakat: bab fikih (data/zakat.json) dan kalkulator zakat mal, dagang, pertanian, ternak, fitri.

export type Bab = { id: string; ikon: string; judul: string; ringkas: string; poin: string[]; dalil: string[] };
export type Video = { judul: string; ustadz: string; kanal: string; url: string; bab: string; status: string };
export type Sumber = { judul: string; situs: string; url: string };
export type Ebook = { judul: string; penulis: string; penerbit: string };

export const DATA_ZAKAT = data;
export const DALIL_ZAKAT = data.dalil as Record<string, DalilLengkap>;
export const BAB_ZAKAT = data.bab as Bab[];
export const NISHAB = data.nishab;
export const VIDEO_ZAKAT = data.video as Video[];

// ---------- Kalkulator (fungsi murni, diuji di uji/zakat) ----------

export type DasarNishab = 'emas' | 'perak';

export function nilaiNishab(dasar: DasarNishab, hargaEmas: number, hargaPerak: number): number {
  return dasar === 'emas' ? NISHAB.emasGram * hargaEmas : NISHAB.perakGram * hargaPerak;
}

export type HasilZakat = { total: number; nishab: number; wajib: boolean; zakat: number };

function hasil(total: number, nishab: number, kadar = NISHAB.kadar): HasilZakat {
  const t = Math.max(0, total);
  const wajib = nishab > 0 && t >= nishab;
  return { total: t, nishab, wajib, zakat: wajib ? Math.round(t * kadar) : 0 };
}

// Zakat mal: uang + emas + perak (nilai jual) + piutang lancar − utang jatuh tempo.
export function zakatMal(m: {
  uang: number;
  emasGram: number;
  perakGram: number;
  piutang: number;
  utang: number;
  hargaEmas: number;
  hargaPerak: number;
  dasar: DasarNishab;
}): HasilZakat {
  const total = m.uang + m.emasGram * m.hargaEmas + m.perakGram * m.hargaPerak + m.piutang - m.utang;
  return hasil(total, nilaiNishab(m.dasar, m.hargaEmas, m.hargaPerak));
}

// Zakat perdagangan: stok (harga jual) + kas + piutang lancar − utang jatuh tempo.
export function zakatDagang(m: { stok: number; kas: number; piutang: number; utang: number; nishab: number }): HasilZakat {
  return hasil(m.stok + m.kas + m.piutang - m.utang, m.nishab);
}

// Zakat hasil bumi: 10% bila tanpa biaya pengairan, 5% bila berbiaya; nishab 5 wasaq (kg).
export function zakatTani(m: { kg: number; irigasiBerbiaya: boolean; nishabKg?: number; hargaPerKg?: number }) {
  const nishabKg = m.nishabKg ?? NISHAB.wasaqKg;
  const kadar = m.irigasiBerbiaya ? 0.05 : 0.1;
  const wajib = m.kg >= nishabKg;
  const kg = wajib ? Math.round(m.kg * kadar * 10) / 10 : 0;
  return { wajib, kadar, nishabKg, kg, rupiah: Math.round(kg * (m.hargaPerKg ?? 0)) };
}

export type JenisTernak = 'unta' | 'sapi' | 'kambing';
type Baris = [number, number, string];
const TERNAK = data.ternak as unknown as Record<JenisTernak, Baris[]>;
const NISHAB_TERNAK: Record<JenisTernak, number> = { unta: 5, sapi: 30, kambing: 40 };

// Mengembalikan teks kewajiban zakat ternak sesuai tabel hadits.
export function zakatTernak(jenis: JenisTernak, n: number): { wajib: boolean; teks: string } {
  const ekor = Math.floor(n);
  if (ekor < NISHAB_TERNAK[jenis]) return { wajib: false, teks: `Belum mencapai nishab (${NISHAB_TERNAK[jenis]} ekor).` };
  const baris = TERNAK[jenis].find(([a, b]) => ekor >= a && ekor <= b);
  if (baris) return { wajib: true, teks: baris[2] };
  if (jenis === 'kambing') return { wajib: true, teks: `${Math.floor(ekor / 100)} kambing` };
  if (jenis === 'unta') return { wajib: true, teks: kombinasi(ekor, 40, 50, 'bintu labun', 'hiqqah') };
  return { wajib: true, teks: kombinasi(ekor, 30, 40, "tabi'", 'musinnah') };
}

// Untuk unta > 120 dan sapi ≥ 120: cari kombinasi a×kecil + b×besar yang paling banyak menutup jumlah ternak.
function kombinasi(n: number, kecil: number, besar: number, nKecil: string, nBesar: string): string {
  let terbaik = { a: 0, b: 0, isi: -1 };
  for (let b = 0; b * besar <= n; b++) {
    const a = Math.floor((n - b * besar) / kecil);
    const isi = a * kecil + b * besar;
    if (isi > terbaik.isi || (isi === terbaik.isi && b > terbaik.b)) terbaik = { a, b, isi };
  }
  const bagian = [];
  if (terbaik.b) bagian.push(`${terbaik.b} ${nBesar}`);
  if (terbaik.a) bagian.push(`${terbaik.a} ${nKecil}`);
  return bagian.join(' + ');
}

// Zakat fitri: jumlah jiwa × takaran (kg) makanan pokok.
export function zakatFitri(jiwa: number, kgPerJiwa = NISHAB.fitrahKg, hargaPerKg = 0) {
  const kg = Math.round(Math.max(0, Math.floor(jiwa)) * kgPerJiwa * 10) / 10;
  return { kg, rupiah: Math.round(kg * hargaPerKg) };
}

export const rupiah = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');

// Membaca angka dari input pengguna: "1.250.000" -> 1250000, "2,5" -> 2.5, "2.5" -> 2.5.
// Titik dianggap desimal hanya bila muncul sekali dan diikuti 1–2 angka di akhir.
export function angka(teks: string): number {
  let t = teks.replace(/[^0-9.,]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (!/^\d*\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

// ---------- Simpanan: harga emas/perak & pilihan nishab ----------

export type SimpananZakat = { versi: 1; hargaEmas: number; hargaPerak: number; dasar: DasarNishab; diperbarui: string | null };

const KUNCI = 'zakat.v1';
let cache: SimpananZakat | null = null;
let memuat: Promise<SimpananZakat> | null = null;
const pendengar = new Set<(s: SimpananZakat) => void>();

// Harga awal hanya contoh; pengguna diminta memperbarui sesuai harga hari ini.
const kosong = (): SimpananZakat => ({ versi: 1, hargaEmas: 0, hargaPerak: 0, dasar: 'perak', diperbarui: null });

export function muatZakat(): Promise<SimpananZakat> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        cache = raw ? { ...kosong(), ...(JSON.parse(raw) as SimpananZakat) } : kosong();
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

export async function ubahZakat(fn: (s: SimpananZakat) => void): Promise<SimpananZakat> {
  const s = await muatZakat();
  fn(s);
  cache = { ...s };
  await AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  for (const p of pendengar) p(cache);
  return cache;
}

export function useZakat(): SimpananZakat | null {
  const [s, setS] = useState<SimpananZakat | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatZakat().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}
