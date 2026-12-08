// Layar Grafik: membuat gambar PNG lalu mengirimnya sebagai foto.
import { kirim, kirimFoto, papan, sedangMengetik } from '../inti/tg.js';
import { BULAN_PENDEK, geserHari, HARI_PENDEK, hariDalamMinggu, kunciHari, namaBulan, tanggalPendek } from '../inti/waktu.js';
import { svgKePng } from '../grafik/png.js';
import { batangBerpasangan, batangDatar, batangTegak, kalenderPanas } from '../grafik/svg.js';
import { ambilItem, ambilLog, statistik, AMBANG } from '../ranah/habit.js';
import { ambilKeu, ringkasBulan, ringkasRupiah, rupiah, semuaTrx, trxBulan } from '../ranah/uang.js';
import { geserBulan } from './uang.js';

export function layarMenuGrafik() {
  return {
    teks: '<b>📊 Grafik</b>\nPilih grafik. Gambar dibuat langsung dari datamu.',
    papan: papan([
      [['✅ Habit 7 hari', 'g:h7'], ['✅ Habit 30 hari', 'g:h30']],
      [['🗓 Kalender habit', 'g:hk'], ['🏅 Per kebiasaan', 'g:hi']],
      [['💸 Per kategori', 'g:kk:0'], ['📈 Harian', 'g:kh:0'], ['💹 Arus kas', 'g:ka']],
    ]),
  };
}

const persen = (v) => `${Math.round(v)}%`;
const navGrafik = papan([[['✅ Habit 7', 'g:h7'], ['🗓 Kalender', 'g:hk'], ['💸 Kategori', 'g:kk:0']], [['📊 Menu grafik', 'g:m']]]);

/** Membuat & mengirim grafik sesuai kode. Mengembalikan teks galat bila gagal. */
export async function kirimGrafik(env, P, kode, arg) {
  const tz = P.profil.lokasi?.tz ?? 7;
  const hariIni = kunciHari(tz);
  await sedangMengetik(env, P.chat, 'upload_photo');
  let svg;
  let ket;

  if (kode.startsWith('h')) {
    const items = await ambilItem(env, P);
    const jumlah = kode === 'hk' ? 84 : 30;
    const log = await ambilLog(env, P, hariIni, jumlah);
    const st = statistik(items, log, hariIni, jumlah);
    if (kode === 'h7' || kode === 'h30') {
      const n = kode === 'h7' ? 7 : 30;
      const data = st.ringkas.slice(-n).map((r) => ({
        label: n === 7 ? (r.hari === hariIni ? 'Hari ini' : HARI_PENDEK[hariDalamMinggu(r.hari)]) : String(Number(r.hari.slice(8))),
        nilai: r.persen,
        sorot: r.hari === hariIni,
      }));
      svg = batangTegak({ judul: `Habit ${n} hari terakhir`, sub: `Rata-rata ${n === 7 ? st.rata7 : st.rata30}% · runtunan ${st.rantai} hari ≥${AMBANG}% · ${st.sempurna} hari sempurna`, data, format: persen, maks: 100, garisTarget: AMBANG, labelTarget: `target konsisten ${AMBANG}%`, labelSetiap: n === 7 ? 1 : 3 });
      ket = `✅ <b>Habit ${n} hari</b>\nRata-rata ${n === 7 ? st.rata7 : st.rata30}%, runtunan ${st.rantai} hari.`;
    } else if (kode === 'hk') {
      const tercatat = st.ringkas.filter((r) => r.tercatat).length;
      svg = kalenderPanas({ judul: 'Kalender habit 12 minggu', sub: `${tercatat} hari tercatat · ${st.ringkas.filter((r) => r.persen === 100).length} hari sempurna`, hari: st.ringkas, hariPendek: (h) => BULAN_PENDEK[Number(h.slice(5, 7)) - 1] });
      ket = '🗓 <b>Kalender habit</b>\nMakin gelap = makin banyak kebiasaan selesai hari itu.';
    } else {
      const data = [...st.perItem].sort((a, b) => b.persen - a.persen).map((x) => ({ label: x.it.judul, nilai: x.persen, ket: `${x.n}/${st.hariDihitung} hari` }));
      svg = batangDatar({ judul: 'Konsistensi per kebiasaan', sub: `Persentase hari selesai, ${st.hariDihitung} hari terakhir`, data, format: persen, maks: 100 });
      const lemah = data.filter((d) => d.nilai < 50).slice(-3).map((d) => d.label);
      ket = `🏅 <b>Per kebiasaan</b>${lemah.length ? `\nPerlu perhatian: ${lemah.join(', ')}.` : '\nSemua di atas 50%, mantap!'}`;
    }
  } else {
    const keu = await ambilKeu(env, P);
    if (kode === 'ka') {
      const semua = await semuaTrx(env, P);
      const kelompok = [];
      for (let i = 5; i >= 0; i--) {
        const kb = geserBulan(hariIni, -i).slice(0, 7);
        const r = ringkasBulan(semua.filter((x) => x.waktu.startsWith(kb)), keu);
        kelompok.push({ label: BULAN_PENDEK[Number(kb.slice(5)) - 1], nilai: [r.masuk, r.keluar], sorot: i === 0 });
      }
      if (kelompok.every((k) => !k.nilai[0] && !k.nilai[1])) return 'Belum ada transaksi. Catat dulu, misal ketik "25rb makan siang".';
      svg = batangBerpasangan({ judul: 'Arus kas 6 bulan', sub: 'Pemasukan vs pengeluaran per bulan', seri: ['Pemasukan', 'Pengeluaran'], kelompok, format: ringkasRupiah });
      const tot = kelompok.reduce((a, k) => [a[0] + k.nilai[0], a[1] + k.nilai[1]], [0, 0]);
      ket = `💹 <b>Arus kas 6 bulan</b>\nMasuk ${rupiah(tot[0])} · keluar ${rupiah(tot[1])} · selisih ${rupiah(tot[0] - tot[1])}`;
    } else {
      const kb = !arg || arg === '0' ? hariIni.slice(0, 7) : arg;
      const daftar = await trxBulan(env, P, kb);
      const r = ringkasBulan(daftar, keu);
      if (!r.keluar) return `Belum ada pengeluaran di ${namaBulan(kb)}.`;
      if (kode === 'kk') {
        svg = batangDatar({ judul: `Pengeluaran ${namaBulan(kb)}`, sub: `Total ${rupiah(r.keluar)} · ${daftar.length} transaksi`, data: r.perKategori.map((k) => ({ label: k.nama, nilai: k.n, ket: `${Math.round((k.n / r.keluar) * 100)}%` })), format: ringkasRupiah });
        ket = `💸 <b>Pengeluaran ${namaBulan(kb)}</b>\nTerbesar: ${r.perKategori[0].ikon} ${r.perKategori[0].nama} (${Math.round((r.perKategori[0].n / r.keluar) * 100)}%).`;
      } else {
        const [y, m] = kb.split('-').map(Number);
        const jumlahHari = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const hariBerjalan = kb === hariIni.slice(0, 7) ? Number(hariIni.slice(8)) : jumlahHari;
        const rata = r.keluar / hariBerjalan;
        const data = Array.from({ length: jumlahHari }, (_, i) => {
          const h = `${kb}-${String(i + 1).padStart(2, '0')}`;
          return { label: String(i + 1), nilai: r.perHari.get(h) ?? 0, sorot: h === hariIni };
        });
        svg = batangTegak({ judul: `Pengeluaran harian ${namaBulan(kb)}`, sub: `Rata-rata ${rupiah(rata)} per hari · total ${rupiah(r.keluar)}`, data, format: ringkasRupiah, labelSetiap: 5, garisTarget: rata, labelTarget: 'rata-rata' });
        const top = [...r.perHari.entries()].sort((a, b) => b[1] - a[1])[0];
        ket = `📈 <b>Pengeluaran harian</b>\nRata-rata ${rupiah(rata)}/hari. Terbesar ${tanggalPendek(top[0])}: ${rupiah(top[1])}.`;
      }
    }
  }

  try {
    const png = await svgKePng(svg);
    const r = await kirimFoto(env, P.chat, png, ket, navGrafik);
    if (!r.ok) return 'Gagal mengirim grafik. Coba lagi sebentar.';
  } catch (e) {
    console.error('grafik', e);
    return 'Gagal membuat grafik. Coba lagi sebentar.';
  }
  return null;
}

export { kirim, geserHari };
