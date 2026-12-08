import { Text, View, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { DALIL_HAJI, JABIR } from '../../../src/lib/haji';
import { KartuDalil } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

// Hadits panjang Jabir (Shahih Muslim 1218) dipotong per adegan — dasar buku "Hajjatun Nabi" Al-Albani.
export default function HajiNabi() {
  const { skala, ubah } = useUkuran();
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#78350F', '#B45309']} style={{ borderRadius: 18, padding: 16 }}>
        <Text style={{ color: '#FEF3C7', fontSize: 13 }}>Shahih Muslim 1218 · Jabir bin 'Abdillah</Text>
        <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '800', marginTop: 4 }}>Haji Nabi ﷺ, adegan demi adegan</Text>
        <Text style={{ color: '#FDE68A', marginTop: 6, lineHeight: 19, fontSize: 13 }}>
          Hadits terpanjang dan terlengkap tentang haji wada' — dijadikan buku tersendiri oleh Syaikh Al-Albani (Hajjatun Nabi ﷺ). Ketuk tiap adegan untuk membaca teks Arab dan terjemahnya.
        </Text>
      </LinearGradient>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      {JABIR.map((x, i) => (
        <View key={x} style={{ gap: 6 }}>
          <Text style={{ color: warna.utama, fontWeight: '800' }}>Adegan {i + 1}</Text>
          {DALIL_HAJI[x] && <KartuDalil d={DALIL_HAJI[x]} skala={skala} terbukaAwal={i === 0} />}
        </View>
      ))}
    </ScrollView>
  );
}
