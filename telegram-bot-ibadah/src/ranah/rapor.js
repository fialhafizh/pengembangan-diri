// Rapor mingguan (Ahad malam): habit & keuangan pekan ini dibanding pekan lalu. Murni, diuji di test/rapor.test.js.
import { esc } from '../inti/tg.js';
import { geserHari, tanggalPendek } from '../inti/waktu.js';
import { selesai } from './habit.js';
import { rupiah } from './uang.js';

const HARI_PENDEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Ahd'];

function pekan(items, log, trx, keu, akhir) {
  const ikut = new Set((keu?.dompet ?? []).filter((d) => d.ikutStatistik !== false).map((d) => d.id));
  const tanggal = Array.from({ length: 7 }, (_, i) => geserHari(akhir, i - 6));
  const hari = tanggal.map((t) => {
    const n = items.filter((it) => selesai(it, log[t]?.[it.id])).length;
    return { tanggal: t, selesai: n, persen: items.length ? Math.round((n / items.length) * 100) : 0 };
  });
  const total = items.length * 7;
  const jml = hari.reduce((s, h) => s + h.selesai, 0);
  const set = new Set(tanggal);
  let masuk = 0, keluar = 0;
  const perKat = new Map();
  for (const x of trx) {
    if (!set.has(x.waktu?.slice(0, 10)) || !ikut.has(x.dompetId) || x.jenis === 'pindah') continue;
    if (x.jenis === 'masuk') masuk += x.jumlah;
    else {
      keluar += x.jumlah;
      perKat.set(x.kategoriId, (perKat.get(x.kategoriId) ?? 0) + x.jumlah);
    }
  }
  return { hari, persen: total ? Math.round((jml / total) * 100) : 0, sempurna: hari.filter((h) => items.length && h.selesai === items.length).length, masuk, keluar, perKat };
}

export function hitungRapor(items, log, trx, keu, hariAkhir) {
  const ini = pekan(items, log, trx, keu, hariAkhir);
  const lalu = pekan(items, log, trx, keu, geserHari(hariAkhir, -7));
  const perItem = items.map((it) => ({ judul: it.judul, hari: ini.hari.filter((h) => selesai(it, log[h.tanggal]?.[it.id])).length }));
  const urut = [...perItem].sort((a, b) => b.hari - a.hari);
  const [katId, katN] = [...ini.perKat.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  const kat = katId ? { ...(keu?.kategori?.find((k) => k.id === katId) ?? { nama: 'Lainnya', ikon: '📦' }), n: katN } : null;
  return { mulai: ini.hari[0].tanggal, akhir: hariAkhir, ini, lalu, terbaik: urut[0] ?? null, terlemah: urut.length > 1 ? urut[urut.length - 1] : null, kategoriTerbesar: kat };
}

const selisih = (a, b, satuan = ' poin') => (a === b ? '＝ sama' : a > b ? `▲ ${a - b}${satuan}` : `▼ ${b - a}${satuan}`);
const bilah = (p) => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10));

export function pesanRapor(r, { sembunyi = false } = {}) {
  const rp = (n) => (sembunyi ? 'Rp•••' : rupiah(n));
  let t = `<b>📊 Rapor pekan ${tanggalPendek(r.mulai)} – ${tanggalPendek(r.akhir)}</b>\n\n`;
  t += `<b>✅ Habit: ${r.ini.persen}%</b> (pekan lalu ${r.lalu.persen}%, ${selisih(r.ini.persen, r.lalu.persen)})\n`;
  t += `<code>${r.ini.hari.map((h, i) => `${HARI_PENDEK[i]} ${bilah(h.persen)} ${String(h.persen).padStart(3)}%`).join('\n')}</code>\n`;
  if (r.ini.sempurna) t += `🌟 ${r.ini.sempurna} hari sempurna\n`;
  if (r.terbaik?.hari) t += `💪 Paling konsisten: <b>${esc(r.terbaik.judul)}</b> (${r.terbaik.hari}/7 hari)\n`;
  if (r.terlemah && r.terlemah.hari < 7) t += `🎯 Fokus pekan depan: <b>${esc(r.terlemah.judul)}</b> (${r.terlemah.hari}/7 hari)\n`;
  t += `\n<b>💸 Keuangan</b>\nKeluar ${rp(r.ini.keluar)} (pekan lalu ${rp(r.lalu.keluar)}${sembunyi ? '' : `, ${selisih(r.ini.keluar, r.lalu.keluar, '').replace(/(\d+)/, (m) => rupiah(Number(m)))}`})\nMasuk ${rp(r.ini.masuk)}\n`;
  if (r.kategoriTerbesar && !sembunyi) t += `Terbesar: ${r.kategoriTerbesar.ikon ?? ''} ${esc(r.kategoriTerbesar.nama)} ${rupiah(r.kategoriTerbesar.n)}\n`;
  t += `\n<i>${r.ini.persen >= r.lalu.persen ? 'Alhamdulillah, terus jaga! Amal yang paling dicintai Allah adalah yang rutin walau sedikit (HR. Bukhari 6464).' : 'Tidak apa-apa, mulai lagi pekan depan. Amal yang paling dicintai Allah adalah yang rutin walau sedikit (HR. Bukhari 6464).'}</i>`;
  return t;
}
