// Hari Jumat: data sunnah (src/data/jumat.json), checklist per pekan, dan posisi bacaan Al-Kahfi.
// Disimpan di 'jumat.v1' dan 'kahfi.v1' (ikut akun, digabung per tanggal Jumat).
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import data from '../data/jumat.json';
import type { DalilLengkap } from '../components/dalil';
import { kunciJumat } from './jumat-waktu';

export type SunnahJumat = { id: string; ikon: string; judul: string; isi: string; dalil: (DalilLengkap & { id: string })[] };
export const JUMAT = data as unknown as {
  keutamaan: DalilLengkap[];
  sunnah: SunnahJumat[];
  peringatan: { judul: string; isi: string; dalil: DalilLengkap[] }[];
  subuh: DalilLengkap;
};

const K_CEK = 'jumat.v1';
const K_KAHFI = 'kahfi.v1';
type Peta<T> = Record<string, T>;

async function baca<T>(k: string): Promise<Peta<T>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(k)) ?? '{}') ?? {};
  } catch {
    return {};
  }
}
const tulis = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

/** Simpan hanya 12 pekan terakhir supaya data tidak membengkak. */
const pangkas = <T,>(p: Peta<T>) => Object.fromEntries(Object.entries(p).sort(([a], [b]) => b.localeCompare(a)).slice(0, 12));

export function useJumat(kini: Date = new Date()) {
  const kunci = kunciJumat(kini);
  const [cek, setCek] = useState<string[]>([]);
  const [ayatKahfi, setAyatKahfi] = useState(0);

  const muat = useCallback(async () => {
    const [c, k] = await Promise.all([baca<string[]>(K_CEK), baca<number>(K_KAHFI)]);
    return { cek: c[kunci] ?? [], ayat: k[kunci] ?? 0 };
  }, [kunci]);
  useEffect(() => {
    let hidup = true;
    muat().then((r) => {
      if (!hidup) return;
      setCek(r.cek);
      setAyatKahfi(r.ayat);
    });
    return () => {
      hidup = false;
    };
  }, [muat]);

  const alihkan = useCallback(async (id: string) => {
    const p = await baca<string[]>(K_CEK);
    const lama = p[kunci] ?? [];
    p[kunci] = lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id];
    setCek(p[kunci]);
    await tulis(K_CEK, pangkas(p));
  }, [kunci]);

  /** Tandai ayat terakhir yang dibaca; 110 = selesai (otomatis mencentang sunnah 'kahfi'). */
  const tandaiKahfi = useCallback(async (ayat: number) => {
    const p = await baca<number>(K_KAHFI);
    p[kunci] = Math.max(p[kunci] ?? 0, ayat);
    setAyatKahfi(p[kunci]);
    await tulis(K_KAHFI, pangkas(p));
    if (p[kunci] >= 110) {
      const c = await baca<string[]>(K_CEK);
      if (!(c[kunci] ?? []).includes('kahfi')) {
        c[kunci] = [...(c[kunci] ?? []), 'kahfi'];
        setCek(c[kunci]);
        await tulis(K_CEK, pangkas(c));
      }
    }
  }, [kunci]);

  return { kunci, cek, ayatKahfi, alihkan, tandaiKahfi, muat };
}
