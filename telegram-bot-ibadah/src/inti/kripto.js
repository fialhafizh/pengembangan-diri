// Enkripsi data pengguna (AES-GCM 256). Kunci tiap pengguna diturunkan dari KUNCI_UTAMA (rahasia Cloudflare)
// + garam acak milik pengguna + chat id, lewat HKDF. Yang tersimpan di D1 hanya sandi acak.

const enc = new TextEncoder();
const dec = new TextDecoder();
const cache = new Map();

function keB64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}
const dariB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const dariHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

export const garamBaru = () => keB64(crypto.getRandomValues(new Uint8Array(16)));

async function induk(env) {
  if (!env.KUNCI_UTAMA || !/^[a-f0-9]{64}$/.test(env.KUNCI_UTAMA)) throw new Error('KUNCI_UTAMA belum dipasang');
  if (!cache.has('induk')) cache.set('induk', crypto.subtle.importKey('raw', dariHex(env.KUNCI_UTAMA), 'HKDF', false, ['deriveKey']));
  return cache.get('induk');
}

export async function kunciPengguna(env, chat, garam) {
  const id = `${chat}:${garam}`;
  if (!cache.has(id)) {
    if (cache.size > 200) cache.clear();
    cache.set(
      id,
      induk(env).then((k) =>
        crypto.subtle.deriveKey(
          { name: 'HKDF', hash: 'SHA-256', salt: dariB64(garam), info: enc.encode(`ibadah-bot:${chat}`) },
          k,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt'],
        ),
      ),
    );
  }
  return cache.get(id);
}

export async function kunci(kunciAes, nilai) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sandi = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kunciAes, enc.encode(JSON.stringify(nilai))));
  return `${keB64(iv)}.${keB64(sandi)}`;
}

export async function buka(kunciAes, teks) {
  const [iv, sandi] = teks.split('.');
  const polos = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dariB64(iv) }, kunciAes, dariB64(sandi));
  return JSON.parse(dec.decode(polos));
}
