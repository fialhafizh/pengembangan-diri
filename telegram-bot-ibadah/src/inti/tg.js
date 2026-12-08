// Pembungkus API Telegram Bot.

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function tg(env, metode, isi) {
  const r = await fetch(`${env.TG_BASIS ?? 'https://api.telegram.org'}/bot${env.BOT_TOKEN}/${metode}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(isi),
  });
  return r.json().catch(() => ({ ok: false }));
}

/** Tombol inline: baris = [[teks, data], ...] atau [teks, {url}] untuk tautan. */
export function papan(baris) {
  return {
    inline_keyboard: baris
      .filter((b) => b && b.length)
      .map((b) => b.map(([text, d]) => (typeof d === 'object' ? { text, ...d } : { text, callback_data: d }))),
  };
}

/** Menu utama yang selalu tampil di bawah kolom ketik. */
export const MENU_UTAMA = {
  keyboard: [
    [{ text: '🏠 Hari ini' }, { text: '✅ Habit' }],
    [{ text: '💸 Keuangan' }, { text: '🕌 Shalat' }],
    [{ text: '📿 Ibadah' }, { text: '📊 Grafik' }],
    [{ text: '⚙️ Pengaturan' }],
  ],
  resize_keyboard: true,
  is_persistent: true,
  input_field_placeholder: 'Ketik "25rb makan" untuk mencatat…',
};

export function kirim(env, chat, teks, opsi = {}) {
  return tg(env, 'sendMessage', { chat_id: chat, text: teks, parse_mode: 'HTML', disable_web_page_preview: true, ...opsi });
}

/** Ubah pesan (untuk tombol). Bila isi sama persis, Telegram menolak; itu diabaikan. */
export async function ubah(env, chat, idPesan, teks, papanInline) {
  const r = await tg(env, 'editMessageText', {
    chat_id: chat,
    message_id: idPesan,
    text: teks,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(papanInline ? { reply_markup: papanInline } : {}),
  });
  return r.ok || /not modified/i.test(r.description ?? '') ? { ok: true } : r;
}

export const jawabTombol = (env, id, teks = '', peringatan = false) =>
  tg(env, 'answerCallbackQuery', { callback_query_id: id, text: teks, show_alert: peringatan });

export async function kirimFoto(env, chat, png, keterangan, papanInline) {
  const fd = new FormData();
  fd.append('chat_id', String(chat));
  fd.append('photo', new Blob([png], { type: 'image/png' }), 'grafik.png');
  if (keterangan) {
    fd.append('caption', keterangan);
    fd.append('parse_mode', 'HTML');
  }
  if (papanInline) fd.append('reply_markup', JSON.stringify(papanInline));
  const r = await fetch(`${env.TG_BASIS ?? 'https://api.telegram.org'}/bot${env.BOT_TOKEN}/sendPhoto`, { method: 'POST', body: fd });
  return r.json().catch(() => ({ ok: false }));
}

export const sedangMengetik = (env, chat, aksi = 'typing') => tg(env, 'sendChatAction', { chat_id: chat, action: aksi });
