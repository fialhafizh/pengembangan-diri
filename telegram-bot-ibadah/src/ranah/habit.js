// Habit tracker: model sama dengan versi web (item + log per hari) supaya bisa disinkronkan.
// Dokumen: 'habit' = { items }, 'log:YYYY-MM' = { 'YYYY-MM-DD': { idItem: nilai } }.
import BAWAAN from '../data/habit-default.json' with { type: 'json' };
import { dok, dokBanyak, simpanDok, tambahOps } from '../inti/db.js';
import { geserHari, kunciBulan, kunciHari } from '../inti/waktu.js';
import { jadwal } from './shalat.js';

export const AMBANG = 80;

/** Saran saat menambah habit (selain menulis sendiri). */
export const SARAN = [
  { id: 'shalat-subuh', judul: 'Shalat Subuh tepat waktu', jenis: 'centang', jendela: { mulai: 'subuh', selesai: 'terbit' } },
  { id: 'shalat-berjamaah', judul: 'Shalat berjamaah', jenis: 'hitung', target: 5, langkah: 1, satuan: 'kali', jendela: null },
  { id: 'tilawah', judul: 'Tilawah Al-Qur\'an', jenis: 'hitung', target: 5, langkah: 1, satuan: 'halaman', jendela: null },
  { id: 'sedekah', judul: 'Sedekah', jenis: 'centang', jendela: null },
  { id: 'jalan-kaki', judul: 'Jalan kaki', jenis: 'hitung', target: 5000, langkah: 1000, satuan: 'langkah', jendela: null },
  { id: 'tidur-awal', judul: 'Tidur sebelum jam 22', jenis: 'centang', jendela: null },
  { id: 'tanpa-medsos', judul: 'Bebas medsos 1 jam', jenis: 'centang', jendela: null },
  { id: 'belajar', judul: 'Belajar', jenis: 'hitung', target: 30, langkah: 10, satuan: 'menit', jendela: null },
];

export async function ambilItem(env, P) {
  const d = await dok(env, P, 'habit');
  return d?.items ?? BAWAAN;
}

export async function simpanItem(env, P, items) {
  await simpanDok(env, P, 'habit', { items });
  await tambahOps(env, P, { t: 'item', items });
}

/** Log beberapa hari terakhir sampai `hariAkhir` (gabungan dokumen per bulan). */
export async function ambilLog(env, P, hariAkhir, jumlahHari) {
  const bulan = new Set();
  for (let i = 0; i < jumlahHari; i++) bulan.add(kunciBulan(geserHari(hariAkhir, -i)));
  const kunci = [...bulan].map((b) => `log:${b}`);
  const isi = await dokBanyak(env, P, kunci);
  return Object.assign({}, ...isi.map((x) => x ?? {}));
}

export async function simpanNilai(env, P, hari, id, nilai) {
  const kd = `log:${kunciBulan(hari)}`;
  const log = { ...((await dok(env, P, kd)) ?? {}) };
  const h = { ...(log[hari] ?? {}) };
  if (nilai === null || nilai === false || nilai === 0) delete h[id];
  else h[id] = nilai;
  log[hari] = h;
  await simpanDok(env, P, kd, log);
  await tambahOps(env, P, { t: 'nilai', hari, id, nilai: nilai ?? false });
  return h;
}

export function selesai(item, nilai) {
  if (nilai === undefined || nilai === null) return false;
  if (item.jenis === 'centang') return nilai === true;
  if (item.jenis === 'hitung') return typeof nilai === 'number' && nilai >= (item.target ?? 0);
  return typeof nilai === 'number' && nilai > 0;
}

export function ringkasHari(items, logHari) {
  const n = items.filter((it) => selesai(it, logHari?.[it.id])).length;
  return { selesai: n, total: items.length, persen: items.length ? Math.round((n / items.length) * 100) : 0, tercatat: logHari !== undefined };
}

/** Teks nilai untuk ditampilkan di tombol. */
export function labelNilai(it, nilai) {
  if (it.jenis === 'centang') return nilai === true ? '✅' : '⬜';
  if (it.jenis === 'rakaat') return nilai ? `✅ ${nilai} rkt` : '⬜';
  const v = typeof nilai === 'number' ? nilai : 0;
  return `${v >= (it.target ?? 0) ? '✅' : v ? '🟡' : '⬜'} ${v.toLocaleString('id-ID')}/${(it.target ?? 0).toLocaleString('id-ID')}`;
}

// ---------- Jendela waktu (sama dengan web) ----------

function waktuDari(kunci, j, besok) {
  if (kunci === 'subuhBesok') return besok.subuh;
  return j[kunci];
}

/** Status jendela item pada waktu w: 'tanpa' | 'aktif' | 'belum' | 'lewat', dengan mulai & selesai. */
export function statusJendela(item, lokasi, hari, w, metode) {
  if (!item.jendela || !lokasi) return { tipe: 'tanpa' };
  const jKemarin = jadwal(lokasi, geserHari(hari, -1), metode);
  const jHari = jadwal(lokasi, hari, metode);
  const jBesok = jadwal(lokasi, geserHari(hari, 1), metode);
  const inst = [];
  for (const [jd, bs] of [[jKemarin, jHari], [jHari, jBesok]]) {
    const mulai = waktuDari(item.jendela.mulai, jd, bs);
    let akhir = waktuDari(item.jendela.selesai, jd, bs) + (item.jendela.tambahMenit ?? 0) * 60_000;
    if (akhir <= mulai) akhir += 86_400_000;
    inst.push({ mulai, selesai: akhir, hari: jd.hari });
  }
  const aktif = inst.find((x) => w >= x.mulai && w < x.selesai);
  if (aktif) return { tipe: 'aktif', ...aktif };
  const belum = inst.find((x) => w < x.mulai);
  if (belum) return { tipe: 'belum', ...belum };
  return { tipe: 'lewat', ...inst[1] };
}

// ---------- Statistik ----------

export function statistik(items, log, hariIni, jumlah = 30) {
  const hari = [];
  for (let i = jumlah - 1; i >= 0; i--) hari.push(geserHari(hariIni, -i));
  const ringkas = hari.map((h) => ({ hari: h, ...ringkasHari(items, log[h]) }));
  const pertama = ringkas.findIndex((r) => r.tercatat);
  const berlaku = pertama < 0 ? ringkas.slice(-1) : ringkas.slice(pertama);
  const lampau = berlaku.length > 1 ? berlaku.slice(0, -1) : berlaku;
  const rata = (xs) => (xs.length ? Math.round(xs.reduce((a, r) => a + r.persen, 0) / xs.length) : 0);
  let rantai = 0;
  for (let i = berlaku.length - 1; i >= 0; i--) {
    if (berlaku[i].persen >= AMBANG) rantai++;
    else if (i === berlaku.length - 1) continue; // hari ini belum selesai tidak memutus
    else break;
  }
  const perItem = items.map((it) => {
    const n = berlaku.filter((r) => selesai(it, log[r.hari]?.[it.id])).length;
    return { it, n, persen: berlaku.length ? Math.round((n / berlaku.length) * 100) : 0 };
  });
  return { ringkas, rata7: rata(lampau.slice(-7)), rata30: rata(lampau), rantai, sempurna: berlaku.filter((r) => r.persen === 100).length, perItem, hariDihitung: berlaku.length };
}

export const hariIniDari = (P) => kunciHari(P.profil.lokasi?.tz ?? 7);
