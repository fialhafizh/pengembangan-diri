import { Text, TouchableOpacity, View } from 'react-native';

import { gaya, warna } from '../../ui';

/** Kartu kecil promosi situs saudara: Pengembangan Diri (akun yang sama). */
export function KartuIklanPD() {
  return (
    <TouchableOpacity accessibilityRole="link" accessibilityLabel="Buka Pengembangan Diri" onPress={() => location.assign('/pengembangan-diri/')}
      style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
      <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 22 }}>🎯</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', color: warna.teks, fontSize: 16 }}>Pengembangan Diri</Text>
        <Text style={[gaya.label, { lineHeight: 18 }]}>Latihan tes potensi, simulasi SKD CPNS, tes IQ, DISC, dan MBTI. Pakai akun yang sama.</Text>
      </View>
      <Text style={{ color: '#4F46E5', fontSize: 20, fontWeight: '700' }}>›</Text>
    </TouchableOpacity>
  );
}
