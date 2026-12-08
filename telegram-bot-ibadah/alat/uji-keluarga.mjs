// Uji ujung-ke-ujung grup keluarga terhadap worker lokal (wrangler dev). Pakai: node alat/uji-keluarga.mjs
import assert from 'node:assert/strict';
const B = 'http://127.0.0.1:8788';
const pra = (s) => Buffer.from(s.padEnd(32, '.').slice(0, 32)).toString('hex');
async function api(jalur, isi, token) {
  const r = await fetch(B + jalur, { method: isi === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: isi === undefined ? undefined : JSON.stringify(isi) });
  return { status: r.status, ...(await r.json()) };
}
const ok = (l, x) => console.log('✔', l, x === undefined ? '' : JSON.stringify(x).slice(0, 150));
const u = `kel${Date.now() % 100000}`;
const daftar = async (s) => (await api('/akun/daftar', { username: u + s, pra: pra('rahasia1'), sandi: 'rahasia1' })).token;
const [ayah, ibu, anak, lain] = await Promise.all(['a', 'b', 'c', 'd'].map(daftar));

assert.equal((await api('/akun/keluarga', undefined, ayah)).keluarga, null); ok('belum punya grup');
assert.equal((await api('/akun/keluarga')).status, 401); ok('tanpa sesi 401');
let r = await api('/akun/keluarga/buat', { nama: 'Keluarga Uji', namaTampil: 'Ayah' }, ayah);
assert.match(r.keluarga.kode, /^[A-HJ-NP-Z2-9]{8}$/); assert.equal(r.keluarga.pemilik, true); ok('buat grup', r.keluarga);
const kode = r.keluarga.kode;
assert.equal((await api('/akun/keluarga/buat', { nama: 'x' }, ayah)).status, 409); ok('tidak bisa dua grup');

r = await api('/akun/keluarga/gabung', { kode: `${kode.slice(0, 4).toLowerCase()}-${kode.slice(4)}`, namaTampil: 'Ibu' }, ibu);
assert.equal(r.keluarga.anggota.length, 2); assert.equal(r.keluarga.pemilik, false); ok('gabung dengan kode (huruf kecil + tanda hubung)');
assert.equal((await api('/akun/keluarga/gabung', { kode: 'ZZZZZZZZ' }, anak)).status, 404); ok('kode salah 404');

await api('/akun/keluarga/atur', { bagikan: { habit: true, kahfi: false, latihan: true } }, ibu);
await api('/akun/keluarga/ringkasan', { ringkasan: { habit: { persen7: 80, rantai: 3 }, kahfi: { selesai: true, ayat: 110, jumat: '2026-12-11' }, latihan: { soal7: 50, sesi7: 2 }, keuangan: { keluar: 123 } } }, ibu);
r = await api('/akun/keluarga', undefined, ayah);
const ri = r.keluarga.anggota.find((a) => a.nama === 'Ibu').ringkasan;
assert.deepEqual(ri, { habit: { persen7: 80, rantai: 3 }, latihan: { soal7: 50, sesi7: 2 } }); ok('ayah melihat ringkasan ibu hanya yang dibagikan', ri);
assert.ok(!JSON.stringify(r).includes(u + 'b'), 'username asli tidak terlihat'); ok('username asli anggota tidak dikirim');

await api('/akun/keluarga/atur', { bagikan: { habit: false, kahfi: false, latihan: false } }, ibu);
assert.deepEqual((await api('/akun/keluarga', undefined, ayah)).keluarga.anggota.find((a) => a.nama === 'Ibu').ringkasan, {}); ok('berhenti berbagi → ringkasan lama langsung terhapus');

assert.equal((await api('/akun/keluarga/kode-baru', {}, ibu)).status, 403); ok('bukan pemilik tidak bisa ganti kode');
const kode2 = (await api('/akun/keluarga/kode-baru', {}, ayah)).keluarga.kode;
assert.notEqual(kode2, kode);
assert.equal((await api('/akun/keluarga/gabung', { kode }, anak)).status, 404); ok('kode lama tidak berlaku lagi');
await api('/akun/keluarga/gabung', { kode: kode2, namaTampil: 'Anak' }, anak);
const idAnak = (await api('/akun/keluarga', undefined, ayah)).keluarga.anggota.find((a) => a.nama === 'Anak').id;
assert.equal((await api('/akun/keluarga/keluarkan', { id: idAnak }, ibu)).status, 403);
assert.equal((await api('/akun/keluarga/keluarkan', { id: idAnak }, ayah)).keluarga.anggota.length, 2); ok('pemilik mengeluarkan anggota');

await api('/akun/keluarga/keluar', {}, ayah);
r = await api('/akun/keluarga', undefined, ibu);
assert.equal(r.keluarga.pemilik, true); assert.equal(r.keluarga.anggota.length, 1); ok('pemilik keluar → anggota terlama jadi pemilik');
await api('/akun/hapus', { pra: pra('rahasia1') }, ibu);
assert.equal((await api('/akun/keluarga/gabung', { kode: kode2 }, lain)).status, 404); ok('akun terakhir dihapus → grup ikut hilang');

for (let i = 0; i < 10; i++) await api('/akun/keluarga/gabung', { kode: 'QQQQQQQQ' }, lain);
assert.equal((await api('/akun/keluarga/gabung', { kode: 'QQQQQQQQ' }, lain)).status, 429); ok('menebak kode dikunci setelah 10 kali');
console.log('SEMUA LULUS');
