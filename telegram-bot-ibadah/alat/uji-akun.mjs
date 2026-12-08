// Uji ujung-ke-ujung API akun terhadap worker lokal (wrangler dev + alat/tg-palsu.mjs).
// Pakai: node alat/uji-akun.mjs <log tg-palsu.jsonl>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const B = process.env.AKUN_API ?? 'http://127.0.0.1:8788';
const LOG = process.argv[2];
const pra = (s) => Buffer.from(s.padEnd(32, '.').slice(0, 32)).toString('hex');
const u = `uji${Date.now() % 100000}`;
async function api(jalur, isi, token, admin, ip = '9.9.9.9') {
  const r = await fetch(B + jalur, {
    method: isi === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', 'CF-Connecting-IP': ip, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(admin ? { 'x-admin': admin } : {}) },
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
  return { status: r.status, ...(await r.json()) };
}
const lihat = (label, x) => console.log('✔', label, x === undefined ? '' : JSON.stringify(x).slice(0, 160));
const otpTerakhir = () => readFileSync(LOG, 'utf8').trim().split('\n').reverse().map((l) => JSON.parse(l)).find((x) => /<code>(\d{6})<\/code>/.test(x.isi?.text ?? ''))?.isi.text.match(/<code>(\d{6})<\/code>/)[1];

let r = await api('/akun/daftar', { username: u.toUpperCase(), pra: pra('rahasia1'), sandi: 'rahasia1' });
assert.equal(r.status, 200); assert.equal(r.akun.username, u); assert.match(r.kode, /^[A-Z2-9-]{19}$/);
const token = r.token; const kode = r.kode; lihat('daftar', r.akun);
assert.equal((await api('/akun/daftar', { username: u, pra: pra('x12345'), sandi: 'x12345' })).status, 409); lihat('username ganda ditolak 409');
assert.equal((await api('/akun/daftar', { username: 'ab', pra: pra('x12345'), sandi: 'x12345' })).status, 400); lihat('username pendek 400');
assert.equal((await api('/akun/saya', undefined, token)).akun.username, u); lihat('saya');
assert.equal((await api('/akun/saya')).status, 401); lihat('tanpa token 401');

// Sinkron
r = await api('/akun/sinkron', { situs: 'pd', sejak: 0, tulis: [{ kunci: 'pd.history', isi: { a: 1 }, dasar: 0 }, { kunci: 'pd.goal', isi: 20, dasar: 0 }] }, token);
assert.equal(r.diterima.length, 2); assert.equal(r.catatan.length, 2); assert.deepEqual(r.catatan.find((c) => c.kunci === 'pd.history').isi, { a: 1 });
const vHist = r.diterima.find((d) => d.kunci === 'pd.history').versi; lihat('sinkron tulis+tarik', r);
r = await api('/akun/sinkron', { situs: 'pd', sejak: 0, tulis: [{ kunci: 'pd.history', isi: { a: 2 }, dasar: 0 }] }, token);
assert.deepEqual(r.tolak, ['pd.history']); lihat('dasar usang ditolak', r.tolak);
r = await api('/akun/sinkron', { situs: 'pd', sejak: r.versi, tulis: [{ kunci: 'pd.history', isi: null, dasar: vHist }] }, token);
assert.equal(r.catatan[0].isi, null); lihat('hapus tersinkron', r.catatan);
assert.equal((await api('/akun/sinkron', { situs: 'ibadah', sejak: 0 }, token)).catatan.length, 0); lihat('situs terpisah');
r = await api('/akun/sinkron', { situs: 'ibadah', sejak: 0, tulis: [{ kunci: 'besar', isi: 'x'.repeat(1_100_000), dasar: 0 }, { kunci: 'kecil', isi: 1, dasar: 0 }] }, token);
assert.equal(r.status, 200); assert.deepEqual(r.besar, ['besar']); assert.deepEqual(r.diterima.map((d) => d.kunci), ['kecil']); lihat('catatan terlalu besar dilewati, sisanya tetap masuk');

// Salah sandi 5x → 429 untuk IP itu, IP lain tetap bisa
for (let i = 0; i < 5; i++) assert.equal((await api('/akun/masuk', { username: u, pra: pra('salah') })).status, 401);
assert.equal((await api('/akun/masuk', { username: u, pra: pra('rahasia1') })).status, 429); lihat('terkunci 429 di IP penebak');
assert.equal((await api('/akun/masuk', { username: u, pra: pra('rahasia1') }, null, null, '8.8.8.8')).status, 200); lihat('IP lain tetap bisa masuk');

// Ganti sandi
assert.equal((await api('/akun/ganti-sandi', { praLama: pra('salah'), praBaru: pra('baru123'), sandiBaru: 'baru123' }, token)).status, 403);
assert.equal((await api('/akun/ganti-sandi', { praLama: pra('rahasia1'), praBaru: pra('baru123'), sandiBaru: 'baru123' }, token)).status, 200);
assert.equal((await api('/akun/masuk', { username: u, pra: pra('baru123') }, null, null, '7.7.7.7')).status, 200); lihat('ganti sandi');

// Pulih dengan kode
r = await api('/akun/pulih/kode', { username: u, kode: kode.toLowerCase(), praBaru: pra('pulih123'), sandiBaru: 'pulih123' }, null, null, '6.6.6.6');
assert.equal(r.status, 200); assert.notEqual(r.kode, kode); lihat('pulih kode');
assert.equal((await api('/akun/saya', undefined, token)).status, 401); lihat('sesi lama keluar setelah pulih');
const t2 = r.token;
assert.equal((await api('/akun/pulih/kode', { username: u, kode, praBaru: pra('lagi123'), sandiBaru: 'lagi123' }, null, null, '6.6.6.6')).status, 400); lihat('kode lama hangus');

// Telegram: tautkan lewat /start akun_<token>, lalu pulih OTP
r = await api('/akun/telegram/tautan', {}, t2);
const tok = r.url.match(/akun_([a-f0-9]{24})/)[1]; lihat('tautan', r.url);
const RAHASIA = readFileSync('.dev.vars', 'utf8').match(/WEBHOOK_SECRET=(\S+)/)[1];
await fetch(B + '/tg', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': RAHASIA }, body: JSON.stringify({ message: { message_id: 1, chat: { id: 4242, type: 'private' }, text: `/start akun_${tok}` } }) });
assert.equal((await api('/akun/saya', undefined, t2)).akun.telegram, true); lihat('telegram tertaut');
assert.equal((await api('/akun/pulih/kirim-otp', { username: 'tidakada' })).ok, true); lihat('kirim-otp username asing tetap ok');
await api('/akun/pulih/kirim-otp', { username: u });
await new Promise((x) => setTimeout(x, 300));
const otp = otpTerakhir(); assert.match(otp, /^\d{6}$/);
assert.equal((await api('/akun/pulih/otp', { username: u, otp: '000000' === otp ? '111111' : '000000', praBaru: pra('tele123'), sandiBaru: 'tele123' })).status, 400);
r = await api('/akun/pulih/otp', { username: u, otp, praBaru: pra('tele123'), sandiBaru: 'tele123' });
assert.equal(r.status, 200); lihat('pulih telegram');
const t3 = r.token;

// Admin: akun biasa ditolak
assert.equal((await api('/akun/admin/kirim-otp', {}, t3)).status, 403); lihat('bukan admin 403');

// Admin sungguhan (ADMIN_USERNAME=dafsk) bila belum ada di D1 lokal
let ad = await api('/akun/daftar', { username: 'dafsk', pra: pra('admin123'), sandi: 'admin123' });
if (ad.status === 409) ad = await api('/akun/masuk', { username: 'dafsk', pra: pra('admin123') }, null, null, '5.5.5.5');
const ta = ad.token;
if (!(await api('/akun/saya', undefined, ta)).akun.telegram) { assert.equal((await api('/akun/admin/kirim-otp', {}, ta)).status, 400); lihat('admin tanpa telegram diminta tautkan'); }
const ttok = (await api('/akun/telegram/tautan', {}, ta)).url.match(/akun_([a-f0-9]{24})/)[1];
await fetch(B + '/tg', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': RAHASIA }, body: JSON.stringify({ message: { message_id: 2, chat: { id: 777, type: 'private' }, text: `/start akun_${ttok}` } }) });
assert.equal((await api('/akun/admin/daftar', undefined, ta)).status, 403); lihat('daftar tanpa X-Admin 403');
await api('/akun/admin/kirim-otp', {}, ta);
await new Promise((x) => setTimeout(x, 300));
const tokenAdmin = (await api('/akun/admin/masuk', { otp: otpTerakhir() }, ta)).tokenAdmin;
r = await api('/akun/admin/daftar', undefined, ta, tokenAdmin);
const target = r.akun.find((a) => a.username === u); assert.ok(target); lihat('admin daftar', r.akun.length);
assert.equal((await api('/akun/admin/sandi', { id: target.id }, ta, tokenAdmin)).sandi, 'tele123'); lihat('admin lihat sandi');
assert.equal((await api('/akun/admin/reset', { id: target.id, pra: pra('reset99'), sandi: 'reset99', wajibGanti: true }, ta, tokenAdmin)).ok, true);
r = await api('/akun/masuk', { username: u, pra: pra('reset99') }, null, null, '4.4.4.4');
assert.equal(r.akun.wajibGanti, true); lihat('reset admin → wajib ganti');
assert.equal((await api('/akun/hapus', { pra: pra('reset99') }, r.token)).ok, true);
assert.equal((await api('/akun/masuk', { username: u, pra: pra('reset99') }, null, null, '3.3.3.3')).status, 401); lihat('hapus akun');
console.log('SEMUA LULUS');
