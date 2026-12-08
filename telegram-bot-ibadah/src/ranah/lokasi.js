// Lokasi pengguna: dari "Bagikan lokasi" Telegram (koordinat tepat) atau ketik nama kota/kabupaten.
import KAB from '../data/kabupaten.json';
import { zonaProvinsi } from '../inti/waktu.js';

// [nama, lat, lng, kodeProv, namaProv]
const normal = (s) => s.toLowerCase().replace(/^(kab\.?|kabupaten|kota)\s+/, '').replace(/[^a-z0-9 ]/g, '').trim();

export function cariKota(teks) {
  const q = normal(teks);
  if (q.length < 3) return [];
  const skor = (k) => {
    const n = normal(k[0]);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (n.includes(q)) return 2;
    if (normal(k[4]).includes(q)) return 3;
    return 9;
  };
  return KAB.map((k, i) => ({ k, i, s: skor(k) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s || a.k[0].localeCompare(b.k[0]))
    .slice(0, 8)
    .map((x) => x.i);
}

export function dariIndeks(i) {
  const k = KAB[i];
  if (!k) return null;
  return { nama: `${k[0]}, ${k[4]}`, lat: k[1], lng: k[2], prov: k[3], tz: zonaProvinsi(k[3]) };
}

export const namaKab = (i) => (KAB[i] ? `${KAB[i][0]}, ${KAB[i][4]}` : '');

/** Koordinat GPS → nama kabupaten terdekat (untuk label & zona waktu); koordinat tetap yang asli. */
export function dariKoordinat(lat, lng) {
  let terbaik = 0;
  let jarak = Infinity;
  KAB.forEach((k, i) => {
    const d = (k[1] - lat) ** 2 + ((k[2] - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < jarak) {
      jarak = d;
      terbaik = i;
    }
  });
  const k = KAB[terbaik];
  const diIndonesia = Math.sqrt(jarak) < 3; // ±300 km dari pusat kabupaten terdekat
  return {
    nama: diIndonesia ? `${k[0]}, ${k[4]} (GPS)` : `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
    lat: +lat.toFixed(4),
    lng: +lng.toFixed(4),
    prov: k[3],
    tz: diIndonesia ? zonaProvinsi(k[3]) : Math.round(lng / 15),
  };
}
