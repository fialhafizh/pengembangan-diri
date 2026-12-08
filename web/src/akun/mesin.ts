// Mesin sinkron akun: bandingkan data perangkat dengan "dasar" (nilai terakhir yang sama dengan server),
// tarik perubahan server, gabung tiga arah, tulis ke perangkat, kirim ke server.
// BERKAS INI DISALIN IDENTIK ke ibadah-web/src/web/akun/mesin.ts: ubah keduanya bersamaan.
import { bacaAkun, panggil, tulisAkun } from "./klien";
import { gabungTiga, sama, type Aturan } from "./sinkron-inti";

export type Catatan = { kunci: string; isi: unknown | null };

export interface Adaptor {
  situs: "pd" | "ibadah";
  /** Aturan gabung untuk kunci ini, atau null bila kunci tidak disinkron. */
  aturan(kunci: string): Aturan | null;
  baca(): Promise<Catatan[]>;
  /** isi null = hapus dari perangkat. */
  tulis(c: Catatan[]): Promise<void>;
}

type Dasar = { versi: number; nilai: Record<string, { isi: unknown; versi: number }> };
export interface PenyimpanDasar {
  baca(situs: string): Promise<Dasar>;
  tulis(situs: string, d: Dasar): Promise<void>;
  hapus(situs: string): Promise<void>;
}

type Jawab = { versi: number; catatan: { kunci: string; isi: unknown; versi: number }[]; tolak: string[]; diterima: { kunci: string; versi: number }[]; lagi: boolean };

const KOSONG = (): Dasar => ({ versi: 0, nilai: {} });
const BATAS_KIRIM = 60;
const ada = (x: unknown) => x !== undefined && x !== null;

export function dasarMemori(): PenyimpanDasar {
  const m = new Map<string, Dasar>();
  return {
    baca: async (s) => structuredClone(m.get(s) ?? KOSONG()),
    tulis: async (s, d) => void m.set(s, structuredClone(d)),
    hapus: async (s) => void m.delete(s),
  };
}

/** Dasar disimpan di IndexedDB (kuota jauh lebih besar dari localStorage). */
export function dasarIndexedDb(): PenyimpanDasar {
  if (typeof indexedDB === "undefined") return dasarMemori();
  let db: Promise<IDBDatabase> | null = null;
  const buka = () =>
    (db ??= new Promise((ok, gagal) => {
      const r = indexedDB.open("akun-sinkron", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("dasar");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => gagal(r.error);
    }));
  const jalan = async <T,>(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>) => {
    const d = await buka();
    return new Promise<T>((ok, gagal) => {
      const q = kerja(d.transaction("dasar", mode).objectStore("dasar"));
      q.onsuccess = () => ok(q.result);
      q.onerror = () => gagal(q.error);
    });
  };
  return {
    baca: async (s) => ((await jalan("readonly", (st) => st.get(s))) as Dasar | undefined) ?? KOSONG(),
    tulis: async (s, d) => void (await jalan("readwrite", (st) => st.put(d, s))),
    hapus: async (s) => void (await jalan("readwrite", (st) => st.delete(s))),
  };
}

export function buatMesin(adaptor: Adaptor, opsi: { dasar?: PenyimpanDasar } = {}) {
  const simpanan = opsi.dasar ?? dasarIndexedDb();
  let berjalan: Promise<{ berubah: number }> | null = null;

  async function tarikSemua(dasar: Dasar) {
    const jauh = new Map<string, { isi: unknown; versi: number }>();
    let sejak = dasar.versi;
    for (let i = 0; i < 50; i++) {
      const r = await panggil<Jawab>("/akun/sinkron", { situs: adaptor.situs, sejak, tulis: [] });
      for (const c of r.catatan) if (adaptor.aturan(c.kunci)) jauh.set(c.kunci, { isi: c.isi, versi: c.versi });
      sejak = r.versi;
      if (!r.lagi) break;
    }
    return { jauh, sejak };
  }

  async function satuPutaran(): Promise<{ berubah: number; kirim: number; tolak: number }> {
    const dasar = await simpanan.baca(adaptor.situs);
    const lokal = new Map((await adaptor.baca()).filter((c) => adaptor.aturan(c.kunci)).map((c) => [c.kunci, c.isi]));
    const { jauh, sejak } = await tarikSemua(dasar);

    const keLokal: Catatan[] = [];
    const keServer: { kunci: string; isi: unknown; dasar: number }[] = [];
    const kunci = new Set([...lokal.keys(), ...jauh.keys(), ...Object.keys(dasar.nilai)]);
    for (const k of kunci) {
      const aturan = adaptor.aturan(k);
      if (!aturan) continue;
      const d = dasar.nilai[k];
      const j = jauh.get(k);
      const nilaiJauh = j ? j.isi : d?.isi;
      const versiJauh = j?.versi ?? d?.versi ?? 0;
      const l = lokal.get(k);
      const hasil = gabungTiga(d?.isi, l, nilaiJauh, aturan);
      if (!sama(hasil, l)) keLokal.push({ kunci: k, isi: ada(hasil) ? hasil : null });
      if (!sama(hasil, nilaiJauh)) keServer.push({ kunci: k, isi: ada(hasil) ? hasil : null, dasar: versiJauh });
      else if (ada(nilaiJauh) || d) dasar.nilai[k] = { isi: hasil, versi: versiJauh };
      if (!ada(hasil) && !ada(nilaiJauh) && !keServer.some((x) => x.kunci === k)) delete dasar.nilai[k];
    }
    if (keLokal.length) await adaptor.tulis(keLokal);
    dasar.versi = sejak;

    let tolak = 0;
    for (let i = 0; i < keServer.length; i += BATAS_KIRIM) {
      const bagian = keServer.slice(i, i + BATAS_KIRIM);
      const r = await panggil<Jawab>("/akun/sinkron", { situs: adaptor.situs, sejak: dasar.versi, tulis: bagian });
      for (const t of r.diterima) {
        const isi = bagian.find((b) => b.kunci === t.kunci)!.isi;
        if (ada(isi)) dasar.nilai[t.kunci] = { isi, versi: t.versi };
        else delete dasar.nilai[t.kunci];
      }
      tolak += r.tolak.length;
    }
    await simpanan.tulis(adaptor.situs, dasar);
    return { berubah: keLokal.length, kirim: keServer.length, tolak };
  }

  async function sinkron(): Promise<{ berubah: number }> {
    if (!bacaAkun().token) return { berubah: 0 };
    if (berjalan) return berjalan;
    berjalan = (async () => {
      let berubah = 0;
      try {
        // Ditolak = ada perangkat lain menulis lebih dulu: putaran berikutnya menarik versi terbarunya lalu menggabung ulang.
        for (let i = 0; i < 5; i++) {
          const r = await satuPutaran();
          berubah += r.berubah;
          if (!r.tolak) break;
        }
      } finally {
        berjalan = null;
      }
      return { berubah };
    })();
    return berjalan;
  }

  /** Dipanggil sekali setelah daftar/masuk di perangkat ini. */
  async function pertamaMasuk(username: string): Promise<void> {
    const pemilik = bacaAkun().pemilik[adaptor.situs];
    if (pemilik && pemilik !== username) {
      // Data di perangkat milik akun lain (sudah tersimpan di akunnya): jangan dicampur, kosongkan dulu.
      const lokal = (await adaptor.baca()).filter((c) => adaptor.aturan(c.kunci));
      if (lokal.length) await adaptor.tulis(lokal.map((c) => ({ kunci: c.kunci, isi: null })));
    }
    if (pemilik !== username) await simpanan.hapus(adaptor.situs);
    tulisAkun({ pemilik: { ...bacaAkun().pemilik, [adaptor.situs]: username } });
    await sinkron();
  }

  /** Saat situs dibuka: situs ini belum pernah disinkron untuk akun yang masuk → pertamaMasuk, selain itu sinkron biasa. */
  async function mulai(): Promise<{ berubah: number }> {
    const a = bacaAkun();
    if (!a.token || !a.username) return { berubah: 0 };
    if (a.pemilik[adaptor.situs] !== a.username) {
      await pertamaMasuk(a.username);
      return { berubah: 1 };
    }
    return sinkron();
  }

  return { sinkron, pertamaMasuk, mulai };
}
