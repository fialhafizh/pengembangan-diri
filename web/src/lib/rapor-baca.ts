// Membaca data rapor dari perangkat: habit & Jumat (localStorage situs Ibadah), keuangan (IndexedDB 'keuangan'
// situs Ibadah), dan riwayat latihan situs ini. Kedua situs satu origin, jadi datanya bisa dibaca langsung.
import { history } from "./history";
import BAWAAN from "./habit-bawaan.json";
import type { DataRapor, ItemHabit, TrxRapor } from "./rapor";

function json<T>(k: string, cadangan: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : cadangan;
  } catch {
    return cadangan;
  }
}

type Baris = { tabel: string; id: string; data: string };

/** Semua baris satu tabel keuangan; kosong bila situs Ibadah belum pernah dibuka di perangkat ini. */
async function barisKeuangan(tabel: string): Promise<Baris[]> {
  if (typeof indexedDB === "undefined") return [];
  // Cek dulu agar tidak membuat basis data kosong (struktur dibuat oleh situs Ibadah).
  if (indexedDB.databases) {
    const ada = (await indexedDB.databases().catch(() => [])).some((d) => d.name === "keuangan");
    if (!ada) return [];
  }
  return new Promise((ok) => {
    const req = indexedDB.open("keuangan");
    req.onerror = () => ok([]);
    req.onupgradeneeded = () => req.transaction?.abort();
    req.onsuccess = () => {
      const db = req.result;
      try {
        const r = db.transaction("baris").objectStore("baris").index("tabel").getAll(tabel);
        r.onsuccess = () => {
          ok(r.result as Baris[]);
          db.close();
        };
        r.onerror = () => { ok([]); db.close(); };
      } catch {
        ok([]);
        db.close();
      }
    };
  });
}

async function tabelKeuangan<T>(tabel: string): Promise<T[]> {
  return (await barisKeuangan(tabel)).flatMap((b) => { try { return [JSON.parse(b.data) as T]; } catch { return []; } });
}

export async function bacaDataRapor(): Promise<DataRapor & { adaIbadah: boolean; pinKeuangan: boolean }> {
  const itemsSimpan = json<ItemHabit[] | null>("checklist.item.v1", null);
  const log = json<DataRapor["log"]>("checklist.log.v1", {});
  const [trx, dompet, kv] = await Promise.all([
    tabelKeuangan<TrxRapor>("transaksi"),
    tabelKeuangan<{ id: string; ikutStatistik?: boolean }>("dompet"),
    barisKeuangan("kv"),
  ]);
  return {
    items: itemsSimpan ?? (BAWAAN.item as ItemHabit[]),
    log,
    trx,
    dompetAbaikan: dompet.filter((d) => d.ikutStatistik === false).map((d) => d.id),
    attempts: history.list(),
    jumat: json<DataRapor["jumat"]>("jumat.v1", {}),
    puasa: json<{ catatan?: DataRapor["puasa"] }>("puasa.v1", {}).catatan ?? {},
    hafalan: json<{ harian?: DataRapor["hafalan"] }>("hafalan.v1", {}).harian ?? {},
    // Keuangan dikunci PIN atau angka disembunyikan di situs Ibadah: nominal tidak ditampilkan di sini.
    pinKeuangan: kv.some((b) => {
      if (b.id !== "pengaturan") return false;
      try { const p = JSON.parse(b.data); return !!(p?.kunci || p?.sembunyikan); } catch { return true; }
    }),
    adaIbadah: itemsSimpan !== null || Object.keys(log).length > 0 || trx.length > 0,
  };
}
