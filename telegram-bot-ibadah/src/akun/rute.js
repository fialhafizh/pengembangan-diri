// Rute HTTP /akun/*. Mengembalikan null bila jalurnya bukan milik akun.
import * as A from './akun.js';
import * as Ad from './admin.js';
import { sinkron } from './data.js';
import { buatTautan, kirimOtpPulih, pulihKode, pulihOtp, putusTelegram } from './pulih.js';
import * as Pu from '../push/push.js';
import * as K from './keluarga.js';

const json = (isi, status = 200) => new Response(JSON.stringify(isi), { status, headers: { 'content-type': 'application/json' } });

const TANPA_SESI = {
  'POST /akun/daftar': (env, b) => A.daftar(env, b),
  'POST /akun/masuk': (env, b, ip) => A.masuk(env, ip, b),
  'POST /akun/pulih/kode': (env, b, ip) => pulihKode(env, ip, b),
  'POST /akun/pulih/kirim-otp': (env, b) => kirimOtpPulih(env, b),
  'POST /akun/pulih/otp': (env, b) => pulihOtp(env, b),
  'GET /akun/push/kunci': (env) => Pu.kunciPublik(env),
  'POST /akun/push/ambil': (env, b) => Pu.ambil(env, b),
};

const DENGAN_SESI = {
  'GET /akun/saya': (env, s) => ({ akun: A.profil(env, s.akun) }),
  'POST /akun/keluar': async (env, s) => (await A.keluar(env, s.hash), { ok: true }),
  'POST /akun/keluar-semua': async (env, s) => (await A.keluarSemua(env, s.akun.id), { ok: true }),
  'POST /akun/ganti-sandi': async (env, s, b) => (await A.gantiSandi(env, s, b), { ok: true }),
  'POST /akun/kode-baru': (env, s, b) => A.kodeBaru(env, s.akun, b),
  'POST /akun/hapus': async (env, s, b) => (await A.hapusAkun(env, s.akun, b), { ok: true }),
  'POST /akun/telegram/tautan': (env, s) => buatTautan(env, s.akun),
  'POST /akun/telegram/putus': async (env, s) => (await putusTelegram(env, s.akun), { ok: true }),
  'POST /akun/sinkron': (env, s, b) => sinkron(env, s.akun, b),
  'POST /akun/push/langganan': (env, s, b) => Pu.langganan(env, s.akun, b),
  'POST /akun/push/jadwal': (env, s, b) => Pu.simpanJadwal(env, s.akun, b),
  'POST /akun/push/henti': (env, s, b) => Pu.berhenti(env, s.akun, b),
  'GET /akun/keluarga': (env, s) => K.lihatKeluarga(env, s.akun),
  'POST /akun/keluarga/buat': (env, s, b) => K.buatKeluarga(env, s.akun, b),
  'POST /akun/keluarga/gabung': (env, s, b) => K.gabungKeluarga(env, s.akun, b),
  'POST /akun/keluarga/atur': (env, s, b) => K.aturKeluarga(env, s.akun, b),
  'POST /akun/keluarga/ringkasan': (env, s, b) => K.kirimRingkasan(env, s.akun, b),
  'POST /akun/keluarga/keluar': (env, s) => K.keluarKeluarga(env, s.akun.id),
  'POST /akun/keluarga/keluarkan': (env, s, b) => K.keluarkanAnggota(env, s.akun, b),
  'POST /akun/keluarga/kode-baru': (env, s) => K.kodeKeluargaGanti(env, s.akun),
  'POST /akun/admin/kirim-otp': (env, s) => (Ad.wajibAdmin(env, s.akun), Ad.kirimOtpAdmin(env, s.akun)),
  'POST /akun/admin/masuk': (env, s, b) => (Ad.wajibAdmin(env, s.akun), Ad.masukAdmin(env, s.akun, b)),
};

// Butuh sesi biasa admin + header X-Admin.
const ADMIN = {
  'GET /akun/admin/daftar': (env) => Ad.daftarAkun(env),
  'POST /akun/admin/sandi': (env, a, b) => Ad.lihatSandi(env, a, b),
  'POST /akun/admin/reset': (env, a, b) => Ad.resetSandi(env, a, b),
  'POST /akun/admin/buka-kunci': (env, a, b) => Ad.bukaKunci(env, a, b),
  'POST /akun/admin/keluarkan': (env, a, b) => Ad.keluarkan(env, a, b),
  'POST /akun/admin/hapus': (env, a, b) => Ad.hapus(env, a, b),
};

export async function ruteAkun(req, env, url) {
  if (!url.pathname.startsWith('/akun/')) return null;
  const kunci = `${req.method} ${url.pathname}`;
  const ip = req.headers.get('CF-Connecting-IP') ?? 'lokal';
  try {
    const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (TANPA_SESI[kunci]) return json(await TANPA_SESI[kunci](env, b ?? {}, ip));
    if (DENGAN_SESI[kunci]) return json(await DENGAN_SESI[kunci](env, await A.sesiDari(env, req), b ?? {}));
    if (ADMIN[kunci]) {
      const s = await A.sesiDari(env, req);
      Ad.wajibAdmin(env, s.akun);
      await A.sesiAdmin(env, req, s.akun);
      return json(await ADMIN[kunci](env, s.akun, b ?? {}));
    }
    return json({ galat: 'Tidak ditemukan' }, 404);
  } catch (e) {
    if (e instanceof A.GalatAkun) return json({ galat: e.message, ...e.tambahan }, e.status);
    console.error('akun', e);
    return json({ galat: 'Terjadi galat di server. Coba lagi.' }, 500);
  }
}
