// Layar Ibadah: dzikir pagi-petang langkah demi langkah, doa harian, puasa sunnah, hadits, hafalan & murajaah.
import DOA from '../data/doa.json';
import DZIKIR from '../data/dzikir.json';
import { esc, papan } from '../inti/tg.js';
import { formatHijriah, geserHari, hijriah, kunciHari, tanggalPendek, NAMA_HARI, hariDalamMinggu } from '../inti/waktu.js';
import { ambilItem, ambilLog, simpanNilai } from '../ranah/habit.js';
import { ambilIbadah, DAFTAR_SURAH, haditsAcak, haditsDariId, larangan, simpanIbadah, sunnahPada, surah, totalAyatHafal, TOTAL_AYAT } from '../ranah/ibadah.js';
import { bilah, garis } from './umum.js';

const hariIni = (P) => kunciHari(P.profil.lokasi?.tz ?? 7);
const potong = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function layarMenuIbadah() {
  return {
    teks: `<b>📿 Ibadah</b>\nPilih yang ingin dibuka:`,
    papan: papan([
      [['🌅 Dzikir pagi', 'i:dz:pagi:0'], ['🌇 Dzikir petang', 'i:dz:petang:0']],
      [['🤲 Doa harian', 'i:doa'], ['🌙 Puasa sunnah', 'i:p']],
      [['📖 Hafalan & murajaah', 'i:hf:0:m'], ['⚠️ Hadits lemah', 'i:hd:acak']],
    ]),
  };
}

// ---------- Dzikir ----------

export async function layarDzikir(env, P, waktu, n) {
  const daftar = DZIKIR[waktu] ?? [];
  const i = Math.min(Math.max(0, n), daftar.length - 1);
  const d = daftar[i];
  const ib = await ambilIbadah(env, P);
  const sudah = (ib.dzikir?.[hariIni(P)] ?? []).includes(waktu);
  let teks = `<b>${waktu === 'pagi' ? '🌅 Dzikir Pagi' : '🌇 Dzikir Petang'}</b> · ${i + 1}/${daftar.length}${sudah ? ' · ✅ selesai hari ini' : ''}\n${garis}\n<b>${esc(d.judul)}</b> (${esc(d.n)}×)\n\n`;
  teks += `${esc(potong(d.arab ?? '', 1500))}\n\n`;
  if (d.latin) teks += `<i>${esc(potong(d.latin, 700))}</i>\n\n`;
  teks += `“${esc(potong(d.arti ?? '', 900))}”\n`;
  if (d.faedah) teks += `\n💡 ${esc(potong(d.faedah, 300))}`;
  if (d.rujukan) teks += `\n📚 ${esc(potong(d.rujukan, 160))}`;
  const nav = [];
  if (i > 0) nav.push(['◀️ Sebelumnya', `i:dz:${waktu}:${i - 1}`]);
  if (i < daftar.length - 1) nav.push(['Berikutnya ▶️', `i:dz:${waktu}:${i + 1}`]);
  return {
    teks: potong(teks, 4000),
    papan: papan([nav, i === daftar.length - 1 || sudah ? [[sudah ? '✅ Sudah dicatat' : '✅ Selesai, catat dzikir', `i:dzs:${waktu}`]] : [['⏭ Lompat ke akhir', `i:dz:${waktu}:${daftar.length - 1}`]], [['⬅️ Menu ibadah', 'i:m']]]),
  };
}

/** Tandai dzikir selesai: dicatat di ibadah dan mencentang habit "Dzikir Pagi/Petang" bila ada. */
export async function selesaiDzikir(env, P, waktu) {
  const hari = hariIni(P);
  const ib = await ambilIbadah(env, P);
  const d = new Set(ib.dzikir?.[hari] ?? []);
  d.add(waktu);
  await simpanIbadah(env, P, { ...ib, dzikir: { ...(ib.dzikir ?? {}), [hari]: [...d] } });
  const items = await ambilItem(env, P);
  const it = items.find((x) => x.id === `dzikir-${waktu}`);
  if (it) await simpanNilai(env, P, hari, it.id, true);
  return `✅ Dzikir ${waktu} dicatat${it ? ' dan habit dicentang' : ''}. Barakallahu fik!`;
}

// ---------- Doa ----------

export function layarKategoriDoa() {
  const baris = [];
  for (let i = 0; i < DOA.kategori.length; i += 2) baris.push(DOA.kategori.slice(i, i + 2).map((k, j) => [`${k.ikon} ${k.judul}`, `i:dk:${i + j}`]));
  return { teks: `<b>🤲 Doa Harian</b>\n${DOA.doa.length} doa dari hadits shahih. Pilih kategori:`, papan: papan([...baris, [['🎲 Doa acak', 'i:dd:acak'], ['⬅️ Menu ibadah', 'i:m']]]) };
}

export function layarDaftarDoa(k) {
  const kat = DOA.kategori[k];
  if (!kat) return layarKategoriDoa();
  const daftar = DOA.doa.map((d, i) => ({ d, i })).filter((x) => x.d.kategori === kat.id);
  return { teks: `<b>${kat.ikon} ${esc(kat.judul)}</b>`, papan: papan([...daftar.map(({ d, i }) => [[potong(d.judul, 55), `i:dd:${i}`]]), [['⬅️ Kategori', 'i:doa']]]) };
}

export function layarDoa(i) {
  const idx = i === 'acak' ? Math.floor(Math.random() * DOA.doa.length) : Number(i);
  const d = DOA.doa[idx];
  if (!d) return layarKategoriDoa();
  const k = DOA.kategori.findIndex((x) => x.id === d.kategori);
  const teks = `<b>🤲 ${esc(d.judul)}</b>\n${d.kapan ? `<i>${esc(d.kapan)}</i>\n` : ''}${garis}\n${esc(d.arab)}\n\n<i>${esc(d.latin ?? '')}</i>\n\n“${esc(d.arti)}”\n\n📚 ${esc(d.rujukan)} · ${esc(d.derajat)}`;
  return { teks: potong(teks, 4000), papan: papan([[['🎲 Doa lain', 'i:dd:acak'], ['⬅️ Daftar', `i:dk:${k}`]]]) };
}

// ---------- Puasa ----------

export function layarPuasa(P) {
  const h0 = hariIni(P);
  const koreksi = P.profil.atur.hijriah;
  const hj = hijriah(h0, koreksi);
  let teks = `<b>🌙 Puasa sunnah 30 hari ke depan</b>\nHari ini ${formatHijriah(hj)}\n${garis}\n`;
  let ada = 0;
  for (let i = 0; i <= 30; i++) {
    const hari = geserHari(h0, i);
    const lar = larangan(hijriah(hari, koreksi));
    const s = sunnahPada(hari, koreksi);
    if (!lar && !s.length) continue;
    ada++;
    const label = i === 0 ? 'Hari ini' : i === 1 ? 'Besok' : `${NAMA_HARI[hariDalamMinggu(hari)]} ${tanggalPendek(hari)}`;
    teks += lar ? `🚫 <b>${label}</b>: ${lar} (haram berpuasa)\n` : `${s[0][0]} <b>${label}</b>: ${s.map((x) => x[1]).join(' + ')}\n`;
  }
  if (!ada) teks += 'Tidak ada jadwal khusus. Puasa sunnah mutlak tetap boleh di hari biasa.\n';
  const s0 = sunnahPada(h0, koreksi)[0] ?? sunnahPada(geserHari(h0, 1), koreksi)[0];
  if (s0) teks += `\n💡 <b>${esc(s0[1])}</b>: ${esc(s0[2])}`;
  teks += `\n\n<i>Tanggal hijriah memakai perhitungan Ummul Qura, bisa berbeda ±1 hari dengan penetapan pemerintah. Atur koreksi di ⚙️ Pengaturan.</i>`;
  return { teks, papan: papan([[['⬅️ Menu ibadah', 'i:m']]]) };
}

// ---------- Hadits lemah ----------

export function layarHadits(id, alamatSitus) {
  const h = id === 'acak' ? haditsAcak() : haditsDariId(id) ?? haditsAcak();
  const teks = `<b>⚠️ Bukan hadits shahih</b>\n${garis}\n“${esc(h.judul)}”\n\n<b>Derajat:</b> ${esc(h.derajat)}\n\n${esc(h.penjelasan)}`;
  return { teks: potong(teks, 4000), papan: papan([[['🎲 Hadits lain', 'i:hd:acak'], ['📖 Selengkapnya', { url: `${alamatSitus}/hadits-lemah/${h.id}` }]], [['⬅️ Menu ibadah', 'i:m']]]) };
}

// ---------- Hafalan ----------

export async function layarHafalan(env, P, hal = 0, mode = 'm') {
  const ib = await ambilIbadah(env, P);
  const h0 = hariIni(P);
  const hafal = new Set(ib.hafal ?? []);
  const hariIniM = new Set(ib.murajaah?.[h0] ?? []);
  let rantai = 0;
  for (let i = 0; i < 400; i++) {
    const hari = geserHari(h0, -i);
    if ((ib.murajaah?.[hari] ?? []).length) rantai++;
    else if (i > 0) break;
  }
  const ayat = totalAyatHafal(ib);
  const persen = Math.round((ayat / TOTAL_AYAT) * 100);
  const per = 10;
  const daftar = DAFTAR_SURAH.slice(hal * per, hal * per + per);
  let teks = `<b>📖 Hafalan Juz 'Amma</b>\n${hafal.size}/${DAFTAR_SURAH.length} surah · ${ayat}/${TOTAL_AYAT} ayat (${persen}%)\n<code>${bilah(persen, 14)}</code>\n🔁 Murajaah hari ini: ${hariIniM.size} surah · runtunan ${rantai} hari\n\n`;
  teks += mode === 'm' ? '<i>Mode murajaah: ketuk surah yang sudah kamu ulang hari ini.</i>' : '<i>Mode tandai hafal: ketuk surah yang sudah kamu hafal.</i>';
  const baris = daftar.map(([no, latin, , jml]) => {
    const tanda = mode === 'm' ? (hariIniM.has(no) ? '🔁' : hafal.has(no) ? '✅' : '▫️') : hafal.has(no) ? '✅' : '▫️';
    return [[`${tanda} ${no}. ${latin} (${jml})`, `i:${mode === 'm' ? 'hm' : 'hh'}:${no}:${hal}`]];
  });
  const halMaks = Math.ceil(DAFTAR_SURAH.length / per) - 1;
  const nav = [];
  if (hal > 0) nav.push(['⬅️', `i:hf:${hal - 1}:${mode}`]);
  nav.push([`${hal + 1}/${halMaks + 1}`, `i:hf:${hal}:${mode}`]);
  if (hal < halMaks) nav.push(['➡️', `i:hf:${hal + 1}:${mode}`]);
  return {
    teks,
    papan: papan([...baris, nav, [[mode === 'm' ? '✏️ Mode tandai hafal' : '🔁 Mode murajaah', `i:hf:${hal}:${mode === 'm' ? 'h' : 'm'}`], ['⬅️ Menu', 'i:m']]]),
  };
}

export async function ketukSurah(env, P, no, mode) {
  const ib = await ambilIbadah(env, P);
  const h0 = hariIni(P);
  if (mode === 'hh') {
    const hafal = new Set(ib.hafal ?? []);
    if (hafal.has(no)) hafal.delete(no);
    else hafal.add(no);
    await simpanIbadah(env, P, { ...ib, hafal: [...hafal].sort((a, b) => a - b) });
    return `${hafal.has(no) ? '✅ Hafal' : 'Dibatalkan'}: ${surah(no)?.[1]}`;
  }
  const m = new Set(ib.murajaah?.[h0] ?? []);
  if (m.has(no)) m.delete(no);
  else m.add(no);
  const hafal = new Set(ib.hafal ?? []);
  hafal.add(no); // yang dimurajaah tentu sudah hafal
  await simpanIbadah(env, P, { ...ib, hafal: [...hafal].sort((a, b) => a - b), murajaah: { ...(ib.murajaah ?? {}), [h0]: [...m] } });
  // Centang habit "Ngaji" (hitung halaman) tidak diubah: berbeda satuan.
  return `${m.has(no) ? '🔁 Murajaah dicatat' : 'Dibatalkan'}: ${surah(no)?.[1]}`;
}

export { ambilLog };
