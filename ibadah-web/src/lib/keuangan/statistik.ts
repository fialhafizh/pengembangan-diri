import { BULAN_PENDEK, HARI_PENDEK, NAMA_HARI, dariHari, geser, ringkas } from './format';
import { daftarHari, dalam, geserPeriode, hariBerjalan, panjang, periodeDari, type Periode } from './periode';
import type { Arus } from './saldo';
import type { Dompet, Kategori } from './tipe';

// Perhitungan statistik murni (tanpa layar): semua fungsi menerima baris arus yang sudah difilter.

type J = 'keluar' | 'masuk';
const jumlah = (a: Arus[], j: J) => a.reduce((s, x) => (x.jenis === j ? s + x.jumlah : s), 0);
export const diPeriode = (arus: Arus[], p: Periode) => arus.filter((a) => dalam(p, a.waktu));

export type Ringkasan = {
  keluar: number; masuk: number; selisih: number; persenTabung: number | null;
  hariBerjalan: number; rataHarian: number; proyeksi: number; jumlahTransaksi: number;
};

export function ringkasan(arus: Arus[], p: Periode, hariIni: string): Ringkasan {
  const a = diPeriode(arus, p);
  const keluar = jumlah(a, 'keluar'), masuk = jumlah(a, 'masuk');
  const hb = hariBerjalan(p, hariIni);
  const rata = hb ? keluar / hb : 0;
  const berjalan = hariIni >= p.mulai && hariIni <= p.akhir;
  return {
    keluar, masuk, selisih: masuk - keluar,
    persenTabung: masuk > 0 ? Math.round(((masuk - keluar) / masuk) * 100) : null,
    hariBerjalan: hb, rataHarian: Math.round(rata),
    proyeksi: berjalan ? Math.round(rata * panjang(p)) : keluar,
    jumlahTransaksi: a.length,
  };
}

export const persenUbah = (ini: number, lalu: number): number | null => (lalu > 0 ? Math.round(((ini - lalu) / lalu) * 100) : null);

export type Titik = { kunci: string; label: string; nilai: number };

// Nilai per hari sepanjang periode (hari tanpa transaksi = 0).
export function perHari(arus: Arus[], p: Periode, j: J = 'keluar'): Titik[] {
  const m: Record<string, number> = {};
  for (const a of arus) if (a.jenis === j && dalam(p, a.waktu)) m[a.waktu.slice(0, 10)] = (m[a.waktu.slice(0, 10)] ?? 0) + a.jumlah;
  return daftarHari(p).map((h) => ({ kunci: h, label: `${dariHari(h).getDate()}`, nilai: m[h] ?? 0 }));
}

export function kumulatif(t: Titik[]): Titik[] {
  let s = 0;
  return t.map((x) => ({ ...x, nilai: (s += x.nilai) }));
}

// Per jam dalam satu hari (periode "Hari").
export function perJam(arus: Arus[], p: Periode, j: J = 'keluar'): Titik[] {
  const m = new Array(24).fill(0);
  for (const a of arus) if (a.jenis === j && dalam(p, a.waktu)) m[parseInt(a.waktu.slice(11, 13) || '0', 10)] += a.jumlah;
  return m.map((nilai, i) => ({ kunci: `${i}`, label: `${i}`, nilai }));
}

// Senin–Minggu: total dan rata-rata per hari pekan dalam periode.
export function perHariPekan(arus: Arus[], p: Periode, j: J = 'keluar'): (Titik & { rata: number })[] {
  const tot = new Array(7).fill(0), n = new Array(7).fill(0);
  for (const h of daftarHari(p)) n[dariHari(h).getDay()]++;
  for (const a of arus) if (a.jenis === j && dalam(p, a.waktu)) tot[dariHari(a.waktu).getDay()] += a.jumlah;
  return [1, 2, 3, 4, 5, 6, 0].map((d) => ({ kunci: `${d}`, label: HARI_PENDEK[d], nilai: tot[d], rata: n[d] ? Math.round(tot[d] / n[d]) : 0 }));
}

// Minggu demi minggu (mulai Senin) yang menyentuh periode.
export function perMinggu(arus: Arus[], p: Periode, j: J = 'keluar'): Titik[] {
  const hasil: Titik[] = [];
  let w = periodeDari('minggu', p.mulai);
  while (w.mulai <= p.akhir) {
    const a = w.mulai < p.mulai ? p.mulai : w.mulai, b = w.akhir > p.akhir ? p.akhir : w.akhir;
    const da = dariHari(a), db = dariHari(b);
    const label = `${da.getDate()}–${db.getDate()} ${BULAN_PENDEK[db.getMonth()]}`;
    hasil.push({ kunci: a, label, nilai: jumlah(arus.filter((x) => x.waktu.slice(0, 10) >= a && x.waktu.slice(0, 10) <= b), j) });
    w = geserPeriode(w, 1);
  }
  return hasil;
}

// Bulan demi bulan dalam periode tahun/rentang panjang.
export function perBulan(arus: Arus[], p: Periode, j: J = 'keluar', awalBulan = 1): Titik[] {
  const hasil: Titik[] = [];
  let b = periodeDari('bulan', p.mulai, awalBulan);
  while (b.mulai <= p.akhir && hasil.length < 60) {
    const d = dariHari(geser(b.mulai, 14));
    hasil.push({ kunci: b.mulai, label: BULAN_PENDEK[d.getMonth()], nilai: jumlah(diPeriode(arus, b), j) });
    b = geserPeriode(b, 1, awalBulan);
  }
  return hasil;
}

// Arus kas n bulan terakhir sampai bulan dari tanggal acuan.
export function arusKas(arus: Arus[], acuan: string, n = 6, awalBulan = 1) {
  let b = periodeDari('bulan', acuan, awalBulan);
  const daftar: Periode[] = [];
  for (let i = 0; i < n; i++) {
    daftar.unshift(b);
    b = geserPeriode(b, -1, awalBulan);
  }
  return daftar.map((p) => {
    const a = diPeriode(arus, p);
    const masuk = jumlah(a, 'masuk'), keluar = jumlah(a, 'keluar');
    return { kunci: p.mulai, label: BULAN_PENDEK[dariHari(geser(p.mulai, 14)).getMonth()], masuk, keluar, bersih: masuk - keluar };
  });
}

export type Irisan = { id: string; nama: string; ikon: string; warna: string; nilai: number; persen: number; jumlah: number };

// Per kategori induk; dengan indukId: rincian sub-kategori dari induk itu.
export function perKategori(arus: Arus[], kategori: Kategori[], j: J = 'keluar', indukId?: string): Irisan[] {
  const peta = new Map(kategori.map((k) => [k.id, k]));
  const m = new Map<string, { nilai: number; jumlah: number }>();
  for (const a of arus) {
    if (a.jenis !== j) continue;
    const k = peta.get(a.kategoriId);
    const akar = k?.indukId ?? a.kategoriId;
    if (indukId && akar !== indukId) continue;
    const kunci = indukId ? a.kategoriId : akar;
    const v = m.get(kunci) ?? { nilai: 0, jumlah: 0 };
    v.nilai += a.jumlah;
    v.jumlah++;
    m.set(kunci, v);
  }
  const total = [...m.values()].reduce((s, v) => s + v.nilai, 0);
  return [...m.entries()]
    .map(([id, v]) => {
      const k = peta.get(id);
      return { id, nama: k?.nama ?? 'Tanpa kategori', ikon: k?.ikon ?? '❔', warna: k?.warna ?? '#94A3B8', nilai: v.nilai, jumlah: v.jumlah, persen: total ? (v.nilai / total) * 100 : 0 };
    })
    .sort((a, b) => b.nilai - a.nilai);
}

export function perDompet(arus: Arus[], dompet: Dompet[], j: J = 'keluar'): Irisan[] {
  const peta = new Map(dompet.map((d) => [d.id, d]));
  const m = new Map<string, { nilai: number; jumlah: number }>();
  for (const a of arus) {
    if (a.jenis !== j) continue;
    const v = m.get(a.dompetId) ?? { nilai: 0, jumlah: 0 };
    v.nilai += a.jumlah;
    v.jumlah++;
    m.set(a.dompetId, v);
  }
  const total = [...m.values()].reduce((s, v) => s + v.nilai, 0);
  return [...m.entries()]
    .map(([id, v]) => {
      const d = peta.get(id);
      return { id, nama: d?.nama ?? '?', ikon: d?.ikon ?? '💳', warna: d?.warna ?? '#94A3B8', nilai: v.nilai, jumlah: v.jumlah, persen: total ? (v.nilai / total) * 100 : 0 };
    })
    .sort((a, b) => b.nilai - a.nilai);
}

// Tingkat warna peta panas 0–4 berdasarkan kuartil hari yang ada pengeluarannya.
export function tingkatPanas(t: Titik[]): number[] {
  const isi = t.map((x) => x.nilai).filter((v) => v > 0).sort((a, b) => a - b);
  if (!isi.length) return t.map(() => 0);
  const q = (f: number) => isi[Math.min(isi.length - 1, Math.floor(f * isi.length))];
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return t.map((x) => (x.nilai <= 0 ? 0 : x.nilai <= q1 ? 1 : x.nilai <= q2 ? 2 : x.nilai <= q3 ? 3 : 4));
}

export function perWaktu(arus: Arus[], j: J = 'keluar') {
  const B = [
    { nama: 'Pagi', jam: '04–10', nilai: 0, jumlah: 0 },
    { nama: 'Siang', jam: '11–14', nilai: 0, jumlah: 0 },
    { nama: 'Sore', jam: '15–17', nilai: 0, jumlah: 0 },
    { nama: 'Malam', jam: '18–03', nilai: 0, jumlah: 0 },
  ];
  for (const a of arus) {
    if (a.jenis !== j) continue;
    const h = parseInt(a.waktu.slice(11, 13) || '12', 10);
    const i = h >= 4 && h <= 10 ? 0 : h <= 14 && h >= 11 ? 1 : h >= 15 && h <= 17 ? 2 : 3;
    B[i].nilai += a.jumlah;
    B[i].jumlah++;
  }
  return B;
}

export const teratas = (arus: Arus[], n = 10, j: J = 'keluar') =>
  arus.filter((a) => a.jenis === j).sort((a, b) => b.jumlah - a.jumlah).slice(0, n);

// Tempat/catatan yang paling sering muncul.
export function tempatTeratas(arus: Arus[], n = 5, j: J = 'keluar') {
  const m = new Map<string, { nama: string; nilai: number; jumlah: number }>();
  for (const a of arus) {
    if (a.jenis !== j) continue;
    const nama = (a.tempat || a.catatan).trim();
    if (!nama) continue;
    const k = nama.toLowerCase();
    const v = m.get(k) ?? { nama, nilai: 0, jumlah: 0 };
    v.nilai += a.jumlah;
    v.jumlah++;
    m.set(k, v);
  }
  return [...m.values()].sort((a, b) => b.jumlah - a.jumlah || b.nilai - a.nilai).slice(0, n);
}

export function perubahanKategori(ini: Arus[], lalu: Arus[], kategori: Kategori[]) {
  const a = perKategori(ini, kategori), b = new Map(perKategori(lalu, kategori).map((x) => [x.id, x.nilai]));
  const id = new Set([...a.map((x) => x.id), ...b.keys()]);
  const pa = new Map(a.map((x) => [x.id, x]));
  const peta = new Map(kategori.map((k) => [k.id, k]));
  return [...id]
    .map((k) => {
      const nilai = pa.get(k)?.nilai ?? 0, sebelum = b.get(k) ?? 0;
      return { id: k, nama: peta.get(k)?.nama ?? '?', ikon: peta.get(k)?.ikon ?? '❔', ini: nilai, lalu: sebelum, selisih: nilai - sebelum, persen: persenUbah(nilai, sebelum) };
    })
    .sort((x, y) => Math.abs(y.selisih) - Math.abs(x.selisih));
}

// Kalimat wawasan otomatis untuk satu periode dibanding periode sebelumnya.
export function wawasan(arus: Arus[], p: Periode, lalu: Periode, kategori: Kategori[], dompet: Dompet[], hariIni: string): string[] {
  const ini = diPeriode(arus, p), sebelum = diPeriode(arus, lalu);
  const out: string[] = [];
  const kI = jumlah(ini, 'keluar'), kL = jumlah(sebelum, 'keluar');
  if (!kI) return ['Belum ada pengeluaran pada periode ini.'];
  const r = ringkasan(arus, p, hariIni);
  const pr = persenUbah(kI, kL);
  if (pr !== null && Math.abs(pr) >= 5 && hariIni > p.akhir) out.push(`Pengeluaran ${pr > 0 ? 'naik' : 'turun'} ${Math.abs(pr)}% dibanding periode sebelumnya.`);
  if (hariIni >= p.mulai && hariIni <= p.akhir && p.jenis !== 'hari') {
    // Bandingkan sampai hari yang sama di periode lalu (adil untuk periode yang masih berjalan).
    const batas = geser(lalu.mulai, r.hariBerjalan - 1);
    const kLsama = jumlah(sebelum.filter((a) => a.waktu.slice(0, 10) <= batas), 'keluar');
    const ps = persenUbah(kI, kLsama);
    if (ps !== null && Math.abs(ps) >= 5) out.push(`Sampai hari ke-${r.hariBerjalan}, pengeluaran ${ps > 0 ? 'lebih boros' : 'lebih hemat'} ${Math.abs(ps)}% dibanding periode lalu.`);
  }
  const naik = perubahanKategori(ini, sebelum, kategori).find((x) => x.persen !== null && x.persen >= 20 && x.selisih >= 20000);
  if (naik) out.push(`${naik.ikon} ${naik.nama} naik ${naik.persen}% (${ringkas(naik.selisih)}).`);
  const kat = perKategori(ini, kategori)[0];
  if (kat) out.push(`Terbesar: ${kat.ikon} ${kat.nama}, ${Math.round(kat.persen)}% dari pengeluaran.`);
  if (panjang(p) >= 7) {
    const hp = perHariPekan(arus, p).sort((a, b) => b.rata - a.rata)[0];
    if (hp && hp.rata > 0) out.push(`Hari paling boros: ${NAMA_HARI[parseInt(hp.kunci, 10)]} (rata-rata ${ringkas(hp.rata)}).`);
  }
  const dp = perDompet(ini, dompet)[0];
  if (dp && perDompet(ini, dompet).length > 1) out.push(`Uang paling banyak keluar lewat ${dp.nama} (${Math.round(dp.persen)}%).`);
  if (r.persenTabung !== null) out.push(r.persenTabung >= 0 ? `Tersisa ${r.persenTabung}% dari pemasukan.` : `Pengeluaran melebihi pemasukan ${ringkas(-r.selisih)}.`);
  return out;
}
