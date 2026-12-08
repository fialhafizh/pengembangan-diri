// Pemulihan akun: kode pemulihan, kode 6 angka lewat Telegram, dan menautkan Telegram ke akun.
import { buka, kunci, kunciPengguna } from '../inti/kripto.js';
import { kirim } from '../inti/tg.js';
import { ambilAkun, buatSesi, catat, cekKunci, galat, keluarSemua, pasangKodeBaru, pasangSandi, profil, tambahGagal } from './akun.js';
import { angkaOtp, normalKode, sahUsername, samaAman, sha256, tokenBaru } from './sandi.js';

const MENIT = 60_000;
const kunciTg = (env, a) => kunciPengguna(env, `akun-tg:${a.id}`, a.garam);

export async function chatTelegram(env, a) {
  return a.tg_enc ? buka(await kunciTg(env, a), a.tg_enc) : null;
}

/** Simpan OTP 6 angka (hash) untuk akun + jenis; kembalikan angkanya. */
export async function simpanOtp(env, a, jenis) {
  const otp = angkaOtp();
  await env.DB.prepare('INSERT OR REPLACE INTO akun_kode (kunci, akun, jenis, nilai, kedaluwarsa, percobaan) VALUES (?, ?, ?, ?, ?, 0)')
    .bind(`${jenis}:${a.id}`, a.id, jenis, await sha256(otp), Date.now() + 10 * MENIT).run();
  return otp;
}

/** Periksa OTP; maks 5 percobaan, sekali pakai. Melempar 400 bila salah/kedaluwarsa. */
export async function cekOtp(env, a, jenis, otp) {
  const kunciKode = `${jenis}:${a.id}`;
  const r = await env.DB.prepare('SELECT nilai, kedaluwarsa, percobaan FROM akun_kode WHERE kunci = ?').bind(kunciKode).first();
  if (!r || r.kedaluwarsa < Date.now() || r.percobaan >= 5) {
    if (r) await env.DB.prepare('DELETE FROM akun_kode WHERE kunci = ?').bind(kunciKode).run();
    throw galat(400, 'Kode salah atau sudah kedaluwarsa. Minta kode baru.');
  }
  if (!samaAman(await sha256(String(otp ?? '').trim()), r.nilai)) {
    await env.DB.prepare('UPDATE akun_kode SET percobaan = percobaan + 1 WHERE kunci = ?').bind(kunciKode).run();
    throw galat(400, 'Kode salah');
  }
  await env.DB.prepare('DELETE FROM akun_kode WHERE kunci = ?').bind(kunciKode).run();
}

async function selesaikanReset(env, a, praBaru, sandiBaru, aksi) {
  await pasangSandi(env, a, praBaru, sandiBaru, false);
  await keluarSemua(env, a.id);
  await catat(env, aksi, a.id);
  return { token: await buatSesi(env, a.id), akun: profil(env, { ...a, wajib_ganti: 0 }) };
}

export async function pulihKode(env, ip, { username, kode, praBaru, sandiBaru }) {
  const u = sahUsername(username);
  const kunciPasang = `${ip}|pulih|${u}`;
  await cekKunci(env, kunciPasang);
  const a = u ? await ambilAkun(env, u) : null;
  if (!a || !a.kode_hash || !samaAman(await sha256(normalKode(kode)), a.kode_hash)) {
    await tambahGagal(env, kunciPasang, 5);
    throw galat(400, 'Username atau kode pemulihan salah');
  }
  const hasil = await selesaikanReset(env, a, praBaru, sandiBaru, 'pulih-kode');
  return { ...hasil, kode: await pasangKodeBaru(env, a) };
}

/** Kirim kode ke Telegram yang tertaut. Selalu menjawab ok supaya tidak membocorkan username mana yang ada. */
export async function kirimOtpPulih(env, { username }) {
  const u = sahUsername(username);
  const a = u ? await ambilAkun(env, u) : null;
  const chat = a ? await chatTelegram(env, a) : null;
  if (!a || !chat) return { ok: true };
  try {
    await cekKunci(env, `kirim:${a.id}`);
  } catch {
    return { ok: true };
  }
  await tambahGagal(env, `kirim:${a.id}`, 3);
  const otp = await simpanOtp(env, a, 'otp-pulih');
  await kirim(env, chat, `🔐 Kode pemulihan akun <b>${a.username}</b>: <code>${otp}</code>\nBerlaku 10 menit. Abaikan bila kamu tidak memintanya.`);
  return { ok: true };
}

export async function pulihOtp(env, { username, otp, praBaru, sandiBaru }) {
  const u = sahUsername(username);
  const a = u ? await ambilAkun(env, u) : null;
  if (!a) throw galat(400, 'Kode salah atau sudah kedaluwarsa. Minta kode baru.');
  await cekOtp(env, a, 'otp-pulih', otp);
  return selesaikanReset(env, a, praBaru, sandiBaru, 'pulih-telegram');
}

/** Tautan sekali pakai (10 menit) untuk menghubungkan Telegram lewat /start di bot. */
export async function buatTautan(env, a) {
  const token = tokenBaru(12);
  await env.DB.prepare('INSERT INTO akun_kode (kunci, akun, jenis, kedaluwarsa) VALUES (?, ?, ?, ?)')
    .bind(`tautan-tg:${await sha256(token)}`, a.id, 'tautan-tg', Date.now() + 10 * MENIT).run();
  return { url: `https://t.me/${env.BOT_USERNAME || 'up_grademe_bot'}?start=akun_${token}` };
}

/** Dipanggil webhook bot saat /start akun_<token>. Mengembalikan username yang tertaut, atau null. */
export async function tautkanTelegram(env, token, chat) {
  if (!/^[a-f0-9]{24}$/.test(token)) return null;
  const kunciKode = `tautan-tg:${await sha256(token)}`;
  const r = await env.DB.prepare('SELECT akun, kedaluwarsa FROM akun_kode WHERE kunci = ?').bind(kunciKode).first();
  await env.DB.prepare('DELETE FROM akun_kode WHERE kunci = ?').bind(kunciKode).run();
  if (!r || r.kedaluwarsa < Date.now()) return null;
  const a = await env.DB.prepare('SELECT * FROM akun WHERE id = ?').bind(r.akun).first();
  if (!a) return null;
  await env.DB.prepare('UPDATE akun SET tg_enc = ? WHERE id = ?').bind(await kunci(await kunciTg(env, a), chat), a.id).run();
  await catat(env, 'tautkan-telegram', a.id);
  return a.username;
}

export async function putusTelegram(env, a) {
  await env.DB.prepare('UPDATE akun SET tg_enc = NULL WHERE id = ?').bind(a.id).run();
}
