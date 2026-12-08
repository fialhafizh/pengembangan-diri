// Data situs Ibadah & Produktif yang ikut akun: kunci AsyncStorage (= localStorage di web) dan baris keuangan IndexedDB.
import { semuaBaris, tulisBarisMentah } from '../../lib/keuangan/idb';
import type { Adaptor, Catatan } from './mesin';
import type { Aturan } from './sinkron-inti';

const ATURAN: Record<string, Aturan> = {
  'checklist.item.v1': 'terbaru',
  'checklist.log.v1': 'gabung', // per hari per item
  'siklus.v1': 'gabung',
  'puasa.v1': 'gabung',
  'ramadhan.v1': 'gabung',
  'hafalan.v1': 'gabung',
  'zakat.v1': 'gabung',
  'syahadat.v1': 'gabung',
  'bookmark.v1': 'gabung',
  'jumat.v1': 'gabung',
  'kahfi.v1': 'gabung',
  'lokasi.v1': 'terbaru',
  'metode.v1': 'terbaru',
  'jam-air.v1': 'terbaru',
};
const KEU = 'keu:';
// PIN keuangan tetap per perangkat: tidak pernah dikirim ke server.
const TIDAK_DISINKRON = new Set(['kv:pin']);

export function aturanIbadah(kunci: string): Aturan | null {
  if (ATURAN[kunci]) return ATURAN[kunci];
  if (kunci.startsWith(KEU) && !TIDAK_DISINKRON.has(kunci.slice(KEU.length))) return 'terbaru';
  return null; // ukuran-teks.v1, telegram.*, cache
}

export const kunciLokalIbadah = (k: string) => !!ATURAN[k];

let keuanganBerubah = false;
/** Benar sekali setelah sinkron menulis baris keuangan (layar keuangan perlu dimuat ulang). */
export const ambilKeuanganBerubah = () => {
  const x = keuanganBerubah;
  keuanganBerubah = false;
  return x;
};

export const adaptorIbadah: Adaptor = {
  situs: 'ibadah',
  aturan: aturanIbadah,
  async baca() {
    const hasil: Catatan[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!ATURAN[k]) continue;
      try {
        hasil.push({ kunci: k, isi: JSON.parse(localStorage.getItem(k) ?? 'null') });
      } catch {
        // nilai rusak: tidak disinkron
      }
    }
    try {
      for (const r of (await semuaBaris()) as { kunci: string }[]) {
        if (aturanIbadah(KEU + r.kunci)) hasil.push({ kunci: KEU + r.kunci, isi: r });
      }
    } catch {
      // IndexedDB tidak tersedia (mode privat lama): hanya localStorage
    }
    return hasil;
  },
  async tulis(cs) {
    const baris: { kunci: string; baris: unknown | null }[] = [];
    for (const c of cs) {
      if (c.kunci.startsWith(KEU)) baris.push({ kunci: c.kunci.slice(KEU.length), baris: c.isi });
      else if (c.isi === null) localStorage.removeItem(c.kunci);
      else localStorage.setItem(c.kunci, JSON.stringify(c.isi));
    }
    if (baris.length) {
      await tulisBarisMentah(baris);
      keuanganBerubah = true;
    }
  },
};
