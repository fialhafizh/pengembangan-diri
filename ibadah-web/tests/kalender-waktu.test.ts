import test from 'node:test';
import assert from 'node:assert/strict';
import { kejadianTahun, ayyamulBidhTahun, kejadianBerikut, besokMulai } from '../src/lib/kalender-waktu.ts';
import { keHijriah } from '../src/lib/hijriah.ts';

const HARI = [
  { id: 'ramadhan', bulan: 9, hari: 1, sampai: 30 },
  { id: 'idul-fitri', bulan: 10, hari: 1 },
  { id: 'arafah', bulan: 12, hari: 9 },
  { id: 'tasyriq', bulan: 12, hari: 11, sampai: 13 },
  { id: 'asyura', bulan: 1, hari: 10 },
];
const tgl = (s: string) => new Date(`${s}T00:00:00`);

test('kejadian tahun 2027 urut, tanggal masehi cocok dengan hijriahnya', () => {
  const k = kejadianTahun(HARI, 2027, 0);
  assert.deepEqual(k.map((x) => x.id), ['ramadhan', 'idul-fitri', 'arafah', 'tasyriq', 'asyura']);
  for (const x of k) {
    const h = keHijriah(tgl(x.mulai));
    const e = HARI.find((e) => e.id === x.id)!;
    assert.equal(h.bulan, e.bulan, x.id);
    assert.equal(h.hari, e.hari, x.id);
  }
  const r = k.find((x) => x.id === 'ramadhan')!;
  assert.ok(r.mulai >= '2027-02-06' && r.mulai <= '2027-02-10', r.mulai);
  // rentang sampai 30 = sampai akhir bulan (29 atau 30 hari), sehari sebelum Idul Fitri
  const fitri = k.find((x) => x.id === 'idul-fitri')!;
  const sehariSebelum = new Date(tgl(fitri.mulai).getTime() - 86_400_000);
  assert.equal(r.akhir, `${sehariSebelum.getFullYear()}-${String(sehariSebelum.getMonth() + 1).padStart(2, '0')}-${String(sehariSebelum.getDate()).padStart(2, '0')}`);
  assert.equal(k.find((x) => x.id === 'tasyriq')!.panjang, 3);
});

test('koreksi hijriah menggeser tanggal satu hari', () => {
  const a = kejadianTahun(HARI, 2027, 0).find((x) => x.id === 'arafah')!.mulai;
  const b = kejadianTahun(HARI, 2027, 1).find((x) => x.id === 'arafah')!.mulai;
  assert.equal((tgl(b).getTime() - tgl(a).getTime()) / 86_400_000, 1);
});

test('Ayyamul Bidh: 3 hari per bulan, tanpa Ramadhan dan tanpa 13 Dzulhijjah', () => {
  const d = ayyamulBidhTahun(2027, 0);
  for (const t of d) {
    const h = keHijriah(tgl(t));
    assert.ok(h.hari >= 13 && h.hari <= 15);
    assert.notEqual(h.bulan, 9);
    assert.ok(!(h.bulan === 12 && h.hari === 13));
  }
  assert.ok(d.length >= 30 && d.length <= 36, String(d.length));
});

test('kejadian berikutnya & selisih hari, melintasi tahun', () => {
  const b = kejadianBerikut(HARI, '2027-12-25', 0)!;
  assert.equal(b.id, 'ramadhan');
  assert.ok(b.mulai.startsWith('2028-01'));
  assert.ok(b.selisih > 0);
});

test('besokMulai: hanya kejadian yang dimulai besok (untuk pengingat H-1)', () => {
  const k = kejadianTahun(HARI, 2027, 0).find((x) => x.id === 'arafah')!;
  const kemarin = new Date(tgl(k.mulai).getTime() - 86_400_000);
  const hariIni = `${kemarin.getFullYear()}-${String(kemarin.getMonth() + 1).padStart(2, '0')}-${String(kemarin.getDate()).padStart(2, '0')}`;
  assert.deepEqual(besokMulai(HARI, hariIni, 0).map((x) => x.id), ['arafah']);
  assert.deepEqual(besokMulai(HARI, k.mulai, 0).map((x) => x.id), []);
});
