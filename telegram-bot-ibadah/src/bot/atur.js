// Layar Pengaturan: lokasi, pengingat, ringkasan malam, koreksi hijriah, privasi, hapus data.
import { esc, papan } from '../inti/tg.js';
import { NAMA_ZONA } from '../inti/waktu.js';
import { garis } from './umum.js';

export function layarAtur(P, env) {
  const a = P.profil.atur;
  const lok = P.profil.lokasi;
  const on = (b) => (b ? '🟢' : '⚪️');
  const teks = `<b>⚙️ Pengaturan</b>\n${garis}
📍 Lokasi: ${lok ? `<b>${esc(lok.nama)}</b> (${NAMA_ZONA[lok.tz] ?? `UTC+${lok.tz}`})` : '<i>belum diatur</i>'}
${on(a.shalat)} Pengingat shalat wajib
${on(a.sebelum)} Pengingat 15 menit sebelum shalat
${on(a.jumat)} Pengingat Hari Jumat (Kamis Maghrib, pagi, sebelum Dzuhur, sebelum Maghrib)
${on(a.pelita)} Pelita pagi (ayat, hadits, sunnah kecil)
${on(a.kalender)} Pengingat hari ibadah (H-1)
${on(a.rapor)} Rapor mingguan (Ahad 20.00)
${on(a.habit)} Pengingat habit (saat waktunya tiba)
${on(!!a.malam)} Ringkasan malam${a.malam ? ` jam ${a.malam}` : ''}
🌙 Koreksi tanggal hijriah: ${a.hijriah > 0 ? '+' : ''}${a.hijriah} hari
${P.profil.sumberJadwal === 'web' ? '\n🌐 Pengingat shalat & habit saat ini diatur dari situs yang terhubung.' : ''}
<i>Situs web: ${esc(env.ALAMAT_SITUS)}</i>`;
  return {
    teks,
    papan: papan([
      [['📍 Ubah lokasi', 'a:lok']],
      [[`${on(a.shalat)} Shalat`, 'a:sh'], [`${on(a.sebelum)} 15 mnt sebelum`, 'a:sb']],
      [[`${on(a.jumat)} Jumat`, 'a:jm'], [`${on(a.pelita)} Pelita pagi`, 'a:pl'], [`${on(a.habit)} Habit`, 'a:hb']],
      [[`${on(a.kalender)} Hari ibadah (H-1)`, 'a:kl'], [`${on(a.rapor)} Rapor Ahad`, 'a:rp']],
      [[`${on(!!a.malam)} Ringkasan malam`, 'a:ml'], ['🕘 Jam ringkasan', 'a:mj']],
      [['🌙 −1', 'a:hj:-1'], ['Hijriah 0', 'a:hj:0'], ['🌙 +1', 'a:hj:1']],
      [['🔒 Privasi', 'a:pv'], ['📖 Bantuan', 'a:bt']],
      [['🗑 Hapus semua dataku', 'a:hp']],
    ]),
  };
}

export const layarJamMalam = () => ({
  teks: '🕘 Jam berapa ringkasan malam dikirim?',
  papan: papan([[['20:00', 'a:mjs:20:00'], ['21:00', 'a:mjs:21:00'], ['22:00', 'a:mjs:22:00']], [['⬅️ Kembali', 'a:m']]]),
});

export const layarKonfirmasiHapus = () => ({
  teks: '⚠️ <b>Hapus semua data?</b>\nHabit, catatan keuangan, hafalan, lokasi, pengaturan, dan pengingatmu akan dihapus permanen dari server bot. <b>Tidak bisa dibatalkan.</b>\n\nData di situs web (browser) tidak ikut terhapus.',
  papan: papan([[['🗑 Ya, hapus permanen', 'a:hpy']], [['Batal', 'a:m']]]),
});
