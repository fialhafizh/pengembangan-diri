// Ka'bah, Makkah
export const KAABAH = { lat: 21.4225, lng: 39.8262 };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

// Arah kiblat dari utara sejati searah jarum jam (0-360), dihitung dengan great-circle bearing.
export function arahKiblat(lat: number, lng: number): number {
  const φ1 = rad(lat);
  const φ2 = rad(KAABAH.lat);
  const Δλ = rad(KAABAH.lng - lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

// Jarak ke Ka'bah dalam kilometer (rumus haversine).
export function jarakKiblatKm(lat: number, lng: number): number {
  const R = 6371;
  const φ1 = rad(lat);
  const φ2 = rad(KAABAH.lat);
  const dφ = φ2 - φ1;
  const dλ = rad(KAABAH.lng - lng);
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Selisih terpendek dari sudut `dari` ke sudut `ke`, dalam rentang -180 sampai 180.
// Positif berarti searah jarum jam (putar ke kanan).
export function selisihSudut(dari: number, ke: number): number {
  return ((((ke - dari) % 360) + 540) % 360) - 180;
}
