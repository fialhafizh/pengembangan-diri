import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { BAB_ZAKAT, DALIL_ZAKAT, DATA_ZAKAT, rupiah, nilaiNishab, useZakat, VIDEO_ZAKAT } from '../../../src/lib/zakat';
import { GridBab, TombolMenu } from '../../../src/components/ibadah';
import { gaya, warna } from '../../../src/ui';

export default function MenuZakat() {
  const router = useRouter();
  const z = useZakat();
  const adaHarga = !!z && z.hargaEmas > 0 && z.hargaPerak > 0;
  const nishab = adaHarga ? nilaiNishab(z.dasar, z.hargaEmas, z.hargaPerak) : 0;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#064E3B', '#047857', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#A7F3D0', fontSize: 13 }}>💰 Rukun Islam ketiga</Text>
        <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 6 }}>Zakat</Text>
        <Text style={{ color: '#ECFDF5', marginTop: 6, lineHeight: 20, fontStyle: 'italic' }}>
          “Ambillah zakat dari harta mereka, guna membersihkan dan menyucikan mereka.” — QS At-Taubah: 103
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {[`${Object.keys(DALIL_ZAKAT).length} dalil`, `${BAB_ZAKAT.length} bab`, `${VIDEO_ZAKAT.length} video`].map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>{x}</Text>
            </View>
          ))}
        </View>
        <TouchableOpacity
          onPress={() => router.push('/rukun/zakat/kalkulator')}
          style={{ marginTop: 14, backgroundColor: '#FBBF24', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
          <Text style={{ color: '#3B2A00', fontWeight: '800', fontSize: 15 }}>🧮 Hitung Zakat Saya</Text>
        </TouchableOpacity>
        <Text style={{ color: '#D1FAE5', fontSize: 12, marginTop: 8, textAlign: 'center' }}>
          {adaHarga ? `Nishab (${z.dasar}) saat ini ≈ ${rupiah(nishab)}` : `Nishab: ${DATA_ZAKAT.nishab.emasGram} g emas / ${DATA_ZAKAT.nishab.perakGram} g perak · isi harga di kalkulator`}
        </Text>
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🤲" judul="8 Penerima" ket="Asnaf QS At-Taubah 60" onPress={() => router.push('/rukun/zakat/bab?id=penerima')} />
        <TombolMenu ikon="🎥" judul="Video Kajian" ket={`${VIDEO_ZAKAT.length} video ustadz`} onPress={() => router.push('/rukun/zakat/video')} />
      </View>

      <Text style={[gaya.judul, { marginTop: 4 }]}>Fikih zakat lengkap</Text>
      <GridBab daftar={BAB_ZAKAT} rute="/rukun/zakat/bab" />

      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/rukun/zakat/bab?id=salah')}>
        <Text style={gaya.tombolSekunderTeks}>❗ Kesalahpahaman seputar zakat</Text>
      </TouchableOpacity>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/rukun/zakat/bab?id=sumber')}>
        <Text style={gaya.tombolSekunderTeks}>📚 Sumber, kitab & buku rujukan</Text>
      </TouchableOpacity>
      <Text style={[gaya.label, { textAlign: 'center', color: warna.teksLemah }]}>{DATA_ZAKAT.catatanVerifikasi}</Text>
    </ScrollView>
  );
}
