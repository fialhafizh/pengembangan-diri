import { Text, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { DALIL } from '../../../src/lib/puasa';
import { BAB_RAMADHAN, DATA_RAMADHAN } from '../../../src/lib/ramadhan';
import { KartuDalil, Disclaimer } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

export default function BabRamadhan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { skala, ubah } = useUkuran();
  const bab = BAB_RAMADHAN.find((b) => b.id === id);
  if (!bab) return <View style={gaya.layar} />;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: bab.judul }} />
      <Disclaimer teks={DATA_RAMADHAN.catatan} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <View style={gaya.kartu}>
        <Text style={{ fontSize: 34 }}>{bab.ikon}</Text>
        <Text style={[gaya.judul, { fontSize: 19 * skala, marginTop: 4 }]}>{bab.judul}</Text>
        <Text style={{ fontSize: 15 * skala, color: warna.teksLemah, lineHeight: 22 * skala, marginTop: 4 }}>{bab.ringkas}</Text>
        {bab.poin.map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Text style={{ color: warna.utama, fontWeight: '800', fontSize: 14 * skala }}>{i + 1}.</Text>
            <Text style={{ flex: 1, fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{x}</Text>
          </View>
        ))}
      </View>
      {bab.dalil.length > 0 && <Text style={[gaya.judul, { marginTop: 4 }]}>Dalil ({bab.dalil.length})</Text>}
      {bab.dalil.filter((x) => DALIL[x]).map((x) => (
        <KartuDalil key={x} d={DALIL[x]} skala={skala} />
      ))}
    </ScrollView>
  );
}
