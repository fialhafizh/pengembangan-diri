import { Text, View, ScrollView } from 'react-native';

import { DAM, DALIL_HAJI, LARANGAN } from '../../../src/lib/haji';
import { KartuDalil } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

const WARNA_UNTUK: Record<string, string> = { Pria: '#1D4ED8', Wanita: '#BE185D', 'Pria & wanita': warna.utama };

export default function LaranganDam() {
  const { skala, ubah } = useUkuran();
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <Text style={gaya.judul}>Larangan ihram</Text>
      <View style={gaya.peringatan}>
        <Text style={gaya.peringatanTeks}>
          Melanggar karena lupa, tidak tahu, atau dipaksa: tidak berdosa dan tidak ada fidyah menurut pendapat Ibnu Baz & Al-'Utsaimin — segera hentikan saat ingat. Jumhur tetap mewajibkan fidyah pada mencukur dan memotong kuku.
        </Text>
      </View>
      {LARANGAN.map((l, i) => (
        <View key={i} style={gaya.kartu}>
          <View style={[gaya.baris, { alignItems: 'flex-start', gap: 8 }]}>
            <Text style={[gaya.judul, { flex: 1, fontSize: 15 * skala }]}>
              {i + 1}. {l.larangan}
            </Text>
            <Text style={{ color: '#FFF', backgroundColor: WARNA_UNTUK[l.untuk] ?? warna.utama, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, overflow: 'hidden' }}>
              {l.untuk}
            </Text>
          </View>
          <Text style={{ color: warna.peringatan, fontSize: 14 * skala, lineHeight: 20 * skala, marginTop: 6 }}>⚖️ {l.akibat}</Text>
        </View>
      ))}

      <Text style={[gaya.judul, { marginTop: 8 }]}>Tabel dam & fidyah</Text>
      {DAM.map((d, i) => (
        <View key={i} style={[gaya.kartu, { borderLeftWidth: 4, borderLeftColor: warna.utama }]}>
          <Text style={[gaya.label, { color: warna.utama, fontWeight: '700' }]}>{d.jenis}</Text>
          <Text style={[gaya.judul, { fontSize: 15 * skala, marginTop: 2 }]}>{d.sebab}</Text>
          <Text style={{ fontSize: 14 * skala, color: warna.teks, lineHeight: 21 * skala, marginTop: 4 }}>{d.isi}</Text>
          <Text style={[gaya.label, { marginTop: 4 }]}>Dalil: {d.dalil}</Text>
        </View>
      ))}

      <Text style={[gaya.judul, { marginTop: 8 }]}>Dalil pokok</Text>
      {['q2_196', 'q2_197', 'b1814', 'q5_95', 'b1838', 'b1847'].map((x) => DALIL_HAJI[x] && <KartuDalil key={x} d={DALIL_HAJI[x]} skala={skala} />)}
    </ScrollView>
  );
}
