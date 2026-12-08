import { useEffect, useState } from 'react';
import Constants from 'expo-constants';

import { ambilItem, ambilLog, gabungLog, simpanItem, simpanNilai, type Item, type Log } from '../lib/checklist';
import { hapusTransaksi, muatKeuangan, pulihkanTransaksi, simpanDompet, simpanKategori } from '../lib/keuangan/db';
import type { Dompet, Kategori, Transaksi } from '../lib/keuangan/tipe';
import { ambilAntrean, buangAntrean, kosongkanAntrean, tanpaAntrean, type Op } from './kotak-keluar';
import { TELEGRAM_API, TELEGRAM_BOT, telegramSiap } from './konfigurasi';
import { acak, sha256 } from './unduh';

// Pengingat lewat bot Telegram (opsional, versi web).
//
// Privasi: jadwal dihitung di perangkat. Setelah terhubung, checklist habit dan catatan keuangan
// disinkronkan dua arah dengan bot supaya bisa dicatat & dilihat dari Telegram. Di server bot data itu
// disimpan terenkripsi per pengguna. Lokasi dan data siklus TIDAK dikirim. Pengingat Siklus & Keuangan
// hanya ikut bila pengguna menyalakannya. Perangkat dikenali dengan kode acak 128-bit; tanpa nama/email/HP.

export type Pengingat = {
  w: number; // waktu kirim (epoch ms)
  j: string; // judul
  i: string; // isi
  u?: string; // alamat layar di situs
  k?: 'siklus' | 'keuangan';
  c?: { id: string; hari: string; nilai: boolean | number };
};

type Simpanan = {
  kode: string | null;
  terhubung: boolean;
  izin: { siklus: boolean; keuangan: boolean };
  sidik: string | null; // sidik jadwal terakhir yang terkirim (supaya tidak kirim ulang bila sama)
  terkirimPada: number | null;
  tarikSejak: number; // (lama) tanda waktu tombol "✅ Sudah" terakhir yang sudah diterapkan
  seqBot: number | null; // nomor perubahan bot terakhir yang sudah diterapkan; null = belum sinkron awal
  galat: string | null;
};

const KUNCI = 'telegram.v1';
const AWAL: Simpanan = { kode: null, terhubung: false, izin: { siklus: false, keuangan: false }, sidik: null, terkirimPada: null, tarikSejak: 0, seqBot: null, galat: null };
const pendengar = new Set<(s: Simpanan) => void>();

function baca(): Simpanan {
  try {
    const raw = localStorage.getItem(KUNCI);
    return raw ? { ...AWAL, ...(JSON.parse(raw) as Partial<Simpanan>) } : AWAL;
  } catch {
    return AWAL;
  }
}

function tulis(ubah: Partial<Simpanan>): Simpanan {
  const s = { ...baca(), ...ubah };
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    // penyimpanan penuh: abaikan
  }
  pendengar.forEach((p) => p(s));
  return s;
}

export function useTelegram(): Simpanan {
  const [s, setS] = useState<Simpanan>(baca);
  useEffect(() => {
    pendengar.add(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}

async function panggil<T>(jalur: string, isi?: unknown): Promise<T> {
  const r = await fetch(`${TELEGRAM_API}${jalur}`, isi === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi) });
  if (!r.ok) throw new Error(`Layanan pengingat menjawab ${r.status}`);
  return (await r.json()) as T;
}

/** Alamat situs (untuk tombol "Buka" di pesan Telegram). */
function akarSitus(): string {
  const base = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
  return typeof location === 'undefined' ? '' : `${location.origin}${base}`;
}

/** Langkah 1: buat kode perangkat dan kembalikan tautan pembuka bot. */
export function tautanHubung(): string {
  const kode = baca().kode ?? tulis({ kode: acak(16), terhubung: false }).kode!;
  return `https://t.me/${TELEGRAM_BOT}?start=${kode}`;
}

/** Langkah 2: tanyakan ke layanan apakah bot sudah menerima /start dari kode ini. */
export async function cekTerhubung(): Promise<boolean> {
  const { kode } = baca();
  if (!telegramSiap() || !kode) return false;
  const r = await panggil<{ terhubung: boolean }>(`/status?kode=${kode}`);
  tulis({ terhubung: r.terhubung, galat: null, sidik: r.terhubung ? baca().sidik : null });
  return r.terhubung;
}

export async function putuskan(): Promise<void> {
  const { kode } = baca();
  if (telegramSiap() && kode) await panggil('/putus', { kode }).catch(() => {});
  kosongkanAntrean();
  tulis({ ...AWAL });
}

export function aturIzin(ubah: Partial<Simpanan['izin']>) {
  tulis({ izin: { ...baca().izin, ...ubah }, sidik: null });
}

/** Mengirim jadwal pengingat terbaru. Dipanggil oleh jadwalkanPengingat() setiap ada perubahan data. */
export async function kirimJadwal(daftar: Pengingat[]): Promise<void> {
  const s = baca();
  if (!telegramSiap() || !s.kode || !s.terhubung) return;
  const akar = akarSitus();
  const kirim = daftar
    .filter((p) => (p.k === 'siklus' ? s.izin.siklus : p.k === 'keuangan' ? s.izin.keuangan : true))
    .map(({ k: _k, u, ...p }) => ({ ...p, u: u && akar.startsWith('https://') ? `${akar}${u}` : undefined }));
  const sidik = await sha256(JSON.stringify(kirim));
  if (sidik === s.sidik) return;
  try {
    const r = await panggil<{ ok: boolean; terhubung: boolean }>('/jadwal', { kode: s.kode, pengingat: kirim });
    if (!r.terhubung) tulis({ terhubung: false, sidik: null, galat: 'Bot terputus (mungkin /stop di Telegram). Hubungkan lagi.' });
    else tulis({ sidik, terkirimPada: Date.now(), galat: null });
  } catch (e) {
    tulis({ galat: (e as Error).message || 'Gagal menghubungi layanan pengingat' });
  }
}

type OpBot = Op & { asal?: string };
type Snapshot = { log: Log; trx: Transaksi[]; keu: { dompet: Dompet[]; kategori: Kategori[] } };
type JawabSinkron = { terhubung: boolean; seq: number; ops: OpBot[]; lagi: boolean; snapshot: Snapshot | null };

async function terapkanKeu(dompet: Dompet[], kategori: Kategori[]) {
  const d = await muatKeuangan();
  const beda = (a: object | undefined, b: object) => !a || JSON.stringify(a) !== JSON.stringify(b);
  for (const x of dompet) if (beda(d.dompet.find((y) => y.id === x.id), x)) await simpanDompet(x);
  for (const k of kategori) if (beda(d.kategori.find((y) => y.id === k.id), k)) await simpanKategori(k);
}

async function terapkanTrx(x: Transaksi): Promise<boolean> {
  const ada = (await muatKeuangan()).transaksi.find((t) => t.id === x.id);
  if (ada && (ada.diubah ?? '') >= (x.diubah ?? '') && JSON.stringify(ada) === JSON.stringify(x)) return false;
  if (ada && (ada.diubah ?? '') > (x.diubah ?? '')) return false;
  await pulihkanTransaksi(x);
  return true;
}

/** Terapkan satu perubahan dari bot. Mengembalikan true bila checklist berubah. */
async function terapkanOp(op: OpBot): Promise<boolean> {
  switch (op.t) {
    case 'nilai':
      await simpanNilai(op.hari, op.id, op.nilai);
      return true;
    case 'item':
      if (Array.isArray(op.items) && op.items.length) await simpanItem(op.items as Item[]);
      return true;
    case 'trx':
      await terapkanTrx(op.x as Transaksi);
      return false;
    case 'hapus-trx':
      if ((await muatKeuangan()).transaksi.some((t) => t.id === op.id)) await hapusTransaksi(op.id);
      return false;
    case 'keu':
      await terapkanKeu(op.dompet as Dompet[], op.kategori as Kategori[]);
      return false;
  }
  return false;
}

/**
 * Sinkron dua arah dengan bot: kirim perubahan lokal yang mengantre, terapkan perubahan dari bot.
 * Sambungan pertama mengirim seluruh checklist & keuangan (lalu digabung di kedua sisi).
 * Mengembalikan jumlah perubahan checklist yang diterapkan (untuk menyegarkan layar).
 */
export async function sinkronBot(): Promise<number> {
  const s = baca();
  if (!telegramSiap() || !s.kode || !s.terhubung) return 0;
  let berubah = 0;
  try {
    let snapshot: unknown;
    if (s.seqBot === null) {
      const d = await muatKeuangan();
      snapshot = { items: await ambilItem(), log: await ambilLog(), keu: { dompet: d.dompet, kategori: d.kategori }, trx: d.transaksi };
      kosongkanAntrean(); // sudah termasuk di snapshot
    }
    let seq = s.seqBot ?? 0;
    for (let putaran = 0; putaran < 6; putaran++) {
      const antre = ambilAntrean().slice(0, 300);
      const r = await panggil<JawabSinkron>('/sinkron', { kode: s.kode, sejak: seq, ops: antre, snapshot });
      if (!r.terhubung) {
        tulis({ terhubung: false, galat: 'Bot terputus. Hubungkan lagi.' });
        return berubah;
      }
      buangAntrean(antre.length);
      await tanpaAntrean(async () => {
        if (r.snapshot) {
          berubah += await gabungLog(r.snapshot.log);
          await terapkanKeu(r.snapshot.keu.dompet, r.snapshot.keu.kategori);
          for (const x of r.snapshot.trx) await terapkanTrx(x);
        }
        for (const op of r.ops) if (await terapkanOp(op)) berubah++;
      });
      snapshot = undefined;
      seq = r.seq;
      tulis({ seqBot: seq, galat: null });
      if (!r.lagi && !ambilAntrean().length) break;
    }
  } catch {
    // jaringan/layanan gagal: coba lagi saat situs dibuka berikutnya
  }
  return berubah;
}

/** Nama lama, tetap ada untuk pemanggil lama. */
export const tarikSelesai = sinkronBot;

/** Kirim pesan uji ke Telegram. */
export async function ujiTelegram(): Promise<void> {
  const { kode } = baca();
  if (!kode) throw new Error('Belum terhubung');
  await panggil('/uji', { kode });
}
