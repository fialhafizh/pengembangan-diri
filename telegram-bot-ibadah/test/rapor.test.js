import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungRapor, pesanRapor } from '../src/ranah/rapor.js';
import { pengingatTambahan } from '../src/ranah/jumat.js';
import { jadwal } from '../src/ranah/shalat.js';
import { epochLokal } from '../src/inti/waktu.js';

const ITEMS = [
  { id: 'witir', judul: 'Shalat Witir', jenis: 'centang' },
  { id: 'dhuha', judul: 'Shalat Dhuha', jenis: 'centang' },
  { id: 'air', judul: 'Minum Air', jenis: 'hitung', target: 2000 },
];
const AHAD = '2026-12-13';
// Pekan ini (7–13 Des): witir tiap hari, dhuha 3 hari, air tercapai 2 hari. Pekan lalu (30 Nov–6 Des): witir 2 hari.
const LOG = {};
for (let d = 7; d <= 13; d++) LOG[`2026-12-${String(d).padStart(2, '0')}`] = { witir: true, ...(d <= 9 ? { dhuha: true } : {}), ...(d >= 12 ? { air: 2000 } : { air: 500 }) };
LOG['2026-12-01'] = { witir: true };
LOG['2026-12-03'] = { witir: true };
const KEU = { dompet: [{ id: 'tunai' }], kategori: [{ id: 'makan', nama: 'Makan', ikon: '🍜' }] };
const TRX = [
  { jenis: 'keluar', jumlah: 50000, dompetId: 'tunai', kategoriId: 'makan', waktu: '2026-12-10 12:00' },
  { jenis: 'keluar', jumlah: 30000, dompetId: 'tunai', kategoriId: 'makan', waktu: '2026-12-02 12:00' },
  { jenis: 'masuk', jumlah: 900000, dompetId: 'tunai', kategoriId: 'gaji', waktu: '2026-12-08 08:00' },
];

test('rapor: persen habit pekan ini vs pekan lalu, habit terbaik & terlemah', () => {
  const r = hitungRapor(ITEMS, LOG, TRX, KEU, AHAD);
  assert.equal(r.ini.hari.length, 7);
  assert.equal(r.ini.hari[0].tanggal, '2026-12-07');
  // (7 + 3 + 2) dari 21 = 57%
  assert.equal(r.ini.persen, 57);
  // 2 dari 21 = 10%
  assert.equal(r.lalu.persen, 10);
  assert.equal(r.terbaik.judul, 'Shalat Witir');
  assert.equal(r.terbaik.hari, 7);
  assert.equal(r.terlemah.judul, 'Minum Air');
});

test('rapor: keuangan pekan ini vs lalu, kategori terbesar', () => {
  const r = hitungRapor(ITEMS, LOG, TRX, KEU, AHAD);
  assert.deepEqual([r.ini.keluar, r.lalu.keluar, r.ini.masuk], [50000, 30000, 900000]);
  assert.equal(r.kategoriTerbesar.nama, 'Makan');
});

test('pesan rapor memuat perbandingan dan muat satu pesan', () => {
  const t = pesanRapor(hitungRapor(ITEMS, LOG, TRX, KEU, AHAD), { sembunyi: false });
  assert.match(t, /Rapor pekan/);
  assert.match(t, /57%/);
  assert.match(t, /▲ 47 poin/);
  assert.match(t, /Rp50\.000/);
  assert.ok(t.length < 4000);
  assert.doesNotMatch(pesanRapor(hitungRapor(ITEMS, LOG, TRX, KEU, AHAD), { sembunyi: true }), /Rp50\.000/, 'mode privasi menyembunyikan nominal');
});

test('jadwal: rapor Ahad 20.00 waktu lokal, bisa dimatikan', () => {
  const lok = { lat: -6.2, lng: 106.82, tz: 7 };
  const b = pengingatTambahan({ rapor: true }, AHAD, jadwal(lok, AHAD), true, 7);
  assert.equal(b.find(([, i]) => i.t === 'rapor')[0], epochLokal(7, AHAD, 20, 0));
  assert.equal(pengingatTambahan({ rapor: false }, AHAD, jadwal(lok, AHAD), true, 7).length, 0);
  assert.equal(pengingatTambahan({ rapor: true }, '2026-12-12', jadwal(lok, '2026-12-12'), true, 7).length, 0);
});
