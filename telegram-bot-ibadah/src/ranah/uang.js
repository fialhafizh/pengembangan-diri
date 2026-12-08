// Catatan keuangan: bentuk data sama dengan versi web (dompet, kategori, transaksi).
// Dokumen: 'keu' = { dompet, kategori }, 'trx:YYYY-MM' = [Transaksi].
import { dok, dokBanyak, kunciDokAwalan, simpanDok, tambahOps } from '../inti/db.js';
import { kunciHari, lokal } from '../inti/waktu.js';

/** 'YYYY-MM-DD HH:mm' waktu lokal pengguna: format yang sama dengan situs (dipakai juga untuk 'diubah'). */
export function waktuLokal(P) {
  const tz = P.profil?.lokasi?.tz ?? 7;
  const l = lokal(tz);
  return `${kunciHari(tz)} ${String(l.j).padStart(2, '0')}:${String(l.mn).padStart(2, '0')}`;
}

const K = (id, jenis, nama, ikon, warna, urutan, sistem = false) => ({ id, jenis, nama, ikon, warna, indukId: null, urutan, arsip: false, sistem });
export const KATEGORI_BAWAAN = () => [
  K('makan', 'keluar', 'Makanan & Minuman', '🍜', '#C2410C', 0),
  K('dapur', 'keluar', 'Belanja Dapur', '🥬', '#65A30D', 1),
  K('transport', 'keluar', 'Transportasi', '🛵', '#1D4ED8', 2),
  K('belanja', 'keluar', 'Belanja', '🛍️', '#DB2777', 3),
  K('tagihan', 'keluar', 'Tagihan & Pulsa', '🧾', '#7C3AED', 4),
  K('hiburan', 'keluar', 'Hiburan', '🎬', '#0E7490', 5),
  K('rumah', 'keluar', 'Rumah', '🏠', '#92400E', 6),
  K('kesehatan', 'keluar', 'Kesehatan', '💊', '#DC2626', 7),
  K('pendidikan', 'keluar', 'Pendidikan', '📚', '#2563EB', 8),
  K('keluarga', 'keluar', 'Keluarga', '👨‍👩‍👧', '#BE185D', 9),
  K('sedekah', 'keluar', 'Sedekah & Zakat', '🤲', '#15803D', 10),
  K('perawatan', 'keluar', 'Perawatan Diri', '💈', '#9333EA', 11),
  K('lain-keluar', 'keluar', 'Lainnya', '📦', '#64748B', 12),
  K('gaji', 'masuk', 'Gaji', '💼', '#15803D', 0),
  K('bonus', 'masuk', 'Bonus & THR', '🎁', '#7C3AED', 1),
  K('hadiah', 'masuk', 'Hadiah', '💝', '#DB2777', 2),
  K('refund', 'masuk', 'Pengembalian Dana', '↩️', '#1D4ED8', 3),
  K('jual', 'masuk', 'Jual Barang', '🏷️', '#B45309', 4),
  K('lain-masuk', 'masuk', 'Lainnya', '💰', '#64748B', 5),
  K('sys-admin', 'keluar', 'Biaya Admin', '🏦', '#475569', 90, true),
  K('sys-penyesuaian', 'keluar', 'Penyesuaian Saldo', '⚖️', '#94A3B8', 91, true),
];

export const PILIHAN_DOMPET = [
  ['Tunai', 'tunai', '💵', '#15803D'], ['BRI', 'bank', '🏦', '#1D4ED8'], ['BCA', 'bank', '🏦', '#1E40AF'], ['Mandiri', 'bank', '🏦', '#0369A1'],
  ['BSI', 'bank', '🏦', '#0F766E'], ['BNI', 'bank', '🏦', '#C2410C'], ['GoPay', 'ewallet', '📱', '#0891B2'], ['OVO', 'ewallet', '📱', '#6D28D9'],
  ['ShopeePay', 'ewallet', '📱', '#EA580C'], ['DANA', 'ewallet', '📱', '#2563EB'], ['Tabungan', 'tabungan', '🐷', '#BE185D'],
];

export const dompetBaru = (nama, jenis, ikon, warna, saldoAwal, urutan, id) => ({
  id, nama, jenis, ikon, warna, saldoAwal, ikutStatistik: true, ikutTotal: true, urutan, arsip: false, dicocokkanPada: null,
});

const idAcak = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);

// ---------- Format ----------

export const rupiah = (n) => `${n < 0 ? '−' : ''}Rp${Math.abs(Math.round(n)).toLocaleString('id-ID')}`;
export function ringkasRupiah(n) {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 1e9) return `${s}${(a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (a >= 1e6) return `${s}${(a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (a >= 1e3) return `${s}${Math.round(a / 1e3).toLocaleString('id-ID')} rb`;
  return `${s}${a}`;
}

// ---------- Membaca kalimat ----------

const KATA_MASUK = /\b(gaji|gajian|terima|diterima|masuk|pemasukan|bonus|thr|dapat|dapet|hadiah|refund|kembalian dana|jual|penjualan|honor|fee|komisi|cashback|transferan)\b/i;
const TEBAK = [
  ['makan', /\b(makan|minum|kopi|ngopi|sarapan|siang|malam|jajan|snack|cemilan|nasi|bakso|mie|ayam|teh|kafe|cafe|resto|warteg|gofood|grabfood|shopeefood|martabak|roti|es)\b/i],
  ['dapur', /\b(sayur|beras|minyak|telur|bumbu|pasar|dapur|galon|gas|gula|ikan|daging|indomaret|alfamart|superindo)\b/i],
  ['transport', /\b(bensin|bbm|pertalite|pertamax|parkir|tol|ojek|ojol|gojek|grab|maxim|angkot|bus|kereta|krl|mrt|tiket|taksi|servis motor|service motor|ban)\b/i],
  ['tagihan', /\b(listrik|pln|token|pulsa|kuota|paket data|internet|wifi|indihome|pdam|air|bpjs|cicilan|angsuran|langganan|netflix|spotify|youtube|iuran|kos|kost|sewa)\b/i],
  ['belanja', /\b(baju|celana|sepatu|tas|shopee|tokopedia|lazada|tiktok shop|belanja|kaos|jaket|hp|charger|aksesoris|laptop|elektronik|gadget|headset)\b/i],
  ['hiburan', /\b(nonton|bioskop|film|game|main|liburan|wisata|rekreasi|konser|karaoke)\b/i],
  ['kesehatan', /\b(obat|dokter|klinik|apotek|rumah sakit|rs|vitamin|periksa|gigi)\b/i],
  ['pendidikan', /\b(buku|kursus|kuliah|sekolah|spp|les|kelas|ujian|ukt|seminar)\b/i],
  ['sedekah', /\b(sedekah|infak|infaq|zakat|wakaf|donasi|amal|kotak amal|masjid)\b/i],
  ['perawatan', /\b(cukur|potong rambut|salon|skincare|sabun|sampo|shampo|parfum|laundry)\b/i],
  ['keluarga', /\b(anak|istri|suami|ortu|orang tua|ibu|bapak|adik|kakak|keluarga|kirim ke)\b/i],
  ['rumah', /\b(perabot|renovasi|tukang|cat|lampu|kasur|rumah)\b/i],
  ['gaji', /\b(gaji|gajian|honor|upah)\b/i],
  ['bonus', /\b(bonus|thr|insentif|komisi)\b/i],
  ['hadiah', /\b(hadiah|kado|angpao|angpau)\b/i],
  ['refund', /\b(refund|cashback|kembalian dana|pengembalian)\b/i],
  ['jual', /\b(jual|penjualan|laku)\b/i],
];

/** Angka dari teks seperti 25rb, 25k, 1,5jt, 25.000, Rp 20.000. Mengembalikan { jumlah, sisa } atau null. */
export function bacaNominal(teks) {
  const re = /(?:^|\s|\+|-)(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta|m|miliar)?(?=\s|$|[.,!?])/i;
  const m = re.exec(teks);
  if (!m) return null;
  const angka = m[1];
  const satuan = (m[2] ?? '').toLowerCase();
  let nilai;
  // 25.000 / 25,000 / 1.500.000 = pemisah ribuan; 1,5 / 2.5 = desimal
  if (/^\d{1,3}([.,]\d{3})+$/.test(angka)) {
    nilai = Number(angka.replace(/[.,]/g, ''));
  } else {
    nilai = Number(angka.replace(',', '.'));
  }
  const kali = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9 }[satuan] ?? 1;
  nilai = Math.round(nilai * kali);
  if (!Number.isFinite(nilai) || nilai <= 0 || nilai > 1e12) return null;
  // Angka kecil tanpa satuan/Rp (misal "baca 20") bukan uang.
  if (!satuan && !/rp/i.test(m[0]) && nilai < 500) return null;
  const sisa = (teks.slice(0, m.index) + ' ' + teks.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
  return { jumlah: nilai, sisa };
}

/** Kalimat bebas → rancangan transaksi { jenis, jumlah, kategoriId, catatan, dompetNama? } atau null. */
export function bacaKalimat(teks, kategori, dompet) {
  const t = teks.trim();
  const n = bacaNominal(t);
  if (!n) return null;
  let masuk = /^\+/.test(t) || KATA_MASUK.test(t);
  if (/^-/.test(t)) masuk = false;
  let catatan = n.sisa.replace(/^[+\-]\s*/, '').replace(/\b(pakai|pake|via|dari|dgn|dengan)\s*$/i, '').trim();
  // Dompet disebut di kalimat ("pakai gopay", "bca")
  let dompetId = null;
  for (const d of dompet.filter((x) => !x.arsip)) {
    const re = new RegExp(`\\b(?:pakai |pake |via |dari |ke )?${d.nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(catatan)) {
      dompetId = d.id;
      catatan = catatan.replace(re, '').replace(/\s+/g, ' ').trim();
      break;
    }
  }
  const jenis = masuk ? 'masuk' : 'keluar';
  const cocok = TEBAK.find(([id, re]) => re.test(catatan) && kategori.some((k) => k.id === id && k.jenis === jenis && !k.arsip));
  const kategoriId = cocok?.[0] ?? (masuk ? 'lain-masuk' : 'lain-keluar');
  return { jenis, jumlah: n.jumlah, kategoriId, catatan: catatan.slice(0, 120), dompetId };
}

// ---------- Penyimpanan ----------

export async function ambilKeu(env, P) {
  let d = await dok(env, P, 'keu');
  if (!d) {
    d = { dompet: [dompetBaru('Tunai', 'tunai', '💵', '#15803D', 0, 0, 'tunai')], kategori: KATEGORI_BAWAAN() };
    await simpanDok(env, P, 'keu', d);
  }
  return d;
}

export async function simpanKeu(env, P, d) {
  await simpanDok(env, P, 'keu', d);
  await tambahOps(env, P, { t: 'keu', dompet: d.dompet, kategori: d.kategori });
}

export async function trxBulan(env, P, kb) {
  return (await dok(env, P, `trx:${kb}`)) ?? [];
}

export async function semuaTrx(env, P) {
  const kunci = await kunciDokAwalan(env, P, 'trx:');
  return (await dokBanyak(env, P, kunci)).flatMap((x) => x ?? []);
}

/** Simpan transaksi baru (bentuk web). waktu = 'YYYY-MM-DD HH:mm' lokal. */
export async function tambahTrx(env, P, r, waktu) {
  const kini = waktuLokal(P);
  const x = {
    id: idAcak(), jenis: r.jenis, jumlah: r.jumlah, dompetId: r.dompetId, keDompetId: r.keDompetId ?? null, biayaAdmin: 0,
    kategoriId: r.jenis === 'pindah' ? null : r.kategoriId, waktu, catatan: r.catatan ?? '', tempat: '', label: [], cocok: false,
    templatId: null, dibuat: kini, diubah: kini,
  };
  const kb = waktu.slice(0, 7);
  const daftar = [...(await trxBulan(env, P, kb)), x];
  await simpanDok(env, P, `trx:${kb}`, daftar);
  await tambahOps(env, P, { t: 'trx', x });
  return x;
}

export async function ubahTrx(env, P, kb, id, ubahan) {
  const daftar = await trxBulan(env, P, kb);
  const i = daftar.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const x = { ...daftar[i], ...ubahan, diubah: waktuLokal(P) };
  const baru = [...daftar];
  baru[i] = x;
  await simpanDok(env, P, `trx:${kb}`, baru);
  await tambahOps(env, P, { t: 'trx', x });
  return x;
}

export async function hapusTrx(env, P, kb, id) {
  const daftar = await trxBulan(env, P, kb);
  if (!daftar.some((x) => x.id === id)) return false;
  await simpanDok(env, P, `trx:${kb}`, daftar.filter((x) => x.id !== id));
  await tambahOps(env, P, { t: 'hapus-trx', id });
  return true;
}

// ---------- Hitungan ----------

export function saldoDompet(dompet, trx) {
  const s = Object.fromEntries(dompet.map((d) => [d.id, d.saldoAwal]));
  for (const x of trx) {
    if (x.jenis === 'masuk') s[x.dompetId] = (s[x.dompetId] ?? 0) + x.jumlah;
    else if (x.jenis === 'keluar') s[x.dompetId] = (s[x.dompetId] ?? 0) - x.jumlah;
    else {
      s[x.dompetId] = (s[x.dompetId] ?? 0) - x.jumlah - (x.biayaAdmin ?? 0);
      if (x.keDompetId) s[x.keDompetId] = (s[x.keDompetId] ?? 0) + x.jumlah;
    }
  }
  return s;
}

/** Ringkasan satu kumpulan transaksi (bulan): masuk, keluar, per kategori, per hari. Transfer antar dompet tidak dihitung. */
export function ringkasBulan(trx, keu) {
  const ikut = new Set(keu.dompet.filter((d) => d.ikutStatistik !== false).map((d) => d.id));
  let masuk = 0;
  let keluar = 0;
  const perKat = new Map();
  const perHari = new Map();
  for (const x of trx) {
    if (!ikut.has(x.dompetId)) continue;
    if (x.jenis === 'pindah') {
      if (x.biayaAdmin) {
        keluar += x.biayaAdmin;
        perKat.set('sys-admin', (perKat.get('sys-admin') ?? 0) + x.biayaAdmin);
      }
      continue;
    }
    if (x.jenis === 'masuk') masuk += x.jumlah;
    else {
      keluar += x.jumlah;
      perKat.set(x.kategoriId, (perKat.get(x.kategoriId) ?? 0) + x.jumlah);
      const h = x.waktu.slice(0, 10);
      perHari.set(h, (perHari.get(h) ?? 0) + x.jumlah);
    }
  }
  const kat = (id) => keu.kategori.find((k) => k.id === id) ?? { nama: 'Lainnya', ikon: '📦', warna: '#64748B' };
  return {
    masuk,
    keluar,
    perKategori: [...perKat.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n, ...kat(id) })),
    perHari,
  };
}
