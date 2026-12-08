// Sinkron dua arah dengan situs: situs mengirim perubahannya (ops) dan menarik perubahan dari bot/perangkat lain.
// Sambungan pertama memakai "snapshot": kedua sisi digabung (union), lalu hasil gabungan dikirim balik ke situs.
import { dok, dokBanyak, kunciDokAwalan, simpanDok, tambahOps } from './inti/db.js';
import { buka } from './inti/kripto.js';
import { kunciBulan } from './inti/waktu.js';
import { ambilItem, simpanItem, simpanNilai } from './ranah/habit.js';
import { ambilKeu, simpanKeu, trxBulan } from './ranah/uang.js';

const sahHari = (h) => typeof h === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(h);
const sahNilai = (v) => typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e7);
const sahTrx = (x) => x && typeof x.id === 'string' && x.id.length <= 64 && ['masuk', 'keluar', 'pindah'].includes(x.jenis) && Number.isFinite(x.jumlah) && typeof x.waktu === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.waktu);
const batasiTeks = (x) => ({ ...x, catatan: String(x.catatan ?? '').slice(0, 300), tempat: String(x.tempat ?? '').slice(0, 120), label: Array.isArray(x.label) ? x.label.slice(0, 10).map((l) => String(l).slice(0, 30)) : [] });

async function upsertTrx(env, P, x) {
  const kb = x.waktu.slice(0, 7);
  // Transaksi bisa pindah bulan bila waktunya diubah: hapus dari bulan lain dulu.
  for (const k of await kunciDokAwalan(env, P, 'trx:')) {
    if (k === `trx:${kb}`) continue;
    const d = (await dok(env, P, k)) ?? [];
    if (d.some((t) => t.id === x.id)) await simpanDok(env, P, k, d.filter((t) => t.id !== x.id));
  }
  const daftar = await trxBulan(env, P, kb);
  const i = daftar.findIndex((t) => t.id === x.id);
  if (i >= 0 && (daftar[i].diubah ?? '') > (x.diubah ?? '')) return; // versi server lebih baru
  const baru = i >= 0 ? daftar.map((t, j) => (j === i ? x : t)) : [...daftar, x];
  await simpanDok(env, P, `trx:${kb}`, baru);
}

async function hapusTrxDimana(env, P, id) {
  for (const k of await kunciDokAwalan(env, P, 'trx:')) {
    const d = (await dok(env, P, k)) ?? [];
    if (d.some((t) => t.id === id)) await simpanDok(env, P, k, d.filter((t) => t.id !== id));
  }
}

/** Terapkan satu perubahan dari situs ke data server, lalu teruskan ke perangkat lain lewat ops. */
export async function terapkanOp(env, P, op) {
  if (op.t === 'nilai' && sahHari(op.hari) && typeof op.id === 'string' && sahNilai(op.nilai)) {
    await simpanNilai(env, P, op.hari, op.id.slice(0, 40), op.nilai);
  } else if (op.t === 'item' && Array.isArray(op.items) && op.items.length <= 100) {
    await simpanItem(env, P, op.items);
  } else if (op.t === 'trx' && sahTrx(op.x)) {
    const x = batasiTeks(op.x);
    await upsertTrx(env, P, x);
    await tambahOps(env, P, { t: 'trx', x });
  } else if (op.t === 'hapus-trx' && typeof op.id === 'string') {
    await hapusTrxDimana(env, P, op.id);
    await tambahOps(env, P, { t: 'hapus-trx', id: op.id });
  } else if (op.t === 'keu' && Array.isArray(op.dompet) && Array.isArray(op.kategori)) {
    await simpanKeu(env, P, { dompet: op.dompet.slice(0, 50), kategori: op.kategori.slice(0, 200) });
  }
}

/** Gabungkan snapshot situs dengan data server; kembalikan hasil gabungan untuk situs. */
export async function gabungSnapshot(env, P, s) {
  // Habit: daftar item situs dipakai (lebih lengkap pengaturannya); log digabung per hari per item.
  if (Array.isArray(s.items) && s.items.length) await simpanDok(env, P, 'habit', { items: s.items.slice(0, 100) });
  const perBulan = new Map();
  for (const [hari, isi] of Object.entries(s.log ?? {})) {
    if (!sahHari(hari) || typeof isi !== 'object') continue;
    const kb = kunciBulan(hari);
    if (!perBulan.has(kb)) perBulan.set(kb, {});
    perBulan.get(kb)[hari] = isi;
  }
  const bulanServer = (await kunciDokAwalan(env, P, 'log:')).map((k) => k.slice(4));
  const semuaBulan = [...new Set([...perBulan.keys(), ...bulanServer])];
  const logServer = await dokBanyak(env, P, semuaBulan.map((b) => `log:${b}`));
  const logGabung = {};
  for (const [i, kb] of semuaBulan.entries()) {
    const srv = logServer[i] ?? {};
    const web = perBulan.get(kb) ?? {};
    const g = { ...srv };
    for (const [hari, isi] of Object.entries(web)) {
      g[hari] = { ...(srv[hari] ?? {}) };
      for (const [id, v] of Object.entries(isi)) if (sahNilai(v) && v !== false && v !== 0) g[hari][id] = v;
    }
    if (perBulan.has(kb)) await simpanDok(env, P, `log:${kb}`, g);
    Object.assign(logGabung, g);
  }

  // Keuangan: dompet & kategori digabung per id (versi situs menang); transaksi digabung per id (yang terbaru menang).
  const keu = await ambilKeu(env, P);
  if (s.keu) {
    const gabung = (a, b) => [...new Map([...a, ...(b ?? [])].map((x) => [x.id, x])).values()];
    keu.dompet = gabung(keu.dompet, s.keu.dompet);
    keu.kategori = gabung(keu.kategori, s.keu.kategori);
    await simpanDok(env, P, 'keu', keu);
  }
  const trxWeb = (s.trx ?? []).filter(sahTrx).map(batasiTeks);
  const perBulanTrx = new Map();
  for (const x of trxWeb) {
    const kb = x.waktu.slice(0, 7);
    if (!perBulanTrx.has(kb)) perBulanTrx.set(kb, []);
    perBulanTrx.get(kb).push(x);
  }
  const bulanTrxServer = (await kunciDokAwalan(env, P, 'trx:')).map((k) => k.slice(4));
  const semuaTrxBulan = [...new Set([...perBulanTrx.keys(), ...bulanTrxServer])];
  const trxServer = await dokBanyak(env, P, semuaTrxBulan.map((b) => `trx:${b}`));
  const trxGabung = [];
  for (const [i, kb] of semuaTrxBulan.entries()) {
    const m = new Map((trxServer[i] ?? []).map((x) => [x.id, x]));
    for (const x of perBulanTrx.get(kb) ?? []) {
      const ada = m.get(x.id);
      if (!ada || (ada.diubah ?? '') <= (x.diubah ?? '')) m.set(x.id, x);
    }
    const daftar = [...m.values()];
    if (perBulanTrx.has(kb)) await simpanDok(env, P, `trx:${kb}`, daftar);
    trxGabung.push(...daftar);
  }

  return { items: await ambilItem(env, P), log: logGabung, keu, trx: trxGabung, ibadah: (await dok(env, P, 'ibadah')) ?? null };
}

/** Perubahan sejak seq tertentu, tanpa yang berasal dari situs ini sendiri. */
export async function opsUntuk(env, P, kode, sejak) {
  const { results } = await env.DB.prepare('SELECT seq, isi FROM ops WHERE chat = ? AND seq > ? ORDER BY seq LIMIT 500').bind(P.chat, sejak).all();
  let seq = sejak;
  const ops = [];
  for (const r of results) {
    seq = r.seq;
    const op = await buka(P.k, r.isi);
    if (op.asal !== kode) ops.push(op);
  }
  return { seq, ops, lagi: results.length === 500 };
}
