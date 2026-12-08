import test from 'node:test';
import assert from 'node:assert/strict';
import { bersihkanJadwal, dataTombol, jatuhTempo, susunPesan, tambahSelesai, uraiTombol, kodeSah, MENIT } from '../src/logika.js';

const SITUS = 'https://fialhafizh.github.io/pengembangan-diri/ibadah';
const KODE = 'a'.repeat(32);
const T0 = Date.UTC(2026, 11, 8, 4, 30);

test('kode harus 32 heksadesimal', () => {
  assert.ok(kodeSah(KODE));
  assert.ok(!kodeSah('ABC'));
  assert.ok(!kodeSah('g'.repeat(32)));
});

test('jadwal dibersihkan: buang yang lampau/jauh, potong teks, URL hanya ke situs', () => {
  const j = bersihkanJadwal([
    { w: T0 + 5 * MENIT, j: 'Dhuha', i: 'x'.repeat(900), u: `${SITUS}/checklist`, c: { id: 'dhuha', hari: '2026-12-08', nilai: true } },
    { w: T0 - 10 * MENIT, j: 'lampau' },
    { w: T0 + 40 * 24 * 60 * MENIT, j: 'terlalu jauh' },
    { w: T0 + MENIT, j: 'Air', u: 'https://jahat.example/x', c: { id: 'x y', hari: 'kemarin', nilai: true } },
    { w: 'abc', j: 'rusak' },
  ], T0, SITUS);
  assert.equal(j.length, 2);
  assert.equal(j[0].j, 'Air');
  assert.equal(j[0].u, undefined);
  assert.equal(j[0].c, undefined);
  assert.equal(j[1].i.length, 600);
  assert.deepEqual(j[1].c, { id: 'dhuha', hari: '2026-12-08', nilai: true });
});

test('jatuh tempo: tepat satu menit cron, lewati yang sudah ditandai selesai', () => {
  const jadwal = [
    { w: T0 - 30_000, j: 'a' },
    { w: T0, j: 'b', c: { id: 'dhuha', hari: '2026-12-08', nilai: true } },
    { w: T0 - MENIT, j: 'menit sebelumnya' },
    { w: T0 + 1, j: 'menit berikutnya' },
  ];
  assert.deepEqual(jatuhTempo(jadwal, [], T0).map((p) => p.j), ['a', 'b']);
  assert.deepEqual(jatuhTempo(jadwal, [{ id: 'dhuha', hari: '2026-12-08' }], T0).map((p) => p.j), ['a']);
});

test('tombol ✅: data bolak-balik dan ≤ 64 byte', () => {
  const d = dataTombol(KODE, { id: 'qabliyah-dzuhur', hari: '2026-12-08' });
  assert.equal(d, 'sa'.slice(0, 1) + '|aaaaaaaa|qabliyah-dzuhur|2026-12-08');
  assert.deepEqual(uraiTombol(d), { awalan: 'aaaaaaaa', id: 'qabliyah-dzuhur', hari: '2026-12-08' });
  assert.equal(uraiTombol('s|zz|x|y'), null);
  assert.equal(dataTombol(KODE, { id: 'x'.repeat(60), hari: '2026-12-08' }), null);
});

test('pesan di-escape dan punya tombol', () => {
  const m = susunPesan(KODE, { j: 'A <b> & B', i: 'isi', u: `${SITUS}/x`, c: { id: 'witir', hari: '2026-12-08', nilai: true } });
  assert.equal(m.text, '<b>A &lt;b&gt; &amp; B</b>\nisi');
  assert.equal(m.reply_markup.inline_keyboard.length, 2);
  assert.equal(susunPesan(KODE, { j: 'x', i: '' }).reply_markup, undefined);
});

test('tanda selesai unik per item+hari, maks 200', () => {
  let s = [];
  for (let i = 0; i < 250; i++) s = tambahSelesai(s, { id: `i${i}`, hari: '2026-12-08', nilai: true, t: i });
  s = tambahSelesai(s, { id: 'i249', hari: '2026-12-08', nilai: true, t: 999 });
  assert.equal(s.length, 200);
  assert.equal(s.filter((x) => x.id === 'i249').length, 1);
});
