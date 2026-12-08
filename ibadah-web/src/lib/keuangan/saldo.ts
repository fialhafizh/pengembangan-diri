import { ID_ADMIN, ID_PENYESUAIAN } from './bawaan';
import type { DataKeuangan, Dompet, Filter, Kategori, Transaksi } from './tipe';

// Saldo dompet dan baris "arus" yang dipakai statistik.

// Saldo = saldo awal + masuk − keluar − pindah keluar − biaya admin + pindah masuk.
export function hitungSaldo(dompet: Dompet[], transaksi: Transaksi[]): Record<string, number> {
  const s: Record<string, number> = {};
  for (const d of dompet) s[d.id] = d.saldoAwal;
  for (const t of transaksi) {
    if (!(t.dompetId in s)) s[t.dompetId] = 0;
    if (t.jenis === 'masuk') s[t.dompetId] += t.jumlah;
    else if (t.jenis === 'keluar') s[t.dompetId] -= t.jumlah;
    else {
      s[t.dompetId] -= t.jumlah + t.biayaAdmin;
      if (t.keDompetId) s[t.keDompetId] = (s[t.keDompetId] ?? 0) + t.jumlah;
    }
  }
  return s;
}

export const saldoTotal = (dompet: Dompet[], saldo: Record<string, number>) =>
  dompet.filter((d) => !d.arsip && d.ikutTotal).reduce((a, d) => a + (saldo[d.id] ?? 0), 0);

// Satu baris uang masuk/keluar yang dihitung statistik.
export type Arus = {
  id: string;
  jenis: 'keluar' | 'masuk';
  jumlah: number;
  kategoriId: string;
  dompetId: string;
  waktu: string;
  label: string[];
  catatan: string;
  tempat: string;
};

// Pindah dana tidak dihitung (kecuali biaya adminnya), penyesuaian saldo tidak dihitung,
// dan dompet yang dikecualikan dari statistik dilewati.
export function keArus(data: Pick<DataKeuangan, 'dompet' | 'transaksi'>): Arus[] {
  const keluarStat = new Set(data.dompet.filter((d) => !d.ikutStatistik).map((d) => d.id));
  const hasil: Arus[] = [];
  for (const t of data.transaksi) {
    if (keluarStat.has(t.dompetId)) continue;
    const dasar = { dompetId: t.dompetId, waktu: t.waktu, label: t.label, catatan: t.catatan, tempat: t.tempat };
    if (t.jenis === 'pindah') {
      if (t.biayaAdmin > 0) hasil.push({ ...dasar, id: t.id + ':admin', jenis: 'keluar', jumlah: t.biayaAdmin, kategoriId: ID_ADMIN });
      continue;
    }
    if (!t.kategoriId || t.kategoriId === ID_PENYESUAIAN) continue;
    hasil.push({ ...dasar, id: t.id, jenis: t.jenis, jumlah: t.jumlah, kategoriId: t.kategoriId });
  }
  return hasil;
}

// Kategori akar (untuk sub-kategori) — filter dan grafik kategori mengelompokkan ke induknya.
export function petaInduk(kategori: Kategori[]): Record<string, string> {
  const p: Record<string, string> = {};
  for (const k of kategori) p[k.id] = k.indukId ?? k.id;
  return p;
}

// Filter tiga keadaan. Dalam satu dimensi: bila ada yang "hanya", baris harus cocok salah satunya;
// baris yang cocok dengan "kecualikan" selalu dibuang. Kategori induk mencakup sub-kategorinya.
export function terapkanFilter(arus: Arus[], f: Filter, induk: Record<string, string>): Arus[] {
  const pisah = (r: Record<string, 1 | 2>) => ({
    hanya: Object.keys(r).filter((k) => r[k] === 1),
    kecuali: new Set(Object.keys(r).filter((k) => r[k] === 2)),
  });
  const K = pisah(f.kategori), D = pisah(f.dompet), L = pisah(f.label);
  const kata = f.kata.trim().toLowerCase();
  return arus.filter((a) => {
    const kat = [a.kategoriId, induk[a.kategoriId] ?? a.kategoriId];
    if (K.hanya.length && !kat.some((k) => K.hanya.includes(k))) return false;
    if (kat.some((k) => K.kecuali.has(k))) return false;
    if (D.hanya.length && !D.hanya.includes(a.dompetId)) return false;
    if (D.kecuali.has(a.dompetId)) return false;
    if (L.hanya.length && !a.label.some((l) => L.hanya.includes(l))) return false;
    if (a.label.some((l) => L.kecuali.has(l))) return false;
    if (f.minimal !== null && a.jumlah < f.minimal) return false;
    if (f.maksimal !== null && a.jumlah > f.maksimal) return false;
    if (kata && !`${a.catatan} ${a.tempat}`.toLowerCase().includes(kata)) return false;
    return true;
  });
}

export const jumlahFilterAktif = (f: Filter) =>
  Object.keys(f.kategori).length + Object.keys(f.dompet).length + Object.keys(f.label).length +
  (f.minimal !== null ? 1 : 0) + (f.maksimal !== null ? 1 : 0) + (f.kata.trim() ? 1 : 0);

// Kalimat ringkas filter aktif untuk spanduk: "kecuali Belanja Dapur · hanya GoPay".
export function uraiFilter(f: Filter, namaKategori: (id: string) => string, namaDompet: (id: string) => string): string {
  const bag: string[] = [];
  const dim = (r: Record<string, 1 | 2>, nama: (id: string) => string, kata: string) => {
    const h = Object.keys(r).filter((k) => r[k] === 1).map(nama);
    const x = Object.keys(r).filter((k) => r[k] === 2).map(nama);
    if (h.length) bag.push(`hanya ${kata}${h.join(', ')}`);
    if (x.length) bag.push(`kecuali ${x.join(', ')}`);
  };
  dim(f.kategori, namaKategori, '');
  dim(f.dompet, namaDompet, '');
  dim(f.label, (x) => '#' + x, '');
  if (f.minimal !== null) bag.push(`≥ Rp${f.minimal.toLocaleString('id-ID')}`);
  if (f.maksimal !== null) bag.push(`≤ Rp${f.maksimal.toLocaleString('id-ID')}`);
  if (f.kata.trim()) bag.push(`memuat “${f.kata.trim()}”`);
  return bag.join(' · ');
}
