import { pulihkanBaris, semuaBaris } from '../lib/keuangan/idb';

// Cadangan & pulihkan SEMUA data aplikasi versi web (checklist, hafalan, puasa, siklus, keuangan, pengaturan).
// Berkas cadangan hanya diunduh ke perangkat pengguna; tidak dikirim ke mana pun.

const APP = 'ibadah-produktif-web';
// Kunci yang tidak ikut cadangan: identitas perangkat untuk bot Telegram (tiap perangkat menghubungkan sendiri).
const LEWATI = new Set(['telegram.v1']);

export async function buatCadangan(): Promise<string> {
  const kv: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (!LEWATI.has(k)) kv[k] = localStorage.getItem(k) ?? '';
  }
  return JSON.stringify({ app: APP, versi: 1, dibuat: new Date().toISOString(), kv, keuangan: await semuaBaris() });
}

export async function pulihkanCadangan(teks: string): Promise<void> {
  const d = JSON.parse(teks) as { app?: string; kv?: Record<string, string>; keuangan?: unknown[] };
  if (d.app !== APP || !d.kv) throw new Error('Berkas ini bukan cadangan Ibadah & Produktif.');
  for (const [k, v] of Object.entries(d.kv)) if (!LEWATI.has(k)) localStorage.setItem(k, v);
  if (Array.isArray(d.keuangan)) await pulihkanBaris(d.keuangan);
}
