// VAPID (RFC 8292): tanda tangan ES256 supaya layanan push (Google, Apple, Mozilla) mau meneruskan pesan.
// Kunci privat = rahasia Worker VAPID_JWK (JWK); kunci publik = VAPID_PUBLIK (raw, base64url).
const enc = new TextEncoder();

export function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function dariB64url(s) {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
}

/** VAPID_JWK boleh JSON langsung atau base64 dari JSON (lebih aman untuk berkas .dev.vars). */
function bacaJwk(s) {
  const x = s.trim();
  return JSON.parse(x.startsWith('{') ? x : new TextDecoder().decode(dariB64url(x.replace(/=+$/, ''))));
}

let kunciCache = null;
async function kunciPrivat(env) {
  if (!kunciCache || kunciCache.sumber !== env.VAPID_JWK) {
    kunciCache = { sumber: env.VAPID_JWK, k: await crypto.subtle.importKey('jwk', bacaJwk(env.VAPID_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
  }
  return kunciCache.k;
}

// JWT disimpan per asal layanan push selama ±11 jam (hemat CPU di cron).
const jwtCache = new Map();

export async function jwtVapid(env, endpoint, kini = Date.now()) {
  const aud = new URL(endpoint).origin;
  const c = jwtCache.get(aud);
  if (c && c.sampai > kini + 3_600_000 && c.sumber === env.VAPID_JWK) return c.t;
  const exp = Math.floor(kini / 1000) + 12 * 3600;
  const kepala = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const isi = b64url(enc.encode(JSON.stringify({ aud, exp, sub: 'https://fialhafizh.github.io/pengembangan-diri/' })));
  const ttd = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await kunciPrivat(env), enc.encode(`${kepala}.${isi}`)));
  const t = `${kepala}.${isi}.${b64url(ttd)}`;
  jwtCache.set(aud, { t, sampai: exp * 1000, sumber: env.VAPID_JWK });
  return t;
}

export async function headerVapid(env, endpoint, kini = Date.now()) {
  return `vapid t=${await jwtVapid(env, endpoint, kini)}, k=${env.VAPID_PUBLIK}`;
}
