import { geserHari, tanggalDari } from './statistik';
import { kunciHari } from './checklist';
import { hijriahDari, muatPuasa } from './puasa';
import { muatHL, pilihHarian } from './hadits-lemah';

// Pengingat "Waspada hadits lemah": satu hadits lemah/palsu populer per hari pada jam pilihan,
// dijadwalkan 7 hari ke depan. Menekan notifikasi membuka halaman penjelasannya.

export type RencanaHadits = { judul: string; isi: string; waktu: Date; data: { url: string } };
export const SLOT_HADITS = 7; // dicadangkan dari batas 64 notifikasi iOS

export async function rencanaHadits(sekarang: Date): Promise<RencanaHadits[]> {
  const s = await muatHL();
  if (!s.aktif) return [];
  let koreksi = 0;
  try {
    koreksi = (await muatPuasa()).pengaturan.koreksiHijriah ?? 0;
  } catch {
    // pengaturan puasa gagal dimuat: pakai hijriah tanpa koreksi
  }
  const [jam, menit] = s.jam.split(':').map((x) => parseInt(x, 10));
  const hasil: RencanaHadits[] = [];
  for (let i = 0; hasil.length < SLOT_HADITS && i <= SLOT_HADITS; i++) {
    const hari = geserHari(kunciHari(sekarang), i);
    const waktu = tanggalDari(hari);
    waktu.setHours(jam, menit, 0, 0);
    if (waktu <= sekarang) continue;
    const h = pilihHarian(waktu, hijriahDari(hari, koreksi).bulan);
    hasil.push({
      judul: `⚠️ Bukan hadits shahih (${h.derajat.toLowerCase()})`,
      isi: `“${h.judul}”. Ketuk untuk melihat penilaian ulama dan dalil shahih penggantinya.`,
      waktu,
      data: { url: `/hadits-lemah/${h.id}` },
    });
  }
  return hasil;
}
