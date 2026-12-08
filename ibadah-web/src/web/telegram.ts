import { useEffect, useState } from 'react';
import Constants from 'expo-constants';

import { simpanNilai } from '../lib/checklist';
import { TELEGRAM_API, TELEGRAM_BOT, telegramSiap } from './konfigurasi';
import { acak, sha256 } from './unduh';

// Pengingat lewat bot Telegram (opsional, versi web).
//
// Privasi: jadwal dihitung di perangkat. Yang dikirim ke layanan pengingat hanya daftar
// { jam, judul, isi } pengingat beberapa hari ke depan. Lokasi, isi checklist, catatan keuangan,
// dan data siklus TIDAK dikirim. Pengingat Siklus & Keuangan hanya ikut bila pengguna menyalakannya.
// Perangkat dikenali dengan kode acak 128-bit; tidak ada nama, email, atau nomor HP.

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
  tarikSejak: number; // tanda waktu tombol "✅ Sudah" terakhir yang sudah diterapkan
  galat: string | null;
};

const KUNCI = 'telegram.v1';
const AWAL: Simpanan = { kode: null, terhubung: false, izin: { siklus: false, keuangan: false }, sidik: null, terkirimPada: null, tarikSejak: 0, galat: null };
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

/** Menerapkan tombol "✅ Sudah" yang ditekan di Telegram ke checklist. Mengembalikan jumlah yang diterapkan. */
export async function tarikSelesai(): Promise<number> {
  const s = baca();
  if (!telegramSiap() || !s.kode || !s.terhubung) return 0;
  try {
    const r = await panggil<{ selesai: { id: string; hari: string; nilai: boolean | number; t: number }[] }>(`/selesai?kode=${s.kode}&sejak=${s.tarikSejak}`);
    let maks = s.tarikSejak;
    for (const x of r.selesai) {
      await simpanNilai(x.hari, x.id, x.nilai);
      maks = Math.max(maks, x.t);
    }
    if (maks !== s.tarikSejak) tulis({ tarikSejak: maks });
    return r.selesai.length;
  } catch {
    return 0;
  }
}

/** Kirim pesan uji ke Telegram. */
export async function ujiTelegram(): Promise<void> {
  const { kode } = baca();
  if (!kode) throw new Error('Belum terhubung');
  await panggil('/uji', { kode });
}
