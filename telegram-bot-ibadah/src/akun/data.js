// Sinkron data akun per catatan (situs, kunci). Isi dienkripsi per akun; NULL = dihapus.
// Batas paket gratis: sedikit query per permintaan, jadi tulis digabung jadi pernyataan multi-baris.
import { buka, kunci } from '../inti/kripto.js';
import { galat } from './akun.js';
import { kunciData } from './sandi.js';

export const MAKS_TULIS = 60;
const MAKS_TARIK = 200;
const MAKS_ISI = 1_000_000; // karakter JSON per catatan (batas baris D1 2 MB setelah enkripsi + base64)
const SITUS = new Set(['pd', 'ibadah']);

const potong = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

export async function sinkron(env, akun, { situs, sejak, tulis }) {
  if (!SITUS.has(situs)) throw galat(400, 'Situs tidak dikenal');
  const semua = Array.isArray(tulis) ? tulis : [];
  if (semua.length > MAKS_TULIS) throw galat(400, `Maksimal ${MAKS_TULIS} catatan per kiriman`);
  for (const t of semua) {
    if (typeof t?.kunci !== 'string' || !t.kunci || t.kunci.length > 200) throw galat(400, 'Kunci catatan tidak sah');
  }
  // Catatan yang terlalu besar dilewati (dilaporkan di "besar"), supaya catatan lain tetap tersimpan.
  const besar = [];
  const daftar = semua.filter((t) => {
    const lewat = t.isi !== null && JSON.stringify(t.isi ?? null).length > MAKS_ISI;
    if (lewat) besar.push(t.kunci);
    return !lewat;
  });
  const k = await kunciData(env, akun.id, akun.garam);
  const tolak = [];
  const diterima = [];

  if (daftar.length) {
    // Versi saat ini untuk kunci yang ditulis.
    const kini = new Map();
    for (const bagian of potong(daftar.map((t) => t.kunci), 90)) {
      const { results } = await env.DB.prepare(`SELECT kunci, versi FROM akun_data WHERE akun = ? AND situs = ? AND kunci IN (${bagian.map(() => '?').join(',')})`)
        .bind(akun.id, situs, ...bagian).all();
      for (const r of results) kini.set(r.kunci, r.versi);
    }
    const sah = [];
    for (const t of daftar) {
      if ((kini.get(t.kunci) ?? 0) !== (Number(t.dasar) || 0)) tolak.push(t.kunci);
      else sah.push(t);
    }
    if (sah.length) {
      const r = await env.DB.prepare('UPDATE akun SET versi_data = versi_data + ? WHERE id = ? RETURNING versi_data').bind(sah.length, akun.id).first();
      let v = r.versi_data - sah.length;
      const baris = [];
      for (const t of sah) {
        v += 1;
        baris.push([akun.id, situs, t.kunci, t.isi === null ? null : await kunci(k, t.isi), v]);
        diterima.push({ kunci: t.kunci, versi: v });
      }
      const stmt = potong(baris, 19).map((b) =>
        env.DB.prepare(`INSERT INTO akun_data (akun, situs, kunci, isi, versi) VALUES ${b.map(() => '(?, ?, ?, ?, ?)').join(', ')}
          ON CONFLICT (akun, situs, kunci) DO UPDATE SET isi = excluded.isi, versi = excluded.versi`).bind(...b.flat()),
      );
      await env.DB.batch(stmt);
    }
  }

  const awal = Number(sejak) || 0;
  const { results } = await env.DB.prepare('SELECT kunci, isi, versi FROM akun_data WHERE akun = ? AND situs = ? AND versi > ? ORDER BY versi LIMIT ?')
    .bind(akun.id, situs, awal, MAKS_TARIK).all();
  const catatan = [];
  for (const r of results) catatan.push({ kunci: r.kunci, isi: r.isi === null ? null : await buka(k, r.isi), versi: r.versi });
  const versi = results.length ? results[results.length - 1].versi : awal;
  return { versi, catatan, tolak, diterima, besar, lagi: results.length === MAKS_TARIK };
}

/** Ukuran kira-kira data akun (byte terenkripsi), untuk halaman admin. */
export async function ukuranData(env, akunId) {
  const r = await env.DB.prepare('SELECT COALESCE(SUM(LENGTH(isi)), 0) n FROM akun_data WHERE akun = ?').bind(akunId).first();
  return r.n;
}
