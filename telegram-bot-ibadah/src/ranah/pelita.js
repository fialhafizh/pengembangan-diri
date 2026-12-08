// Pelita Hari Ini: satu ayat, satu hadits, satu sunnah kecil per hari (sama untuk semua orang).
import P from '../data/pelita.json' with { type: 'json' };

const hariKe = (hari) => Math.floor(Date.parse(`${hari}T00:00:00Z`) / 86_400_000);

export function pelitaHari(hari) {
  const n = hariKe(hari);
  return { ayat: P.ayat[n % P.ayat.length], hadits: P.hadits[n % P.hadits.length], sunnah: P.sunnah[n % P.sunnah.length] };
}

export const jumlahPelita = () => ({ ayat: P.ayat.length, hadits: P.hadits.length, sunnah: P.sunnah.length });
