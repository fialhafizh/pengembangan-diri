// Kata sandi, kode pemulihan, dan token akun.
// Browser sudah menghitung PBKDF2 (pra) dari kata sandi; server cukup satu HMAC supaya muat batas CPU 10 ms.
import { buka, kunci, kunciPengguna } from '../inti/kripto.js';

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const dariHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

export function sahUsername(u) {
  if (typeof u !== 'string') return null;
  const x = u.trim().toLowerCase();
  return /^[a-z0-9._]{3,30}$/.test(x) ? x : null;
}

export const sahPra = (p) => typeof p === 'string' && /^[a-f0-9]{64}$/.test(p);
export const sahSandi = (s) => typeof s === 'string' && s.length >= 6 && s.length <= 200;

// Tanpa I, O, 0, 1 supaya tidak tertukar saat disalin dari tulisan tangan.
const ABJAD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kodePemulihanBaru() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const s = [...b].map((x) => ABJAD[x % ABJAD.length]).join('');
  return s.match(/.{4}/g).join('-');
}
export const normalKode = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export const tokenBaru = (byte = 32) => hex(crypto.getRandomValues(new Uint8Array(byte)));
export const angkaOtp = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
export const sha256 = async (teks) => hex(await crypto.subtle.digest('SHA-256', enc.encode(teks)));

const hmacCache = new Map();
async function kunciHmac(env) {
  if (!hmacCache.has(env.KUNCI_UTAMA)) {
    hmacCache.set(env.KUNCI_UTAMA, crypto.subtle.importKey('raw', dariHex(env.KUNCI_UTAMA), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
  }
  return hmacCache.get(env.KUNCI_UTAMA);
}

/** Nilai yang disimpan untuk memeriksa kata sandi: HMAC(KUNCI_UTAMA, pra ‖ garam akun). */
export async function verifier(env, pra, garam) {
  return hex(await crypto.subtle.sign('HMAC', await kunciHmac(env), enc.encode(`${pra}|${garam}`)));
}
/** Pembanding waktu-tetap untuk dua string hex. */
export function samaAman(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Salinan kata sandi untuk owner (AES-GCM, kunci turunan khusus), bukan teks polos. */
export async function kunciSandi(env, id, garam, sandi) {
  return kunci(await kunciPengguna(env, `akun-sandi:${id}`, garam), sandi);
}
export async function bukaSandi(env, id, garam, teks) {
  return buka(await kunciPengguna(env, `akun-sandi:${id}`, garam), teks);
}
/** Kunci AES isi data akun. */
export const kunciData = (env, id, garam) => kunciPengguna(env, `akun:${id}`, garam);
