import test from 'node:test';
import assert from 'node:assert/strict';
import { rencanaKalenderPush } from '../src/web/push-rencana.ts';
import { keHijriah } from '../src/lib/hijriah.ts';

const MENIT = 60_000;
function jadwalPalsu(d: Date) {
  const t = (h: number, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
  return { subuh: t(4, 30), terbit: t(5, 45), dzuhur: t(11, 50), ashar: t(15, 10), maghrib: t(17, 55), isya: t(19, 5) };
}
const DAFTAR = [
  { id: 'idul-adha', bulan: 12, hari: 10, jenis: 'raya', ikon: '🐑', judul: 'Idul Adha (10 Dzulhijjah)', ringkas: 'Hari raya kurban.' },
  { id: 'arafah', bulan: 12, hari: 9, jenis: 'puasa', ikon: '⛰', judul: 'Puasa Arafah', ringkas: 'Puasa Arafah.' },
  { id: 'tasyriq', bulan: 12, hari: 11, sampai: 13, jenis: 'larangan', ikon: '🍽', judul: 'Hari Tasyriq', ringkas: 'Tidak berpuasa.' },
];

/** Cari tanggal masehi (lokal, jam 12) dengan tanggal hijriah tertentu, mulai dari `dari`. */
function cari(bulan: number, hari: number, dari = new Date(2026, 0, 1, 12)) {
  for (let i = 0; i < 400; i++) {
    const d = new Date(dari.getFullYear(), dari.getMonth(), dari.getDate() + i, 12);
    const h = keHijriah(d, 0);
    if (h.bulan === bulan && h.hari === hari) return d;
  }
  throw new Error('tidak ketemu');
}

test('H-1 hari raya & larangan: dikirim Maghrib + 20 menit sehari sebelumnya', () => {
  const adha = cari(12, 10);
  const kini = new Date(adha.getFullYear(), adha.getMonth(), adha.getDate() - 1, 0, 0); // pagi sebelum Idul Adha
  const r = rencanaKalenderPush(DAFTAR, jadwalPalsu, kini, 2, 0);
  const p = r.find((x) => x.j.includes('Idul Adha'))!;
  assert.ok(p, 'pengingat Idul Adha ada');
  assert.equal(p.w, jadwalPalsu(kini).maghrib.getTime() + 20 * MENIT);
  assert.equal(p.u, '/kalender-ibadah');
  assert.ok(r.some((x) => x.j.includes('Tasyriq')), 'Tasyriq (mulai lusa) ikut terjadwal');
});

test('jenis puasa tidak dobel (sudah diurus pengingat puasa)', () => {
  const arafah = cari(12, 9);
  const kini = new Date(arafah.getFullYear(), arafah.getMonth(), arafah.getDate() - 1, 0, 0);
  const r = rencanaKalenderPush(DAFTAR, jadwalPalsu, kini, 2, 0);
  assert.equal(r.filter((x) => x.j.includes('Arafah')).length, 0);
});

test('waktu yang sudah lewat tidak dijadwalkan; koreksi hijriah menggeser hari', () => {
  const adha = cari(12, 10);
  const lewat = new Date(adha.getFullYear(), adha.getMonth(), adha.getDate() - 1, 21, 0);
  assert.equal(rencanaKalenderPush(DAFTAR, jadwalPalsu, lewat, 0, 0).filter((x) => x.j.includes('Idul Adha')).length, 0);
  const kini = new Date(adha.getFullYear(), adha.getMonth(), adha.getDate() - 1, 0, 0);
  const dengan = rencanaKalenderPush(DAFTAR, jadwalPalsu, kini, 3, 1).find((x) => x.j.includes('Idul Adha'));
  const tanpa = rencanaKalenderPush(DAFTAR, jadwalPalsu, kini, 3, 0).find((x) => x.j.includes('Idul Adha'));
  assert.ok(dengan && tanpa && dengan.w !== tanpa.w);
});
