import test from 'node:test';
import assert from 'node:assert/strict';
import { bukaSandi, kodePemulihanBaru, kunciSandi, normalKode, sahUsername, tokenBaru, verifier } from '../src/akun/sandi.js';

const env = { KUNCI_UTAMA: '0123456789abcdef'.repeat(4) };

test('username: dinormalkan ke huruf kecil, aturan panjang & karakter', () => {
  assert.equal(sahUsername('Daffi_1'), 'daffi_1');
  assert.equal(sahUsername('  ani.s  '), 'ani.s');
  assert.equal(sahUsername('ab'), null);
  assert.equal(sahUsername('nama spasi'), null);
  assert.equal(sahUsername('a'.repeat(31)), null);
  assert.equal(sahUsername(undefined), null);
});

test('kode pemulihan: format 4x4 tanpa huruf/angka membingungkan, dan normalisasi input', () => {
  const k = kodePemulihanBaru();
  assert.match(k, /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/);
  assert.notEqual(kodePemulihanBaru(), k);
  assert.equal(normalKode('k7qf 29xd-m3pa8hzt'), 'K7QF29XDM3PA8HZT');
});

test('verifier: deterministik per garam, beda untuk garam/pra beda', async () => {
  const a = await verifier(env, 'ab'.repeat(32), 'garamSatu');
  assert.equal(a, await verifier(env, 'ab'.repeat(32), 'garamSatu'));
  assert.notEqual(a, await verifier(env, 'ab'.repeat(32), 'garamDua'));
  assert.notEqual(a, await verifier(env, 'cd'.repeat(32), 'garamSatu'));
});

test('salinan kata sandi: terkunci lalu bisa dibuka, tidak polos', async () => {
  const garam = 'AAAAAAAAAAAAAAAAAAAAAA==';
  const enc = await kunciSandi(env, 'akun1', garam, 'rahasia123');
  assert.ok(!enc.includes('rahasia123'));
  assert.equal(await bukaSandi(env, 'akun1', garam, enc), 'rahasia123');
});

test('token: 64 hex acak', () => {
  const t = tokenBaru();
  assert.match(t, /^[a-f0-9]{64}$/);
  assert.notEqual(tokenBaru(), t);
});
