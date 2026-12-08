import { kunciHari } from '../checklist';
import { geserHari } from '../statistik';
import { kunciSegmen, SEGMEN, SEGMEN_URUT, segmenSurah, TOTAL_BARIS, type Segmen } from './data';
import { tingkat, ubahHafalan, type KuotaManzil, type Simpanan } from './hafalan';

// Rencana harian mengikuti buku Syaikh Abdul Muhsin Al-Qasim (hal. 240-249):
// 1. Sabqi  : ulangi hafalan 5 hari terakhir sebelum menambah hafalan baru.
// 2. Manzil : ulangi hafalan lama, setengah juz per hari selama hafalan di Juz 30.
// 3. Sabaq  : hafalan baru, sekitar 1 halaman per hari, maksimal 2 halaman.

export const HARI_SABQI = 5;
export const MAKS_BARIS_HARIAN = 30; // 2 halaman

export const PILIHAN_KUOTA: { id: KuotaManzil; nama: string; baris: number }[] = [
  { id: 'buku', nama: 'Setengah juz (sesuai buku)', baris: TOTAL_BARIS / 2 },
  { id: '5', nama: '5 halaman', baris: 75 },
  { id: '2', nama: '2 halaman', baris: 30 },
  { id: 'semua', nama: 'Semua hafalan setiap hari', baris: Infinity },
];

const semuaAyat = (s: Simpanan, g: Segmen, syarat: (t: number) => boolean) =>
  kunciSegmen(g).every((k) => syarat(tingkat(s, k)));

const adaAyat = (s: Simpanan, g: Segmen, syarat: (k: string) => boolean) => kunciSegmen(g).some(syarat);

// Segmen dianggap sudah dinilai hari ini jika semua ayatnya dinilai hari ini.
export const dinilaiHariIni = (s: Simpanan, g: Segmen, hari = kunciHari()) =>
  kunciSegmen(g).every((k) => s.ayat[k]?.dinilai === hari);

// Sabqi: segmen yang mulai dihafal dalam 5 hari terakhir (tidak termasuk hari ini dan hafalan lama).
export function segmenSabqi(s: Simpanan, hari = kunciHari()): Segmen[] {
  const batas = geserHari(hari, -HARI_SABQI);
  return SEGMEN_URUT.filter((g) =>
    adaAyat(s, g, (k) => {
      const m = s.ayat[k]?.mulai;
      return !!m && m !== 'lama' && m >= batas && m < hari;
    })
  );
}

// Hafalan lama: semua ayat minimal Hafal, dan bukan bagian dari sabqi.
function segmenLama(s: Simpanan, sabqi: Set<string>): Segmen[] {
  return SEGMEN_URUT.filter((g) => !sabqi.has(g.id) && semuaAyat(s, g, (t) => t >= 2));
}

// Manzil hari ini. Dibuat sekali per hari lalu disimpan, supaya giliran berputar:
// hari ini mulai dari An-Nas, besok melanjutkan dari titik terakhir, dan seterusnya.
// Segmen yang dinilai Ragu atau Lupa didahulukan.
export async function siapkanManzil(s: Simpanan, hari = kunciHari()): Promise<Segmen[]> {
  if (s.manzil.hari === hari) {
    return s.manzil.segmen.map((id) => SEGMEN.find((g) => g.id === id)!).filter(Boolean);
  }
  const sabqi = new Set(segmenSabqi(s, hari).map((g) => g.id));
  const lama = segmenLama(s, sabqi);
  const kuota = PILIHAN_KUOTA.find((x) => x.id === s.pengaturan.kuota)?.baris ?? TOTAL_BARIS / 2;

  const perlu = lama.filter((g) => adaAyat(s, g, (k) => !!s.ayat[k]?.ulang));
  const dipilih: Segmen[] = [...perlu];
  let baris = perlu.reduce((a, g) => a + g.baris, 0);
  let penunjuk = lama.length ? s.manzil.penunjuk % lama.length : 0;
  const totalLama = lama.reduce((a, g) => a + g.baris, 0);

  if (totalLama <= kuota) {
    for (const g of lama) if (!dipilih.includes(g)) dipilih.push(g);
    penunjuk = 0;
  } else {
    for (let n = 0; n < lama.length && baris < kuota; n++) {
      const g = lama[(penunjuk + n) % lama.length];
      if (dipilih.includes(g)) continue;
      dipilih.push(g);
      baris += g.baris;
      if (n === lama.length - 1 || baris >= kuota) penunjuk = (penunjuk + n + 1) % lama.length;
    }
  }

  const ids = dipilih.map((g) => g.id);
  await ubahHafalan((x) => {
    x.manzil = { hari, segmen: ids, penunjuk };
  });
  return dipilih;
}

// Hafalan baru: segmen berikutnya yang belum lulus uji, sesuai target baris harian.
// Segmen yang sudah dibaca 20 kali tetapi belum lulus uji diulang lebih dulu (jangan lanjut sebelum lancar).
export function segmenBaru(s: Simpanan, surahNo?: number, hari = kunciHari()): Segmen[] {
  const urut = surahNo ? segmenSurah(surahNo) : SEGMEN_URUT;
  const target = Math.min(s.pengaturan.targetBaris, MAKS_BARIS_HARIAN);
  const sudahHariIni = barisBaruHariIni(s, hari);
  const sisa = Math.max(0, target - sudahHariIni);

  const hasil: Segmen[] = [];
  let baris = 0;
  for (const g of urut) {
    if (semuaAyat(s, g, (t) => t >= 2)) continue;
    if (hasil.length && baris + g.baris > sisa) break;
    if (!hasil.length && sisa === 0) break;
    hasil.push(g);
    baris += g.baris;
  }
  return hasil;
}

// Panjang hafalan baru yang sudah dimulai hari ini (baris mushaf).
export function barisBaruHariIni(s: Simpanan, hari = kunciHari()): number {
  return SEGMEN.filter((g) => adaAyat(s, g, (k) => s.ayat[k]?.mulai === hari)).reduce((a, g) => a + g.baris, 0);
}

export type RencanaHari = {
  sabqi: Segmen[];
  sabqiSelesai: boolean;
  manzil: Segmen[];
  manzilSelesai: boolean;
  baru: Segmen[];
  baruTerkunci: boolean; // terkunci sampai sabqi selesai
  targetTercapai: boolean;
  tuntas: boolean;
};

export async function rencanaHari(s: Simpanan, hari = kunciHari()): Promise<RencanaHari> {
  const sabqi = segmenSabqi(s, hari);
  const manzil = await siapkanManzil(s, hari);
  const sabqiSelesai = sabqi.every((g) => dinilaiHariIni(s, g, hari));
  const manzilSelesai = manzil.every((g) => dinilaiHariIni(s, g, hari));
  const baru = segmenBaru(s, undefined, hari);
  const targetTercapai = barisBaruHariIni(s, hari) >= Math.min(s.pengaturan.targetBaris, MAKS_BARIS_HARIAN) - 0.01;
  const semuaHafal = baru.length === 0;
  return {
    sabqi,
    sabqiSelesai,
    manzil,
    manzilSelesai,
    baru,
    baruTerkunci: !sabqiSelesai,
    targetTercapai,
    tuntas: sabqiSelesai && manzilSelesai && (targetTercapai || semuaHafal),
  };
}

// ---------------------------------------------------------------------------
// Langkah Mode Hafal (hal. 243-246)

export type JenisLangkah = 'dengar' | 'baca' | 'gabung' | 'blok' | 'halaman' | 'uji';
export type Langkah = { jenis: JenisLangkah; segmen: Segmen[]; kali: number; judul: string };

export function susunLangkah(
  s: Simpanan,
  batch: Segmen[],
  p: { dengar: number; baca: number; gabung: number }
): Langkah[] {
  const langkah: Langkah[] = [];
  const diBatch = new Set(batch.map((g) => g.id));

  // Kelompokkan batch per blok, urutan tetap
  const perBlok: Segmen[][] = [];
  for (const g of batch) {
    const akhir = perBlok[perBlok.length - 1];
    if (akhir && akhir[0].blok === g.blok) akhir.push(g);
    else perBlok.push([g]);
  }

  for (const isi of perBlok) {
    const semuaBlok = SEGMEN.filter((g) => g.blok === isi[0].blok);
    for (const g of isi) {
      if (p.dengar > 0) langkah.push({ jenis: 'dengar', segmen: [g], kali: p.dengar, judul: 'Dengarkan bacaan qari' });
      langkah.push({ jenis: 'baca', segmen: [g], kali: p.baca, judul: 'Baca sambil menghafal' });
      // Gabung dengan segmen sebelumnya di blok yang sama (dari batch ini atau yang sudah dihafal sebelumnya)
      const i = semuaBlok.findIndex((x) => x.id === g.id);
      const sebelum = i > 0 ? semuaBlok[i - 1] : null;
      if (sebelum && (diBatch.has(sebelum.id) || semuaAyat(s, sebelum, (t) => t >= 1))) {
        langkah.push({ jenis: 'gabung', segmen: [sebelum, g], kali: p.gabung, judul: 'Gabungkan dengan potongan sebelumnya' });
      }
    }

    // Satu blok (setengah halaman) lengkap
    const blokLengkap = semuaBlok.every((g) => diBatch.has(g.id) || semuaAyat(s, g, (t) => t >= 1));
    const akhirBlok = isi[isi.length - 1].id === semuaBlok[semuaBlok.length - 1].id;
    if (akhirBlok && blokLengkap && semuaBlok.length > 1) {
      langkah.push({ jenis: 'blok', segmen: semuaBlok, kali: p.gabung, judul: 'Sambungkan setengah halaman' });
    }

    // Satu halaman surah ini lengkap (dua blok atau lebih)
    const g0 = isi[0];
    const satuHalaman = SEGMEN.filter((g) => g.s === g0.s && g.hal === g0.hal);
    const blokHalaman = new Set(satuHalaman.map((g) => g.blok));
    const akhirHalaman = isi[isi.length - 1].id === satuHalaman[satuHalaman.length - 1].id;
    const halamanLengkap = satuHalaman.every((g) => diBatch.has(g.id) || semuaAyat(s, g, (t) => t >= 1));
    if (akhirHalaman && halamanLengkap && blokHalaman.size > 1) {
      langkah.push({ jenis: 'halaman', segmen: satuHalaman, kali: p.gabung, judul: 'Lancarkan satu halaman' });
    }

    langkah.push({ jenis: 'uji', segmen: isi, kali: 1, judul: 'Uji tanpa melihat' });
  }
  return langkah;
}
