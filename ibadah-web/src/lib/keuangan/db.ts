import { useEffect, useState } from 'react';
import * as idb from './idb';
import { catatPerubahan } from '../../web/kotak-keluar';

import { ID_PENYESUAIAN, dompetBaru, kategoriBawaan, pengaturanBawaan } from './bawaan';
import { idBaru, keHari, keWaktu } from './format';
import { periodeDari } from './periode';
import { hitungSaldo, keArus, petaInduk } from './saldo';
import { jatuhTempo, pemakaian, pesanAnggaran } from './rencana';
import type { Anggaran, DataKeuangan, Dompet, JenisDompet, Kategori, Pencocokan, PengaturanKeuangan, Templat, Transaksi } from './tipe';

// Penyimpanan Catatan Keuangan di IndexedDB browser (lihat idb.ts). Semua data dimuat ke memori sekali,
// perubahan ditulis ke penyimpanan lalu diumumkan ke layar.

type Tabel = Exclude<idb.Tabel, 'kv'>;
let data: DataKeuangan | null = null;
let memuat: Promise<DataKeuangan> | null = null;
const pendengar = new Set<(d: DataKeuangan) => void>();
const semua = <T,>(t: Tabel, urutWaktuTurun = false) => idb.semua<T>(t, urutWaktuTurun);

export function muatKeuangan(): Promise<DataKeuangan> {
  if (data) return Promise.resolve(data);
  if (!memuat) {
    memuat = (async () => {
      const kv = await idb.bacaKv<Partial<PengaturanKeuangan>>('pengaturan');
      let kategori = await semua<Kategori>('kategori');
      if (!kategori.length) {
        kategori = kategoriBawaan();
        await idb.tulisBanyak(kategori.map((k) => ({ t: 'kategori' as const, id: k.id, isi: k })));
      }
      data = {
        dompet: (await semua<Dompet>('dompet')).sort((a, b) => a.urutan - b.urutan),
        kategori: kategori.sort((a, b) => a.urutan - b.urutan),
        transaksi: await semua<Transaksi>('transaksi', true),
        anggaran: await semua<Anggaran>('anggaran'),
        templat: await semua<Templat>('templat'),
        pencocokan: await semua<Pencocokan>('pencocokan', true),
        pengaturan: { ...pengaturanBawaan(), ...(kv ?? {}) },
        versi: 1,
      };
      return data;
    })();
  }
  return memuat;
}

/** Data keuangan berubah dari luar (sinkron akun): buang cache, muat ulang dari IndexedDB, umumkan ke layar. */
export async function muatUlangKeuangan(): Promise<void> {
  data = null;
  memuat = null;
  const d = await muatKeuangan();
  for (const p of pendengar) p(d);
}

function umumkan(ubah: Partial<DataKeuangan>) {
  if (!data) return;
  data = { ...data, ...ubah, versi: data.versi + 1 };
  for (const p of pendengar) p(data);
  // Sinkron ke bot Telegram: dompet & kategori dikirim utuh setiap berubah.
  if (ubah.dompet || ubah.kategori) catatPerubahan({ t: 'keu', dompet: data.dompet, kategori: data.kategori });
}

export function useKeuangan(): DataKeuangan | null {
  const [d, setD] = useState<DataKeuangan | null>(data);
  useEffect(() => {
    pendengar.add(setD);
    muatKeuangan().then(setD).catch(() => {});
    return () => {
      pendengar.delete(setD);
    };
  }, []);
  return d;
}

const tulis = (t: Tabel, id: string, isi: object, waktu?: string) => idb.tulis(t, id, isi, waktu);
const hapusBaris = (t: Tabel, id: string) => idb.hapus(t, id);
const urutWaktu = (a: Transaksi[]) => a.sort((x, y) => (x.waktu < y.waktu ? 1 : x.waktu > y.waktu ? -1 : y.dibuat.localeCompare(x.dibuat)));

// ---------- Pesan singkat (toast) antar layar ----------

let pesan: { teks: string; aksi?: { label: string; jalankan: () => void } } | null = null;
const pendengarPesan = new Set<(p: typeof pesan) => void>();
export function tampilkanPesan(teks: string, aksi?: { label: string; jalankan: () => void }) {
  pesan = { teks, aksi };
  for (const p of pendengarPesan) p(pesan);
}
export function usePesan() {
  const [p, setP] = useState(pesan);
  useEffect(() => {
    pendengarPesan.add(setP);
    return () => {
      pendengarPesan.delete(setP);
    };
  }, []);
  return { pesan: p, tutup: () => tampilkanPesan('') };
}

// ---------- Transaksi ----------

// Menyimpan transaksi baru atau perubahan. Mengembalikan peringatan anggaran yang baru terlewati (80%/100%).
export async function simpanTransaksi(t: Transaksi): Promise<string[]> {
  const d = await muatKeuangan();
  const sebelum = cekAnggaran(d);
  const baru = { ...t, diubah: keWaktu(new Date()) };
  await tulis('transaksi', baru.id, baru, baru.waktu);
  catatPerubahan({ t: 'trx', x: baru });
  umumkan({ transaksi: urutWaktu([baru, ...d.transaksi.filter((x) => x.id !== t.id)]) });
  const sesudah = cekAnggaran(data!);
  return sesudah.filter((s) => {
    const b = sebelum.find((x) => x.id === s.id);
    return s.status !== 'aman' && (!b || b.status !== s.status);
  }).map((s) => s.pesan);
}

function cekAnggaran(d: DataKeuangan) {
  const hariIni = keHari(new Date());
  const p = periodeDari('bulan', hariIni, d.pengaturan.awalBulan);
  const arus = keArus(d), induk = petaInduk(d.kategori);
  return d.anggaran.map((a) => {
    const u = pemakaian(a, arus, p, induk, hariIni);
    const nama = a.sasaran.jenis === 'total' ? 'bulanan' : a.sasaran.jenis === 'label' ? '#' + a.sasaran.nilai : d.kategori.find((k) => k.id === a.sasaran.nilai)?.nama ?? '';
    return { id: a.id, status: u.status, pesan: pesanAnggaran(u, nama) };
  });
}

export async function hapusTransaksi(id: string): Promise<Transaksi | null> {
  const d = await muatKeuangan();
  const t = d.transaksi.find((x) => x.id === id) ?? null;
  await hapusBaris('transaksi', id);
  catatPerubahan({ t: 'hapus-trx', id });
  umumkan({ transaksi: d.transaksi.filter((x) => x.id !== id) });
  return t;
}

export async function pulihkanTransaksi(t: Transaksi) {
  const d = await muatKeuangan();
  await tulis('transaksi', t.id, t, t.waktu);
  catatPerubahan({ t: 'trx', x: t });
  umumkan({ transaksi: urutWaktu([t, ...d.transaksi.filter((x) => x.id !== t.id)]) });
}

export function transaksiBaru(isi: Partial<Transaksi> & Pick<Transaksi, 'jenis' | 'jumlah' | 'dompetId'>): Transaksi {
  const kini = keWaktu(new Date());
  return { id: idBaru(), keDompetId: null, biayaAdmin: 0, kategoriId: null, waktu: kini, catatan: '', tempat: '', label: [], cocok: false, templatId: null, dibuat: kini, diubah: kini, ...isi };
}

// ---------- Dompet & kategori ----------

export async function simpanDompet(x: Dompet) {
  const d = await muatKeuangan();
  await tulis('dompet', x.id, x);
  const ada = d.dompet.some((y) => y.id === x.id);
  umumkan({ dompet: (ada ? d.dompet.map((y) => (y.id === x.id ? x : y)) : [...d.dompet, x]).sort((a, b) => a.urutan - b.urutan) });
}

// Dompet yang sudah punya transaksi hanya diarsipkan, supaya riwayat dan saldo lain tidak rusak.
export async function hapusDompet(id: string): Promise<'dihapus' | 'diarsipkan'> {
  const d = await muatKeuangan();
  if (d.transaksi.some((t) => t.dompetId === id || t.keDompetId === id)) {
    const x = d.dompet.find((y) => y.id === id);
    if (x) await simpanDompet({ ...x, arsip: true });
    return 'diarsipkan';
  }
  await hapusBaris('dompet', id);
  umumkan({ dompet: d.dompet.filter((y) => y.id !== id) });
  return 'dihapus';
}

export async function simpanKategori(k: Kategori) {
  const d = await muatKeuangan();
  await tulis('kategori', k.id, k);
  const ada = d.kategori.some((y) => y.id === k.id);
  umumkan({ kategori: (ada ? d.kategori.map((y) => (y.id === k.id ? k : y)) : [...d.kategori, k]).sort((a, b) => a.urutan - b.urutan) });
}

export async function hapusKategori(id: string): Promise<'dihapus' | 'diarsipkan' | 'sistem'> {
  const d = await muatKeuangan();
  const k = d.kategori.find((y) => y.id === id);
  if (!k || k.sistem) return 'sistem';
  const dipakai = d.transaksi.some((t) => t.kategoriId === id) || d.kategori.some((y) => y.indukId === id && !y.arsip);
  if (dipakai) {
    await simpanKategori({ ...k, arsip: true });
    return 'diarsipkan';
  }
  await hapusBaris('kategori', id);
  umumkan({ kategori: d.kategori.filter((y) => y.id !== id) });
  return 'dihapus';
}

// Mengurutkan ulang (geser ke atas/bawah) dengan menulis urutan baru untuk daftar yang diberikan.
export async function aturUrutan<T extends Dompet | Kategori>(jenis: 'dompet' | 'kategori', daftar: T[]) {
  const d = await muatKeuangan();
  const urut = daftar.map((x, i) => ({ ...x, urutan: i }));
  await idb.tulisBanyak(urut.map((x) => ({ t: jenis, id: x.id, isi: x })));
  const peta = new Map<string, Dompet | Kategori>(urut.map((x) => [x.id, x]));
  if (jenis === 'dompet') umumkan({ dompet: d.dompet.map((x) => (peta.get(x.id) as Dompet) ?? x).sort((a, b) => a.urutan - b.urutan) });
  else umumkan({ kategori: d.kategori.map((x) => (peta.get(x.id) as Kategori) ?? x).sort((a, b) => a.urutan - b.urutan) });
}

// ---------- Anggaran & templat ----------

export async function simpanAnggaran(a: Anggaran) {
  const d = await muatKeuangan();
  await tulis('anggaran', a.id, a);
  umumkan({ anggaran: [...d.anggaran.filter((x) => x.id !== a.id), a] });
}
export async function hapusAnggaran(id: string) {
  const d = await muatKeuangan();
  await hapusBaris('anggaran', id);
  umumkan({ anggaran: d.anggaran.filter((x) => x.id !== id) });
}
export async function simpanTemplat(t: Templat) {
  const d = await muatKeuangan();
  await tulis('templat', t.id, t);
  umumkan({ templat: [...d.templat.filter((x) => x.id !== t.id), t] });
}
export async function hapusTemplat(id: string) {
  const d = await muatKeuangan();
  await hapusBaris('templat', id);
  umumkan({ templat: d.templat.filter((x) => x.id !== id) });
}

export const dariTemplat = (t: Templat, waktu: string): Transaksi =>
  transaksiBaru({ jenis: t.jenis, jumlah: t.jumlah, dompetId: t.dompetId, keDompetId: t.keDompetId, biayaAdmin: t.biayaAdmin, kategoriId: t.kategoriId, catatan: t.catatan, label: t.label, templatId: t.id, waktu });

// Transaksi berulang: yang otomatis langsung dicatat; yang tidak, dikembalikan untuk dikonfirmasi di beranda.
export async function prosesBerulang(): Promise<{ templat: Templat; hari: string }[]> {
  const d = await muatKeuangan();
  const hariIni = keHari(new Date());
  const tunggu: { templat: Templat; hari: string }[] = [];
  for (const t of d.templat) {
    if (!t.berulang) continue;
    const jt = jatuhTempo(t, hariIni);
    if (!jt.length) continue;
    if (t.berulang.otomatis) {
      for (const h of jt) await simpanTransaksi(dariTemplat(t, `${h} 07:00`));
      await simpanTemplat({ ...t, berulang: { ...t.berulang, terakhir: jt[jt.length - 1] } });
    } else for (const h of jt) tunggu.push({ templat: t, hari: h });
  }
  return tunggu;
}

export async function selesaikanBerulang(t: Templat, hari: string, catat: boolean) {
  if (!t.berulang) return;
  if (catat) await simpanTransaksi(dariTemplat(t, `${hari} 07:00`));
  const d = await muatKeuangan();
  const kini = d.templat.find((x) => x.id === t.id) ?? t;
  if (kini.berulang && (!kini.berulang.terakhir || hari > kini.berulang.terakhir)) await simpanTemplat({ ...kini, berulang: { ...kini.berulang, terakhir: hari } });
}

// ---------- Cocokkan saldo (verifikasi sumber dana) ----------

export async function cocokkanSaldo(dompetId: string, saldoAsli: number, buatPenyesuaian: boolean) {
  const d = await muatKeuangan();
  const saldoCatatan = hitungSaldo(d.dompet, d.transaksi)[dompetId] ?? 0;
  const selisih = saldoAsli - saldoCatatan;
  const kini = keWaktu(new Date());
  let transaksiId: string | null = null;
  if (buatPenyesuaian && selisih !== 0) {
    const t = transaksiBaru({ jenis: selisih > 0 ? 'masuk' : 'keluar', jumlah: Math.abs(selisih), dompetId, kategoriId: ID_PENYESUAIAN, catatan: 'Penyesuaian saldo', cocok: true });
    transaksiId = t.id;
    await simpanTransaksi(t);
  }
  // Semua transaksi dompet ini sampai sekarang ditandai sudah cocok.
  const sekarang = await muatKeuangan();
  const ditandai = sekarang.transaksi.map((t) => ((t.dompetId === dompetId || t.keDompetId === dompetId) && !t.cocok && t.waktu <= kini ? { ...t, cocok: true } : t));
  await idb.tulisBanyak(ditandai.filter((t) => t.cocok && !sekarang.transaksi.find((x) => x.id === t.id)?.cocok).map((t) => ({ t: 'transaksi' as const, id: t.id, isi: t, waktu: t.waktu })));
  const p: Pencocokan = { id: idBaru(), dompetId, waktu: kini, saldoCatatan, saldoAsli, selisih, transaksiId };
  await tulis('pencocokan', p.id, p, p.waktu);
  const dompet = sekarang.dompet.map((x) => (x.id === dompetId ? { ...x, dicocokkanPada: kini } : x));
  const dm = dompet.find((x) => x.id === dompetId);
  if (dm) await tulis('dompet', dm.id, dm);
  umumkan({ transaksi: ditandai, dompet, pencocokan: [p, ...sekarang.pencocokan] });
  return { selisih, saldoCatatan };
}

// ---------- Pengaturan & mulai ----------

export async function aturPengaturan(ubah: Partial<PengaturanKeuangan>) {
  const d = await muatKeuangan();
  const p = { ...d.pengaturan, ...ubah };
  await idb.tulisKv('pengaturan', p);
  umumkan({ pengaturan: p });
}

export async function mulaiKeuangan(pilihan: { nama: string; jenis: JenisDompet; ikon: string; warna: string; saldoAwal: number }[]) {
  const d = await muatKeuangan();
  for (const [i, x] of pilihan.entries()) await simpanDompet(dompetBaru(x.nama, x.jenis, x.ikon, x.warna, x.saldoAwal, d.dompet.length + i, idBaru()));
  await aturPengaturan({ sudahMulai: true });
}

// Menghapus seluruh data keuangan (dari Pengaturan, dengan konfirmasi).
export async function hapusSemuaKeuangan() {
  await idb.kosongkan();
  data = null;
  memuat = null;
  const baru = await muatKeuangan();
  for (const p of pendengar) p(baru);
}
