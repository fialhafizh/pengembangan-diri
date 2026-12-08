// Halaman admin owner: daftar akun, lihat & reset kata sandi, buka kunci, keluarkan sesi, hapus akun.
// Masuk admin = sesi biasa milik ADMIN_USERNAME + kode 6 angka ke Telegram owner (sesi admin 12 jam).
import { kirim } from '../inti/tg.js';
import { buatSesi, catat, galat, hapusSemuaAkun, keluarSemua, pasangSandi } from './akun.js';
import { chatTelegram, cekOtp, simpanOtp } from './pulih.js';
import { bukaSandi } from './sandi.js';

export function wajibAdmin(env, akun) {
  if (!env.ADMIN_USERNAME || akun.username !== env.ADMIN_USERNAME) throw galat(403, 'Halaman ini khusus owner');
}

export async function kirimOtpAdmin(env, akun) {
  const chat = await chatTelegram(env, akun);
  if (!chat) throw galat(400, 'Hubungkan Telegram dulu di halaman Akun untuk menerima kode admin.');
  const otp = await simpanOtp(env, akun, 'otp-admin');
  await kirim(env, chat, `🛡 Kode masuk halaman admin: <code>${otp}</code>\nBerlaku 10 menit.`);
  return { ok: true };
}

export async function masukAdmin(env, akun, { otp }) {
  await cekOtp(env, akun, 'otp-admin', otp);
  await catat(env, 'admin-masuk', akun.id);
  return { tokenAdmin: await buatSesi(env, akun.id, 'admin', 12 * 3_600_000) };
}

export async function daftarAkun(env) {
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.username, a.dibuat, a.aktif, a.wajib_ganti, a.tg_enc IS NOT NULL AS telegram,
       (SELECT COALESCE(SUM(LENGTH(d.isi)), 0) FROM akun_data d WHERE d.akun = a.id) AS ukuran,
       EXISTS (SELECT 1 FROM akun_gagal g WHERE g.kunci LIKE '%|' || a.username AND g.sampai > ?) AS terkunci
     FROM akun a ORDER BY a.username`,
  ).bind(Date.now()).all();
  return { akun: results.map((r) => ({ ...r, telegram: !!r.telegram, terkunci: !!r.terkunci, wajibGanti: !!r.wajib_ganti })) };
}

async function sasaran(env, id) {
  const a = typeof id === 'string' ? await env.DB.prepare('SELECT * FROM akun WHERE id = ?').bind(id).first() : null;
  if (!a) throw galat(404, 'Akun tidak ditemukan');
  return a;
}

export async function lihatSandi(env, admin, { id }) {
  const a = await sasaran(env, id);
  await catat(env, `admin-lihat-sandi:${a.username}`, admin.id);
  return { sandi: await bukaSandi(env, a.id, a.garam, a.sandi_enc) };
}

export async function resetSandi(env, admin, { id, pra, sandi, wajibGanti }) {
  const a = await sasaran(env, id);
  await pasangSandi(env, a, pra, sandi, !!wajibGanti);
  await keluarSemua(env, a.id);
  await catat(env, `admin-reset:${a.username}`, admin.id);
  return { ok: true };
}

export async function bukaKunci(env, admin, { id }) {
  const a = await sasaran(env, id);
  await env.DB.prepare("DELETE FROM akun_gagal WHERE kunci LIKE '%|' || ?").bind(a.username).run();
  await catat(env, `admin-buka-kunci:${a.username}`, admin.id);
  return { ok: true };
}

export async function keluarkan(env, admin, { id }) {
  const a = await sasaran(env, id);
  await keluarSemua(env, a.id);
  await catat(env, `admin-keluarkan:${a.username}`, admin.id);
  return { ok: true };
}

export async function hapus(env, admin, { id }) {
  const a = await sasaran(env, id);
  if (a.id === admin.id) throw galat(400, 'Akun admin tidak bisa dihapus dari sini');
  await hapusSemuaAkun(env, a.id);
  await catat(env, `admin-hapus:${a.username}`, admin.id);
  return { ok: true };
}
