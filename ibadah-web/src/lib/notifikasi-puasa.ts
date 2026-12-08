import { geserHari, tanggalDari } from './statistik';
import { kunciHari } from './checklist';
import { jadwalHari, type Lokasi, type MethodId } from './prayer';
import { hijriahDari, laranganPada, muatPuasa, sunnahPada } from './puasa';
import type { SimpananSiklus } from './siklus/store';
import { prediksi, sedangHaid } from './siklus/prediksi';

// Pengingat puasa: malam sebelum puasa sunnah (dengan dalil dan keutamaannya), sahur sunnah, dan sahur Ramadhan.
// Dijadwalkan sampai 14 hari ke depan supaya tetap berbunyi walau aplikasi jarang dibuka.

export type RencanaPuasa = { judul: string; isi: string; waktu: Date };
const HARI_KE_DEPAN = 14;
export const SLOT_PUASA = 12; // slot yang dicadangkan dari batas 64 notifikasi iOS

function padaJam(hari: string, hm: string): Date {
  const [h, m] = hm.split(':').map((x) => parseInt(x, 10));
  const d = tanggalDari(hari);
  d.setHours(h, m, 0, 0);
  return d;
}

// Uzur haid pada hari tertentu: tercatat, atau masih dalam perkiraan lama haid yang sedang berjalan
function uzurPada(siklus: SimpananSiklus | null, hari: string, hariIni: string): boolean {
  if (!siklus?.onboarding.selesai || !siklus.pengaturan.uzur) return false;
  if (sedangHaid(siklus, hari)) return true;
  const ps = prediksi(siklus);
  if (!ps.sedangHaid || ps.hariSiklus === null || ps.hariSiklus === undefined) return false;
  let selisih = 0;
  for (let d = hariIni; d < hari; d = geserHari(d, 1)) selisih++;
  return ps.hariSiklus + selisih <= ps.est.lama;
}

export async function rencanaPuasa(
  sekarang: Date,
  lokasi: Lokasi | null,
  metode: MethodId,
  siklus: SimpananSiklus | null
): Promise<RencanaPuasa[]> {
  const p = await muatPuasa();
  const s = p.pengaturan;
  const hariIni = kunciHari(sekarang);
  const hasil: RencanaPuasa[] = [];

  for (let i = 0; i <= HARI_KE_DEPAN; i++) {
    const hari = geserHari(hariIni, i); // hari puasa
    const h = hijriahDari(hari, s.koreksiHijriah);
    if (laranganPada(hari, h)?.haram) continue;
    const malam = padaJam(geserHari(hari, -1), s.jam);
    const uzur = uzurPada(siklus, hari, hariIni);

    // Malam ganjil sepuluh terakhir: malam ke-n dimulai Maghrib sehari sebelumnya
    if (h.bulan === 9 && h.hari >= 21 && h.hari % 2 === 1 && s.lailatulQadar && malam > sekarang) {
      hasil.push({
        judul: `✨ Malam ini malam ke-${h.hari} Ramadhan`,
        isi: "Carilah Lailatul Qadar di malam-malam ganjil sepuluh terakhir (HR. Bukhari 2017). Perbanyak doa: Allahumma innaka 'afuwwun kariim, tuhibbul 'afwa fa'fu 'anni (HR. Tirmidzi 3513).",
        waktu: malam,
      });
    }

    // Sahur Ramadhan
    if (h.bulan === 9) {
      if (s.sahurRamadhan && lokasi && !uzur) {
        const waktu = new Date(jadwalHari(tanggalDari(hari), lokasi, metode).subuh.getTime() - 45 * 60_000);
        if (waktu > sekarang) hasil.push({ judul: `Sahur Ramadhan hari ke-${h.hari} 🌙`, isi: '"Makan sahurlah kalian, karena dalam sahur ada keberkahan." (HR. Bukhari 1923)', waktu });
      }
      continue;
    }

    // Puasa Syawal cukup diingatkan sekali, di awal (2 Syawal)
    const sunnah = sunnahPada(hari, h).filter((x) => x.notif && s.pengingat[x.id] && (x.id !== 'syawal' || h.hari === 2));
    if (!sunnah.length || uzur) continue;

    const utama = sunnah[0];
    const nama = sunnah.map((x) => x.nama.replace(/ \(.*\)$/, '')).join(' + ');
    if (malam > sekarang) {
      hasil.push({ judul: `🌙 Besok ${nama}`, isi: `${utama.notif} Pasang niat malam ini dan siapkan sahur.`, waktu: malam });
    }
    if (s.sahur && lokasi) {
      const waktu = new Date(jadwalHari(tanggalDari(hari), lokasi, metode).subuh.getTime() - 45 * 60_000);
      if (waktu > sekarang) hasil.push({ judul: `Sahur: ${nama}`, isi: '"Makan sahurlah kalian, karena dalam sahur ada keberkahan." (HR. Bukhari 1923)', waktu });
    }
  }
  return hasil.sort((a, b) => a.waktu.getTime() - b.waktu.getTime()).slice(0, SLOT_PUASA);
}
