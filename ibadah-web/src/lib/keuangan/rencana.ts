import { dariHari, geser, keHari, rupiah } from './format';
import { hariBerjalan, panjang, type Periode } from './periode';
import type { Arus } from './saldo';
import type { Anggaran, Kategori, Templat, Transaksi } from './tipe';

// Anggaran, transaksi berulang, saran isian, dan ekspor CSV.

// ---------- Anggaran ----------

export type PemakaianAnggaran = {
  anggaran: Anggaran; terpakai: number; sisa: number; persen: number;
  status: 'aman' | 'waspada' | 'lewat'; jatahHarian: number; // sisa dibagi hari tersisa
};

export function cocokSasaran(a: Anggaran, x: Arus, induk: Record<string, string>): boolean {
  if (x.jenis !== 'keluar') return false;
  if (a.sasaran.jenis === 'total') return true;
  if (a.sasaran.jenis === 'kategori') return x.kategoriId === a.sasaran.nilai || induk[x.kategoriId] === a.sasaran.nilai;
  return x.label.includes(a.sasaran.nilai);
}

export function pemakaian(a: Anggaran, arus: Arus[], p: Periode, induk: Record<string, string>, hariIni: string): PemakaianAnggaran {
  const terpakai = arus.filter((x) => x.waktu.slice(0, 10) >= p.mulai && x.waktu.slice(0, 10) <= p.akhir && cocokSasaran(a, x, induk)).reduce((s, x) => s + x.jumlah, 0);
  const sisa = a.batas - terpakai;
  const persen = a.batas > 0 ? Math.round((terpakai / a.batas) * 100) : 0;
  const sisaHari = Math.max(1, panjang(p) - hariBerjalan(p, hariIni) + 1);
  return { anggaran: a, terpakai, sisa, persen, status: persen >= 100 ? 'lewat' : persen >= 80 ? 'waspada' : 'aman', jatahHarian: Math.max(0, Math.floor(sisa / sisaHari)) };
}

// ---------- Transaksi berulang ----------

const hariDalamBulan = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

export function jatuhPada(t: Templat, hari: string): boolean {
  const b = t.berulang;
  if (!b || hari < b.mulai) return false;
  const d = dariHari(hari);
  if (b.tiap === 'hari') return true;
  if (b.tiap === 'minggu') return d.getDay() === b.tanggal;
  return d.getDate() === Math.min(b.tanggal, hariDalamBulan(d.getFullYear(), d.getMonth()));
}

// Tanggal-tanggal jatuh tempo yang belum dibuat, sejak terakhir (atau mulai) sampai hari ini; paling banyak 62.
export function jatuhTempo(t: Templat, hariIni: string): string[] {
  const b = t.berulang;
  if (!b) return [];
  const hasil: string[] = [];
  let h = b.terakhir ? geser(b.terakhir, 1) : b.mulai;
  while (h <= hariIni && hasil.length < 62) {
    if (jatuhPada(t, h)) hasil.push(h);
    h = geser(h, 1);
  }
  return hasil;
}

export function jatuhBerikutnya(t: Templat, hariIni: string): string | null {
  if (!t.berulang) return null;
  let h = geser(t.berulang.terakhir && t.berulang.terakhir >= hariIni ? t.berulang.terakhir : geser(hariIni, -1), 1);
  if (h < t.berulang.mulai) h = t.berulang.mulai;
  for (let i = 0; i < 400; i++, h = geser(h, 1)) if (jatuhPada(t, h)) return h;
  return null;
}

// ---------- Saran isian dari riwayat ----------

// Kategori urut dari yang paling sering dipakai (300 transaksi terakhir), lalu urutan buatan pengguna.
export function urutKategori(kategori: Kategori[], transaksi: Transaksi[], jenis: 'keluar' | 'masuk'): Kategori[] {
  const n: Record<string, number> = {};
  for (const t of transaksi.slice(0, 300)) if (t.kategoriId) n[t.kategoriId] = (n[t.kategoriId] ?? 0) + 1;
  return kategori
    .filter((k) => k.jenis === jenis && !k.arsip && !k.sistem && !k.indukId)
    .sort((a, b) => (n[b.id] ?? 0) - (n[a.id] ?? 0) || a.urutan - b.urutan);
}

// Dompet yang terakhir dipakai untuk kategori ini; bila belum pernah: dompet transaksi terakhir.
export function dompetUntuk(kategoriId: string | null, transaksi: Transaksi[], cadangan: string): string {
  const t = transaksi.find((x) => x.kategoriId === kategoriId && x.jenis !== 'pindah') ?? transaksi.find((x) => x.jenis !== 'pindah');
  return t?.dompetId ?? cadangan;
}

// Mengetik "kopi" menyarankan kategori yang paling sering dipakai untuk catatan serupa.
export function saranKategori(teks: string, transaksi: Transaksi[]): string | null {
  const q = teks.trim().toLowerCase();
  if (q.length < 3) return null;
  const n: Record<string, number> = {};
  for (const t of transaksi) if (t.kategoriId && `${t.catatan} ${t.tempat}`.toLowerCase().includes(q)) n[t.kategoriId] = (n[t.kategoriId] ?? 0) + 1;
  const terbaik = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return terbaik ? terbaik[0] : null;
}

export function saranCatatan(teks: string, transaksi: Transaksi[], n = 5): string[] {
  const q = teks.trim().toLowerCase();
  const hasil: string[] = [];
  for (const t of transaksi) {
    const c = t.catatan.trim();
    if (!c || hasil.some((h) => h.toLowerCase() === c.toLowerCase())) continue;
    if (!q || c.toLowerCase().includes(q)) hasil.push(c);
    if (hasil.length >= n) break;
  }
  return hasil;
}

export const semuaLabel = (transaksi: Transaksi[]): string[] => {
  const n: Record<string, number> = {};
  for (const t of transaksi) for (const l of t.label) n[l] = (n[l] ?? 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
};

// ---------- Ekspor ----------

const sel = (s: string | number) => {
  const x = String(s);
  return /[",\n;]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
};

export function keCsv(transaksi: Transaksi[], namaDompet: (id: string | null) => string, namaKategori: (id: string | null) => string): string {
  const kepala = ['Tanggal', 'Jam', 'Jenis', 'Jumlah', 'Dompet', 'Ke dompet', 'Biaya admin', 'Kategori', 'Catatan', 'Tempat', 'Label', 'Dicocokkan'];
  const JENIS = { keluar: 'Pengeluaran', masuk: 'Pemasukan', pindah: 'Pindah dana' };
  const baris = [...transaksi]
    .sort((a, b) => a.waktu.localeCompare(b.waktu))
    .map((t) => [t.waktu.slice(0, 10), t.waktu.slice(11, 16), JENIS[t.jenis], t.jumlah, namaDompet(t.dompetId), t.keDompetId ? namaDompet(t.keDompetId) : '', t.biayaAdmin || '', t.kategoriId ? namaKategori(t.kategoriId) : '', t.catatan, t.tempat, t.label.join(' '), t.cocok ? 'ya' : ''].map(sel).join(','));
  return '﻿' + [kepala.join(','), ...baris].join('\n');
}

export const pesanAnggaran = (p: PemakaianAnggaran, nama: string) =>
  p.status === 'lewat'
    ? `Anggaran ${nama} terlampaui ${rupiah(-p.sisa)} (${p.persen}%).`
    : `Anggaran ${nama} sudah ${p.persen}%. Sisa ${rupiah(p.sisa)}, sekitar ${rupiah(p.jatahHarian)} per hari.`;

export const hariIniKunci = () => keHari(new Date());
