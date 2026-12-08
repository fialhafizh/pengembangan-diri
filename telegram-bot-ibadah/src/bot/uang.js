// Layar Keuangan: catat dari kalimat (langsung tersimpan, lalu bisa dikoreksi), saldo, ringkasan, riwayat, dompet.
import { simpanProfil } from '../inti/db.js';
import { esc, papan } from '../inti/tg.js';
import { geserHari, kunciBulan, kunciHari, lokal, namaBulan, tanggalPendek } from '../inti/waktu.js';
import {
  ambilKeu, bacaKalimat, bacaNominal, dompetBaru, hapusTrx, PILIHAN_DOMPET, ringkasBulan, ringkasRupiah, rupiah, saldoDompet, semuaTrx,
  simpanKeu, tambahTrx, trxBulan, ubahTrx, waktuLokal,
} from '../ranah/uang.js';
import { bilah, garis } from './umum.js';

const tz = (P) => P.profil.lokasi?.tz ?? 7;
const waktuSekarang = (P) => waktuLokal(P);
const kat = (keu, id) => keu.kategori.find((k) => k.id === id) ?? { nama: 'Lainnya', ikon: '📦' };
const dom = (keu, id) => keu.dompet.find((d) => d.id === id) ?? { nama: '?', ikon: '👛' };
const dompetUtama = (keu, P) => keu.dompet.find((d) => d.id === P.profil.dompetUtama && !d.arsip) ?? keu.dompet.find((d) => !d.arsip) ?? keu.dompet[0];

function kartu(x, keu, ringkas, hariIniKeluar) {
  const masuk = x.jenis === 'masuk';
  return `<b>✅ Tercatat</b>
${masuk ? '💰 Pemasukan' : '💸 Pengeluaran'} <b>${rupiah(x.jumlah)}</b>
${kat(keu, x.kategoriId).ikon} ${esc(kat(keu, x.kategoriId).nama)} · ${dom(keu, x.dompetId).ikon} ${esc(dom(keu, x.dompetId).nama)}${x.catatan ? `\n📝 ${esc(x.catatan)}` : ''}
${garis}
Hari ini keluar ${rupiah(hariIniKeluar)}
Bulan ini: masuk ${rupiah(ringkas.masuk)} · keluar ${rupiah(ringkas.keluar)}`;
}

const papanTrx = (kb, id) =>
  papan([
    [['🏷 Kategori', `k:c:${kb}:${id}`], ['👛 Dompet', `k:d:${kb}:${id}`]],
    [['🔁 Masuk/Keluar', `k:j:${kb}:${id}`], ['↩️ Batalkan', `k:x:${kb}:${id}`]],
    [['💸 Ringkasan bulan ini', 'k:m:0']],
  ]);

async function tampilTrx(env, P, x) {
  const keu = await ambilKeu(env, P);
  const kb = x.waktu.slice(0, 7);
  const daftar = await trxBulan(env, P, kb);
  const r = ringkasBulan(daftar, keu);
  return { teks: kartu(x, keu, r, r.perHari.get(kunciHari(tz(P))) ?? 0), papan: papanTrx(kb, x.id) };
}

/** Coba baca kalimat sebagai transaksi. null bila bukan. */
export async function catatDariTeks(env, P, teks) {
  const keu = await ambilKeu(env, P);
  const r = bacaKalimat(teks, keu.kategori, keu.dompet);
  if (!r) return null;
  const x = await tambahTrx(env, P, { ...r, dompetId: r.dompetId ?? dompetUtama(keu, P).id }, waktuSekarang(P));
  return tampilTrx(env, P, x);
}

export async function layarPilihKategori(env, P, kb, id) {
  const keu = await ambilKeu(env, P);
  const x = (await trxBulan(env, P, kb)).find((t) => t.id === id);
  if (!x) return { teks: 'Transaksi tidak ditemukan.' };
  const pilihan = keu.kategori.map((k, i) => ({ k, i })).filter(({ k }) => k.jenis === x.jenis && !k.arsip && !k.sistem);
  const baris = [];
  for (let i = 0; i < pilihan.length; i += 2) baris.push(pilihan.slice(i, i + 2).map(({ k, i: j }) => [`${k.ikon} ${k.nama}`, `k:cs:${kb}:${id}:${j}`]));
  return { teks: `<b>🏷 Pilih kategori</b> untuk ${rupiah(x.jumlah)}${x.catatan ? ` (${esc(x.catatan)})` : ''}:`, papan: papan([...baris, [['⬅️ Kembali', `k:v:${kb}:${id}`]]]) };
}

export async function layarPilihDompet(env, P, kb, id) {
  const keu = await ambilKeu(env, P);
  const baris = keu.dompet.map((d, i) => ({ d, i })).filter(({ d }) => !d.arsip).map(({ d, i }) => [[`${d.ikon} ${d.nama}`, `k:ds:${kb}:${id}:${i}`]]);
  return { teks: '<b>👛 Pilih dompet</b>', papan: papan([...baris, [['➕ Tambah dompet', 'k:w'], ['⬅️ Kembali', `k:v:${kb}:${id}`]]]) };
}

export async function lihatTrx(env, P, kb, id) {
  const x = (await trxBulan(env, P, kb)).find((t) => t.id === id);
  return x ? tampilTrx(env, P, x) : { teks: 'Transaksi tidak ditemukan (mungkin sudah dihapus).' };
}

export async function setKategori(env, P, kb, id, i) {
  const keu = await ambilKeu(env, P);
  const x = await ubahTrx(env, P, kb, id, { kategoriId: keu.kategori[i]?.id });
  return x ? tampilTrx(env, P, x) : { teks: 'Transaksi tidak ditemukan.' };
}
export async function setDompet(env, P, kb, id, i) {
  const keu = await ambilKeu(env, P);
  if (!keu.dompet[i]) return { teks: 'Dompet tidak ditemukan.' };
  P.profil.dompetUtama = keu.dompet[i].id; // dompet terakhir dipakai jadi bawaan berikutnya
  await simpanProfil(env, P);
  const x = await ubahTrx(env, P, kb, id, { dompetId: keu.dompet[i].id });
  return x ? tampilTrx(env, P, x) : { teks: 'Transaksi tidak ditemukan.' };
}
export async function balikJenis(env, P, kb, id) {
  const x0 = (await trxBulan(env, P, kb)).find((t) => t.id === id);
  if (!x0 || x0.jenis === 'pindah') return { teks: 'Transaksi tidak ditemukan.' };
  const jenis = x0.jenis === 'masuk' ? 'keluar' : 'masuk';
  const x = await ubahTrx(env, P, kb, id, { jenis, kategoriId: jenis === 'masuk' ? 'lain-masuk' : 'lain-keluar' });
  return tampilTrx(env, P, x);
}
export async function batalkan(env, P, kb, id) {
  const ok = await hapusTrx(env, P, kb, id);
  return { teks: ok ? '↩️ Transaksi dibatalkan dan dihapus.' : 'Sudah tidak ada.', papan: papan([[['💸 Keuangan', 'k:m:0']]]) };
}

// ---------- Ringkasan ----------

export async function layarKeuangan(env, P, geser = 0) {
  const keu = await ambilKeu(env, P);
  const hariIni = kunciHari(tz(P));
  const kb = kunciBulan(geserBulan(hariIni, geser));
  const semua = await semuaTrx(env, P);
  const saldo = saldoDompet(keu.dompet, semua);
  const total = keu.dompet.filter((d) => !d.arsip && d.ikutTotal !== false).reduce((s, d) => s + (saldo[d.id] ?? 0), 0);
  const daftar = semua.filter((x) => x.waktu.startsWith(kb));
  const r = ringkasBulan(daftar, keu);
  const lalu = ringkasBulan(semua.filter((x) => x.waktu.startsWith(kunciBulan(geserBulan(hariIni, geser - 1)))), keu);
  const sembunyi = P.profil.atur.sembunyi;
  const rp = (n) => (sembunyi ? 'Rp•••' : rupiah(n));

  let teks = `<b>💸 Keuangan · ${namaBulan(kb)}</b>\n${garis}\n`;
  teks += `👛 Saldo semua dompet: <b>${rp(total)}</b>\n`;
  teks += keu.dompet.filter((d) => !d.arsip).map((d) => `   ${d.ikon} ${esc(d.nama)}: ${rp(saldo[d.id] ?? 0)}`).join('\n');
  teks += `\n\n💰 Masuk: <b>${rp(r.masuk)}</b>\n💸 Keluar: <b>${rp(r.keluar)}</b>\n⚖️ Selisih: <b>${rp(r.masuk - r.keluar)}</b>\n`;
  if (geser === 0) teks += `📅 Hari ini keluar: ${rp(r.perHari.get(hariIni) ?? 0)}\n`;
  if (lalu.keluar > 0) {
    const beda = Math.round(((r.keluar - lalu.keluar) / lalu.keluar) * 100);
    teks += `${beda > 0 ? '📈' : '📉'} Pengeluaran ${beda > 0 ? 'naik' : 'turun'} ${Math.abs(beda)}% dari bulan sebelumnya\n`;
  }
  if (r.perKategori.length) {
    teks += `\n<b>Pengeluaran terbesar:</b>\n`;
    teks += r.perKategori.slice(0, 5).map((k) => {
      const p = r.keluar ? Math.round((k.n / r.keluar) * 100) : 0;
      return `${k.ikon} ${esc(k.nama)}\n<code>${bilah(p, 10)}</code> ${p}% · ${sembunyi ? '•••' : ringkasRupiah(k.n)}`;
    }).join('\n');
  } else teks += '\n<i>Belum ada pengeluaran bulan ini. Ketik misalnya</i> <code>25rb makan siang</code>.';
  teks += `\n\n${daftar.length} transaksi bulan ini.`;
  return {
    teks,
    papan: papan([
      [['📜 Riwayat', `k:h:${kb}:0`], ['👛 Dompet', 'k:wl']],
      [['📊 Per kategori', `g:kk:${kb}`], ['📈 Harian', `g:kh:${kb}`], ['💹 Arus kas', 'g:ka']],
      [['◀️ Bulan lalu', `k:m:${geser - 1}`], ...(geser < 0 ? [['Bulan berikut ▶️', `k:m:${geser + 1}`]] : [])],
      [[sembunyi ? '👁 Tampilkan angka' : '🙈 Sembunyikan angka', `k:sb:${geser}`]],
    ]),
  };
}

export function geserBulan(hari, n) {
  const [y, m] = hari.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 10);
}

export async function layarRiwayat(env, P, kb, hal = 0) {
  const keu = await ambilKeu(env, P);
  const daftar = [...(await trxBulan(env, P, kb))].sort((a, b) => b.waktu.localeCompare(a.waktu));
  const per = 8;
  const isi = daftar.slice(hal * per, hal * per + per);
  let teks = `<b>📜 Riwayat ${namaBulan(kb)}</b> (${daftar.length})\n<i>Ketuk transaksi untuk mengubah atau membatalkan.</i>\n`;
  if (!daftar.length) teks += '\nBelum ada transaksi.';
  const baris = isi.map((x) => {
    const tanda = x.jenis === 'masuk' ? '+' : x.jenis === 'pindah' ? '⇄' : '−';
    return [[`${tanggalPendek(x.waktu.slice(0, 10))} ${tanda}${ringkasRupiah(x.jumlah)} ${kat(keu, x.kategoriId).ikon} ${x.catatan || kat(keu, x.kategoriId).nama}`.slice(0, 60), `k:v:${kb}:${x.id}`]];
  });
  const nav = [];
  if (hal > 0) nav.push(['⬅️', `k:h:${kb}:${hal - 1}`]);
  if ((hal + 1) * per < daftar.length) nav.push(['➡️', `k:h:${kb}:${hal + 1}`]);
  return { teks, papan: papan([...baris, nav, [['⬅️ Keuangan', 'k:m:0']]]) };
}

// ---------- Dompet ----------

export async function layarDompet(env, P) {
  const keu = await ambilKeu(env, P);
  const saldo = saldoDompet(keu.dompet, await semuaTrx(env, P));
  const teks = `<b>👛 Dompet</b>\n${keu.dompet.filter((d) => !d.arsip).map((d) => `${d.ikon} ${esc(d.nama)}: <b>${rupiah(saldo[d.id] ?? 0)}</b>${d.id === dompetUtama(keu, P).id ? ' ⭐' : ''}`).join('\n')}\n\n⭐ = dompet bawaan saat mencatat. Ketuk dompet untuk menjadikannya bawaan.`;
  return {
    teks,
    papan: papan([
      ...keu.dompet.map((d, i) => ({ d, i })).filter(({ d }) => !d.arsip).map(({ d, i }) => [[`${d.ikon} ${d.nama}`, `k:wu:${i}`]]),
      [['➕ Tambah dompet', 'k:w'], ['⬅️ Keuangan', 'k:m:0']],
    ]),
  };
}

export async function jadikanUtama(env, P, i) {
  const keu = await ambilKeu(env, P);
  if (keu.dompet[i]) {
    P.profil.dompetUtama = keu.dompet[i].id;
    await simpanProfil(env, P);
  }
  return layarDompet(env, P);
}

export async function layarTambahDompet(env, P) {
  const keu = await ambilKeu(env, P);
  const ada = new Set(keu.dompet.map((d) => d.nama.toLowerCase()));
  const pil = PILIHAN_DOMPET.map((p, i) => ({ p, i })).filter(({ p }) => !ada.has(p[0].toLowerCase()));
  const baris = [];
  for (let i = 0; i < pil.length; i += 3) baris.push(pil.slice(i, i + 3).map(({ p, i: j }) => [`${p[2]} ${p[0]}`, `k:wp:${j}`]));
  return { teks: '<b>➕ Tambah dompet</b>\nPilih, atau ketik nama dompet lain (misal <code>Jago</code>):', papan: papan([...baris, [['⬅️ Kembali', 'k:wl']]]), langkah: { jenis: 'dompetNama' } };
}

export async function mulaiDompet(env, P, nama, jenis = 'lainnya', ikon = '👛', warna = '#475569') {
  P.profil.langkah = { jenis: 'saldoAwal', nama: nama.slice(0, 24), jenisDompet: jenis, ikon, warna };
  await simpanProfil(env, P);
  return { teks: `Berapa saldo <b>${esc(nama)}</b> sekarang? Ketik angkanya (misal <code>250rb</code>), atau <code>0</code>.` };
}

export async function lanjutSaldoAwal(env, P, teks) {
  const l = P.profil.langkah;
  const n = teks.trim() === '0' ? { jumlah: 0 } : bacaNominal(teks) ?? (/^\d+$/.test(teks.trim()) ? { jumlah: Number(teks.trim()) } : null);
  if (!n) return { teks: 'Ketik saldo berupa angka, misal <code>250rb</code> atau <code>0</code>.' };
  const keu = await ambilKeu(env, P);
  const id = `w-${Date.now().toString(36)}`;
  keu.dompet = [...keu.dompet, dompetBaru(l.nama, l.jenisDompet, l.ikon, l.warna, n.jumlah, keu.dompet.length, id)];
  await simpanKeu(env, P, keu);
  P.profil.langkah = null;
  await simpanProfil(env, P);
  return { teks: `✅ Dompet <b>${esc(l.nama)}</b> ditambahkan dengan saldo ${rupiah(n.jumlah)}.\nSebut namanya saat mencatat, misal <code>20rb bensin ${esc(l.nama.toLowerCase())}</code>.`, papan: papan([[['👛 Dompet', 'k:wl'], ['💸 Keuangan', 'k:m:0']]]) };
}

export const pilihanDompet = (i) => PILIHAN_DOMPET[i];
export const kunciHariIni = (P) => kunciHari(tz(P));
export { geserHari };
