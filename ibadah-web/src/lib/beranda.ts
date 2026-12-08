import { ambilItem, ambilLog, kunciHari, selesai, statusJendela, type Item } from './checklist';
import { geserHari, hitungRangkuman, ringkasHari, tanggalDari, type Rangkuman } from './statistik';
import { hariUzur } from './siklus/uzur';
import { hijriahDari, laranganPada, muatPuasa, sunnahPada, type Sunnah } from './puasa';
import { muatHafalan, ringkasTingkat, SEMUA_KUNCI } from './quran/hafalan';
import { pilihHarian, type HaditsLemah } from './hadits-lemah';
import type { Lokasi, MethodId } from './prayer';

// Data dasbor Beranda: semuanya dari penyimpanan perangkat, dihitung saat Beranda dibuka.

export type DataBeranda = {
  rangkuman: Rangkuman;
  pekan: { hari: string; label: string; persen: number; tercatat: boolean }[];
  sedangBuka: { item: Item; selesai: Date }[];
  berikutnyaBuka: { item: Item; mulai: Date } | null;
  puasa: { hari: string; sunnah: Sunnah[]; selisih: number } | null;
  larangan: string | null;
  hafalan: { hafal: number; total: number; sedang: number };
  hadits: HaditsLemah | null;
};

const NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export async function muatBeranda(lokasi: Lokasi | null, metode: MethodId, sekarang = new Date()): Promise<DataBeranda> {
  const hariIni = kunciHari(sekarang);
  const [items, log, uzur] = await Promise.all([ambilItem(), ambilLog(), hariUzur().catch(() => new Set<string>())]);
  const rangkuman = hitungRangkuman(items, log, hariIni, uzur);

  const pekan = Array.from({ length: 7 }, (_, i) => {
    const hari = geserHari(hariIni, i - 6);
    const r = ringkasHari(items, hari, log[hari], uzur.has(hari));
    return { hari, label: i === 6 ? 'Hari ini' : NAMA_HARI[tanggalDari(hari).getDay()], persen: r.persen, tercatat: r.tercatat };
  });

  // Item yang jendelanya sedang terbuka dan belum dikerjakan; dan jendela berikutnya.
  const sedangBuka: DataBeranda['sedangBuka'] = [];
  let berikutnyaBuka: DataBeranda['berikutnyaBuka'] = null;
  if (lokasi) {
    for (const it of items) {
      if (selesai(it, log[hariIni]?.[it.id])) continue;
      const st = statusJendela(it, lokasi, metode, sekarang);
      if (st.tipe === 'aktif') sedangBuka.push({ item: it, selesai: st.selesai });
      else if (st.tipe === 'belum' && (!berikutnyaBuka || st.mulai < berikutnyaBuka.mulai)) berikutnyaBuka = { item: it, mulai: st.mulai };
    }
    sedangBuka.sort((a, b) => a.selesai.getTime() - b.selesai.getTime());
  }

  // Puasa sunnah terdekat (hari ini s.d. 30 hari ke depan) dan larangan puasa hari ini.
  let puasa: DataBeranda['puasa'] = null;
  let larangan: string | null = null;
  try {
    const koreksi = (await muatPuasa()).pengaturan.koreksiHijriah ?? 0;
    const lHariIni = laranganPada(hariIni, hijriahDari(hariIni, koreksi));
    larangan = lHariIni?.haram ? lHariIni.nama : null;
    for (let i = 0; i <= 30 && !puasa; i++) {
      const hari = geserHari(hariIni, i);
      const s = sunnahPada(hari, hijriahDari(hari, koreksi));
      if (s.length) puasa = { hari, sunnah: s, selisih: i };
    }
  } catch {
    // data puasa gagal dimuat: lewati kartu puasa
  }

  let hafalan = { hafal: 0, total: SEMUA_KUNCI.length, sedang: 0 };
  try {
    const r = ringkasTingkat(await muatHafalan(), SEMUA_KUNCI);
    hafalan = { hafal: r.hafal, total: r.total, sedang: r.sedang };
  } catch {
    // abaikan
  }

  let hadits: HaditsLemah | null = null;
  try {
    hadits = pilihHarian(sekarang, hijriahDari(hariIni, 0).bulan);
  } catch {
    // abaikan
  }

  return { rangkuman, pekan, sedangBuka, berikutnyaBuka, puasa, larangan, hafalan, hadits };
}
