import test from 'node:test';
import assert from 'node:assert/strict';
import { fasePekanJumat, kunciJumat, indeksHarian } from '../src/lib/jumat-waktu.ts';

// Waktu lokal perangkat; Maghrib dipalsukan 18:00 di hari yang sama.
const t = (s: string) => new Date(s);
const mgr = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 0);

test('Kamis sebelum Maghrib: bukan malam Jumat', () => {
  const d = t('2026-12-10T17:30:00');
  assert.equal(fasePekanJumat(d, mgr(d)), null);
});

test('Kamis setelah Maghrib: malam Jumat', () => {
  const d = t('2026-12-10T18:05:00');
  assert.equal(fasePekanJumat(d, mgr(d)), 'malam');
});

test('Jumat siang: hari Jumat; setelah Maghrib selesai', () => {
  const d = t('2026-12-11T10:00:00');
  assert.equal(fasePekanJumat(d, mgr(d)), 'siang');
  const e = t('2026-12-11T18:10:00');
  assert.equal(fasePekanJumat(e, mgr(e)), null);
});

test('kunci Jumat: Kamis malam dan Jumat menunjuk tanggal Jumat yang sama', () => {
  assert.equal(kunciJumat(t('2026-12-10T19:00:00')), '2026-12-11');
  assert.equal(kunciJumat(t('2026-12-11T08:00:00')), '2026-12-11');
  assert.equal(kunciJumat(t('2026-12-13T08:00:00')), '2026-12-18', 'hari lain menunjuk Jumat berikutnya');
});

test('indeks harian sama dengan bot (hari sejak 1970 dari tanggal lokal)', () => {
  assert.equal(indeksHarian('2026-12-08', 100), Math.floor(Date.parse('2026-12-08T00:00:00Z') / 86400000) % 100);
});
