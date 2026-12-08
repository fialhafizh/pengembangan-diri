import test from 'node:test';
import assert from 'node:assert/strict';
import { b64url, dariB64url, jwtVapid, headerVapid } from '../src/push/vapid.js';
import { rapikanJadwal, idLangganan, kelompokkanJatuhTempo } from '../src/push/push.js';

async function kunciUji() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  return { env: { VAPID_JWK: JSON.stringify(jwk), VAPID_PUBLIK: b64url(raw) }, publik: k.publicKey };
}

test('b64url bolak-balik', () => {
  const x = new Uint8Array([0, 250, 251, 252, 253, 254, 255, 1]);
  assert.deepEqual(dariB64url(b64url(x)), x);
  assert.doesNotMatch(b64url(x), /[+/=]/);
});

test('JWT VAPID: ES256 sah, aud = asal endpoint, exp ≤ 24 jam', async () => {
  const { env, publik } = await kunciUji();
  const t = await jwtVapid(env, 'https://fcm.googleapis.com/fcm/send/abc', 1_800_000_000_000);
  const [h, p, s] = t.split('.');
  assert.deepEqual(JSON.parse(new TextDecoder().decode(dariB64url(h))), { typ: 'JWT', alg: 'ES256' });
  const isi = JSON.parse(new TextDecoder().decode(dariB64url(p)));
  assert.equal(isi.aud, 'https://fcm.googleapis.com');
  assert.ok(isi.exp - 1_800_000_000 <= 86400 && isi.exp > 1_800_000_000);
  assert.match(isi.sub, /^https:\/\//, 'sub berupa URL situs, bukan email pribadi');
  const sah = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publik, dariB64url(s), new TextEncoder().encode(`${h}.${p}`));
  assert.ok(sah);
});

test('header Authorization VAPID memuat t= dan k=', async () => {
  const { env } = await kunciUji();
  const h = await headerVapid(env, 'https://web.push.apple.com/QGx', 1_800_000_000_000);
  assert.match(h, /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/);
});

test('rapikanJadwal: buang yang lewat/terlalu jauh, potong teks, maksimal 300, tanpa kategori sensitif', () => {
  const kini = 1_800_000_000_000;
  const daftar = [
    { w: kini - 1000, j: 'lewat', i: '' },
    { w: kini + 60_000, j: 'A'.repeat(300), i: 'B'.repeat(900), u: '/jumat' },
    { w: kini + 5 * 86_400_000, j: 'jauh', i: '' },
    { w: kini + 120_000, j: 'siklus', i: 'x', k: 'siklus' },
    { w: kini + 180_000, j: 'url aneh', i: '', u: 'https://jahat.example/' },
    ...Array.from({ length: 400 }, (_, n) => ({ w: kini + 200_000 + n, j: `n${n}`, i: '' })),
  ];
  const r = rapikanJadwal(daftar, kini);
  assert.equal(r.length, 300);
  assert.equal(r[0].j.length, 120);
  assert.equal(r[0].i.length, 400);
  assert.equal(r[0].u, '/jumat');
  assert.ok(!r.some((x) => x.j === 'lewat' || x.j === 'jauh' || x.j === 'siklus'));
  assert.equal(r.find((x) => x.j === 'url aneh').u, undefined, 'hanya jalur relatif situs');
});

test('idLangganan: sha256 hex dari endpoint, stabil', async () => {
  const a = await idLangganan('https://fcm.googleapis.com/fcm/send/xyz');
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.equal(a, await idLangganan('https://fcm.googleapis.com/fcm/send/xyz'));
});

test('kelompokkanJatuhTempo: satu push per langganan walau banyak pesan', () => {
  const g = kelompokkanJatuhTempo([{ langganan: 'a', endpoint: 'e1' }, { langganan: 'a', endpoint: 'e1' }, { langganan: 'b', endpoint: 'e2' }]);
  assert.deepEqual(g, [{ langganan: 'a', endpoint: 'e1' }, { langganan: 'b', endpoint: 'e2' }]);
});

test('VAPID_JWK juga diterima dalam bentuk base64 (format .dev.vars)', async () => {
  const { env, publik } = await kunciUji();
  const env64 = { ...env, VAPID_JWK: Buffer.from(env.VAPID_JWK).toString('base64url') };
  const t = await jwtVapid(env64, 'https://updates.push.services.mozilla.com/wpush/v2/x', 1_800_000_000_000);
  const [h, p, s] = t.split('.');
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publik, dariB64url(s), new TextEncoder().encode(`${h}.${p}`)));
});
