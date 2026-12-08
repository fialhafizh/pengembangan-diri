import test from 'node:test';
import assert from 'node:assert/strict';
import { kodeKeluargaBaru, normalKodeKeluarga, saringRingkasan, sahNama, BAGIKAN_AWAL } from '../src/akun/keluarga.js';

test('kode undangan 8 huruf tanpa huruf mirip, dinormalkan dari masukan pengguna', () => {
  const k = kodeKeluargaBaru();
  assert.match(k, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(normalKodeKeluarga(' abcd-efgh '), 'ABCDEFGH');
  assert.equal(normalKodeKeluarga('abc'), null);
});

test('ringkasan hanya menyimpan bagian yang dibagikan, angka dibatasi, kunci lain dibuang', () => {
  const r = saringRingkasan({ habit: true, kahfi: false, latihan: true }, {
    habit: { persen7: 140, rantai: 5, rahasia: 'x' },
    kahfi: { selesai: true, ayat: 110, jumat: '2026-12-11' },
    latihan: { soal7: 120, sesi7: 4 },
    keuangan: { keluar: 999 },
    siklus: { haid: true },
  });
  assert.deepEqual(r, { habit: { persen7: 100, rantai: 5 }, latihan: { soal7: 120, sesi7: 4 } });
});

test('kahfi: ayat 0..110, tanggal Jumat valid', () => {
  assert.deepEqual(saringRingkasan({ kahfi: true }, { kahfi: { selesai: 1, ayat: 999, jumat: 'bukan' } }), { kahfi: { selesai: true, ayat: 110, jumat: null } });
});

test('nama tampil dirapikan, 1–30 karakter, tanpa tag', () => {
  assert.equal(sahNama('  Ayah <b>  '), 'Ayah b');
  assert.equal(sahNama(''), null);
  assert.equal(sahNama('x'.repeat(50)).length, 30);
  assert.deepEqual(BAGIKAN_AWAL, { habit: true, kahfi: true, latihan: false });
});
