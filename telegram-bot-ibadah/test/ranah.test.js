import test from 'node:test';
import assert from 'node:assert/strict';
import { bacaKalimat, bacaNominal, KATEGORI_BAWAAN, dompetBaru } from '../src/ranah/uang.js';
import { geserHari, hijriah, kunciHari } from '../src/inti/waktu.js';

const KAT = KATEGORI_BAWAAN();
const DOMPET = [dompetBaru('Tunai', 'tunai', '💵', '#15803D', 0, 0, 'tunai'), dompetBaru('GoPay', 'ewallet', '📱', '#0EA5E9', 0, 0, 'gopay')];

test('nominal: rb/k/jt/Rp dan pemisah ribuan', () => {
  assert.equal(bacaNominal('25rb makan').jumlah, 25000);
  assert.equal(bacaNominal('15k kopi').jumlah, 15000);
  assert.equal(bacaNominal('1,5jt servis').jumlah, 1500000);
  assert.equal(bacaNominal('Rp 12.500 parkir').jumlah, 12500);
  assert.equal(bacaNominal('beli 2 roti'), null, 'angka kecil tanpa satuan bukan uang');
});

test('kalimat: jenis, kategori, dompet', () => {
  const a = bacaKalimat('25rb makan siang', KAT, DOMPET);
  assert.deepEqual([a.jenis, a.jumlah, a.kategoriId, a.catatan], ['keluar', 25000, 'makan', 'makan siang']);
  const b = bacaKalimat('+5jt gaji', KAT, DOMPET);
  assert.deepEqual([b.jenis, b.kategoriId], ['masuk', 'gaji']);
  const c = bacaKalimat('15k kopi pakai gopay', KAT, DOMPET);
  assert.equal(c.dompetId, DOMPET[1].id);
  assert.equal(c.catatan, 'kopi');
  assert.equal(bacaKalimat('halo apa kabar', KAT, DOMPET), null);
});

test('waktu: hari lokal per zona dan geser hari lintas bulan', () => {
  const w = Date.UTC(2026, 11, 31, 18, 30); // 01.30 WIB tanggal 1 Jan
  assert.equal(kunciHari(7, w), '2027-01-01');
  assert.equal(kunciHari(0, w), '2026-12-31');
  assert.equal(geserHari('2026-03-01', -1), '2026-02-28');
});

test('hijriah: Ummul Qura + koreksi', () => {
  const h = hijriah('2026-12-08');
  assert.equal(h.tahun, 1448);
  const k = hijriah('2026-12-08', 1);
  assert.notEqual(`${h.hari}-${h.bulan}`, `${k.hari}-${k.bulan}`);
});
