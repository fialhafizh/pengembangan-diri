// Data kalender ibadah tahunan (dibangun scripts/bangun-kalender.mjs dari korpus berdalil).
import data from '../data/kalender-ibadah.json';
import type { DalilLengkap } from '../components/dalil';

export type JenisHari = 'wajib' | 'puasa' | 'malam' | 'raya' | 'bulan' | 'larangan';
export type HariIbadah = { id: string; bulan: number; hari: number; sampai?: number; jenis: JenisHari; ikon: string; judul: string; ringkas: string; dalil: (DalilLengkap & { id: string })[] };
export type Rutin = { id: string; jenis: JenisHari; ikon: string; judul: string; ringkas: string; dalil: (DalilLengkap & { id: string })[] };

export const KALENDER = data as unknown as { catatan: string; hari: HariIbadah[]; rutin: Rutin[]; tidakDimasukkan: { ringkas: string; dalil: (DalilLengkap & { id: string })[] } };

export const LABEL_JENIS: Record<JenisHari, { label: string; warna: string; latar: string }> = {
  wajib: { label: 'Wajib', warna: '#1E3A8A', latar: '#EEF2FF' },
  puasa: { label: 'Puasa sunnah', warna: '#166534', latar: '#F0FDF4' },
  malam: { label: 'Malam utama', warna: '#6B21A8', latar: '#FAF5FF' },
  raya: { label: 'Hari raya', warna: '#9A3412', latar: '#FFF7ED' },
  bulan: { label: 'Bulan/hari utama', warna: '#0F766E', latar: '#F0FDFA' },
  larangan: { label: 'Tidak berpuasa', warna: '#991B1B', latar: '#FEF2F2' },
};
