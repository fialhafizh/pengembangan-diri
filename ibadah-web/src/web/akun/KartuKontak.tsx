import { Linking, Text, TouchableOpacity, View } from 'react-native';

import { gaya } from '../../ui';

/** Kontak owner untuk kendala akun. */
export function KartuKontak() {
  return (
    <View style={[gaya.kartu, { gap: 8 }]}>
      <Text style={gaya.judul}>Kontak</Text>
      <Text style={gaya.subjudul}>Ada kendala akun atau lupa kata sandi? Hubungi owner, owner bisa membantu memulihkan akunmu.</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => Linking.openURL('https://wa.me/628127380460')}>
          <Text style={gaya.tombolSekunderTeks}>💬 WhatsApp 0812-7380-460</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => Linking.openURL('https://t.me/dafsk')}>
          <Text style={gaya.tombolSekunderTeks}>✈️ Telegram @dafsk</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
