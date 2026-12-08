// Pengarah pesan & tombol Telegram.
import { hapusSemua, muatAtauBuat, simpanProfil } from '../inti/db.js';
import { esc, jawabTombol, kirim, MENU_UTAMA, papan, tg, ubah } from '../inti/tg.js';
import { cariKota, dariIndeks, dariKoordinat, namaKab } from '../ranah/lokasi.js';
import { ambilItem, simpanNilai } from '../ranah/habit.js';
import { buatJadwalBot, raporPengguna } from '../pengingat.js';
import { pesanPagi } from '../ranah/jumat.js';
import { kunciHari } from '../inti/waktu.js';
import { teksBantuan, TEKS_PRIVASI } from './umum.js';
import * as H from './habit.js';
import * as U from './uang.js';
import * as S from './shalat.js';
import * as I from './ibadah.js';
import * as G from './grafik.js';
import * as A from './atur.js';
import { tautkanTelegram } from '../akun/pulih.js';

const KIRIM_LOKASI = {
  keyboard: [[{ text: '📍 Kirim lokasi', request_location: true }], [{ text: 'Lewati' }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

/** Tampilkan layar: ubah pesan (bila dari tombol) atau kirim baru. */
async function tampil(env, P, layar, idPesan) {
  if (!layar) return;
  if (layar.langkah !== undefined) {
    P.profil.langkah = layar.langkah;
    await simpanProfil(env, P);
  }
  if (layar.lokasi) {
    P.profil.langkah = { jenis: 'lokasi' };
    await simpanProfil(env, P);
    return kirim(env, P.chat, layar.teks, { reply_markup: KIRIM_LOKASI });
  }
  if (idPesan) {
    const r = await ubah(env, P.chat, idPesan, layar.teks, layar.papan);
    if (r.ok) return r;
  }
  return kirim(env, P.chat, layar.teks, layar.papan ? { reply_markup: layar.papan } : {});
}

async function aturLokasi(env, P, lok) {
  P.profil.lokasi = lok;
  P.profil.langkah = null;
  await simpanProfil(env, P);
  await buatJadwalBot(env, P);
  await kirim(env, P.chat, `📍 Lokasi diatur: <b>${esc(lok.nama)}</b>.\nJadwal shalat & pengingat sudah disiapkan.`, { reply_markup: MENU_UTAMA });
  return tampil(env, P, await S.layarHariIni(env, P));
}

async function sambut(env, P, nama) {
  P.profil.sudahMulai = true;
  await simpanProfil(env, P);
  await kirim(
    env,
    P.chat,
    `<b>Assalamu'alaikum${nama ? `, ${esc(nama)}` : ''}! 👋</b>
Aku asisten <b>Ibadah & Produktif</b>. Semua bisa dari sini, tanpa buka web:

✅ Centang habit harian
💸 Catat uang cukup ketik, misal <code>25rb makan siang</code>
📊 Grafik habit & keuangan
🕌 Jadwal shalat, pengingat, puasa sunnah
📿 Dzikir pagi-petang, doa harian, murajaah

🔒 Datamu disimpan terenkripsi. Ketik /privasi untuk rinciannya.`,
    { reply_markup: MENU_UTAMA },
  );
  return tampil(env, P, S.butuhLokasi);
}

// ---------- Pesan teks / lokasi ----------

export async function pesanMasuk(env, m) {
  const chat = m.chat?.id;
  if (!chat || m.chat.type !== 'private') return;

  // Menautkan akun situs untuk pemulihan kata sandi: /start akun_<token>. Tidak membuat profil bot.
  const tautAkun = /^\/start\s+akun_([a-f0-9]{24})$/i.exec((m.text ?? '').trim());
  if (tautAkun) {
    const nama = await tautkanTelegram(env, tautAkun[1].toLowerCase(), chat);
    return kirim(env, chat, nama
      ? `✅ Telegram terhubung ke akun <b>${esc(nama)}</b>.
Kalau lupa kata sandi, kode pemulihan akan dikirim ke sini. Kembali ke situs untuk melanjutkan.`
      : 'Tautan sudah kedaluwarsa atau sudah dipakai. Buka lagi halaman Akun di situs lalu tekan <b>Hubungkan Telegram</b>.');
  }

  const P = await muatAtauBuat(env, chat);

  if (m.location) return aturLokasi(env, P, dariKoordinat(m.location.latitude, m.location.longitude));

  const teks = (m.text ?? '').trim();
  if (!teks) return;
  const [perintah, arg] = teks.split(/\s+/, 2);
  const cmd = perintah.toLowerCase().replace(/@\w+$/, '');

  // Sambungan dari situs: /start <kode 32 hex>
  if (cmd === '/start' && /^[a-f0-9]{32}$/.test(arg ?? '')) {
    await env.DB.prepare('INSERT OR REPLACE INTO tautan (kode, chat, dibuat) VALUES (?, ?, ?)').bind(arg, chat, Date.now()).run();
    await kirim(env, chat, '<b>Situs terhubung ✅</b>\nKembali ke situs lalu tekan <b>Periksa</b>. Centang & catatan dari bot akan ikut muncul di situs saat dibuka.', { reply_markup: MENU_UTAMA });
    if (!P.profil.sudahMulai) return sambut(env, P, m.from?.first_name);
    return;
  }
  if (cmd === '/start') return P.profil.sudahMulai && P.profil.lokasi ? tampil(env, P, await S.layarHariIni(env, P)) : sambut(env, P, m.from?.first_name);

  const menu = {
    '🏠 hari ini': 'hari', '/hariini': 'hari', '/menu': 'hari',
    '✅ habit': 'habit', '/habit': 'habit',
    '💸 keuangan': 'uang', '/uang': 'uang', '/keuangan': 'uang',
    '🕌 shalat': 'shalat', '/shalat': 'shalat', '/jadwal': 'shalat',
    '📿 ibadah': 'ibadah', '/ibadah': 'ibadah',
    '/pelita': 'pelita', '/jumat': 'jumat', '/rapor': 'rapor',
    '📊 grafik': 'grafik', '/grafik': 'grafik',
    '⚙️ pengaturan': 'atur', '/atur': 'atur', '/pengaturan': 'atur',
    '/bantuan': 'bantuan', '/help': 'bantuan', '/privasi': 'privasi', '/hapusdata': 'hapus', '/stop': 'stop', 'lewati': 'lewati',
  }[teks.toLowerCase()] ?? menu0(cmd);

  if (menu) {
    if (P.profil.langkah) {
      P.profil.langkah = null;
      await simpanProfil(env, P);
    }
    switch (menu) {
      case 'hari': return tampil(env, P, await S.layarHariIni(env, P));
      case 'habit': return tampil(env, P, await H.layarHabit(env, P));
      case 'uang': return tampil(env, P, await U.layarKeuangan(env, P));
      case 'shalat': return tampil(env, P, S.layarShalat(P, 0, env.ALAMAT_SITUS));
      case 'ibadah': return tampil(env, P, I.layarMenuIbadah());
      case 'rapor': {
        const r = await raporPengguna(env, P);
        return kirim(env, chat, r.teks, { reply_markup: r.papan });
      }
      case 'pelita': {
        const r = pesanPagi({ jumat: false, pelita: true }, kunciHari(P.profil.lokasi?.tz ?? 7), env.ALAMAT_SITUS);
        return kirim(env, chat, r.teks, { reply_markup: papan(r.tombol) });
      }
      case 'jumat': {
        const r = pesanPagi({ jumat: true, pelita: false }, kunciHari(P.profil.lokasi?.tz ?? 7), env.ALAMAT_SITUS);
        return kirim(env, chat, r.teks, { reply_markup: papan(r.tombol) });
      }
      case 'grafik': return tampil(env, P, G.layarMenuGrafik());
      case 'atur': return tampil(env, P, A.layarAtur(P, env));
      case 'bantuan': return kirim(env, chat, teksBantuan(env), { reply_markup: MENU_UTAMA });
      case 'privasi': return kirim(env, chat, TEKS_PRIVASI);
      case 'hapus': return tampil(env, P, A.layarKonfirmasiHapus());
      case 'lewati': return kirim(env, chat, 'Oke. Lokasi bisa diatur nanti di ⚙️ Pengaturan.', { reply_markup: MENU_UTAMA });
      case 'stop':
        P.profil.atur = { ...P.profil.atur, shalat: false, habit: false, malam: '', sebelum: false, jumat: false, pelita: false, kalender: false, rapor: false };
        await simpanProfil(env, P);
        await buatJadwalBot(env, P);
        return kirim(env, chat, '🔕 Semua pengingat dimatikan. Nyalakan lagi di ⚙️ Pengaturan. Untuk menghapus semua data: /hapusdata');
    }
  }

  // Langkah percakapan yang sedang berjalan
  const l = P.profil.langkah;
  if (l) {
    if (l.jenis === 'lokasi') {
      const hasil = cariKota(teks);
      if (hasil.length === 1) return aturLokasi(env, P, dariIndeks(hasil[0]));
      if (!hasil.length) return kirim(env, chat, `Kota "${esc(teks)}" tidak ditemukan. Coba nama kabupaten/kota lain, atau tekan 📍 Kirim lokasi.`, { reply_markup: KIRIM_LOKASI });
      return kirim(env, chat, 'Pilih yang dimaksud:', { reply_markup: papan(hasil.map((i) => [[namaKab(i), `l:${i}`]])) });
    }
    if (l.jenis === 'hitung' && /^\d+$/.test(teks)) {
      const items = await ambilItem(env, P);
      const it = items[l.i];
      if (it) {
        await simpanNilai(env, P, U.geserHari(U.kunciHariIni(P), l.off), it.id, Number(teks));
        return tampil(env, P, await H.layarHitung(env, P, l.i, l.off));
      }
    }
    if (l.jenis === 'habitBaru' || l.jenis === 'habitTarget') {
      const r = await H.lanjutHabitBaru(env, P, teks);
      if (r) return tampil(env, P, r);
    }
    if (l.jenis === 'saldoAwal') return tampil(env, P, await U.lanjutSaldoAwal(env, P, teks));
    if (l.jenis === 'dompetNama' && !/\d/.test(teks)) return tampil(env, P, await U.mulaiDompet(env, P, teks));
  }

  // Kalimat uang: "25rb makan siang"
  const trx = await U.catatDariTeks(env, P, teks);
  if (trx) {
    if (P.profil.langkah) {
      P.profil.langkah = null;
      await simpanProfil(env, P);
    }
    return tampil(env, P, trx);
  }

  return kirim(
    env,
    chat,
    'Aku belum paham pesan itu 🙏\n\n• Untuk mencatat uang, sertakan nominal: <code>25rb makan siang</code>\n• Atau pakai menu di bawah.\n\n/bantuan untuk panduan lengkap.',
    { reply_markup: MENU_UTAMA },
  );
}

const menu0 = (cmd) => (cmd === '/catat' ? 'uang' : null);

// ---------- Tombol ----------

export async function tombolDitekan(env, q) {
  const chat = q.message?.chat?.id;
  if (!chat) return jawabTombol(env, q.id);
  const P = await muatAtauBuat(env, chat);
  // Pesan foto tidak bisa diubah menjadi teks: kirim pesan baru.
  const id = q.message.text ? q.message.message_id : null;
  const [mod, aksi, ...a] = (q.data ?? '').split(':');
  let toast = '';
  let layar = null;

  try {
    if (mod === 'b') layar = await S.layarHariIni(env, P);
    else if (mod === 'l') {
      const lok = dariIndeks(Number(aksi));
      if (lok) {
        await jawabTombol(env, q.id, 'Lokasi diatur');
        return aturLokasi(env, P, lok);
      }
    } else if (mod === 'h') {
      if (aksi === 'l') layar = await H.layarHabit(env, P, Number(a[0]), Number(a[1]));
      else if (aksi === 't') {
        toast = await H.ketukHabit(env, P, Number(a[0]), Number(a[1]));
        if (a[3] === 'b') layar = await S.layarHariIni(env, P);
        else if (a[3] === 'm') layar = null;
        else layar = await H.layarHabit(env, P, Number(a[1]), Number(a[2] ?? 0));
      } else if (aksi === 'c') layar = await H.layarHitung(env, P, Number(a[0]), Number(a[1]));
      else if (aksi === 'p') {
        const v = await H.ubahHitung(env, P, Number(a[0]), Number(a[1]), a[2]);
        toast = v !== undefined ? `Tersimpan: ${v}` : '';
        layar = await H.layarHitung(env, P, Number(a[0]), Number(a[1]));
      } else if (aksi === 'k') layar = await H.layarKelola(env, P);
      else if (aksi === 'a') layar = await H.layarSaran(env, P);
      else if (aksi === 's') {
        toast = await H.tambahSaran(env, P, Number(a[0]));
        await buatJadwalBot(env, P);
        layar = await H.layarKelola(env, P);
      } else if (aksi === 'x') {
        toast = await H.hapusItem(env, P, Number(a[0]));
        await buatJadwalBot(env, P);
        layar = await H.layarKelola(env, P);
      } else if (aksi === 'n') layar = { teks: '✍️ Ketik nama kebiasaan baru, misal <code>Baca Al-Mulk</code>:', langkah: { jenis: 'habitBaru' } };
      else if (aksi === 'nj') layar = await H.pilihJenisBaru(env, P, a[0]);
    } else if (mod === 'r' && aksi === 's') {
      // Tombol "✅" di pesan pengingat
      const [idItem, hari] = a;
      const items = await ambilItem(env, P);
      const it = items.find((x) => x.id === idItem);
      if (it) {
        const nilai = it.jenis === 'centang' ? true : it.pilihan?.[0] ?? 2;
        await simpanNilai(env, P, hari, it.id, nilai);
        toast = `✅ ${it.judul} dicatat`;
        const sisa = (q.message.reply_markup?.inline_keyboard ?? []).filter((b) => b[0]?.callback_data !== q.data);
        await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: sisa } });
      } else toast = 'Item sudah tidak ada';
    } else if (mod === 'k') {
      if (aksi === 'm') layar = await U.layarKeuangan(env, P, Number(a[0] ?? 0));
      else if (aksi === 'v') layar = await U.lihatTrx(env, P, a[0], a[1]);
      else if (aksi === 'c') layar = await U.layarPilihKategori(env, P, a[0], a[1]);
      else if (aksi === 'cs') layar = await U.setKategori(env, P, a[0], a[1], Number(a[2]));
      else if (aksi === 'd') layar = await U.layarPilihDompet(env, P, a[0], a[1]);
      else if (aksi === 'ds') layar = await U.setDompet(env, P, a[0], a[1], Number(a[2]));
      else if (aksi === 'j') layar = await U.balikJenis(env, P, a[0], a[1]);
      else if (aksi === 'x') layar = await U.batalkan(env, P, a[0], a[1]);
      else if (aksi === 'h') layar = await U.layarRiwayat(env, P, a[0], Number(a[1]));
      else if (aksi === 'wl') layar = await U.layarDompet(env, P);
      else if (aksi === 'wu') layar = await U.jadikanUtama(env, P, Number(a[0]));
      else if (aksi === 'w') layar = await U.layarTambahDompet(env, P);
      else if (aksi === 'wp') {
        const p = U.pilihanDompet(Number(a[0]));
        if (p) layar = await U.mulaiDompet(env, P, p[0], p[1], p[2], p[3]);
      } else if (aksi === 'sb') {
        P.profil.atur.sembunyi = !P.profil.atur.sembunyi;
        await simpanProfil(env, P);
        layar = await U.layarKeuangan(env, P, Number(a[0] ?? 0));
      }
    } else if (mod === 's') {
      if (aksi === 'h') layar = S.layarShalat(P, Number(a[0] ?? 0), env.ALAMAT_SITUS);
      else if (aksi === '7') layar = S.layarSepekan(P);
    } else if (mod === 'i') {
      if (aksi === 'm') layar = I.layarMenuIbadah();
      else if (aksi === 'dz') layar = await I.layarDzikir(env, P, a[0], Number(a[1]));
      else if (aksi === 'dzs') {
        toast = await I.selesaiDzikir(env, P, a[0]);
        layar = await I.layarDzikir(env, P, a[0], 999);
      } else if (aksi === 'doa') layar = I.layarKategoriDoa();
      else if (aksi === 'dk') layar = I.layarDaftarDoa(Number(a[0]));
      else if (aksi === 'dd') layar = I.layarDoa(a[0]);
      else if (aksi === 'p') layar = I.layarPuasa(P);
      else if (aksi === 'hd') layar = I.layarHadits(a[0], env.ALAMAT_SITUS);
      else if (aksi === 'hf') layar = await I.layarHafalan(env, P, Number(a[0]), a[1]);
      else if (aksi === 'hm' || aksi === 'hh') {
        toast = await I.ketukSurah(env, P, Number(a[0]), aksi);
        layar = await I.layarHafalan(env, P, Number(a[1]), aksi === 'hm' ? 'm' : 'h');
      }
    } else if (mod === 'g') {
      if (aksi === 'm') layar = G.layarMenuGrafik();
      else {
        await jawabTombol(env, q.id, 'Membuat grafik…');
        const galat = await G.kirimGrafik(env, P, aksi, a[0]);
        if (galat) await kirim(env, chat, galat);
        return;
      }
    } else if (mod === 'a') {
      const at = P.profil.atur;
      let ulangJadwal = false;
      if (aksi === 'm') layar = A.layarAtur(P, env);
      else if (aksi === 'lok') {
        await jawabTombol(env, q.id);
        return tampil(env, P, { ...S.butuhLokasi, teks: '📍 Kirim lokasi baru dengan tombol di bawah, atau ketik nama kota/kabupaten.' });
      } else if (aksi === 'sh') (at.shalat = !at.shalat), (ulangJadwal = true);
      else if (aksi === 'hb') (at.habit = !at.habit), (ulangJadwal = true);
      else if (aksi === 'sb') (at.sebelum = !at.sebelum), (ulangJadwal = true);
      else if (aksi === 'jm') (at.jumat = !at.jumat), (ulangJadwal = true);
      else if (aksi === 'pl') (at.pelita = !at.pelita), (ulangJadwal = true);
      else if (aksi === 'kl') (at.kalender = !at.kalender), (ulangJadwal = true);
      else if (aksi === 'rp') (at.rapor = !at.rapor), (ulangJadwal = true);
      else if (aksi === 'ml') (at.malam = at.malam ? '' : '21:00'), (ulangJadwal = true);
      else if (aksi === 'mj') layar = A.layarJamMalam();
      else if (aksi === 'mjs') (at.malam = `${a[0]}:${a[1]}`), (ulangJadwal = true);
      else if (aksi === 'hj') (at.hijriah = Number(a[0])), (toast = `Koreksi hijriah: ${a[0]}`);
      else if (aksi === 'pv') layar = { teks: TEKS_PRIVASI, papan: papan([[['⬅️ Pengaturan', 'a:m']]]) };
      else if (aksi === 'bt') layar = { teks: teksBantuan(env), papan: papan([[['⬅️ Pengaturan', 'a:m']]]) };
      else if (aksi === 'hp') layar = A.layarKonfirmasiHapus();
      else if (aksi === 'hpy') {
        await hapusSemua(env, chat);
        await jawabTombol(env, q.id, 'Semua data dihapus');
        return ubah(env, chat, q.message.message_id, '🗑 Semua datamu sudah dihapus dari server bot.\nKetik /start bila ingin mulai lagi.');
      }
      if (!layar && ['sh', 'hb', 'sb', 'jm', 'pl', 'kl', 'rp', 'ml', 'mjs', 'hj'].includes(aksi)) {
        await simpanProfil(env, P);
        if (ulangJadwal) await buatJadwalBot(env, P);
        layar = A.layarAtur(P, env);
        toast ||= 'Disimpan';
      }
    }
  } catch (e) {
    console.error('tombol', q.data, e);
    toast = 'Terjadi galat, coba lagi.';
  }

  await jawabTombol(env, q.id, toast);
  if (layar) await tampil(env, P, layar, id);
}
