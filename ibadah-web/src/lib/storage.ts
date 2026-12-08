import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Lokasi, MethodId } from './prayer';

const KUNCI_LOKASI = 'lokasi.v1';
const KUNCI_METODE = 'metode.v1';
const KUNCI_UKURAN = 'ukuran-teks.v1';
const KUNCI_JAM_AIR = 'jam-air.v1';

// Penyimpanan lokal per perangkat. Gagal baca/tulis tidak boleh menghentikan aplikasi.
async function baca<T>(kunci: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(kunci);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function tulis(kunci: string, nilai: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    // diabaikan: pengguna tetap bisa memakai aplikasi tanpa menyimpan
  }
}

export const simpanLokasi = (l: Lokasi) => tulis(KUNCI_LOKASI, l);
export const ambilLokasi = () => baca<Lokasi>(KUNCI_LOKASI);

export const simpanMetode = (m: MethodId) => tulis(KUNCI_METODE, m);
export const ambilMetode = () => baca<MethodId>(KUNCI_METODE);

export const simpanUkuran = (u: number) => tulis(KUNCI_UKURAN, u);
export const ambilUkuran = () => baca<number>(KUNCI_UKURAN);

export const simpanJamAir = (jam: string[]) => tulis(KUNCI_JAM_AIR, jam);
export const ambilJamAir = () => baca<string[]>(KUNCI_JAM_AIR);

// Format jam HH:MM 24 jam. Mengembalikan null jika tidak sah.
export function rapikanJam(teks: string): string | null {
  const m = teks.trim().replace('.', ':').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mn = parseInt(m[2], 10);
  if (h > 23 || mn > 59) return null;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

// Mengurai daftar jam yang dipisah koma. Jam tidak sah dibuang, hasil diurutkan tanpa duplikat.
export function uraiDaftarJam(teks: string): string[] {
  const hasil = teks.split(',').map(rapikanJam).filter((x): x is string => x !== null);
  return [...new Set(hasil)].sort();
}
