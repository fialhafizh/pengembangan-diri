// Layar Habit: centang sekali ketuk, penghitung, kelola daftar.
import { simpanProfil } from '../inti/db.js';
import { esc, papan } from '../inti/tg.js';
import { geserHari, jamMenit, tanggalPanjang } from '../inti/waktu.js';
import { ambilItem, ambilLog, labelNilai, ringkasHari, SARAN, selesai, simpanItem, simpanNilai, statusJendela, statistik, hariIniDari } from '../ranah/habit.js';
import { bilah } from './umum.js';

const PER_HAL = 8;

export async function layarHabit(env, P, off = 0, hal = 0) {
  const hariIni = hariIniDari(P);
  const hari = geserHari(hariIni, off);
  const items = await ambilItem(env, P);
  const log = await ambilLog(env, P, hariIni, 30);
  const r = ringkasHari(items, log[hari]);
  const st = statistik(items, log, hariIni, 30);
  const w = Date.now();
  const lok = P.profil.lokasi;
  const halMaks = Math.max(0, Math.ceil(items.length / PER_HAL) - 1);
  hal = Math.min(Math.max(0, hal), halMaks);

  let aktif = [];
  if (off === 0 && lok) {
    aktif = items
      .map((it, i) => ({ it, i, s: statusJendela(it, lok, hari, w, P.profil.metode) }))
      .filter((x) => x.s.tipe === 'aktif' && !selesai(x.it, log[hari]?.[x.it.id]));
  }
  const judulHari = off === 0 ? 'Hari ini' : off === -1 ? 'Kemarin' : tanggalPanjang(hari);
  let teks = `<b>✅ Habit · ${judulHari}</b>\n${off === 0 ? tanggalPanjang(hari) : ''}\n\n`;
  teks += `<b>${r.selesai}/${r.total}</b> selesai · <b>${r.persen}%</b>\n${bilah(r.persen, 14)}\n`;
  teks += `🔥 Runtunan ≥80%: <b>${st.rantai} hari</b> · rata-rata 7 hari ${st.rata7}%\n`;
  if (aktif.length) {
    teks += `\n⏳ <b>Waktunya sekarang:</b>\n${aktif.map((x) => `• ${esc(x.it.judul)} (sampai ${jamMenit(lok.tz, x.s.selesai)})`).join('\n')}\n`;
  }
  teks += `\n<i>Ketuk untuk mencentang. Item berangka dibuka untuk diisi.</i>`;

  const idAktif = new Set(aktif.map((x) => x.i));
  const baris = items.slice(hal * PER_HAL, hal * PER_HAL + PER_HAL).map((it, j) => {
    const i = hal * PER_HAL + j;
    const v = log[hari]?.[it.id];
    return [[`${labelNilai(it, v)}  ${it.judul}${idAktif.has(i) ? ' ⏳' : ''}`, it.jenis === 'hitung' ? `h:c:${i}:${off}` : `h:t:${i}:${off}:${hal}`]];
  });
  const nav = [];
  if (hal > 0) nav.push(['⬅️', `h:l:${off}:${hal - 1}`]);
  if (halMaks > 0) nav.push([`${hal + 1}/${halMaks + 1}`, `h:l:${off}:${hal}`]);
  if (hal < halMaks) nav.push(['➡️', `h:l:${off}:${hal + 1}`]);
  const hariNav = [];
  if (off > -6) hariNav.push(['◀️ Sebelumnya', `h:l:${off - 1}:0`]);
  if (off < 0) hariNav.push([off === -1 ? 'Hari ini ▶️' : 'Berikutnya ▶️', `h:l:${off + 1}:0`]);
  return {
    teks,
    papan: papan([...baris, nav, hariNav, [['⚙️ Kelola habit', 'h:k'], ['📊 Grafik', 'g:h7']]]),
  };
}

/** Centang/rakaat: satu ketukan. Rakaat beberapa pilihan berputar: kosong → pilihan 1 → 2 → … → kosong. */
export async function ketukHabit(env, P, i, off) {
  const items = await ambilItem(env, P);
  const it = items[i];
  if (!it) return 'Item tidak ditemukan';
  const hari = geserHari(hariIniDari(P), off);
  const log = await ambilLog(env, P, hari, 1);
  const v = log[hari]?.[it.id];
  let baru;
  if (it.jenis === 'centang') baru = v === true ? false : true;
  else {
    const pil = it.pilihan?.length ? it.pilihan : [2];
    const idx = pil.indexOf(v);
    baru = idx < 0 ? pil[0] : idx + 1 < pil.length ? pil[idx + 1] : 0;
  }
  await simpanNilai(env, P, hari, it.id, baru);
  if (it.jenis === 'centang') return baru ? `✅ ${it.judul}` : `Dibatalkan: ${it.judul}`;
  return baru ? `✅ ${it.judul}: ${baru} rakaat` : `Dibatalkan: ${it.judul}`;
}

export async function layarHitung(env, P, i, off) {
  const items = await ambilItem(env, P);
  const it = items[i];
  if (!it) return { teks: 'Item tidak ditemukan.', papan: papan([[['⬅️ Kembali', 'h:l:0:0']]]) };
  const hari = geserHari(hariIniDari(P), off);
  const log = await ambilLog(env, P, hari, 1);
  const v = typeof log[hari]?.[it.id] === 'number' ? log[hari][it.id] : 0;
  const t = it.target ?? 0;
  const s = it.satuan ? ` ${it.satuan}` : '';
  const l = it.langkah ?? (t >= 1000 ? 250 : t >= 100 ? 10 : 1);
  const persen = t ? Math.round((v / t) * 100) : 0;
  const teks = `<b>🔢 ${esc(it.judul)}</b>\n\n<b>${v.toLocaleString('id-ID')}</b> / ${t.toLocaleString('id-ID')}${s}\n${bilah(persen, 14)} ${persen}%\n\n${v >= t ? '🎉 Target tercapai!' : `Kurang ${(t - v).toLocaleString('id-ID')}${s}.`}\n<i>Tekan tombol atau ketik angkanya langsung.</i>`;
  return {
    teks,
    papan: papan([
      [[`+${l}`, `h:p:${i}:${off}:${l}`], [`+${l * 2}`, `h:p:${i}:${off}:${l * 2}`], [`+${l * 5}`, `h:p:${i}:${off}:${l * 5}`]],
      [[`−${l}`, `h:p:${i}:${off}:${-l}`], ['🎯 Penuhi target', `h:p:${i}:${off}:t`], ['0', `h:p:${i}:${off}:z`]],
      [['⬅️ Kembali ke habit', `h:l:${off}:${Math.floor(i / PER_HAL)}`]],
    ]),
    langkah: { jenis: 'hitung', i, off },
  };
}

export async function ubahHitung(env, P, i, off, delta) {
  const items = await ambilItem(env, P);
  const it = items[i];
  if (!it) return;
  const hari = geserHari(hariIniDari(P), off);
  const log = await ambilLog(env, P, hari, 1);
  const v = typeof log[hari]?.[it.id] === 'number' ? log[hari][it.id] : 0;
  const baru = delta === 't' ? it.target ?? v : delta === 'z' ? 0 : Math.max(0, v + Number(delta));
  await simpanNilai(env, P, hari, it.id, baru);
  return baru;
}

// ---------- Kelola ----------

export async function layarKelola(env, P) {
  const items = await ambilItem(env, P);
  const teks = `<b>⚙️ Kelola habit</b>\n${items.length} kebiasaan. Ketuk 🗑 untuk menghapus.\n\n<i>Daftar ini sama dengan Habit Tracker di situs bila situs terhubung.</i>`;
  return {
    teks,
    papan: papan([
      ...items.slice(0, 30).map((it, i) => [[`🗑 ${it.judul}`, `h:x:${i}`]]),
      [['➕ Dari saran', 'h:a'], ['✍️ Tulis sendiri', 'h:n']],
      [['⬅️ Kembali', 'h:l:0:0']],
    ]),
  };
}

export async function layarSaran(env, P) {
  const items = await ambilItem(env, P);
  const ada = new Set(items.map((x) => x.id));
  const pilihan = SARAN.map((s, i) => ({ s, i })).filter((x) => !ada.has(x.s.id));
  return {
    teks: '<b>➕ Tambah dari saran</b>\nPilih kebiasaan yang ingin dilacak:',
    papan: papan([...pilihan.map(({ s, i }) => [[`${s.judul}${s.target ? ` (${s.target} ${s.satuan})` : ''}`, `h:s:${i}`]]), [['⬅️ Kembali', 'h:k']]]),
  };
}

export async function tambahSaran(env, P, i) {
  const s = SARAN[i];
  const items = await ambilItem(env, P);
  if (!s || items.some((x) => x.id === s.id)) return 'Sudah ada';
  await simpanItem(env, P, [...items, s]);
  return `Ditambahkan: ${s.judul}`;
}

export async function hapusItem(env, P, i) {
  const items = await ambilItem(env, P);
  if (!items[i]) return 'Tidak ditemukan';
  const nama = items[i].judul;
  await simpanItem(env, P, items.filter((_, j) => j !== i));
  return `Dihapus: ${nama}`;
}

/** Langkah percakapan "tulis sendiri": nama → jenis → (target). */
export async function lanjutHabitBaru(env, P, teks) {
  const l = P.profil.langkah;
  if (l.jenis === 'habitBaru') {
    const judul = teks.trim().slice(0, 40);
    if (judul.length < 2) return { teks: 'Nama terlalu pendek. Ketik nama kebiasaannya, misal <code>Baca Al-Mulk</code>.' };
    P.profil.langkah = { jenis: 'habitJenis', judul };
    await simpanProfil(env, P);
    return {
      teks: `Kebiasaan: <b>${esc(judul)}</b>\nBagaimana cara mencatatnya?`,
      papan: papan([[['✅ Centang (sudah/belum)', 'h:nj:c']], [['🔢 Hitungan dengan target', 'h:nj:h']], [['Batal', 'h:k']]]),
    };
  }
  if (l.jenis === 'habitTarget') {
    const m = /^(\d+)\s*(.*)$/.exec(teks.trim());
    if (!m || Number(m[1]) <= 0) return { teks: 'Ketik target berupa angka, boleh dengan satuan. Contoh: <code>10 halaman</code> atau <code>30 menit</code>.' };
    const target = Math.min(100000, Number(m[1]));
    const satuan = m[2].slice(0, 15) || 'kali';
    const items = await ambilItem(env, P);
    const id = `u-${Date.now().toString(36)}`;
    await simpanItem(env, P, [...items, { id, judul: l.judul, jenis: 'hitung', target, langkah: Math.max(1, Math.round(target / 10)), satuan, jendela: null }]);
    P.profil.langkah = null;
    await simpanProfil(env, P);
    return { teks: `✅ Ditambahkan: <b>${esc(l.judul)}</b> (target ${target} ${esc(satuan)} per hari).`, papan: papan([[['✅ Buka habit', 'h:l:0:0']]]) };
  }
  return null;
}

export async function pilihJenisBaru(env, P, jenis) {
  const l = P.profil.langkah;
  if (!l || l.jenis !== 'habitJenis') return { teks: 'Mulai lagi dari ⚙️ Kelola habit.', papan: papan([[['⚙️ Kelola', 'h:k']]]) };
  if (jenis === 'c') {
    const items = await ambilItem(env, P);
    await simpanItem(env, P, [...items, { id: `u-${Date.now().toString(36)}`, judul: l.judul, jenis: 'centang', jendela: null }]);
    P.profil.langkah = null;
    await simpanProfil(env, P);
    return { teks: `✅ Ditambahkan: <b>${esc(l.judul)}</b>.`, papan: papan([[['✅ Buka habit', 'h:l:0:0']]]) };
  }
  P.profil.langkah = { jenis: 'habitTarget', judul: l.judul };
  await simpanProfil(env, P);
  return { teks: `Berapa target harian <b>${esc(l.judul)}</b>? Ketik angka dan satuannya, misal <code>10 halaman</code>.` };
}
