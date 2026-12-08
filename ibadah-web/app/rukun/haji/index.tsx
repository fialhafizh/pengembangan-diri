import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { BAB_HAJI, DALIL_HAJI, DATA_HAJI, VIDEO_HAJI } from '../../../src/lib/haji';
import { GridBab, TombolMenu } from '../../../src/components/ibadah';
import { gaya, warna } from '../../../src/ui';

export default function MenuHaji() {
  const router = useRouter();
  const ke = (r: string) => () => router.push(r as never);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#111827', '#1F2937', '#92400E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#FCD34D', fontSize: 13 }}>🕋 Rukun Islam kelima</Text>
        <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 6 }}>Haji & Umrah</Text>
        <Text style={{ color: '#F3F4F6', marginTop: 6, lineHeight: 20, fontStyle: 'italic' }}>
          “Labbaika Allahumma labbaik, labbaika la syarika laka labbaik…”
        </Text>
        <Text style={{ color: '#D1D5DB', marginTop: 8, lineHeight: 19, fontSize: 13 }}>
          Haji mabrur tidak ada balasan baginya selain surga. — HR. Al-Bukhari 1773
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {[`${Object.keys(DALIL_HAJI).length} dalil`, `${BAB_HAJI.length} bab`, `${VIDEO_HAJI.length} video`].map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(252,211,77,0.18)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '600' }}>{x}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🕋" judul="Manasik Umrah" ket="7 langkah lengkap dengan dalil" onPress={ke('/rukun/haji/manasik')} />
        <TombolMenu ikon="📅" judul="Timeline Haji" ket="8–13 Dzulhijjah per hari" onPress={ke('/rukun/haji/timeline')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="⛔" judul="Larangan & Dam" ket="Tabel larangan ihram, fidyah" onPress={ke('/rukun/haji/larangan')} />
        <TombolMenu ikon="🤲" judul="Doa & Dzikir" ket="Talbiyah, Shafa, safar, pulang" onPress={ke('/rukun/haji/doa')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🐪" judul="Haji Nabi ﷺ" ket="Hadits Jabir, adegan demi adegan" onPress={ke('/rukun/haji/nabi')} />
        <TombolMenu ikon="🎥" judul="Video Kajian" ket={`${VIDEO_HAJI.length} video ustadz`} onPress={ke('/rukun/haji/video')} />
      </View>

      <Text style={[gaya.judul, { marginTop: 4 }]}>Fikih haji & umrah</Text>
      <GridBab daftar={BAB_HAJI} rute="/rukun/haji/bab" />

      <TouchableOpacity style={gaya.tombolSekunder} onPress={ke('/rukun/haji/bab?id=sumber')}>
        <Text style={gaya.tombolSekunderTeks}>📚 Sumber, kitab & buku rujukan</Text>
      </TouchableOpacity>
      <Text style={[gaya.label, { textAlign: 'center', color: warna.teksLemah }]}>{DATA_HAJI.catatanVerifikasi}</Text>
    </ScrollView>
  );
}
