// Layar Shalat & Hari ini.
import { esc, papan } from '../inti/tg.js';
import { durasi, formatHijriah, geserHari, hijriah, jamMenit, kunciHari, lokal, NAMA_ZONA, tanggalPanjang, tanggalPendek, HARI_PENDEK, hariDalamMinggu } from '../inti/waktu.js';
import { berikutnya, jadwal, WAKTU, WAJIB } from '../ranah/shalat.js';
import { ambilItem, ambilLog, ringkasHari, selesai, statusJendela, statistik } from '../ranah/habit.js';
import { ambilKeu, ringkasBulan, rupiah, trxBulan } from '../ranah/uang.js';
import { ambilIbadah, haditsHarian, puasaBerikut, saranMurajaah, surah, larangan } from '../ranah/ibadah.js';
import { bilah, garis, sapaan } from './umum.js';

export const butuhLokasi = {
  teks: '📍 <b>Lokasi belum diatur.</b>\nJadwal shalat dan pengingat dihitung dari lokasimu. Tekan tombol <b>📍 Kirim lokasi</b> di bawah (paling tepat), atau ketik nama kota/kabupaten, misal <code>Bandung</code>.',
  lokasi: true,
};

export function layarShalat(P, geser = 0, alamatSitus = '') {
  const lok = P.profil.lokasi;
  if (!lok) return butuhLokasi;
  const hariIni = kunciHari(lok.tz);
  const hari = geserHari(hariIni, geser);
  const j = jadwal(lok, hari, P.profil.metode);
  const w = Date.now();
  const b = berikutnya(lok, hariIni, w, P.profil.metode);
  let teks = `<b>🕌 Jadwal Shalat · ${geser === 0 ? 'Hari ini' : geser === 1 ? 'Besok' : tanggalPendek(hari)}</b>\n${tanggalPanjang(hari)}\n${formatHijriah(hijriah(hari, P.profil.atur.hijriah))}\n📍 ${esc(lok.nama)} (${NAMA_ZONA[lok.tz] ?? `UTC+${lok.tz}`})\n${garis}\n`;
  for (const [k, n] of WAKTU) {
    const aktif = geser === 0 && b.kunci === k && b.j.hari === hari;
    const lewat = geser === 0 && j[k] < w;
    const akhir = k === 'dhuhaMulai' ? ` s.d. ${jamMenit(lok.tz, j.dhuhaAkhir)}` : '';
    teks += `${aktif ? '▶️' : lewat ? '▫️' : '🔹'} ${aktif ? '<b>' : ''}${n} — ${jamMenit(lok.tz, j[k])}${akhir}${aktif ? '</b>' : ''}\n`;
  }
  if (geser === 0) teks += `${garis}\n⏳ <b>${b.nama}</b> ${jamMenit(lok.tz, b.w)}, <b>${durasi(b.w - w)}</b> lagi`;
  teks += `\n☀️ Siang ${durasi(j.maghrib - j.terbit)} · 🍽 Puasa ${durasi(j.maghrib - j.imsak)}`;
  return {
    teks,
    papan: papan([
      [['🔄 Perbarui', `s:h:${geser}`], geser === 0 ? ['Besok ▶️', 's:h:1'] : ['◀️ Hari ini', 's:h:0']],
      [['🗓 7 hari', 's:7'], ['🧭 Kiblat', { url: `${alamatSitus}/kiblat` }]],
    ]),
  };
}

export function layarSepekan(P) {
  const lok = P.profil.lokasi;
  if (!lok) return butuhLokasi;
  const hariIni = kunciHari(lok.tz);
  let teks = `<b>🗓 Jadwal 7 hari</b> · ${esc(lok.nama)}\n<code>Hari    Sbh   Dzh   Asr   Mgr   Isy</code>\n`;
  for (let i = 0; i < 7; i++) {
    const h = geserHari(hariIni, i);
    const j = jadwal(lok, h, P.profil.metode);
    const t = (k) => jamMenit(lok.tz, j[k]).replace('.', ':');
    teks += `<code>${`${HARI_PENDEK[hariDalamMinggu(h)]} ${h.slice(8)}`.padEnd(7)} ${WAJIB.map(([k]) => t(k)).join(' ')}</code>\n`;
  }
  return { teks, papan: papan([[['⬅️ Hari ini', 's:h:0']]]) };
}

/** Ringkasan Hari ini: satu layar berisi semua yang penting. */
export async function layarHariIni(env, P) {
  const lok = P.profil.lokasi;
  const tz = lok?.tz ?? 7;
  const hariIni = kunciHari(tz);
  const w = Date.now();
  const l = lokal(tz, w);
  const koreksi = P.profil.atur.hijriah;
  const h = hijriah(hariIni, koreksi);
  let teks = `<b>${sapaan(l.j)} 👋</b>\n📅 ${tanggalPanjang(hariIni)}\n🌙 ${formatHijriah(h)}\n`;

  const tombolCepat = [];
  if (lok) {
    const b = berikutnya(lok, hariIni, w, P.profil.metode);
    teks += `📍 ${esc(lok.nama)}\n${garis}\n🕌 Menuju <b>${b.nama}</b> ${jamMenit(tz, b.w)} (<b>${durasi(b.w - w)}</b> lagi)\n`;
  } else teks += `${garis}\n📍 <i>Atur lokasi untuk jadwal shalat: ⚙️ Pengaturan › Lokasi.</i>\n`;

  // Habit
  const items = await ambilItem(env, P);
  const log = await ambilLog(env, P, hariIni, 30);
  const r = ringkasHari(items, log[hariIni]);
  const st = statistik(items, log, hariIni, 30);
  teks += `\n✅ <b>Habit</b> ${r.selesai}/${r.total} · ${r.persen}%\n<code>${bilah(r.persen, 14)}</code>\n🔥 Runtunan ${st.rantai} hari · rata-rata 7 hari ${st.rata7}%\n`;
  if (lok) {
    const aktif = items.map((it, i) => ({ it, i, s: statusJendela(it, lok, hariIni, w, P.profil.metode) })).filter((x) => x.s.tipe === 'aktif' && !selesai(x.it, log[hariIni]?.[x.it.id]));
    if (aktif.length) {
      teks += `⏳ Waktunya: ${aktif.slice(0, 3).map((x) => `${esc(x.it.judul)} (s/d ${jamMenit(tz, x.s.selesai)})`).join(', ')}\n`;
      for (const x of aktif.slice(0, 2)) if (x.it.jenis !== 'hitung') tombolCepat.push([`✓ ${x.it.judul}`.slice(0, 30), `h:t:${x.i}:0:0:b`]);
    }
  }

  // Uang
  const keu = await ambilKeu(env, P);
  const rb = ringkasBulan(await trxBulan(env, P, hariIni.slice(0, 7)), keu);
  const sembunyi = P.profil.atur.sembunyi;
  teks += `\n💸 <b>Uang</b> hari ini keluar ${sembunyi ? 'Rp•••' : rupiah(rb.perHari.get(hariIni) ?? 0)} · bulan ini ${sembunyi ? 'Rp•••' : rupiah(rb.keluar)}\n`;

  // Puasa
  const lar = larangan(h);
  if (lar) teks += `\n🚫 Hari ini ${lar}: haram berpuasa.\n`;
  const p = puasaBerikut(hariIni, koreksi, 30);
  if (p) teks += `\n${p.sunnah[0][0]} <b>${p.sunnah.map((s) => s[1]).join(' + ')}</b>: ${p.selisih === 0 ? 'hari ini' : p.selisih === 1 ? 'besok' : `${p.selisih} hari lagi`} (${tanggalPendek(p.hari)})\n`;

  // Murajaah
  const ib = await ambilIbadah(env, P);
  const saran = saranMurajaah(ib, hariIni, 2);
  if (saran.length) teks += `📖 Saran murajaah: ${saran.map((no) => surah(no)?.[1]).join(', ')}\n`;
  const dz = ib.dzikir?.[hariIni] ?? [];
  const jam = l.j;
  if (jam >= 4 && jam < 11 && !dz.includes('pagi')) tombolCepat.push(['📿 Dzikir pagi', 'i:dz:pagi:0']);
  if (jam >= 15 && jam < 20 && !dz.includes('petang')) tombolCepat.push(['📿 Dzikir petang', 'i:dz:petang:0']);

  const hd = haditsHarian(hariIni);
  teks += `\n⚠️ <i>Waspada hadits ${esc(hd.derajat.toLowerCase())}:</i> “${esc(hd.judul)}”`;

  return {
    teks,
    papan: papan([
      tombolCepat.slice(0, 2),
      [['✅ Habit', 'h:l:0:0'], ['💸 Keuangan', 'k:m:0'], ['🕌 Shalat', 's:h:0']],
      [['📊 Grafik habit', 'g:h7'], ['⚠️ Baca penjelasan', `i:hd:${hd.id}`], ['🔄', 'b:r']],
    ]),
  };
}
