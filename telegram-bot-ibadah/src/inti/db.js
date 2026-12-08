// Akses D1. Semua isi pengguna dienkripsi sebelum ditulis dan dibuka setelah dibaca.
import { buka, garamBaru, kunci, kunciPengguna } from './kripto.js';

export const PROFIL_AWAL = () => ({
  lokasi: null, // { nama, lat, lng, prov, tz }
  metode: 'sihat-indonesia',
  langkah: null, // percakapan yang sedang berjalan, misal { jenis: 'nominal', ... }
  atur: { shalat: true, habit: true, malam: '21:00', hijriah: 0, sembunyi: false, sebelum: true, jumat: true, pelita: true, kalender: true, rapor: true },
  sumberJadwal: 'bot', // 'web' bila pengingat dikirim situs
  sudahMulai: false,
});

/** Konteks pengguna untuk satu permintaan: { chat, garam, k, profil, baru }. */
export async function muatPengguna(env, chat) {
  const r = await env.DB.prepare('SELECT garam, data FROM pengguna WHERE chat = ?').bind(chat).first();
  if (!r) return null;
  const k = await kunciPengguna(env, chat, r.garam);
  const profil = { ...PROFIL_AWAL(), ...(await buka(k, r.data)) };
  profil.atur = { ...PROFIL_AWAL().atur, ...profil.atur };
  return { chat, garam: r.garam, k, profil, baru: false };
}

export async function muatAtauBuat(env, chat) {
  const ada = await muatPengguna(env, chat);
  if (ada) return ada;
  const garam = garamBaru();
  const k = await kunciPengguna(env, chat, garam);
  const profil = PROFIL_AWAL();
  const sekarang = Date.now();
  await env.DB.prepare('INSERT OR IGNORE INTO pengguna (chat, garam, data, dibuat, aktif) VALUES (?, ?, ?, ?, ?)')
    .bind(chat, garam, await kunci(k, profil), sekarang, sekarang)
    .run();
  return (await muatPengguna(env, chat)) ?? { chat, garam, k, profil, baru: true };
}

export async function simpanProfil(env, P) {
  await env.DB.prepare('UPDATE pengguna SET data = ?, aktif = ? WHERE chat = ?').bind(await kunci(P.k, P.profil), Date.now(), P.chat).run();
}

export async function setJadwalSampai(env, chat, w) {
  await env.DB.prepare('UPDATE pengguna SET jadwal_sampai = ? WHERE chat = ?').bind(w, chat).run();
}

// ---------- Dokumen ----------

export async function dok(env, P, kunciDok, awal = null) {
  P.cacheDok ??= new Map();
  if (P.cacheDok.has(kunciDok)) return P.cacheDok.get(kunciDok);
  const r = await env.DB.prepare('SELECT isi FROM dok WHERE chat = ? AND kunci = ?').bind(P.chat, kunciDok).first();
  const nilai = r ? await buka(P.k, r.isi) : typeof awal === 'function' ? awal() : awal;
  P.cacheDok.set(kunciDok, nilai);
  return nilai;
}

/** Beberapa dokumen sekaligus (satu kueri), misal log beberapa bulan. */
export async function dokBanyak(env, P, kunciDok) {
  P.cacheDok ??= new Map();
  const perlu = kunciDok.filter((k) => !P.cacheDok.has(k));
  if (perlu.length) {
    const tanda = perlu.map(() => '?').join(',');
    const { results } = await env.DB.prepare(`SELECT kunci, isi FROM dok WHERE chat = ? AND kunci IN (${tanda})`).bind(P.chat, ...perlu).all();
    const ada = new Map();
    for (const r of results) ada.set(r.kunci, await buka(P.k, r.isi));
    for (const k of perlu) P.cacheDok.set(k, ada.get(k) ?? null);
  }
  return kunciDok.map((k) => P.cacheDok.get(k));
}

export async function simpanDok(env, P, kunciDok, isi) {
  P.cacheDok ??= new Map();
  P.cacheDok.set(kunciDok, isi);
  await env.DB.prepare('INSERT INTO dok (chat, kunci, isi, diubah) VALUES (?, ?, ?, ?) ON CONFLICT (chat, kunci) DO UPDATE SET isi = excluded.isi, diubah = excluded.diubah')
    .bind(P.chat, kunciDok, await kunci(P.k, isi), Date.now())
    .run();
}

/** Daftar kunci dokumen dengan awalan tertentu, misal 'trx:' → semua bulan transaksi. */
export async function kunciDokAwalan(env, P, awalan) {
  const { results } = await env.DB.prepare('SELECT kunci FROM dok WHERE chat = ? AND kunci LIKE ? ORDER BY kunci').bind(P.chat, `${awalan}%`).all();
  return results.map((r) => r.kunci);
}

// ---------- Perubahan untuk situs (sinkron) ----------

/** Catat perubahan dari bot supaya situs yang terhubung bisa menariknya. Hanya bila ada situs terhubung. */
export async function tambahOps(env, P, op) {
  if (P.adaSitus === undefined) {
    P.adaSitus = !!(await env.DB.prepare('SELECT 1 FROM tautan WHERE chat = ? LIMIT 1').bind(P.chat).first());
  }
  if (!P.adaSitus) return;
  // asal = kode situs yang mengirim perubahan (tidak dikirim balik ke situs itu), atau 'bot'.
  await env.DB.prepare('INSERT INTO ops (chat, w, isi) VALUES (?, ?, ?)').bind(P.chat, Date.now(), await kunci(P.k, { ...op, asal: P.asal ?? 'bot' })).run();
}

export async function ambilOps(env, P, sejak) {
  const { results } = await env.DB.prepare('SELECT seq, isi FROM ops WHERE chat = ? AND seq > ? ORDER BY seq LIMIT 500').bind(P.chat, sejak).all();
  const hasil = [];
  for (const r of results) hasil.push({ seq: r.seq, ...(await buka(P.k, r.isi)) });
  return hasil;
}

// ---------- Hapus ----------

export async function hapusSemua(env, chat) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM dok WHERE chat = ?').bind(chat),
    env.DB.prepare('DELETE FROM pengingat WHERE chat = ?').bind(chat),
    env.DB.prepare('DELETE FROM ops WHERE chat = ?').bind(chat),
    env.DB.prepare('DELETE FROM tautan WHERE chat = ?').bind(chat),
    env.DB.prepare('DELETE FROM pengguna WHERE chat = ?').bind(chat),
  ]);
}
