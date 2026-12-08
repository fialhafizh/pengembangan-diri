// Membangun src/data/kalender-ibadah.json (dipakai situs & bot) dari korpus dalil yang sudah dicocokkan ke sunnah.com
// (puasa.json, haji.json). HANYA hari yang punya dalil shahih/hasan atau ayat; hari tanpa tuntunan khusus tidak dimasukkan.
// Jalankan: node scripts/bangun-kalender.mjs  (menyalin juga ke ../telegram-bot-ibadah/src/data/kalender-ibadah.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const baca = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const D = { ...baca('haji.json').dalil, ...baca('puasa.json').dalil };
const ambil = (id) => {
  const d = D[id];
  if (!d) throw new Error(`dalil ${id} tidak ada di korpus`);
  if (!/shahih|hasan|ayat/i.test(d.derajat) || /^da.?if/i.test(d.derajat)) throw new Error(`dalil ${id} bukan shahih/hasan: ${d.derajat}`);
  const { judul, arab, latin, arti, perawi, rujukan, derajat } = d;
  return { id, judul, arab, latin, arti, perawi, rujukan, derajat };
};

// bulan & hari = tanggal hijriah; sampai = hari terakhir rentang (bila lebih dari sehari).
// jenis: 'wajib' | 'puasa' (sunnah) | 'malam' | 'raya' | 'bulan' (keutamaan bulan) | 'larangan'
const HARI = [
  { id: 'muharram', bulan: 1, hari: 1, jenis: 'bulan', ikon: '🌙', judul: 'Masuk bulan Muharram', ringkas: 'Bulan Allah: puasa paling utama setelah Ramadhan adalah puasa di bulan Muharram. Perbanyak puasa sunnah di bulan ini.', dalil: ['m1163a'] },
  { id: 'tasua', bulan: 1, hari: 9, jenis: 'puasa', ikon: '🌤', judul: "Puasa Tasu'a (9 Muharram)", ringkas: 'Nabi ﷺ bertekad berpuasa pada hari kesembilan Muharram, mengiringi puasa Asyura.', dalil: ['m1134b'] },
  { id: 'asyura', bulan: 1, hari: 10, jenis: 'puasa', ikon: '☀️', judul: 'Puasa Asyura (10 Muharram)', ringkas: 'Puasa Asyura diharapkan menghapus dosa setahun yang lalu.', dalil: ['m1162a', 'b2004'] },
  { id: 'syaban', bulan: 8, hari: 1, jenis: 'bulan', ikon: '🌙', judul: "Masuk bulan Sya'ban", ringkas: "Nabi ﷺ paling banyak berpuasa sunnah di bulan Sya'ban. Persiapan menuju Ramadhan.", dalil: ['b1969'] },
  { id: 'ramadhan', bulan: 9, hari: 1, sampai: 30, jenis: 'wajib', ikon: '🌙', judul: 'Awal Ramadhan', ringkas: 'Puasa wajib dimulai dengan melihat hilal (atau menggenapkan Sya\'ban 30 hari). Ikuti penetapan resmi.', dalil: ['b1909', 'b1901'] },
  { id: 'sepuluh-akhir', bulan: 9, hari: 21, sampai: 30, jenis: 'malam', ikon: '✨', judul: '10 malam terakhir Ramadhan', ringkas: "Nabi ﷺ menghidupkan malam, membangunkan keluarga, dan beri'tikaf. Carilah Lailatul Qadar di malam-malam ganjil.", dalil: ['b2024', 'b2020', 'b2017', 'b2026'] },
  { id: 'idul-fitri', bulan: 10, hari: 1, jenis: 'raya', ikon: '🎉', judul: 'Idul Fitri (1 Syawal)', ringkas: 'Tunaikan zakat fitri sebelum shalat Id, makan beberapa kurma (ganjil) sebelum berangkat. Haram berpuasa pada hari ini.', dalil: ['b1503', 'b953', 'b1990'] },
  { id: 'syawal', bulan: 10, hari: 2, sampai: 30, jenis: 'puasa', ikon: '🌙', judul: 'Puasa enam hari Syawal', ringkas: 'Siapa yang berpuasa Ramadhan lalu mengikutinya enam hari di bulan Syawal, seperti berpuasa setahun.', dalil: ['m1164a'] },
  { id: 'dzulhijjah', bulan: 12, hari: 1, sampai: 9, jenis: 'bulan', ikon: '🕋', judul: '10 hari pertama Dzulhijjah', ringkas: 'Tidak ada hari yang amal shalih di dalamnya lebih utama daripada hari-hari ini: perbanyak puasa (1–9), dzikir, dan amal shalih.', dalil: ['b969'] },
  { id: 'arafah', bulan: 12, hari: 9, jenis: 'puasa', ikon: '⛰', judul: 'Puasa Arafah (9 Dzulhijjah)', ringkas: 'Puasa Arafah (bagi yang tidak berhaji) diharapkan menghapus dosa setahun sebelum dan sesudahnya.', dalil: ['m1162a', 'm1348'] },
  { id: 'idul-adha', bulan: 12, hari: 10, jenis: 'raya', ikon: '🐑', judul: 'Idul Adha (10 Dzulhijjah)', ringkas: 'Hari raya kurban: shalat Id dan menyembelih hewan kurban. Haram berpuasa pada hari ini.', dalil: ['q22_36', 'b1990'] },
  { id: 'tasyriq', bulan: 12, hari: 11, sampai: 13, jenis: 'larangan', ikon: '🍽', judul: 'Hari Tasyriq (11–13 Dzulhijjah)', ringkas: 'Hari makan, minum, dan berdzikir kepada Allah. Tidak berpuasa pada hari-hari ini.', dalil: ['m1141a', 'q2_203'] },
];
// Bulanan & mingguan: ditandai di kalender, tidak dikirim pengingat H-1.
const RUTIN = [
  { id: 'ayyamul-bidh', jenis: 'puasa', ikon: '🌕', judul: 'Ayyamul Bidh (13, 14, 15 Hijriah)', ringkas: 'Puasa tiga hari setiap bulan pada tanggal 13, 14, 15 Hijriah (tidak pada hari Tasyriq, tidak di bulan Ramadhan).', dalil: ['t761', 'm1162a'] },
  { id: 'senin-kamis', jenis: 'puasa', ikon: '📅', judul: 'Puasa Senin & Kamis', ringkas: 'Amal diperlihatkan pada hari Senin dan Kamis; Nabi ﷺ senang amalnya diperlihatkan saat berpuasa.', dalil: ['t747', 'm1162b'] },
];
// Ditampilkan sebagai catatan: hari yang sering dikhususkan tanpa dalil shahih tentang amalan khusus.
const TIDAK_DIMASUKKAN = {
  ringkas: "Kalender ini hanya memuat hari yang memiliki dalil. Tidak ada hadits shahih yang mengkhususkan puasa bulan Rajab (Ibnu Abbas hanya menyebut kebiasaan puasa Nabi ﷺ secara umum), dan ada larangan memulai puasa setelah pertengahan Sya'ban yang derajatnya diperselisihkan ulama. Lihat dalil berikut.",
  dalil: ['m1157c', 't738'],
};

const ubah = (x) => ({ ...x, dalil: x.dalil.map(ambil) });
const hasil = {
  versi: 1,
  catatan: 'Dibangun oleh scripts/bangun-kalender.mjs dari korpus puasa.json & haji.json (sunnah.com dicek 18 Okt 2026). Tanggal hijriah dihitung hisab; awal Ramadhan, Syawal, Dzulhijjah mengikuti penetapan resmi (koreksi ± hari di Pengaturan).',
  hari: HARI.map(ubah),
  rutin: RUTIN.map(ubah),
  tidakDimasukkan: { ...TIDAK_DIMASUKKAN, dalil: TIDAK_DIMASUKKAN.dalil.map((id) => { const { judul, arab, latin, arti, perawi, rujukan, derajat } = D[id]; return { id, judul, arab, latin, arti, perawi, rujukan, derajat }; }) },
};
const isi = JSON.stringify(hasil);
writeFileSync(new URL('../src/data/kalender-ibadah.json', import.meta.url), isi);
const bot = new URL('../../telegram-bot-ibadah/src/data/kalender-ibadah.json', import.meta.url);
if (existsSync(new URL('.', bot))) writeFileSync(bot, isi);
console.log(`kalender: ${hasil.hari.length} hari, ${hasil.rutin.length} rutin, ${(isi.length / 1024).toFixed(1)} KB`);
