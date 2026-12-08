import { View } from 'react-native';

import { warna } from '../ui';

// Garis kemajuan sederhana. `nilai` 0 sampai 1.
export function BarProgres({ nilai, tinggi = 8, isi = warna.utama }: { nilai: number; tinggi?: number; isi?: string }) {
  const p = Math.max(0, Math.min(1, nilai));
  return (
    <View style={{ height: tinggi, borderRadius: tinggi / 2, backgroundColor: warna.utamaTerang, overflow: 'hidden' }}>
      <View style={{ width: `${p * 100}%`, height: '100%', borderRadius: tinggi / 2, backgroundColor: isi }} />
    </View>
  );
}
