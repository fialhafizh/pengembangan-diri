import { muatKeuangan } from './keuangan/db';
import { geser, keHari } from './keuangan/format';

// Pengingat Catatan Keuangan: "sudah dicatat?" harian (hanya bila hari itu belum ada transaksi)
// untuk 3 hari ke depan, dan cocokkan saldo setiap Minggu 19.00.

export type RencanaKeuangan = { judul: string; isi: string; waktu: Date; data: { url: string } };
export const SLOT_KEUANGAN = 4;

export async function rencanaKeuangan(sekarang: Date): Promise<RencanaKeuangan[]> {
  const d = await muatKeuangan();
  const p = d.pengaturan;
  if (!p.sudahMulai) return [];
  const hasil: RencanaKeuangan[] = [];
  const hariIni = keHari(sekarang);

  if (p.pengingatHarian) {
    const [j, m] = p.pengingatHarian.split(':').map((x) => parseInt(x, 10));
    const adaHariIni = d.transaksi.some((t) => t.waktu.startsWith(hariIni));
    for (let i = 0; i < 3; i++) {
      if (i === 0 && adaHariIni) continue;
      const w = new Date(sekarang);
      w.setDate(w.getDate() + i);
      w.setHours(j, m, 0, 0);
      if (w <= sekarang) continue;
      hasil.push({
        judul: '💸 Sudah catat pengeluaran hari ini?',
        isi: 'Jajan, parkir, ojek, sekecil apa pun. Ketuk untuk mencatat dalam 3 ketukan.',
        waktu: w,
        data: { url: '/keuangan/catat' },
      });
    }
  }

  if (p.pengingatCocok && d.dompet.some((x) => !x.arsip)) {
    const w = new Date(sekarang);
    w.setDate(w.getDate() + ((7 - w.getDay()) % 7));
    w.setHours(19, 0, 0, 0);
    if (w <= sekarang) w.setDate(w.getDate() + 7);
    const lama = d.dompet.filter((x) => !x.arsip && (!x.dicocokkanPada || x.dicocokkanPada.slice(0, 10) < geser(hariIni, -6))).map((x) => x.nama);
    hasil.push({
      judul: '✓ Waktunya cocokkan saldo',
      isi: lama.length ? `Cocokkan ${lama.slice(0, 3).join(', ')}${lama.length > 3 ? ', …' : ''} dengan saldo asli di aplikasinya.` : 'Cek apakah saldo di catatan sama dengan saldo asli dompetmu.',
      waktu: w,
      data: { url: '/keuangan/dompet' },
    });
  }
  return hasil.slice(0, SLOT_KEUANGAN);
}
