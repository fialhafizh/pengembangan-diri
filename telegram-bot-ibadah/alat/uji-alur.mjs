// Simulasi pengguna: kirim update ke worker lokal, tampilkan apa yang "dikirim" bot ke server Telegram palsu.
import { readFileSync } from 'node:fs';
const LOG = process.argv[2];
const RAHASIA = readFileSync('.dev.vars', 'utf8').match(/WEBHOOK_SECRET=(\S+)/)[1];
const CHAT = 999001;
let baris = readFileSync(process.argv[2], 'utf8').trim().split('\n').filter(Boolean).length;
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
let msgId = 50;
async function kirimUpdate(up) {
  const r = await fetch('http://127.0.0.1:8788/tg', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': RAHASIA }, body: JSON.stringify(up) });
  if (r.status !== 200) console.log('STATUS', r.status);
  await tunggu(250);
  const semua = readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean);
  const baru = semua.slice(baris);
  baris = semua.length;
  for (const l of baru) {
    const { metode, isi } = JSON.parse(l);
    if (metode === 'sendChatAction') continue;
    const teks = (isi.text ?? isi.caption ?? '').replace(/<[^>]+>/g, '');
    const tombol = (isi.reply_markup?.inline_keyboard ?? []).flat().map((b) => `[${b.text}|${b.callback_data ?? 'url'}]`).join(' ');
    const kb = (isi.reply_markup?.keyboard ?? []).flat().map((b) => `{${b.text}}`).join(' ');
    console.log(`  ← ${metode}${isi.multipart ? ` (foto ${isi.bytes}B png=${isi.png})` : ''}${isi.text !== undefined || isi.caption ? `\n${teks.split('\n').map((x) => '     ' + x).join('\n')}` : isi.callback_query_id ? ` toast="${isi.text ?? ''}"` : ''}${tombol ? `\n     TOMBOL ${tombol.slice(0, 900)}` : ''}${kb ? `\n     MENU ${kb}` : ''}`);
  }
}
export const teks = async (t) => { console.log(`\n▶ KETIK: ${t}`); await kirimUpdate({ message: { message_id: ++msgId, chat: { id: CHAT, type: 'private' }, from: { first_name: 'Uji' }, text: t } }); };
export const lokasi = async (lat, lng) => { console.log(`\n▶ LOKASI ${lat},${lng}`); await kirimUpdate({ message: { message_id: ++msgId, chat: { id: CHAT, type: 'private' }, location: { latitude: lat, longitude: lng } } }); };
export const tekan = async (data, foto = false) => { console.log(`\n▶ TEKAN: ${data}`); await kirimUpdate({ callback_query: { id: String(++msgId), data, message: { message_id: 77, chat: { id: CHAT, type: 'private' }, ...(foto ? { photo: [{}] } : { text: 'x' }) } } }); };

const langkah = JSON.parse(process.argv[3]);
for (const [jenis, ...a] of langkah) {
  if (jenis === 't') await teks(a[0]);
  else if (jenis === 'l') await lokasi(a[0], a[1]);
  else if (jenis === 'b') await tekan(a[0], a[1]);
}
