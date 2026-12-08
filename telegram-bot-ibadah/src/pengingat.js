// Pengingat: dibuat bot dari lokasi & habit (sumber 'bot') atau dikirim situs (sumber 'web'). Isi dienkripsi.
import { buka, kunci, kunciPengguna } from './inti/kripto.js';
import { muatPengguna, setJadwalSampai } from './inti/db.js';
import { esc, kirim, papan, tg } from './inti/tg.js';
import { epochLokal, geserHari, hariDalamMinggu, jamMenit, kunciHari } from './inti/waktu.js';
import { jadwal, WAJIB } from './ranah/shalat.js';
import { ambilItem, ambilLog, ringkasHari, selesai } from './ranah/habit.js';
import { ambilKeu, ringkasBulan, rupiah, trxBulan } from './ranah/uang.js';
import { ambilIbadah, saranMurajaah, sunnahPada, surah } from './ranah/ibadah.js';
import { bilah } from './bot/umum.js';
import { pengingatTambahan, pesanJumat, pesanPagi } from './ranah/jumat.js';
import { hitungRapor, pesanRapor } from './ranah/rapor.js';
import { kalenderBesok, pesanKalender } from './ranah/kalender.js';

const MENIT = 60_000;
const SAMPAI_JAUH = 9e15;

/** Nilai "selesai" untuk satu ketukan dari pesan pengingat; null = perlu dibuka (item hitungan). */
export function nilaiSekaliKetuk(it) {
  if (it.jenis === 'centang') return true;
  if (it.jenis === 'rakaat') return it.pilihan?.[0] ?? 2;
  return null;
}

function waktuDari(k, j, jb) {
  return k === 'subuhBesok' ? jb.subuh : j[k];
}

/** Buat ulang pengingat buatan bot untuk hari ini & besok. */
export async function buatJadwalBot(env, P) {
  const lok = P.profil.lokasi;
  const tz = lok?.tz ?? 7;
  const a = P.profil.atur;
  const kini = Date.now();
  const hariIni = kunciHari(tz, kini);
  const baris = []; // [w, isi]
  const pakaiBot = P.profil.sumberJadwal !== 'web';

  for (const d of [0, 1]) {
    const hari = geserHari(hariIni, d);
    const j = lok ? jadwal(lok, hari, P.profil.metode) : null;
    if (j) baris.push(...pengingatTambahan(a, hari, j, pakaiBot, tz));
    else if (a.rapor && hariDalamMinggu(hari) === 0) baris.push([epochLokal(tz, hari, 20, 0), { t: 'rapor' }]);
    // Kalender ibadah H-1: 20 menit setelah Maghrib (awal hari hijriah berikutnya), atau 18.30 tanpa lokasi.
    if (a.kalender) for (const e of kalenderBesok(hari, a.hijriah ?? 0)) baris.push([j ? j.maghrib + 20 * MENIT : epochLokal(tz, hari, 18, 30), { t: 'kalender', id: e.id }]);
    if (lok && pakaiBot) {
      const jb = jadwal(lok, geserHari(hari, 1), P.profil.metode);
      if (a.shalat) for (const [k, n] of WAJIB) baris.push([j[k], { j: `🕌 Waktu ${n}`, i: `${n} ${jamMenit(tz, j[k])} · ${lok.nama}`, s: k }]);
      if (a.habit) {
        const grup = new Map();
        for (const it of await ambilItem(env, P)) {
          if (!it.jendela) continue;
          const mulai = waktuDari(it.jendela.mulai, j, jb);
          let akhir = waktuDari(it.jendela.selesai, j, jb) + (it.jendela.tambahMenit ?? 0) * MENIT;
          if (akhir <= mulai) akhir += 86_400_000;
          // Jendela yang dimulai tepat saat shalat wajib digabung dengan pesan shalat itu (1 menit setelahnya).
          const w = mulai + MENIT;
          if (!grup.has(w)) grup.set(w, []);
          grup.get(w).push({ id: it.id, judul: it.judul, hari, nilai: nilaiSekaliKetuk(it), sampai: jamMenit(tz, akhir) });
        }
        for (const [w, cs] of grup) baris.push([w, { j: '⏰ Waktunya amalan', cs }]);
      }
    }
    if (a.malam) {
      const [jm, mn] = a.malam.split(':').map(Number);
      baris.push([epochLokal(tz, hari, jm, mn), { t: 'malam' }]);
    }
  }

  const masaDepan = baris.filter(([w]) => w > kini);
  const stmt = [env.DB.prepare("DELETE FROM pengingat WHERE chat = ? AND sumber = 'bot'").bind(P.chat)];
  for (const [w, isi] of masaDepan) stmt.push(env.DB.prepare("INSERT INTO pengingat (chat, w, sumber, isi) VALUES (?, ?, 'bot', ?)").bind(P.chat, w, await kunci(P.k, isi)));
  await env.DB.batch(stmt);
  // Buat ulang ±12 jam sebelum jadwal habis (atau besok pagi bila tidak ada apa-apa).
  await setJadwalSampai(env, P.chat, epochLokal(tz, geserHari(hariIni, 2)) - 12 * 3_600_000);
}

/** Tandai jadwal pengguna perlu dibuat ulang (setelah ganti lokasi/pengaturan/habit). */
export async function segarkanJadwal(env, P) {
  await buatJadwalBot(env, P);
}

/** Simpan pengingat kiriman situs (bentuk lama: {w, j, i, u?, c?}). */
export async function simpanJadwalWeb(env, P, daftar) {
  const stmt = [env.DB.prepare("DELETE FROM pengingat WHERE chat = ? AND sumber = 'web'").bind(P.chat)];
  for (const p of daftar) stmt.push(env.DB.prepare("INSERT INTO pengingat (chat, w, sumber, isi) VALUES (?, ?, 'web', ?)").bind(P.chat, p.w, await kunci(P.k, p)));
  await env.DB.batch(stmt);
}

// ---------- Ringkasan malam ----------

export async function ringkasanMalam(env, P) {
  const tz = P.profil.lokasi?.tz ?? 7;
  const hariIni = kunciHari(tz);
  const items = await ambilItem(env, P);
  const log = await ambilLog(env, P, hariIni, 1);
  const r = ringkasHari(items, log[hariIni]);
  const belum = items.map((it, i) => ({ it, i })).filter(({ it }) => !selesai(it, log[hariIni]?.[it.id]));
  const keu = await ambilKeu(env, P);
  const rb = ringkasBulan(await trxBulan(env, P, hariIni.slice(0, 7)), keu);
  let teks = `<b>🌙 Ringkasan hari ini</b>\n\n✅ Habit ${r.selesai}/${r.total} · <b>${r.persen}%</b>\n<code>${bilah(r.persen, 14)}</code>\n`;
  teks += r.persen === 100 ? '🎉 Sempurna! Semua kebiasaan selesai.\n' : r.persen >= 80 ? '👍 Konsisten! Runtunan tetap terjaga.\n' : `Belum: ${belum.slice(0, 6).map(({ it }) => esc(it.judul)).join(', ')}${belum.length > 6 ? ', …' : ''}\n`;
  const sembunyi = P.profil.atur.sembunyi;
  teks += `\n💸 Keluar hari ini ${sembunyi ? 'Rp•••' : rupiah(rb.perHari.get(hariIni) ?? 0)} · bulan ini ${sembunyi ? 'Rp•••' : rupiah(rb.keluar)}\n`;
  const besok = geserHari(hariIni, 1);
  const s = sunnahPada(besok, P.profil.atur.hijriah);
  if (s.length) teks += `\n${s[0][0]} Besok: <b>${s.map((x) => x[1]).join(' + ')}</b>. Jangan lupa niat & sahur.\n`;
  const saran = saranMurajaah(await ambilIbadah(env, P), hariIni, 1);
  if (saran.length) teks += `📖 Belum murajaah: ${surah(saran[0])?.[1]}\n`;
  teks += '\n<i>Lupa mencatat pengeluaran? Ketik saja, misal</i> <code>20rb parkir</code>.';
  const tombol = belum.filter(({ it }) => it.jenis !== 'hitung').slice(0, 4).map(({ it, i }) => [[`✓ ${it.judul}`.slice(0, 32), `h:t:${i}:0:0:m`]]);
  return { teks, papan: papan([...tombol, [['✅ Buka habit', 'h:l:0:0'], ['📊 Grafik', 'g:h7']]]) };
}

/** Rapor pekan yang berakhir hari ini (lokal). */
export async function raporPengguna(env, P) {
  const tz = P.profil.lokasi?.tz ?? 7;
  const akhir = kunciHari(tz);
  const bulan = [...new Set([0, 13].map((n) => geserHari(akhir, -n).slice(0, 7)))];
  const [items, log, keu, ...trx] = await Promise.all([ambilItem(env, P), ambilLog(env, P, akhir, 14), ambilKeu(env, P), ...bulan.map((b) => trxBulan(env, P, b))]);
  const teks = pesanRapor(hitungRapor(items, log, trx.flat(), keu, akhir), { sembunyi: P.profil.atur.sembunyi });
  return { teks, papan: papan([[['📊 Grafik habit', 'g:h7'], ['✅ Habit', 'h:l:0:0']]]) };
}

// ---------- Cron ----------

async function kirimSatu(env, P, isi, sumber) {
  const situs = env.ALAMAT_SITUS ?? '';
  if (isi.t === 'sebelum') {
    const tz = P.profil.lokasi?.tz ?? 7;
    return kirim(env, P.chat, `<b>⏳ 15 menit lagi ${esc(isi.n)}</b>
Bersiap: wudhu, rapikan pakaian, dan tinggalkan pekerjaan sejenak.${P.profil.lokasi ? `
📍 ${esc(P.profil.lokasi.nama)} · ${jamMenit(tz, Date.now() + 15 * MENIT)}` : ''}`, { reply_markup: papan([[['🕌 Jadwal', 's:h:0']]]) });
  }
  if (isi.t === 'kalender') {
    const e = kalenderBesok(kunciHari(P.profil.lokasi?.tz ?? 7), P.profil.atur.hijriah ?? 0).find((x) => x.id === isi.id);
    if (!e) return { ok: true };
    const r = pesanKalender(e, env.ALAMAT_SITUS);
    return kirim(env, P.chat, r.teks, { reply_markup: papan(r.tombol) });
  }
  if (isi.t === 'rapor') {
    const r = await raporPengguna(env, P);
    return kirim(env, P.chat, r.teks, { reply_markup: r.papan });
  }
  if (isi.t === 'jumat') {
    const r = pesanJumat(isi.k, situs);
    return kirim(env, P.chat, r.teks, r.tombol.length ? { reply_markup: papan(r.tombol) } : {});
  }
  if (isi.t === 'pagi') {
    const r = pesanPagi(isi, kunciHari(P.profil.lokasi?.tz ?? 7), situs);
    if (!r.teks) return { ok: true };
    return kirim(env, P.chat, r.teks, r.tombol.length ? { reply_markup: papan(r.tombol) } : {});
  }
  if (isi.t === 'malam') {
    const r = await ringkasanMalam(env, P);
    return kirim(env, P.chat, r.teks, { reply_markup: r.papan });
  }
  if (isi.cs) {
    const tz = P.profil.lokasi?.tz ?? 7;
    const items = await ambilItem(env, P);
    const log = await ambilLog(env, P, kunciHari(tz), 2);
    const belum = isi.cs.filter((c) => {
      const it = items.find((x) => x.id === c.id);
      return it && !selesai(it, log[c.hari]?.[c.id]);
    });
    if (!belum.length) return { ok: true };
    const teks = `<b>${esc(isi.j)}</b>\n${belum.map((c) => `• ${esc(c.judul)} (sampai ${c.sampai})`).join('\n')}`;
    const tombol = belum.map((c) => [[c.nilai === null ? `✏️ ${c.judul}` : `✅ ${c.judul}`, c.nilai === null ? `h:c:${items.findIndex((x) => x.id === c.id)}:0` : `r:s:${c.id}:${c.hari}`]]);
    return kirim(env, P.chat, teks, { reply_markup: papan(tombol) });
  }
  // Pengingat situs (bentuk lama) atau shalat wajib
  const baris = [];
  if (isi.c) {
    const items = await ambilItem(env, P);
    const log = await ambilLog(env, P, isi.c.hari, 1);
    const it = items.find((x) => x.id === isi.c.id);
    if (it && selesai(it, log[isi.c.hari]?.[it.id])) return { ok: true };
    baris.push([['✅ Sudah', `r:s:${isi.c.id}:${isi.c.hari}`]]);
  }
  if (isi.u) baris.push([['Buka di situs', { url: isi.u }]]);
  if (isi.s) baris.push([['🕌 Jadwal', 's:h:0'], ['✅ Habit', 'h:l:0:0']]);
  return kirim(env, P.chat, `<b>${esc(isi.j)}</b>${isi.i ? `\n${esc(isi.i)}` : ''}`, baris.length ? { reply_markup: papan(baris) } : {});
}

export async function jalankanCron(env, waktuCron) {
  const { results } = await env.DB.prepare('SELECT id, chat, isi, sumber FROM pengingat WHERE w > ? AND w <= ? ORDER BY w').bind(waktuCron - MENIT, waktuCron).all();
  const perChat = new Map();
  for (const r of results) {
    if (!perChat.has(r.chat)) perChat.set(r.chat, []);
    perChat.get(r.chat).push(r);
  }
  await Promise.all(
    [...perChat.entries()].map(async ([chat, rs]) => {
      const P = await muatPengguna(env, chat);
      if (!P) return;
      for (const r of rs) {
        try {
          const hasil = await kirimSatu(env, P, await buka(P.k, r.isi), r.sumber);
          if (hasil && !hasil.ok && hasil.error_code === 403) {
            // Pengguna memblokir bot: hentikan pengingat (data tetap, bisa dihapus dengan /hapusdata).
            await env.DB.prepare('DELETE FROM pengingat WHERE chat = ?').bind(chat).run();
            await setJadwalSampai(env, chat, SAMPAI_JAUH);
            return;
          }
        } catch (e) {
          console.error('pengingat', chat, e);
        }
      }
    }),
  );
  await env.DB.prepare('DELETE FROM pengingat WHERE w <= ?').bind(waktuCron).run();

  // Buat jadwal untuk beberapa pengguna yang jadwalnya hampir habis (dibatasi supaya hemat CPU).
  const { results: perlu } = await env.DB.prepare('SELECT chat FROM pengguna WHERE jadwal_sampai < ? ORDER BY jadwal_sampai LIMIT 5').bind(Date.now()).all();
  for (const { chat } of perlu) {
    try {
      const P = await muatPengguna(env, chat);
      if (P) await buatJadwalBot(env, P);
    } catch (e) {
      console.error('jadwal', chat, e);
      await setJadwalSampai(env, chat, Date.now() + 3_600_000);
    }
  }
}

export { tg, kunciPengguna };
