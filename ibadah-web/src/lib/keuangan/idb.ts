// Penyimpanan Catatan Keuangan di IndexedDB browser (versi web; aplikasi iPhone memakai SQLite).
// Setiap entitas disimpan sebagai satu baris { tabel, id, waktu?, data }. Data tidak pernah meninggalkan perangkat.

export type Tabel = 'dompet' | 'kategori' | 'transaksi' | 'anggaran' | 'templat' | 'pencocokan' | 'kv';
type Baris = { kunci: string; tabel: Tabel; id: string; waktu?: string; data: string };

const NAMA = 'keuangan';
const STORE = 'baris';
let dbP: Promise<IDBDatabase> | null = null;

function buka(): Promise<IDBDatabase> {
  if (!dbP) {
    dbP = new Promise((ok, gagal) => {
      const req = indexedDB.open(NAMA, 1);
      req.onupgradeneeded = () => {
        const s = req.result.createObjectStore(STORE, { keyPath: 'kunci' });
        s.createIndex('tabel', 'tabel');
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => gagal(req.error);
    });
  }
  return dbP;
}

const tunggu = <T>(r: IDBRequest<T>) => new Promise<T>((ok, gagal) => { r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error); });

async function jalankan(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => void): Promise<void> {
  const db = await buka();
  await new Promise<void>((ok, gagal) => {
    const tx = db.transaction(STORE, mode);
    kerja(tx.objectStore(STORE));
    tx.oncomplete = () => {
      ok();
      // Akun: perubahan keuangan dikirim ke server beberapa detik kemudian.
      if (mode === 'readwrite' && typeof window !== 'undefined') window.dispatchEvent(new Event('keuangan-ditulis'));
    };
    tx.onerror = () => gagal(tx.error);
    tx.onabort = () => gagal(tx.error);
  });
}

/** Semua baris satu tabel. `urutWaktuTurun` mengurutkan dari waktu terbaru (seperti ORDER BY waktu DESC). */
export async function semua<T>(t: Tabel, urutWaktuTurun = false): Promise<T[]> {
  const db = await buka();
  const rows = await tunggu(db.transaction(STORE).objectStore(STORE).index('tabel').getAll(t)) as Baris[];
  if (urutWaktuTurun) rows.sort((a, b) => ((a.waktu ?? '') < (b.waktu ?? '') ? 1 : (a.waktu ?? '') > (b.waktu ?? '') ? -1 : 0));
  return rows.map((r) => JSON.parse(r.data) as T);
}

export type Tulisan = { t: Tabel; id: string; isi: unknown; waktu?: string };

/** Menulis banyak baris dalam satu transaksi (semua atau tidak sama sekali). */
export function tulisBanyak(daftar: Tulisan[]): Promise<void> {
  return jalankan('readwrite', (s) => {
    for (const x of daftar) s.put({ kunci: `${x.t}:${x.id}`, tabel: x.t, id: x.id, waktu: x.waktu, data: JSON.stringify(x.isi) } satisfies Baris);
  });
}

export const tulis = (t: Tabel, id: string, isi: unknown, waktu?: string) => tulisBanyak([{ t, id, isi, waktu }]);
export const hapus = (t: Tabel, id: string) => jalankan('readwrite', (s) => s.delete(`${t}:${id}`));

export async function bacaKv<T>(kunci: string): Promise<T | null> {
  const db = await buka();
  const r = await tunggu(db.transaction(STORE).objectStore(STORE).get(`kv:${kunci}`)) as Baris | undefined;
  return r ? (JSON.parse(r.data) as T) : null;
}
export const tulisKv = (kunci: string, nilai: unknown) => tulis('kv', kunci, nilai);

export const kosongkan = () => jalankan('readwrite', (s) => s.clear());

/** Seluruh baris mentah (untuk cadangan semua data aplikasi). */
export async function semuaBaris(): Promise<unknown[]> {
  const db = await buka();
  return (await tunggu(db.transaction(STORE).objectStore(STORE).getAll())) as unknown[];
}

/** Mengganti seluruh isi dengan baris dari cadangan. */
export function pulihkanBaris(rows: unknown[]): Promise<void> {
  return jalankan('readwrite', (s) => {
    s.clear();
    for (const r of rows) if (r && typeof r === 'object' && 'kunci' in r) s.put(r);
  });
}

/** Untuk sinkron akun: tulis/hapus baris mentah per kunci "tabel:id". */
export function tulisBarisMentah(rows: { kunci: string; baris: unknown | null }[]): Promise<void> {
  return jalankan('readwrite', (s) => {
    for (const r of rows) {
      if (r.baris === null) s.delete(r.kunci);
      else s.put(r.baris);
    }
  });
}

export const hapusKunci = (kunci: string) => jalankan('readwrite', (s) => s.delete(kunci));
