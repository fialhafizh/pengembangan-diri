import { hariHaidTercatat } from './prediksi';
import { muatSiklus } from './store';

export { itemUzur } from '../checklist';

// Hari-hari uzur (haid yang dicatat), hanya bila fitur uzur diaktifkan di Pengaturan Siklus.
export async function hariUzur(): Promise<Set<string>> {
  const s = await muatSiklus();
  return s.pengaturan.uzur ? hariHaidTercatat(s) : new Set();
}
