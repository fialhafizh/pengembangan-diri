// Pengingat tambahan: 15 menit sebelum shalat wajib, rangkaian Hari Jumat, dan pesan pagi (Pelita).
// Fungsi di sini murni (tanpa DB) supaya mudah diuji.
import J from '../data/jumat.json' with { type: 'json' };
import { esc } from '../inti/tg.js';
import { epochLokal, hariDalamMinggu, tanggalPanjang } from '../inti/waktu.js';
import { WAJIB } from './shalat.js';
import { pelitaHari } from './pelita.js';

const MENIT = 60_000;

/**
 * @param a      pengaturan pengguna (P.profil.atur)
 * @param hari   'YYYY-MM-DD' lokal
 * @param j      jadwal(lok, hari)
 * @param pakaiBot true bila pengingat shalat dibuat bot (bukan dari situs)
 * @returns [w, isi][]
 */
export function pengingatTambahan(a, hari, j, pakaiBot, tz = 7) {
  const b = [];
  const dow = hariDalamMinggu(hari);
  if (a.sebelum && pakaiBot) for (const [k, n] of WAJIB) b.push([j[k] - 15 * MENIT, { t: 'sebelum', k, n }]);
  const jumat = !!a.jumat && dow === 5;
  if (a.jumat && dow === 4) b.push([j.maghrib + 2 * MENIT, { t: 'jumat', k: 'kamis' }]);
  if (jumat || a.pelita) b.push([j.terbit + 30 * MENIT, { t: 'pagi', jumat, pelita: !!a.pelita }]);
  if (jumat) {
    b.push([j.dzuhur - 60 * MENIT, { t: 'jumat', k: 'dzuhur' }]);
    b.push([j.maghrib - 60 * MENIT, { t: 'jumat', k: 'mustajab' }]);
  }
  if (a.rapor && dow === 0) b.push([epochLokal(tz, hari, 20, 0), { t: 'rapor' }]);
  return b;
}

const dalilSingkat = (d) => `<i>“${esc(d.arti)}”</i>\n— ${esc(d.rujukan)}${d.derajat && !/^Shahih$/.test(d.derajat) ? ` · ${esc(d.derajat.split('.')[0])}` : ''}`;
const sunnahJ = (id) => J.sunnah.find((s) => s.id === id);

/** Pesan rangkaian Jumat. k: 'kamis' | 'dzuhur' | 'mustajab'. */
export function pesanJumat(k, situs = '') {
  if (k === 'kamis') {
    const [hari, malam] = sunnahJ('kahfi').dalil;
    return {
      teks: `<b>🌙 Malam Jumat telah tiba</b>\nHari Jumat dimulai sejak Maghrib ini. Yuk mulai membaca <b>surat Al-Kahfi</b> (bisa sampai Maghrib besok).\n\n${esc(hari.arab)}\n${dalilSingkat(hari)}\n\nRiwayat lain menyebut malam Jumat:\n${dalilSingkat(malam)}\n\n💚 Perbanyak shalawat kepada Nabi ﷺ.\n${dalilSingkat(sunnahJ('shalawat').dalil[0])}\n\n<i>Catatan: malam Jumat tidak dikhususkan dengan shalat malam tertentu (HR. Muslim 1144b).</i>`,
      tombol: situs ? [[['📖 Baca Al-Kahfi', { url: `${situs}/quran/kahfi` }], ['🕌 Sunnah Jumat', { url: `${situs}/jumat` }]]] : [],
    };
  }
  if (k === 'dzuhur') {
    return {
      teks: `<b>🕰 Satu jam lagi Dzuhur — berangkat Jumat lebih awal</b>\nMandi, pakai wewangian & pakaian terbaik, lalu berangkat. Semakin awal, semakin besar pahalanya.\n\n${dalilSingkat(sunnahJ('awal').dalil[0])}\n\n🤫 Ingat: diam saat khutbah, jangan melangkahi bahu orang, dan tetap shalat tahiyatul masjid walau khutbah sudah dimulai.`,
      tombol: situs ? [[['🕌 Sunnah Jumat', { url: `${situs}/jumat` }]]] : [],
    };
  }
  return {
    teks: `<b>🤲 Waktu mustajab hari Jumat</b>\nSatu jam menjelang Maghrib — banyak ulama menguatkan bahwa saat mustajab ada di akhir waktu setelah Ashar. Perbanyak doa & dzikir.\n\n${dalilSingkat(sunnahJ('doa').dalil[0])}\n\n📖 Sudah selesai Al-Kahfi? Masih ada waktu sampai Maghrib.`,
    tombol: situs ? [[['📖 Baca Al-Kahfi', { url: `${situs}/quran/kahfi` }]]] : [],
  };
}

/** Pesan pagi: daftar sunnah Jumat (hari Jumat) dan/atau Pelita Hari Ini. */
export function pesanPagi({ jumat, pelita }, hari, situs = '') {
  let teks = '';
  const tombol = [];
  if (jumat) {
    teks += hariDalamMinggu(hari) === 5
      ? `<b>🕌 Jumat Mubarak — ${tanggalPanjang(hari)}</b>
${dalilSingkat(J.keutamaan[0])}

<b>Sunnah hari ini:</b>
`
      : `<b>🕌 Sunnah Hari Jumat</b>
${dalilSingkat(J.keutamaan[0])}

<b>Amalan pada hari Jumat:</b>
`;
    teks += J.sunnah.map((s) => `${s.ikon} ${esc(s.judul)} <i>(${esc(s.dalil[0].rujukan.split(';')[0])})</i>`).join('\n');
    teks += '\n';
    if (situs) tombol.push([['✅ Checklist Jumat', { url: `${situs}/jumat` }], ['📖 Al-Kahfi', { url: `${situs}/quran/kahfi` }]]);
  }
  if (pelita) {
    const p = pelitaHari(hari);
    if (teks) teks += '\n';
    teks += `<b>🪔 Pelita Hari Ini</b>\n\n📖 <b>Ayat</b>\n${esc(p.ayat.arti)}\n— ${esc(p.ayat.rujukan)}\n\n💬 <b>Hadits</b>\n${esc(p.hadits.arti)}\n— ${esc(p.hadits.rujukan)}${/^Shahih$/.test(p.hadits.derajat) ? '' : ` · ${esc(p.hadits.derajat.split('.')[0])}`}\n\n🌱 <b>Sunnah kecil yang sering terlewat</b>\n<b>${esc(p.sunnah.judul)}</b>\n${esc(p.sunnah.isi)}\n${dalilSingkat(p.sunnah.dalil[0])}`;
    if (situs) tombol.push([['🪔 Buka di situs', { url: situs }]]);
  }
  // Batas pesan Telegram 4096 karakter.
  if (teks.length > 4000) teks = `${teks.slice(0, 3990)}…`;
  return { teks, tombol };
}
