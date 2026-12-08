import { Text, TouchableOpacity, View } from 'react-native';

import { gaya } from '../ui';

// Tombol A+ dan A- untuk memperbesar atau memperkecil tampilan teks.
export function HurufUkuran({ onKecil, onBesar }: { onKecil: () => void; onBesar: () => void }) {
  return (
    <View style={[gaya.baris, { justifyContent: 'flex-end', gap: 8 }]}>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={onKecil} accessibilityLabel="Perkecil teks">
        <Text style={gaya.tombolSekunderTeks}>A−</Text>
      </TouchableOpacity>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={onBesar} accessibilityLabel="Perbesar teks">
        <Text style={gaya.tombolSekunderTeks}>A+</Text>
      </TouchableOpacity>
    </View>
  );
}
