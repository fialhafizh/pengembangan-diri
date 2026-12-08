import test from 'node:test';
import assert from 'node:assert/strict';
import { jadwal } from '../src/ranah/shalat.js';
import { pengingatTambahan, pesanJumat, pesanPagi } from '../src/ranah/jumat.js';
import { hariDalamMinggu } from '../src/inti/waktu.js';

const LOK = { lat: -6.2, lng: 106.82, tz: 7, nama: 'Jakarta' };
const MENIT = 60_000;
const ATUR = { shalat: true, habit: true, sebelum: true, jumat: true, pelita: true };
const KAMIS = '2026-12-10';
const JUMAT = '2026-12-11';
const RABU = '2026-12-09';

test('tanggal uji: Kamis & Jumat', () => {
  assert.equal(hariDalamMinggu(KAMIS), 4);
  assert.equal(hariDalamMinggu(JUMAT), 5);
});

test('15 menit sebelum 5 shalat wajib', () => {
  const j = jadwal(LOK, RABU);
  const b = pengingatTambahan(ATUR, RABU, j, true);
  for (const k of ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
    const e = b.find(([w, isi]) => isi.t === 'sebelum' && isi.k === k);
    assert.ok(e, `ada pengingat sebelum ${k}`);
    assert.equal(e[0], j[k] - 15 * MENIT);
  }
});

test('toggle sebelum mati / jadwal dari situs → tanpa pengingat 15 menit', () => {
  const j = jadwal(LOK, RABU);
  assert.equal(pengingatTambahan({ ...ATUR, sebelum: false }, RABU, j, true).filter(([, i]) => i.t === 'sebelum').length, 0);
  assert.equal(pengingatTambahan(ATUR, RABU, j, false).filter(([, i]) => i.t === 'sebelum').length, 0);
});

test('Kamis Maghrib: pengingat malam Jumat (Al-Kahfi)', () => {
  const j = jadwal(LOK, KAMIS);
  const e = pengingatTambahan(ATUR, KAMIS, j, true).find(([, i]) => i.t === 'jumat' && i.k === 'kamis');
  assert.ok(e);
  assert.ok(e[0] > j.maghrib && e[0] <= j.maghrib + 5 * MENIT);
  assert.equal(pengingatTambahan(ATUR, RABU, jadwal(LOK, RABU), true).filter(([, i]) => i.t === 'jumat').length, 0);
});

test('Jumat: pagi (gabung pelita), sebelum Dzuhur, sebelum Maghrib', () => {
  const j = jadwal(LOK, JUMAT);
  const b = pengingatTambahan(ATUR, JUMAT, j, true);
  const pagi = b.filter(([, i]) => i.t === 'pagi');
  assert.equal(pagi.length, 1, 'satu pesan pagi saja');
  assert.equal(pagi[0][0], j.terbit + 30 * MENIT);
  assert.deepEqual([pagi[0][1].jumat, pagi[0][1].pelita], [true, true]);
  assert.equal(b.find(([, i]) => i.t === 'jumat' && i.k === 'dzuhur')[0], j.dzuhur - 60 * MENIT);
  assert.equal(b.find(([, i]) => i.t === 'jumat' && i.k === 'mustajab')[0], j.maghrib - 60 * MENIT);
});

test('jumat mati: tidak ada pesan Jumat; pelita tetap', () => {
  const b = pengingatTambahan({ ...ATUR, jumat: false }, JUMAT, jadwal(LOK, JUMAT), true);
  assert.equal(b.filter(([, i]) => i.t === 'jumat').length, 0);
  const pagi = b.find(([, i]) => i.t === 'pagi');
  assert.deepEqual([pagi[1].jumat, pagi[1].pelita], [false, true]);
  assert.equal(pengingatTambahan({ ...ATUR, jumat: false, pelita: false }, JUMAT, jadwal(LOK, JUMAT), true).filter(([, i]) => i.t === 'pagi').length, 0);
});

test('isi pesan: Kamis memuat hadits Al-Kahfi dengan rujukan; pagi Jumat memuat daftar sunnah', () => {
  const k = pesanJumat('kamis', 'https://contoh/ibadah');
  assert.match(k.teks, /Al-Kahfi/);
  assert.match(k.teks, /2175/);
  assert.match(k.teks, /Hasan/);
  const p = pesanPagi({ jumat: true, pelita: false }, JUMAT, 'https://contoh/ibadah');
  assert.match(p.teks, /Mandi Jumat/);
  assert.match(p.teks, /Bukhari 881/);
  assert.ok(p.teks.length < 4096, 'muat dalam satu pesan Telegram');
});

test('/jumat di luar hari Jumat tidak menyebut "Jumat Mubarak"', () => {
  const t = pesanPagi({ jumat: true, pelita: false }, '2026-12-08', 'https://x').teks;
  assert.doesNotMatch(t, /Jumat Mubarak/);
  assert.match(t, /Sunnah Hari Jumat/);
  assert.match(pesanPagi({ jumat: true, pelita: false }, '2026-12-11', 'https://x').teks, /Jumat Mubarak/);
});
