import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { DALIL_HAJI, HARI_HAJI } from '../../../src/lib/haji';
import { KartuDalil } from '../../../src/components/dalil';
import { Poin } from '../../../src/components/ibadah';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

const WARNA = ['#0E7490', '#B45309', '#4338CA', '#BE123C', '#047857', '#047857', '#047857'];

// Timeline hari-hari haji (8–13 Dzulhijjah) dengan tab per hari.
export default function TimelineHaji() {
  const { skala, ubah } = useUkuran();
  const [i, setI] = useState(0);
  const h = HARI_HAJI[i];

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {HARI_HAJI.map((x, j) => (
          <TouchableOpacity
            key={x.tanggal}
            onPress={() => setI(j)}
            style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: j === i ? WARNA[j] : warna.kartu, borderWidth: 1, borderColor: j === i ? WARNA[j] : warna.garis }}>
            <Text style={{ color: j === i ? '#FFF' : warna.teks, fontWeight: '700', fontSize: 13 }}>{x.tanggal.replace(' Dzulhijjah', '')}</Text>
            <Text style={{ color: j === i ? '#F3F4F6' : warna.teksLemah, fontSize: 11 }}>{x.nama.split(' (')[0]}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <View style={[gaya.kartu, { borderLeftWidth: 5, borderLeftColor: WARNA[i] }]}>
        <Text style={{ color: WARNA[i], fontWeight: '700', fontSize: 13 }}>
          {h.tanggal} · 📍 {h.tempat}
        </Text>
        <Text style={[gaya.judul, { fontSize: 20 * skala, marginTop: 2 }]}>{h.nama}</Text>
        <Poin daftar={h.amalan} skala={skala} />
      </View>
      {h.dalil.length > 0 && <Text style={gaya.judul}>Dalil ({h.dalil.length})</Text>}
      {h.dalil.filter((x) => DALIL_HAJI[x]).map((x) => (
        <KartuDalil key={x} d={DALIL_HAJI[x]} skala={skala} />
      ))}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {i > 0 && (
          <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => setI(i - 1)}>
            <Text style={gaya.tombolSekunderTeks}>‹ {HARI_HAJI[i - 1].tanggal}</Text>
          </TouchableOpacity>
        )}
        {i < HARI_HAJI.length - 1 && (
          <TouchableOpacity style={[gaya.tombol, { flex: 1 }]} onPress={() => setI(i + 1)}>
            <Text style={gaya.tombolTeks}>{HARI_HAJI[i + 1].tanggal} ›</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}
