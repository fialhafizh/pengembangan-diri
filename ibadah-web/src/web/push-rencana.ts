// Rencana notifikasi web tambahan (murni): waktu shalat, 15 menit sebelum, rangkaian Jumat, Pelita pagi.
// Diuji di tests/push-rencana.test.ts & tests/push-kalender.test.ts. Bentuk keluaran = Pengingat bot ({w, j, i, u}).
import { besokMulai, kunciTgl, type HariHijriah } from '../lib/kalender-waktu.ts';

export type AturPush = { shalat: boolean; sebelum: boolean; jumat: boolean; pelita: boolean; kalender?: boolean };
export type JadwalRingkas = { subuh: Date; terbit: Date; dzuhur: Date; ashar: Date; maghrib: Date; isya: Date };
export type PesanPush = { w: number; j: string; i: string; u?: string };

const MENIT = 60_000;
const WAJIB: [keyof JadwalRingkas, string][] = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];

export function rencanaPushTambahan(
  jadwal: (d: Date) => JadwalRingkas,
  a: AturPush,
  kini: Date,
  hariKeDepan = 2,
  teksPelita: (d: Date) => string = () => 'Satu ayat, satu hadits, dan satu sunnah kecil untuk hari ini.',
): PesanPush[] {
  const out: PesanPush[] = [];
  for (let n = 0; n <= hariKeDepan; n++) {
    const d = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + n, 12);
    const j = jadwal(d);
    const hari = d.getDay();
    for (const [k, nama] of WAJIB) {
      if (a.shalat) out.push({ w: j[k].getTime(), j: `🕌 Waktu ${nama}`, i: `Sudah masuk waktu ${nama}.`, u: '/shalat' });
      if (a.sebelum) out.push({ w: j[k].getTime() - 15 * MENIT, j: `⏳ 15 menit lagi ${nama}`, i: 'Bersiap: wudhu dan tinggalkan pekerjaan sejenak.', u: '/shalat' });
    }
    if (a.pelita) out.push({ w: j.terbit.getTime() + 30 * MENIT, j: '🪔 Pelita Hari Ini', i: teksPelita(d), u: '/pelita' });
    if (a.jumat && hari === 4) out.push({ w: j.maghrib.getTime() + 2 * MENIT, j: '🌙 Malam Jumat telah tiba', i: 'Mulai baca Al-Kahfi (sampai Maghrib besok) dan perbanyak shalawat.', u: '/quran/kahfi' });
    if (a.jumat && hari === 5) {
      out.push({ w: j.terbit.getTime() + 35 * MENIT, j: '🕌 Jumat Mubarak', i: 'Mandi, wangi, pakaian terbaik, Al-Kahfi, shalawat. Buka checklist sunnah Jumat.', u: '/jumat' });
      out.push({ w: j.dzuhur.getTime() - 60 * MENIT, j: '🕰 Satu jam lagi — berangkat Jumat lebih awal', i: 'Semakin awal datang, semakin besar pahalanya (HR. Bukhari 881).', u: '/jumat' });
      out.push({ w: j.maghrib.getTime() - 60 * MENIT, j: '🤲 Waktu mustajab hari Jumat', i: 'Perbanyak doa menjelang Maghrib (HR. Bukhari 935).', u: '/jumat' });
    }
  }
  const t = kini.getTime();
  return out.filter((p) => p.w > t).sort((x, y) => x.w - y.w);
}

type HariKalender = HariHijriah & { jenis: string; ikon: string; judul: string; ringkas: string };

/** H-1 hari besar di Kalender Ibadah (raya, Ramadhan, 10 malam terakhir, Tasyriq, awal bulan utama), Maghrib + 20 menit.
 *  Hari berjenis 'puasa' (Arafah, Asyura, …) tidak diulang: sudah ada di pengingat puasa. */
export function rencanaKalenderPush(
  daftar: HariKalender[],
  jadwal: (d: Date) => JadwalRingkas,
  kini: Date,
  hariKeDepan = 2,
  koreksi = 0,
): PesanPush[] {
  const out: PesanPush[] = [];
  const bukanPuasa = daftar.filter((x) => x.jenis !== 'puasa');
  for (let n = 0; n <= hariKeDepan; n++) {
    const d = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + n, 12);
    const w = jadwal(d).maghrib.getTime() + 20 * MENIT;
    for (const e of besokMulai(bukanPuasa, kunciTgl(d), koreksi)) {
      const isi = e.ringkas.length > 150 ? `${e.ringkas.slice(0, 147)}…` : e.ringkas;
      out.push({ w, j: `${e.ikon} Besok: ${e.judul}`, i: isi, u: '/kalender-ibadah' });
    }
  }
  return out.filter((p) => p.w > kini.getTime()).sort((x, y) => x.w - y.w);
}
