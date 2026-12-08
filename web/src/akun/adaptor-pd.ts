// Data situs Pengembangan Diri yang ikut akun: kunci pd.* di localStorage.
import type { Adaptor, Catatan } from "./mesin";
import type { Aturan } from "./sinkron-inti";

const ATURAN: Record<string, Aturan> = {
  "pd.history": "gabung", // riwayat latihan, digabung per id percobaan
  "pd.review": "gabung",
  "pd.bookmarks": "gabung",
  "pd.seen": "gabung",
  "pd.goal": "terbaru",
};

export function aturanPd(kunci: string): Aturan | null {
  if (ATURAN[kunci]) return ATURAN[kunci];
  if (kunci.startsWith("pd.session.")) return "terbaru"; // sesi berjalan & hasil DISC/MBTI
  return null; // pd.theme, pd.zoom: preferensi perangkat
}

export const adaptorPd: Adaptor = {
  situs: "pd",
  aturan: aturanPd,
  async baca() {
    const hasil: Catatan[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!aturanPd(k)) continue;
      try {
        hasil.push({ kunci: k, isi: JSON.parse(localStorage.getItem(k) ?? "null") });
      } catch {
        // nilai rusak: tidak disinkron
      }
    }
    return hasil;
  },
  async tulis(cs) {
    for (const c of cs) {
      if (c.isi === null) localStorage.removeItem(c.kunci);
      else localStorage.setItem(c.kunci, JSON.stringify(c.isi));
    }
  },
};

/** Apakah perangkat ini punya data dari sebelum ada akun (kedua situs). */
export function adaDataLama(): boolean {
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (aturanPd(k) || /^(checklist|siklus|puasa|ramadhan|hafalan|zakat|syahadat|bookmark)\./.test(k)) return true;
  }
  return false;
}

/** Hapus data kedua situs dari perangkat ini (saat keluar di perangkat bersama). Preferensi tampilan dipertahankan. */
export async function hapusDataPerangkat() {
  const simpan = new Set(["pd.theme", "pd.zoom", "akun.v1", "ukuran-teks.v1"]);
  const kunci: string[] = [];
  for (let i = 0; i < localStorage.length; i++) kunci.push(localStorage.key(i)!);
  for (const k of kunci) if (!simpan.has(k)) localStorage.removeItem(k);
  for (const db of ["keuangan", "akun-sinkron"]) {
    await new Promise<void>((ok) => {
      const r = indexedDB.deleteDatabase(db);
      r.onsuccess = r.onerror = r.onblocked = () => ok();
    });
  }
}
