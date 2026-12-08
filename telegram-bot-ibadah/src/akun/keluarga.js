// Grup keluarga (opsional): buat grup → kode undangan; anggota memilih apa yang dibagikan.
// Yang bisa dibagikan hanya: habit (persen 7 hari, runtunan), Al-Kahfi Jumat ini, latihan 7 hari.
// Keuangan & siklus tidak punya tempat di sini sama sekali (disaring di saringRingkasan).
import { galat, cekKunci, tambahGagal } from './akun.js';

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAKS_ANGGOTA = 10;
export const BAGIKAN_AWAL = { habit: true, kahfi: true, latihan: false };

export function kodeKeluargaBaru() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return [...b].map((x) => HURUF[x % 32]).join('');
}
export function normalKodeKeluarga(s) {
  const k = String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-HJ-NP-Z2-9]{8}$/.test(k) ? k : null;
}
export function sahNama(s) {
  const n = String(s ?? '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  return n || null;
}
const idAcak = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
const bulat = (v, maks) => Math.max(0, Math.min(maks, Math.round(Number(v) || 0)));

function sahBagikan(b) {
  return { habit: !!b?.habit, kahfi: !!b?.kahfi, latihan: !!b?.latihan };
}

/** Hanya bagian yang dibagikan, dengan kunci & batas yang diketahui. Semua kunci lain dibuang. */
export function saringRingkasan(bagikan, r) {
  const o = {};
  if (bagikan.habit && r?.habit) o.habit = { persen7: bulat(r.habit.persen7, 100), rantai: bulat(r.habit.rantai, 5000) };
  if (bagikan.kahfi && r?.kahfi) o.kahfi = { selesai: !!r.kahfi.selesai, ayat: bulat(r.kahfi.ayat, 110), jumat: /^\d{4}-\d{2}-\d{2}$/.test(r.kahfi.jumat ?? '') ? r.kahfi.jumat : null };
  if (bagikan.latihan && r?.latihan) o.latihan = { soal7: bulat(r.latihan.soal7, 100000), sesi7: bulat(r.latihan.sesi7, 1000) };
  return o;
}

const anggotaSaya = (env, akunId) => env.DB.prepare('SELECT * FROM keluarga_anggota WHERE akun = ?').bind(akunId).first();

export async function lihatKeluarga(env, akun) {
  const saya = await anggotaSaya(env, akun.id);
  if (!saya) return { keluarga: null };
  const k = await env.DB.prepare('SELECT * FROM keluarga WHERE id = ?').bind(saya.keluarga).first();
  const { results } = await env.DB.prepare('SELECT id, akun, nama, ringkasan, diperbarui, bergabung FROM keluarga_anggota WHERE keluarga = ? ORDER BY bergabung').bind(saya.keluarga).all();
  return {
    keluarga: {
      nama: k.nama,
      kode: k.kode,
      pemilik: k.pemilik === akun.id,
      anggota: results.map((a) => ({ id: a.id, nama: a.nama, ringkasan: a.ringkasan ? JSON.parse(a.ringkasan) : {}, diperbarui: a.diperbarui, saya: a.akun === akun.id, pemilik: a.akun === k.pemilik })),
    },
    bagikan: JSON.parse(saya.bagikan),
  };
}

export async function buatKeluarga(env, akun, b) {
  if (await anggotaSaya(env, akun.id)) throw galat(409, 'Kamu sudah tergabung dalam satu grup keluarga. Keluar dulu untuk membuat grup baru.');
  const nama = sahNama(b.nama);
  const namaTampil = sahNama(b.namaTampil) ?? akun.username;
  if (!nama) throw galat(400, 'Nama grup wajib diisi');
  const id = idAcak();
  const kini = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO keluarga (id, nama, kode, pemilik, dibuat) VALUES (?, ?, ?, ?, ?)').bind(id, nama, kodeKeluargaBaru(), akun.id, kini),
    env.DB.prepare('INSERT INTO keluarga_anggota (id, keluarga, akun, nama, bagikan, bergabung) VALUES (?, ?, ?, ?, ?, ?)').bind(idAcak(), id, akun.id, namaTampil, JSON.stringify(BAGIKAN_AWAL), kini),
  ]);
  return lihatKeluarga(env, akun);
}

/** Gabung dengan kode. 10 kode salah dalam 15 menit → dikunci 15 menit (mencegah menebak kode). */
export async function gabungKeluarga(env, akun, b) {
  const kunci = `kel:${akun.id}`;
  await cekKunci(env, kunci);
  if (await anggotaSaya(env, akun.id)) throw galat(409, 'Kamu sudah tergabung dalam satu grup keluarga.');
  const kode = normalKodeKeluarga(b.kode);
  const k = kode && (await env.DB.prepare('SELECT id FROM keluarga WHERE kode = ?').bind(kode).first());
  if (!k) {
    await tambahGagal(env, kunci, 10);
    throw galat(404, 'Kode undangan tidak ditemukan');
  }
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM keluarga_anggota WHERE keluarga = ?').bind(k.id).first();
  if (n >= MAKS_ANGGOTA) throw galat(409, `Grup sudah penuh (maksimal ${MAKS_ANGGOTA} anggota)`);
  await env.DB.prepare('INSERT INTO keluarga_anggota (id, keluarga, akun, nama, bagikan, bergabung) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(idAcak(), k.id, akun.id, sahNama(b.namaTampil) ?? akun.username, JSON.stringify(BAGIKAN_AWAL), Date.now()).run();
  return lihatKeluarga(env, akun);
}

export async function aturKeluarga(env, akun, b) {
  const saya = await anggotaSaya(env, akun.id);
  if (!saya) throw galat(404, 'Kamu belum tergabung dalam grup keluarga');
  const bagikan = b.bagikan ? sahBagikan(b.bagikan) : JSON.parse(saya.bagikan);
  const nama = b.namaTampil !== undefined ? sahNama(b.namaTampil) ?? saya.nama : saya.nama;
  // Bagian yang tidak lagi dibagikan langsung dihapus dari ringkasan yang tersimpan.
  const ringkasan = saringRingkasan(bagikan, saya.ringkasan ? JSON.parse(saya.ringkasan) : {});
  await env.DB.prepare('UPDATE keluarga_anggota SET bagikan = ?, nama = ?, ringkasan = ? WHERE id = ?').bind(JSON.stringify(bagikan), nama, JSON.stringify(ringkasan), saya.id).run();
  return lihatKeluarga(env, akun);
}

export async function kirimRingkasan(env, akun, b) {
  const saya = await anggotaSaya(env, akun.id);
  if (!saya) return { ok: true, anggota: false };
  const ringkasan = saringRingkasan(JSON.parse(saya.bagikan), b.ringkasan);
  await env.DB.prepare('UPDATE keluarga_anggota SET ringkasan = ?, diperbarui = ? WHERE id = ?').bind(JSON.stringify(ringkasan), Date.now(), saya.id).run();
  return { ok: true, anggota: true };
}

/** Keluar grup. Pemilik yang keluar digantikan anggota terlama; grup kosong dihapus. */
export async function keluarKeluarga(env, akunId) {
  const saya = await anggotaSaya(env, akunId);
  if (!saya) return { ok: true };
  await env.DB.prepare('DELETE FROM keluarga_anggota WHERE id = ?').bind(saya.id).run();
  const k = await env.DB.prepare('SELECT pemilik FROM keluarga WHERE id = ?').bind(saya.keluarga).first();
  const sisa = await env.DB.prepare('SELECT akun FROM keluarga_anggota WHERE keluarga = ? ORDER BY bergabung LIMIT 1').bind(saya.keluarga).first();
  if (!sisa) await env.DB.prepare('DELETE FROM keluarga WHERE id = ?').bind(saya.keluarga).run();
  else if (k?.pemilik === akunId) await env.DB.prepare('UPDATE keluarga SET pemilik = ? WHERE id = ?').bind(sisa.akun, saya.keluarga).run();
  return { ok: true };
}

async function wajibPemilik(env, akun) {
  const saya = await anggotaSaya(env, akun.id);
  const k = saya && (await env.DB.prepare('SELECT * FROM keluarga WHERE id = ?').bind(saya.keluarga).first());
  if (!k || k.pemilik !== akun.id) throw galat(403, 'Hanya pembuat grup yang bisa melakukan ini');
  return k;
}

export async function keluarkanAnggota(env, akun, b) {
  const k = await wajibPemilik(env, akun);
  const a = await env.DB.prepare('SELECT akun FROM keluarga_anggota WHERE id = ? AND keluarga = ?').bind(String(b.id ?? ''), k.id).first();
  if (!a) throw galat(404, 'Anggota tidak ditemukan');
  if (a.akun === akun.id) throw galat(400, 'Gunakan "Keluar dari grup" untuk dirimu sendiri');
  await env.DB.prepare('DELETE FROM keluarga_anggota WHERE id = ?').bind(String(b.id)).run();
  return lihatKeluarga(env, akun);
}

export async function kodeKeluargaGanti(env, akun) {
  const k = await wajibPemilik(env, akun);
  await env.DB.prepare('UPDATE keluarga SET kode = ? WHERE id = ?').bind(kodeKeluargaBaru(), k.id).run();
  return lihatKeluarga(env, akun);
}
