// Pengingat H-1 kalender ibadah (atur.kalender). Data dari ibadah-web/scripts/bangun-kalender.mjs (hanya hari berdalil).
import K from '../data/kalender-ibadah.json' with { type: 'json' };
import { esc } from '../inti/tg.js';
import { geserHari, hijriah } from '../inti/waktu.js';

/** Hari kalender yang DIMULAI besok (tanggal hijriah bot + koreksi pengguna). */
export function kalenderBesok(hariIni, koreksi = 0) {
  const h = hijriah(geserHari(hariIni, 1), koreksi);
  return K.hari.filter((e) => e.bulan === h.bulan && e.hari === h.hari);
}

const dalilSingkat = (d) => `<i>“${esc(d.arti)}”</i>\n— ${esc(d.rujukan)}${d.derajat && !/^Shahih$|^Ayat/.test(d.derajat) ? ` · ${esc(d.derajat.split('.')[0])}` : ''}`;

export function pesanKalender(e, situs = '') {
  const teks = `<b>🗓 Besok: ${e.ikon} ${esc(e.judul)}</b>\n${esc(e.ringkas)}\n\n${e.dalil.slice(0, 2).map(dalilSingkat).join('\n\n')}\n\n<i>Tanggal hijriah perkiraan; ikuti penetapan resmi untuk Ramadhan, Syawal, dan Dzulhijjah.</i>`;
  return { teks, tombol: situs ? [[['🗓 Kalender ibadah', { url: `${situs}/kalender-ibadah` }]]] : [] };
}
