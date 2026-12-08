import { useEffect, useState } from 'react';

import { ambilUkuran, simpanUkuran } from '../lib/storage';

// Skala ukuran huruf. Indeks 2 = normal (1.0).
const SKALA = [0.85, 0.95, 1, 1.1, 1.2, 1.35, 1.5];
const NORMAL = 2;

export function useUkuran() {
  const [indeks, setIndeks] = useState(NORMAL);

  useEffect(() => {
    ambilUkuran().then((v) => {
      if (typeof v === 'number' && v >= 0 && v < SKALA.length) setIndeks(v);
    });
  }, []);

  const ubah = (langkah: number) => {
    setIndeks((i) => {
      const n = Math.min(SKALA.length - 1, Math.max(0, i + langkah));
      simpanUkuran(n);
      return n;
    });
  };

  return { skala: SKALA[indeks], ubah };
}
