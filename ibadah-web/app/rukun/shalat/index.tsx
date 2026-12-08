import { Text, TouchableOpacity, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { BAB_SHALAT, cariBab, DALIL_SHALAT, DATA_SHALAT, KELOMPOK_SHALAT, VIDEO_SHALAT } from '../../../src/lib/shalat';
import { TombolMenu } from '../../../src/components/ibadah';
import { gaya, warna } from '../../../src/ui';

// Menu Shalat & Thaharah: tata cara bergambar, bab per kelompok, kesalahan umum, video, dan sumber.
export default function MenuShalat() {
  const router = useRouter();
  const ke = (r: string) => () => router.push(r as never);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#0F172A', '#1E3A8A', '#0F766E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#BFDBFE', fontSize: 13 }}>🕌 Rukun Islam kedua</Text>
        <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 6 }}>Thaharah & Shalat</Text>
        <Text style={{ color: '#E0F2FE', marginTop: 6, lineHeight: 20, fontStyle: 'italic' }}>
          “Shalatlah sebagaimana kalian melihat aku shalat.” — HR. Al-Bukhari 631
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {[`${Object.keys(DALIL_SHALAT).length} dalil`, `${BAB_SHALAT.length} bab`, `${VIDEO_SHALAT.length} video`].map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>{x}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🧎" judul="Tata Cara Shalat" ket="18 langkah bergambar + dalil" onPress={ke('/rukun/shalat/tatacara')} />
        <TombolMenu ikon="❗" judul="Kesalahan Umum" ket="Thaharah, shalat, Jumat, jenazah" onPress={ke('/rukun/shalat/bab/kesalahan')} />
      </View>

      {KELOMPOK_SHALAT.map((k) => (
        <View key={k.id} style={[gaya.kartu, { gap: 4 }]}>
          <Text style={[gaya.judul, { fontSize: 17 }]}>
            {k.ikon} {k.judul}
          </Text>
          <Text style={gaya.label}>{k.ket}</Text>
          {k.bab.map((id) => {
            const b = cariBab(id);
            if (!b) return null;
            return (
              <TouchableOpacity
                key={id}
                onPress={ke(`/rukun/shalat/bab/${id}`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis }}>
                <Text style={{ fontSize: 20 }}>{b.ikon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: warna.teks, fontWeight: '600', fontSize: 15 }}>{b.judul}</Text>
                  <Text style={[gaya.label, { fontSize: 12 }]}>{b.dalil.length} dalil</Text>
                </View>
                <Text style={{ color: warna.utama, fontSize: 18 }}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🎥" judul="Video Kajian" ket={`${VIDEO_SHALAT.length} kajian & playlist`} onPress={ke('/rukun/shalat/video')} />
        <TombolMenu ikon="📚" judul="Sumber & Kitab" ket="Sifat Shalat Nabi, Bulughul Maram" onPress={ke('/rukun/shalat/bab/sumber')} />
      </View>
      <Text style={[gaya.label, { textAlign: 'center' }]}>{DATA_SHALAT.catatan}</Text>
    </ScrollView>
  );
}
