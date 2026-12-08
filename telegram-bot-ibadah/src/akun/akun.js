// Akun: daftar, masuk, sesi, ganti kata sandi, kode pemulihan, hapus akun, dan pengaman tebak kata sandi.
import { garamBaru } from '../inti/kripto.js';
import { hapusPushAkun } from '../push/push.js';
import { keluarKeluarga } from './keluarga.js';
import { kodePemulihanBaru, kunciSandi, normalKode, sahPra, sahSandi, sahUsername, samaAman, sha256, tokenBaru, verifier } from './sandi.js';

export class GalatAkun extends Error {
  constructor(status, pesan, tambahan = {}) {
    super(pesan);
    this.status = status;
    this.tambahan = tambahan;
  }
}
export const galat = (status, pesan, tambahan) => new GalatAkun(status, pesan, tambahan);

const HARI = 86_400_000;
const UMUR_SESI = 365 * HARI;
const KUNCI_MENIT = 15 * 60_000;
const BATAS_SALAH = 5;
const BATAS_SALAH_IP = 30;

export const catat = (env, aksi, akun = null) => env.DB.prepare('INSERT INTO akun_log (w, aksi, akun) VALUES (?, ?, ?)').bind(Date.now(), aksi, akun).run();

export function profil(env, a) {
  return { username: a.username, telegram: !!a.tg_enc, wajibGanti: !!a.wajib_ganti, admin: !!env.ADMIN_USERNAME && a.username === env.ADMIN_USERNAME };
}

export async function buatSesi(env, akunId, jenis = 'biasa', umur = UMUR_SESI) {
  const token = tokenBaru();
  const kini = Date.now();
  await env.DB.prepare('INSERT INTO akun_sesi (hash, akun, jenis, kedaluwarsa, dipakai) VALUES (?, ?, ?, ?, ?)').bind(await sha256(token), akunId, jenis, kini + umur, kini).run();
  return token;
}

const tokenDari = (req, nama = 'authorization') => {
  const h = req.headers.get(nama) ?? '';
  const t = nama === 'authorization' ? h.replace(/^Bearer\s+/i, '') : h;
  return /^[a-f0-9]{64}$/.test(t) ? t : null;
};

/** Akun pemilik token sesi biasa; 401 bila tidak sah. Mengembalikan { akun, hash }. */
export async function sesiDari(env, req) {
  const token = tokenDari(req);
  if (!token) throw galat(401, 'Belum masuk');
  const hash = await sha256(token);
  const r = await env.DB.prepare("SELECT s.kedaluwarsa, s.dipakai, a.* FROM akun_sesi s JOIN akun a ON a.id = s.akun WHERE s.hash = ? AND s.jenis = 'biasa'").bind(hash).first();
  const kini = Date.now();
  if (!r || r.kedaluwarsa < kini) throw galat(401, 'Sesi berakhir, silakan masuk lagi');
  // Perpanjang paling sering sehari sekali supaya tidak menulis ke database tiap permintaan.
  if (kini - r.dipakai > HARI) {
    await env.DB.batch([
      env.DB.prepare('UPDATE akun_sesi SET dipakai = ?, kedaluwarsa = ? WHERE hash = ?').bind(kini, kini + UMUR_SESI, hash),
      env.DB.prepare('UPDATE akun SET aktif = ? WHERE id = ?').bind(kini, r.id),
    ]);
  }
  return { akun: r, hash };
}

/** Sesi admin (header X-Admin) milik akun yang sama. */
export async function sesiAdmin(env, req, akun) {
  const token = tokenDari(req, 'x-admin');
  if (!token) throw galat(403, 'Perlu kode admin');
  const r = await env.DB.prepare("SELECT kedaluwarsa FROM akun_sesi WHERE hash = ? AND akun = ? AND jenis = 'admin'").bind(await sha256(token), akun.id).first();
  if (!r || r.kedaluwarsa < Date.now()) throw galat(403, 'Sesi admin berakhir, minta kode lagi');
}

const ambilAkun = (env, username) => env.DB.prepare('SELECT * FROM akun WHERE username = ?').bind(username).first();

/** Pasang kata sandi baru (verifier + salinan terenkripsi). */
export async function pasangSandi(env, a, pra, sandi, wajibGanti = false) {
  if (!sahPra(pra) || !sahSandi(sandi)) throw galat(400, 'Kata sandi minimal 6 karakter');
  await env.DB.prepare('UPDATE akun SET verifikasi = ?, sandi_enc = ?, wajib_ganti = ? WHERE id = ?')
    .bind(await verifier(env, pra, a.garam), await kunciSandi(env, a.id, a.garam, sandi), wajibGanti ? 1 : 0, a.id).run();
}

async function cocokSandi(env, a, pra) {
  return sahPra(pra) && samaAman(await verifier(env, pra, a.garam), a.verifikasi);
}

export async function pasangKodeBaru(env, a) {
  const kode = kodePemulihanBaru();
  await env.DB.prepare('UPDATE akun SET kode_hash = ? WHERE id = ?').bind(await sha256(normalKode(kode)), a.id).run();
  return kode;
}

export async function daftar(env, { username, pra, sandi }) {
  const u = sahUsername(username);
  if (!u) throw galat(400, 'Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah');
  if (!sahPra(pra) || !sahSandi(sandi)) throw galat(400, 'Kata sandi minimal 6 karakter');
  if (await ambilAkun(env, u)) throw galat(409, 'Username sudah dipakai');
  const id = tokenBaru(12);
  const garam = garamBaru();
  const kini = Date.now();
  const r = await env.DB.prepare(
    'INSERT OR IGNORE INTO akun (id, username, garam, verifikasi, sandi_enc, dibuat, aktif) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(id, u, garam, await verifier(env, pra, garam), await kunciSandi(env, id, garam, sandi), kini, kini).run();
  if (!r.meta.changes) throw galat(409, 'Username sudah dipakai');
  const a = await ambilAkun(env, u);
  const kode = await pasangKodeBaru(env, a);
  await catat(env, 'daftar', id);
  return { token: await buatSesi(env, id), kode, akun: profil(env, a) };
}

async function cekKunci(env, kunci) {
  const r = await env.DB.prepare('SELECT n, sampai FROM akun_gagal WHERE kunci = ?').bind(kunci).first();
  if (r && r.sampai > Date.now()) throw galat(429, 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.', { sampai: r.sampai });
  return r;
}
async function tambahGagal(env, kunci, batas) {
  const kini = Date.now();
  const r = await env.DB.prepare('SELECT n, sampai FROM akun_gagal WHERE kunci = ?').bind(kunci).first();
  // Hitungan direset bila percobaan terakhir sudah lebih dari 15 menit lalu.
  const n = r && r.sampai > kini - KUNCI_MENIT ? r.n + 1 : 1;
  const terkunci = n >= batas;
  await env.DB.prepare('INSERT OR REPLACE INTO akun_gagal (kunci, n, sampai) VALUES (?, ?, ?)').bind(kunci, terkunci ? 0 : n, terkunci ? kini + KUNCI_MENIT : kini).run();
}

/** Masuk. Kunci 15 menit untuk pasangan IP+username setelah 5 kali salah (akunnya sendiri tidak terkunci). */
export async function masuk(env, ip, { username, pra }) {
  const u = sahUsername(username);
  if (!u) throw galat(401, 'Username atau kata sandi salah');
  const kunciPasang = `${ip}|${u}`;
  await cekKunci(env, kunciPasang);
  await cekKunci(env, `ip:${ip}`);
  const a = await ambilAkun(env, u);
  if (!a || !(await cocokSandi(env, a, pra))) {
    await tambahGagal(env, kunciPasang, BATAS_SALAH);
    await tambahGagal(env, `ip:${ip}`, BATAS_SALAH_IP);
    throw galat(401, 'Username atau kata sandi salah');
  }
  await env.DB.prepare('DELETE FROM akun_gagal WHERE kunci = ?').bind(kunciPasang).run();
  await env.DB.prepare('UPDATE akun SET aktif = ? WHERE id = ?').bind(Date.now(), a.id).run();
  return { token: await buatSesi(env, a.id), akun: profil(env, a) };
}

export const keluar = (env, hash) => env.DB.prepare('DELETE FROM akun_sesi WHERE hash = ?').bind(hash).run();
export const keluarSemua = (env, akunId, kecuali = '') => env.DB.prepare('DELETE FROM akun_sesi WHERE akun = ? AND hash != ?').bind(akunId, kecuali).run();

export async function gantiSandi(env, { akun, hash }, { praLama, praBaru, sandiBaru }) {
  // Akun yang direset owner (wajib ganti) tetap harus menyebut kata sandi sementaranya.
  if (!(await cocokSandi(env, akun, praLama))) throw galat(403, 'Kata sandi lama salah');
  await pasangSandi(env, akun, praBaru, sandiBaru, false);
  await keluarSemua(env, akun.id, hash);
  await catat(env, 'ganti-sandi', akun.id);
}

export async function kodeBaru(env, akun, { pra }) {
  if (!(await cocokSandi(env, akun, pra))) throw galat(403, 'Kata sandi salah');
  return { kode: await pasangKodeBaru(env, akun) };
}

export async function hapusAkun(env, akun, { pra }) {
  if (!(await cocokSandi(env, akun, pra))) throw galat(403, 'Kata sandi salah');
  await hapusSemuaAkun(env, akun.id);
  await catat(env, 'hapus-akun', akun.id);
}

export async function hapusSemuaAkun(env, id) {
  await hapusPushAkun(env, id);
  await keluarKeluarga(env, id);
  await env.DB.batch(['akun_data', 'akun_sesi', 'akun_kode'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE akun = ?`).bind(id)).concat(env.DB.prepare('DELETE FROM akun WHERE id = ?').bind(id)));
}

export { ambilAkun, cocokSandi, cekKunci, tambahGagal };
