// Notifikasi web (Web Push) untuk situs. Hemat CPU: pesan push dikirim KOSONG (tanpa enkripsi isi);
// service worker lalu mengambil isinya sendiri lewat POST /akun/push/ambil dengan endpoint langganannya
// (endpoint = rahasia yang hanya diketahui peramban & server ini).
import { headerVapid } from './vapid.js';

const MAKS = 300;
const HARI = 86_400_000;
const enc = new TextEncoder();

export async function idLangganan(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(endpoint)));
  return [...h].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Bersihkan jadwal kiriman situs: 3 hari ke depan, teks dipotong, jalur relatif saja, tanpa siklus/keuangan. */
export function rapikanJadwal(daftar, kini = Date.now()) {
  if (!Array.isArray(daftar)) return [];
  return daftar
    .filter((p) => p && Number.isFinite(p.w) && p.w > kini && p.w <= kini + 3 * HARI && !p.k)
    .sort((a, b) => a.w - b.w)
    .slice(0, MAKS)
    .map((p) => {
      const r = { w: Math.round(p.w), j: String(p.j ?? '').slice(0, 120), i: String(p.i ?? '').slice(0, 400) };
      if (typeof p.u === 'string' && /^\/[\w\-/?=&.]*$/.test(p.u)) r.u = p.u.slice(0, 200);
      return r;
    });
}

export function kelompokkanJatuhTempo(baris) {
  const peta = new Map();
  for (const b of baris) if (!peta.has(b.langganan)) peta.set(b.langganan, { langganan: b.langganan, endpoint: b.endpoint });
  return [...peta.values()];
}

function sahEndpoint(e, env = {}) {
  try {
    const u = new URL(e);
    // Uji lokal (wrangler dev dengan TG_BASIS): server palsu di 127.0.0.1 berperan sebagai layanan push.
    if (env.TG_BASIS && u.protocol === 'http:' && u.hostname === '127.0.0.1') return e;
    return u.protocol === 'https:' && e.length < 1000 ? e : null;
  } catch {
    return null;
  }
}

// ---------- Rute ----------

export const kunciPublik = (env) => ({ kunci: env.VAPID_PUBLIK ?? null });

export async function langganan(env, akun, b) {
  const endpoint = sahEndpoint(b.endpoint, env);
  if (!endpoint) return { galat: 'Langganan tidak sah' };
  const id = await idLangganan(endpoint);
  // Batas 10 perangkat per akun.
  const { results } = await env.DB.prepare('SELECT id FROM push_langganan WHERE akun = ? ORDER BY dibuat DESC').bind(akun.id).all();
  const buang = results.filter((r) => r.id !== id).slice(9).map((r) => r.id);
  const stmt = [env.DB.prepare('INSERT INTO push_langganan (id, akun, endpoint, dibuat) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET akun = excluded.akun').bind(id, akun.id, endpoint, Date.now())];
  for (const x of buang) stmt.push(env.DB.prepare('DELETE FROM push_langganan WHERE id = ?').bind(x), env.DB.prepare('DELETE FROM push_jadwal WHERE langganan = ?').bind(x));
  await env.DB.batch(stmt);
  return { id };
}

async function milikAkun(env, akun, id) {
  return !!(await env.DB.prepare('SELECT 1 FROM push_langganan WHERE id = ? AND akun = ?').bind(id, akun.id).first());
}

export async function simpanJadwal(env, akun, b) {
  const id = String(b.id ?? '');
  if (!(await milikAkun(env, akun, id))) return { galat: 'Langganan tidak ditemukan', ulang: true };
  const daftar = rapikanJadwal(b.daftar);
  const stmt = [env.DB.prepare('DELETE FROM push_jadwal WHERE langganan = ? AND terkirim = 0').bind(id)];
  for (const p of daftar) stmt.push(env.DB.prepare('INSERT INTO push_jadwal (langganan, w, isi) VALUES (?, ?, ?)').bind(id, p.w, JSON.stringify(p)));
  await env.DB.batch(stmt);
  return { jumlah: daftar.length };
}

export async function berhenti(env, akun, b) {
  const id = String(b.id ?? '');
  if (await milikAkun(env, akun, id)) {
    await env.DB.batch([env.DB.prepare('DELETE FROM push_jadwal WHERE langganan = ?').bind(id), env.DB.prepare('DELETE FROM push_langganan WHERE id = ?').bind(id)]);
  }
  return { ok: true };
}

/** Dipanggil service worker: pesan yang sudah jatuh tempo (≤ 2 menit ke depan) dan belum diambil. */
export async function ambil(env, b) {
  const endpoint = sahEndpoint(b.endpoint, env);
  if (!endpoint) return { pesan: [] };
  const id = await idLangganan(endpoint);
  const kini = Date.now();
  const { results } = await env.DB.prepare('SELECT id, isi FROM push_jadwal WHERE langganan = ? AND terkirim = 0 AND w <= ? AND w > ? ORDER BY w LIMIT 5').bind(id, kini + 120_000, kini - 6 * 3_600_000).all();
  if (results.length) await env.DB.prepare(`UPDATE push_jadwal SET terkirim = 1 WHERE id IN (${results.map(() => '?').join(',')})`).bind(...results.map((r) => r.id)).run();
  return { pesan: results.map((r) => JSON.parse(r.isi)) };
}

export async function hapusPushAkun(env, akunId) {
  const { results } = await env.DB.prepare('SELECT id FROM push_langganan WHERE akun = ?').bind(akunId).all();
  const stmt = results.map((r) => env.DB.prepare('DELETE FROM push_jadwal WHERE langganan = ?').bind(r.id));
  stmt.push(env.DB.prepare('DELETE FROM push_langganan WHERE akun = ?').bind(akunId));
  await env.DB.batch(stmt);
}

// ---------- Cron ----------

export async function kirimPushJatuhTempo(env, waktuCron) {
  if (!env.VAPID_JWK || !env.VAPID_PUBLIK) return;
  const { results } = await env.DB.prepare(
    'SELECT j.langganan, l.endpoint FROM push_jadwal j JOIN push_langganan l ON l.id = j.langganan WHERE j.terkirim = 0 AND j.w > ? AND j.w <= ? LIMIT 200',
  ).bind(waktuCron - 60_000, waktuCron).all();
  const kirim = kelompokkanJatuhTempo(results).slice(0, 40);
  const fetcher = env.PUSH_FETCH ?? fetch;
  await Promise.all(
    kirim.map(async ({ langganan: id, endpoint }) => {
      try {
        const r = await fetcher(endpoint, { method: 'POST', headers: { Authorization: await headerVapid(env, endpoint), TTL: '3600', Urgency: 'high', 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) {
          await env.DB.batch([env.DB.prepare('DELETE FROM push_jadwal WHERE langganan = ?').bind(id), env.DB.prepare('DELETE FROM push_langganan WHERE id = ?').bind(id)]);
        }
      } catch (e) {
        console.error('push', e);
      }
    }),
  );
  // Bersihkan pesan lama sekali-sekali.
  if (new Date(waktuCron).getUTCMinutes() === 13) await env.DB.prepare('DELETE FROM push_jadwal WHERE w < ?').bind(waktuCron - 2 * HARI).run();
}
