// Membangun src/data/pelita.json: ayat, hadits, dan sunnah kecil untuk kartu "Pelita Hari Ini".
// Ayat & hadits diambil dari korpus situs (sudah dicocokkan ke sunnah.com / Kemenag); sunnah kecil dari
// scripts/pelita/*.mjs. Salinan ditulis juga ke ../telegram-bot-ibadah/src/data/pelita.json.
// Jalankan: node scripts/bangun-pelita.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { SUNNAH_KECIL } from './pelita/sunnah-kecil.mjs';
import { BARU } from './pelita/sunnah-baru.mjs';

const dir = new URL('../src/data/', import.meta.url);
const baca = (f) => JSON.parse(readFileSync(new URL(f, dir)));
const LEWATI = new Set(['hadits-lemah.json', 'pelita.json', 'jumat.json', 'wilayah.json', 'juz30.json', 'al-kahfi.json']);

// Kumpulkan semua dalil korpus.
const semua = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && !LEWATI.has(x))) {
  const jalan = (o) => {
    if (Array.isArray(o)) return o.forEach(jalan);
    if (!o || typeof o !== 'object') return;
    if (o.rujukan && o.arti && o.arab) semua.push(o);
    for (const v of Object.values(o)) if (typeof v === 'object') jalan(v);
  };
  jalan(baca(f));
}
const unik = (xs) => [...new Map(xs.map((d) => [d.rujukan + d.arti.slice(0, 40), d])).values()];
const sahih = (d) => /^(shahih|sahih|hasan)/i.test(d.derajat ?? '') && !/dha.?if|lemah|palsu/i.test(d.derajat);
const rapi = ({ judul, arab, latin, arti, perawi, rujukan, derajat, tautan }) => Object.fromEntries(Object.entries({ judul, arab, latin, arti, perawi, rujukan, derajat, tautan }).filter(([, v]) => v));

const ayat = unik(semua.filter((d) => /^QS/.test(d.rujukan) && d.arti.length <= 420)).map(rapi);
const hadits = unik(semua.filter((d) => !/^QS/.test(d.rujukan) && sahih(d) && d.arti.length >= 50 && d.arti.length <= 300)).map(rapi);

// Sunnah kecil: hubungkan ke dalil.
const S = baca('shalat.json').dalil;
const DOA = baca('doa-harian.json').doa;
const salah = [];
const dalilDari = (r) => {
  if (r.k) return S[r.k] ? rapi(S[r.k]) : salah.push(`k:${r.k}`);
  if (r.doa) { const d = DOA.find((x) => x.rujukan.startsWith(r.doa)); return d ? rapi(d) : salah.push(`doa:${r.doa}`); }
  if (r.n) return BARU[r.n] ? rapi(BARU[r.n]) : salah.push(`n:${r.n}`);
  return salah.push(JSON.stringify(r));
};
const sunnah = SUNNAH_KECIL.map(({ d, ...s }) => ({ ...s, dalil: d.map(dalilDari).filter((x) => typeof x === 'object') }));
for (const s of sunnah) {
  if (!s.dalil.length) salah.push(`tanpa dalil: ${s.id}`);
  for (const d of s.dalil) if (!sahih(d)) salah.push(`derajat ${s.id}: ${d.derajat}`);
}
const id = sunnah.map((s) => s.id);
if (new Set(id).size !== id.length) salah.push('id sunnah ganda');
if (salah.length) { console.error('GAGAL:\n' + salah.join('\n')); process.exit(1); }

// Acak tetap (deterministik) supaya tema berurutan tidak muncul berdampingan.
const acak = (xs, benih) => {
  const a = [...xs]; let s = benih;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const out = {
  versi: 1,
  catatan: 'Ayat & hadits dari korpus situs (Kemenag; sunnah.com dicek 18 Okt 2026). Sunnah kecil dicek 8 Des 2026. Pilihan harian: indeks = hari sejak 1970 mod panjang daftar.',
  ayat: acak(ayat, 7), hadits: acak(hadits, 11), sunnah: acak(sunnah, 13),
};
const teks = JSON.stringify(out);
writeFileSync(new URL('pelita.json', dir), teks);
const bot = new URL('../../telegram-bot-ibadah/src/data/', import.meta.url);
if (existsSync(bot)) writeFileSync(new URL('pelita.json', bot), teks);
console.log(`pelita.json: ${ayat.length} ayat, ${hadits.length} hadits, ${sunnah.length} sunnah kecil, ${(teks.length / 1024).toFixed(0)} KB`);
