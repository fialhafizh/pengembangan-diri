// Bot Telegram Ibadah & Produktif (Cloudflare Workers + D1).
//  • /tg        webhook Telegram (bot interaktif: habit, keuangan, shalat, ibadah, grafik)
//  • API situs  /status /jadwal /selesai /putus /uji (kompatibel dengan situs lama) + /sinkron (dua arah)
//  • cron       tiap menit: kirim pengingat jatuh tempo & siapkan jadwal pengguna
import { muatPengguna, simpanProfil } from './inti/db.js';
import { kirimPushJatuhTempo } from './push/push.js';
import { kirim, tg } from './inti/tg.js';
import { pesanMasuk, tombolDitekan } from './bot/router.js';
import { buatJadwalBot, jalankanCron, simpanJadwalWeb } from './pengingat.js';
import { gabungSnapshot, opsUntuk, terapkanOp } from './sinkron.js';
import { bersihkanJadwal, kodeSah } from './logika.js';
import { buka } from './inti/kripto.js';
import { ruteAkun } from './akun/rute.js';

function cors(env, r) {
  const h = new Headers(r.headers);
  h.set('Access-Control-Allow-Origin', env.ASAL_SITUS);
  h.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  h.set('Access-Control-Allow-Headers', 'content-type, authorization, x-admin');
  h.set('Access-Control-Max-Age', '86400');
  h.set('Vary', 'Origin');
  return new Response(r.body, { status: r.status, headers: h });
}
const json = (isi, status = 200) => new Response(JSON.stringify(isi), { status, headers: { 'content-type': 'application/json' } });

/** kode situs → chat. Sambungan lama di KV dipindahkan ke D1 sekali saat pertama dipakai. */
async function chatDariKode(env, kode) {
  if (!kodeSah(kode)) return null;
  const r = await env.DB.prepare('SELECT chat FROM tautan WHERE kode = ?').bind(kode).first();
  if (r) return r.chat;
  const lama = env.DATA ? await env.DATA.get(`u:${kode}`, 'json') : null;
  if (lama?.chat) {
    await env.DB.prepare('INSERT OR IGNORE INTO tautan (kode, chat, dibuat) VALUES (?, ?, ?)').bind(kode, lama.chat, Date.now()).run();
    await env.DATA.delete(`u:${kode}`);
    return lama.chat;
  }
  return null;
}

async function penggunaDariKode(env, kode) {
  const chat = await chatDariKode(env, kode);
  if (!chat) return null;
  const P = await muatPengguna(env, chat);
  if (P) P.asal = kode;
  return P;
}

const PERINTAH = [
  ['hariini', 'Ringkasan hari ini'],
  ['habit', 'Centang habit'],
  ['uang', 'Keuangan: saldo & ringkasan'],
  ['shalat', 'Jadwal shalat'],
  ['ibadah', 'Dzikir, doa, puasa, murajaah'],
  ['pelita', 'Ayat, hadits & sunnah kecil hari ini'],
  ['jumat', 'Sunnah hari Jumat'],
  ['rapor', 'Rapor habit & keuangan pekan ini'],
  ['grafik', 'Grafik habit & keuangan'],
  ['atur', 'Pengaturan & lokasi'],
  ['bantuan', 'Cara pakai'],
  ['privasi', 'Privasi & data'],
  ['stop', 'Matikan semua pengingat'],
  ['hapusdata', 'Hapus semua dataku'],
];

/** Pasang daftar perintah bot sekali setiap kali isinya berubah (dicek tiap jam dari cron). */
async function pasangPerintah(env) {
  const versi = JSON.stringify(PERINTAH);
  const lama = await env.DB.prepare("SELECT v FROM meta WHERE k = 'perintah'").first().catch(() => null);
  if (lama?.v === versi) return;
  const r = await tg(env, 'setMyCommands', { commands: PERINTAH.map(([command, description]) => ({ command, description })) });
  if (r?.ok) await env.DB.prepare("INSERT INTO meta (k, v) VALUES ('perintah', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(versi).run();
}

async function api(req, env, url) {
  const p = url.pathname;
  if (p === '/status' && req.method === 'GET') return json({ terhubung: !!(await chatDariKode(env, url.searchParams.get('kode'))) });

  if (p === '/jadwal' && req.method === 'POST') {
    const { kode, pengingat } = await req.json();
    if (!kodeSah(kode)) return json({ ok: false }, 400);
    const P = await penggunaDariKode(env, kode);
    if (!P) return json({ ok: true, terhubung: false });
    await simpanJadwalWeb(env, P, bersihkanJadwal(pengingat, Date.now(), env.ALAMAT_SITUS));
    if (P.profil.sumberJadwal !== 'web') {
      P.profil.sumberJadwal = 'web';
      await simpanProfil(env, P);
      await buatJadwalBot(env, P); // hapus pengingat shalat/habit buatan bot supaya tidak dobel
    }
    return json({ ok: true, terhubung: true });
  }

  // Bentuk lama: centang dari tombol pengingat sejak waktu tertentu.
  if (p === '/selesai' && req.method === 'GET') {
    const P = await penggunaDariKode(env, url.searchParams.get('kode'));
    if (!P) return json({ selesai: [] });
    const sejak = Number(url.searchParams.get('sejak')) || 0;
    const { results } = await env.DB.prepare('SELECT w, isi FROM ops WHERE chat = ? AND w > ? ORDER BY seq LIMIT 500').bind(P.chat, sejak).all();
    const selesai = [];
    for (const r of results) {
      const op = await buka(P.k, r.isi);
      if (op.t === 'nilai' && op.asal !== P.asal) selesai.push({ id: op.id, hari: op.hari, nilai: op.nilai, t: r.w });
    }
    return json({ selesai });
  }

  if (p === '/sinkron' && req.method === 'POST') {
    const b = await req.json();
    const P = await penggunaDariKode(env, b.kode);
    if (!P) return json({ terhubung: false }, 404);
    let snapshot = null;
    if (b.snapshot) snapshot = await gabungSnapshot(env, P, b.snapshot);
    for (const op of (Array.isArray(b.ops) ? b.ops : []).slice(0, 500)) await terapkanOp(env, P, op);
    const hasil = await opsUntuk(env, P, b.kode, Number(b.sejak) || 0);
    return json({ terhubung: true, ...hasil, snapshot });
  }

  if (p === '/putus' && req.method === 'POST') {
    const { kode } = await req.json();
    const chat = await chatDariKode(env, kode);
    if (chat) {
      await env.DB.prepare('DELETE FROM tautan WHERE kode = ?').bind(kode).run();
      const sisa = await env.DB.prepare('SELECT 1 FROM tautan WHERE chat = ? LIMIT 1').bind(chat).first();
      if (!sisa) {
        await env.DB.prepare("DELETE FROM pengingat WHERE chat = ? AND sumber = 'web'").bind(chat).run();
        const P = await muatPengguna(env, chat);
        if (P) {
          P.profil.sumberJadwal = 'bot';
          await simpanProfil(env, P);
          await buatJadwalBot(env, P);
        }
      }
    }
    return json({ ok: true });
  }

  if (p === '/uji' && req.method === 'POST') {
    const { kode } = await req.json();
    const chat = await chatDariKode(env, kode);
    if (!chat) return json({ ok: false }, 404);
    const r = await kirim(env, chat, '🔔 Uji pengingat: notifikasi Telegram berfungsi.\nKetik /bantuan untuk melihat semua yang bisa dilakukan bot ini.');
    return json({ ok: !!r.ok }, r.ok ? 200 : 502);
  }
  return json({ galat: 'tidak ditemukan' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return cors(env, new Response(null, { status: 204 }));

    if (url.pathname === '/tg' && req.method === 'POST') {
      if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const up = await req.json().catch(() => ({}));
      try {
        if (up.message) await pesanMasuk(env, up.message);
        else if (up.callback_query) await tombolDitekan(env, up.callback_query);
      } catch (e) {
        console.error('update', e);
        const chat = up.message?.chat?.id ?? up.callback_query?.message?.chat?.id;
        if (chat) ctx.waitUntil(kirim(env, chat, 'Maaf, terjadi galat. Coba lagi sebentar 🙏'));
      }
      return new Response('ok');
    }

    if (url.pathname === '/siapkan') {
      if (!env.WEBHOOK_SECRET || url.searchParams.get('rahasia') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const a = await tg(env, 'setWebhook', { url: `${url.origin}/tg`, secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
      const b = await tg(env, 'setMyCommands', { commands: PERINTAH.map(([command, description]) => ({ command, description })) });
      const c = await tg(env, 'setMyDescription', { description: 'Asisten Ibadah & Produktif: centang habit, catat keuangan cukup dengan mengetik, grafik, jadwal shalat, dzikir, doa, dan puasa sunnah. Data disimpan terenkripsi.' });
      const d = await tg(env, 'setMyShortDescription', { short_description: 'Habit, keuangan, jadwal shalat & ibadah harian dalam satu bot.' });
      return json({ webhook: a, perintah: b, deskripsi: c.ok && d.ok });
    }

    // Hanya untuk uji lokal (TG_BASIS hanya diisi saat wrangler dev dengan server Telegram palsu).
    if (url.pathname === '/__uji_cron' && env.TG_BASIS) {
      await jalankanCron(env, Number(url.searchParams.get('w')));
      await kirimPushJatuhTempo(env, Number(url.searchParams.get('w')));
      return json({ ok: true });
    }

    const akun = await ruteAkun(req, env, url);
    if (akun) return cors(env, akun);

    let res;
    try {
      res = await api(req, env, url);
    } catch (e) {
      console.error('api', e);
      res = json({ galat: 'permintaan tidak sah' }, 400);
    }
    return cors(env, res);
  },

  async scheduled(event, env, ctx) {
    const menit = Math.floor(event.scheduledTime / 60_000) * 60_000;
    ctx.waitUntil(
      (async () => {
        await jalankanCron(env, menit);
        await kirimPushJatuhTempo(env, menit);
        if (new Date(menit).getUTCMinutes() === 23) await pasangPerintah(env);
        // Sekali sejam: buang catatan sinkron lebih dari 45 hari.
        if (new Date(menit).getUTCMinutes() === 7) await env.DB.prepare('DELETE FROM ops WHERE w < ?').bind(Date.now() - 45 * 86_400_000).run();
      })(),
    );
  },
};
