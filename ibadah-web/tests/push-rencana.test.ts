import test from 'node:test';
import assert from 'node:assert/strict';
import { rencanaPushTambahan, type AturPush } from '../src/web/push-rencana.ts';

const MENIT = 60_000;
// Jadwal palsu: Subuh 04:30, Terbit 05:45, Dzuhur 11:50, Ashar 15:10, Maghrib 17:55, Isya 19:05.
function jadwalPalsu(d: Date) {
  const t = (h: number, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
  return { subuh: t(4, 30), terbit: t(5, 45), dzuhur: t(11, 50), ashar: t(15, 10), maghrib: t(17, 55), isya: t(19, 5) };
}
const SEMUA: AturPush = { shalat: true, sebelum: true, jumat: true, pelita: true };

test('Rabu 00:00: 5 shalat + 5 pengingat 15 menit + pelita, hari ini & besok', () => {
  const kini = new Date(2026, 11, 9, 0, 0);
  const r = rencanaPushTambahan(jadwalPalsu, SEMUA, kini, 2);
  const hariIni = r.filter((x) => new Date(x.w).getDate() === 9);
  assert.equal(hariIni.filter((x) => x.j.startsWith('🕌')).length, 5);
  assert.equal(hariIni.filter((x) => x.j.startsWith('⏳')).length, 5);
  assert.equal(hariIni.filter((x) => x.j.startsWith('🪔')).length, 1);
  const subuh15 = hariIni.find((x) => x.j === '⏳ 15 menit lagi Subuh')!;
  assert.equal(subuh15.w, jadwalPalsu(kini).subuh.getTime() - 15 * MENIT);
});

test('Kamis: pengingat malam Jumat saat Maghrib; Jumat: sebelum Dzuhur & menjelang Maghrib', () => {
  const kamis = new Date(2026, 11, 10, 0, 0);
  const r = rencanaPushTambahan(jadwalPalsu, SEMUA, kamis, 2);
  const malam = r.find((x) => x.j.includes('Malam Jumat'))!;
  assert.equal(new Date(malam.w).getDate(), 10);
  assert.equal(malam.u, '/quran/kahfi');
  assert.ok(r.some((x) => x.j.includes('berangkat Jumat') && new Date(x.w).getDate() === 11));
  assert.ok(r.some((x) => x.j.includes('mustajab') && new Date(x.w).getDate() === 11));
});

test('toggle mati & waktu lewat tidak masuk', () => {
  const kini = new Date(2026, 11, 9, 12, 0);
  const r = rencanaPushTambahan(jadwalPalsu, { shalat: false, sebelum: false, jumat: false, pelita: false }, kini, 2);
  assert.equal(r.length, 0);
  const r2 = rencanaPushTambahan(jadwalPalsu, SEMUA, kini, 0);
  assert.ok(r2.every((x) => x.w > kini.getTime()));
  assert.ok(!r2.some((x) => x.j === '🕌 Waktu Subuh'));
});
