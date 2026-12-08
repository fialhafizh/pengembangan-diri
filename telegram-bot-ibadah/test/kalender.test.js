import test from 'node:test';
import assert from 'node:assert/strict';
import { kalenderBesok, pesanKalender } from '../src/ranah/kalender.js';
import { geserHari, hijriah } from '../src/inti/waktu.js';

// cari tanggal masehi yang hijriahnya h-b (pakai kalender bot sendiri)
function cari(bulan, hari, dari = '2027-01-01') {
  for (let i = 0; i < 400; i++) {
    const t = geserHari(dari, i);
    const h = hijriah(t);
    if (h.bulan === bulan && h.hari === hari) return t;
  }
  throw new Error('tidak ketemu');
}

test('H-1: sehari sebelum 9 Dzulhijjah → Arafah; hari biasa → kosong', () => {
  const arafah = cari(12, 9);
  assert.deepEqual(kalenderBesok(geserHari(arafah, -1)).map((k) => k.id), ['arafah']);
  assert.deepEqual(kalenderBesok(arafah).map((k) => k.id), ['idul-adha']);
  assert.deepEqual(kalenderBesok(geserHari(arafah, -20)), []);
});

test('H-1 Ramadhan & 10 malam terakhir; koreksi menggeser', () => {
  const r1 = cari(9, 1);
  assert.deepEqual(kalenderBesok(geserHari(r1, -1)).map((k) => k.id), ['ramadhan']);
  assert.deepEqual(kalenderBesok(geserHari(r1, 19)).map((k) => k.id), ['sepuluh-akhir']);
  assert.deepEqual(kalenderBesok(geserHari(r1, -2), 1).map((k) => k.id), ['ramadhan']);
});

test('pesan kalender: judul, ringkas, dalil dengan rujukan, tombol ke situs', () => {
  const [k] = kalenderBesok(geserHari(cari(12, 9), -1));
  const p = pesanKalender(k, 'https://situs');
  assert.match(p.teks, /Besok/);
  assert.match(p.teks, /Puasa Arafah/);
  assert.match(p.teks, /Shahih Muslim 1162/);
  assert.ok(p.teks.length < 4000);
  assert.equal(p.tombol[0][0][1].url, 'https://situs/kalender-ibadah');
});
