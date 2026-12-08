// Layanan pengingat Telegram untuk situs Ibadah & Produktif (Cloudflare Workers + KV).
//
// Yang disimpan per perangkat (kunci acak 128-bit dari situs, bukan nama/nomor HP):
//   u:<kode>  → { chat, jadwal: [{w, j, i, u?, c?}], selesai: [{id, hari, nilai, t}] }
//   c:<chat>  → [kode, ...]   (perangkat yang terhubung ke satu akun Telegram)
//   daftar    → [kode, ...]   (dibaca cron tiap menit)
// Tidak ada lokasi, isi checklist, catatan keuangan, atau data siklus.

import { bersihkanJadwal, jatuhTempo, kodeSah, susunPesan, tambahSelesai, uraiTombol } from './logika.js';

const baca = async (env, k, awal = null) => (await env.DATA.get(k, 'json')) ?? awal;
const tulis = (env, k, v) => env.DATA.put(k, JSON.stringify(v));

async function tg(env, metode, isi) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${metode}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(isi),
  });
  return r.json().catch(() => ({ ok: false }));
}

function cors(env, r) {
  const h = new Headers(r.headers);
  h.set('Access-Control-Allow-Origin', env.ASAL_SITUS);
  h.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  h.set('Access-Control-Allow-Headers', 'content-type');
  h.set('Vary', 'Origin');
  return new Response(r.body, { status: r.status, headers: h });
}
const json = (isi, status = 200) => new Response(JSON.stringify(isi), { status, headers: { 'content-type': 'application/json' } });

// ---------- Hubung & putus ----------

async function hubungkan(env, kode, chat) {
  const u = await baca(env, `u:${kode}`, { jadwal: [], selesai: [] });
  await tulis(env, `u:${kode}`, { ...u, chat });
  const milikChat = await baca(env, `c:${chat}`, []);
  if (!milikChat.includes(kode)) await tulis(env, `c:${chat}`, [...milikChat, kode].slice(-10));
  const daftar = await baca(env, 'daftar', []);
  if (!daftar.includes(kode)) await tulis(env, 'daftar', [...daftar, kode]);
}

async function putuskanKode(env, kode) {
  const u = await baca(env, `u:${kode}`);
  await env.DATA.delete(`u:${kode}`);
  const daftar = await baca(env, 'daftar', []);
  if (daftar.includes(kode)) await tulis(env, 'daftar', daftar.filter((k) => k !== kode));
  if (u?.chat) {
    const sisa = (await baca(env, `c:${u.chat}`, [])).filter((k) => k !== kode);
    if (sisa.length) await tulis(env, `c:${u.chat}`, sisa);
    else await env.DATA.delete(`c:${u.chat}`);
  }
}

// ---------- Webhook Telegram ----------

async function pesanMasuk(env, m) {
  const chat = m.chat?.id;
  const teks = (m.text ?? '').trim();
  if (!chat || m.chat.type !== 'private') return;
  const [perintah, arg] = teks.split(/\s+/, 2);

  if (perintah === '/start' && kodeSah(arg)) {
    await hubungkan(env, arg, chat);
    await tg(env, 'sendMessage', {
      chat_id: chat,
      parse_mode: 'HTML',
      text: '<b>Terhubung ✅</b>\nKembali ke situs Ibadah &amp; Produktif lalu tekan <b>Periksa</b>. Pengingat akan dikirim ke sini.\n\nKetik /stop untuk berhenti kapan saja.',
    });
  } else if (perintah === '/stop') {
    for (const k of await baca(env, `c:${chat}`, [])) await putuskanKode(env, k);
    await tg(env, 'sendMessage', { chat_id: chat, text: 'Berhenti. Semua jadwal pengingatmu sudah dihapus dari server. Hubungkan lagi dari menu Pengaturan di situs kapan saja.' });
  } else {
    await tg(env, 'sendMessage', {
      chat_id: chat,
      text: `Assalamu'alaikum. Bot ini mengirim pengingat dari situs Ibadah & Produktif.\n\nUntuk menghubungkan: buka ${env.ALAMAT_SITUS} › Pengaturan & Tentang › Hubungkan Telegram.\n\n/stop — berhenti dan hapus jadwal`,
      disable_web_page_preview: true,
    });
  }
}

async function tombolDitekan(env, q) {
  const t = uraiTombol(q.data);
  const chat = q.message?.chat?.id;
  let jawab = 'Tidak dikenali';
  if (t && chat) {
    const kode = (await baca(env, `c:${chat}`, [])).find((k) => k.startsWith(t.awalan));
    const u = kode ? await baca(env, `u:${kode}`) : null;
    if (u) {
      const p = u.jadwal.find((x) => x.c && x.c.id === t.id && x.c.hari === t.hari);
      await tulis(env, `u:${kode}`, { ...u, selesai: tambahSelesai(u.selesai, { id: t.id, hari: t.hari, nilai: p?.c.nilai ?? true, t: Date.now() }) });
      jawab = 'Dicatat ✅';
      await tg(env, 'editMessageText', {
        chat_id: chat,
        message_id: q.message.message_id,
        parse_mode: 'HTML',
        text: `${q.message.text ? q.message.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') : ''}\n\n✅ <i>Sudah dicatat. Checklist di situs diperbarui saat dibuka.</i>`,
      });
    }
  }
  await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: jawab });
}

// ---------- Cron: kirim yang jatuh tempo ----------

async function kirimJatuhTempo(env, jadwalCron) {
  const daftar = await baca(env, 'daftar', []);
  await Promise.all(
    daftar.map(async (kode) => {
      const u = await baca(env, `u:${kode}`);
      if (!u?.chat) return;
      for (const p of jatuhTempo(u.jadwal, u.selesai, jadwalCron)) {
        const r = await tg(env, 'sendMessage', { chat_id: u.chat, ...susunPesan(kode, p) });
        // Pengguna memblokir bot: hapus datanya.
        if (!r.ok && r.error_code === 403) {
          await putuskanKode(env, kode);
          return;
        }
      }
    }),
  );
}

// ---------- HTTP ----------

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return cors(env, new Response(null, { status: 204 }));

    // Webhook dari Telegram (dilindungi token rahasia di header).
    if (url.pathname === '/tg' && req.method === 'POST') {
      if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const up = await req.json().catch(() => ({}));
      if (up.message) await pesanMasuk(env, up.message);
      else if (up.callback_query) await tombolDitekan(env, up.callback_query);
      return new Response('ok');
    }

    // Sekali saja setelah deploy: daftarkan webhook & menu perintah.
    if (url.pathname === '/siapkan') {
      if (!env.WEBHOOK_SECRET || url.searchParams.get('rahasia') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const a = await tg(env, 'setWebhook', { url: `${url.origin}/tg`, secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
      const b = await tg(env, 'setMyCommands', { commands: [{ command: 'stop', description: 'Berhenti dan hapus jadwal pengingat' }] });
      return json({ webhook: a, perintah: b });
    }

    // API untuk situs.
    let res;
    try {
      if (url.pathname === '/status' && req.method === 'GET') {
        const kode = url.searchParams.get('kode');
        res = json({ terhubung: kodeSah(kode) && !!(await baca(env, `u:${kode}`))?.chat });
      } else if (url.pathname === '/jadwal' && req.method === 'POST') {
        const { kode, pengingat } = await req.json();
        if (!kodeSah(kode)) res = json({ ok: false }, 400);
        else {
          const u = await baca(env, `u:${kode}`);
          if (!u?.chat) res = json({ ok: true, terhubung: false });
          else {
            await tulis(env, `u:${kode}`, { ...u, jadwal: bersihkanJadwal(pengingat, Date.now(), env.ALAMAT_SITUS) });
            res = json({ ok: true, terhubung: true });
          }
        }
      } else if (url.pathname === '/selesai' && req.method === 'GET') {
        const kode = url.searchParams.get('kode');
        const sejak = Number(url.searchParams.get('sejak')) || 0;
        const u = kodeSah(kode) ? await baca(env, `u:${kode}`) : null;
        res = json({ selesai: (u?.selesai ?? []).filter((s) => s.t > sejak) });
      } else if (url.pathname === '/putus' && req.method === 'POST') {
        const { kode } = await req.json();
        if (kodeSah(kode)) await putuskanKode(env, kode);
        res = json({ ok: true });
      } else if (url.pathname === '/uji' && req.method === 'POST') {
        const { kode } = await req.json();
        const u = kodeSah(kode) ? await baca(env, `u:${kode}`) : null;
        if (!u?.chat) res = json({ ok: false }, 404);
        else {
          const r = await tg(env, 'sendMessage', { chat_id: u.chat, text: '🔔 Uji pengingat: notifikasi Telegram berfungsi.' });
          res = json({ ok: !!r.ok }, r.ok ? 200 : 502);
        }
      } else res = json({ galat: 'tidak ditemukan' }, 404);
    } catch {
      res = json({ galat: 'permintaan tidak sah' }, 400);
    }
    return cors(env, res);
  },

  async scheduled(event, env, ctx) {
    // scheduledTime = menit yang dijadwalkan (bukan saat cron benar-benar jalan).
    ctx.waitUntil(kirimJatuhTempo(env, Math.floor(event.scheduledTime / 60_000) * 60_000));
  },
};
