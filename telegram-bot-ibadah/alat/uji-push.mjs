// Uji ujung-ke-ujung notifikasi web terhadap worker lokal (wrangler dev + alat/tg-palsu.mjs sebagai layanan push).
// Pakai: node alat/uji-push.mjs <log tg-palsu.jsonl>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const B = 'http://127.0.0.1:8788';
const LOG = process.argv[2];
const pra = (s) => Buffer.from(s.padEnd(32, '.').slice(0, 32)).toString('hex');
async function api(jalur, isi, token) {
  const r = await fetch(B + jalur, { method: isi === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: isi === undefined ? undefined : JSON.stringify(isi) });
  return { status: r.status, ...(await r.json()) };
}
const ok = (l, x) => console.log('✔', l, x === undefined ? '' : JSON.stringify(x).slice(0, 140));

const u = `push${Date.now() % 100000}`;
const { token } = await api('/akun/daftar', { username: u, pra: pra('rahasia1'), sandi: 'rahasia1' });
const lain = (await api('/akun/daftar', { username: `${u}b`, pra: pra('rahasia1'), sandi: 'rahasia1' })).token;

const k = await api('/akun/push/kunci');
assert.match(k.kunci, /^[\w-]{80,}$/); ok('kunci publik', k.kunci.length);
assert.equal((await api('/akun/push/langganan', { endpoint: 'https://x' })).status, 401); ok('langganan tanpa sesi 401');

const endpoint = `http://127.0.0.1:8790/push/${u}`;
const { id } = await api('/akun/push/langganan', { endpoint }, token);
assert.match(id, /^[a-f0-9]{64}$/); ok('langganan', id.slice(0, 8));

const menit = Math.floor(Date.now() / 60_000) * 60_000 + 120_000; // jatuh tempo 2 menit lagi
const daftar = [
  { w: menit - 30_000, j: '🕌 Waktu Uji', i: 'isi uji', u: '/shalat' },
  { w: menit - 20_000, j: 'Siklus rahasia', i: 'x', k: 'siklus' },
  { w: menit + 3_600_000, j: 'Nanti', i: '' },
];
assert.equal((await api('/akun/push/jadwal', { id, daftar }, lain)).ulang, true); ok('akun lain tidak bisa menulis jadwal langganan ini');
assert.equal((await api('/akun/push/jadwal', { id, daftar }, token)).jumlah, 2); ok('jadwal tersimpan tanpa kategori sensitif');

// Cron pada menit jatuh tempo → push kosong ke layanan push (server palsu) dengan header VAPID.
await fetch(`${B}/__uji_cron?w=${menit}`);
const masuk = readFileSync(LOG, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.metode === u);
assert.equal(masuk.length, 1, 'tepat satu push'); assert.equal(masuk[0].auth, 'vapid'); assert.equal(masuk[0].ttl, '3600'); ok('push terkirim dengan header VAPID', masuk[0]);

const a = await api('/akun/push/ambil', { endpoint });
assert.deepEqual(a.pesan.map((p) => p.j), ['🕌 Waktu Uji']); ok('service worker mengambil isi', a.pesan);
assert.equal((await api('/akun/push/ambil', { endpoint })).pesan.length, 0); ok('tidak diambil dua kali');
assert.equal((await api('/akun/push/ambil', { endpoint: 'http://127.0.0.1:8790/push/tebakan' })).pesan.length, 0); ok('endpoint lain kosong');

await api('/akun/push/henti', { id }, token);
assert.equal((await api('/akun/push/jadwal', { id, daftar }, token)).ulang, true); ok('setelah berhenti, langganan hilang');
console.log('SEMUA LULUS');
