import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { babBerikut, cariBab, DALIL_SHALAT, EBOOK_SHALAT, kesalahanPerFase, SUMBER_SHALAT } from '../../../../src/lib/shalat';
import { DaftarDalil, DaftarSumber, Poin } from '../../../../src/components/ibadah';
import { HurufUkuran } from '../../../../src/components/ukuran';
import { BookmarkTombol } from '../../../../src/components/bookmark-tombol';
import { HaditsLemahTerkait } from '../../../../src/components/hadits-lemah';
import { useUkuran } from '../../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../../src/ui';

export default function BabShalat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { skala, ubah } = useUkuran();

  if (id === 'sumber') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Sumber Shalat & Thaharah' }} />
        <DaftarSumber sumber={SUMBER_SHALAT} ebook={EBOOK_SHALAT} />
      </ScrollView>
    );
  }
  if (id === 'kesalahan') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Kesalahan Umum' }} />
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
        {kesalahanPerFase().map((g) => (
          <View key={g.fase} style={gaya.kartu}>
            <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{g.fase}</Text>
            {g.daftar.map((k, i) => (
              <View key={i} style={{ marginTop: 8, paddingTop: 8, borderTopWidth: i ? 1 : 0, borderColor: warna.garis }}>
                <Text style={{ color: '#B91C1C', fontSize: 14 * skala, lineHeight: 20 * skala }}>✗ {k.salah}</Text>
                <Text style={{ color: warna.utama, fontSize: 14 * skala, lineHeight: 20 * skala, marginTop: 4 }}>✓ {k.benar}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    );
  }

  const bab = cariBab(id);
  if (!bab) {
    return (
      <View style={gaya.layar}>
        <View style={[gaya.kartu, { margin: 16 }]}>
          <Text style={gaya.subjudul}>Bab ini belum tersedia.</Text>
        </View>
      </View>
    );
  }
  const berikut = babBerikut(bab.id);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: bab.judul }} />
      <View style={gaya.baris}>
        <BookmarkTombol id={`bab:${bab.id}`} />
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      </View>
      <View style={gaya.kartu}>
        <Text style={{ fontSize: 32 }}>{bab.ikon}</Text>
        <Text style={[gaya.judul, { fontSize: 19 * skala, marginTop: 4 }]}>{bab.judul}</Text>
        <Text style={{ marginTop: 6, fontSize: 15 * skala, color: warna.teksLemah, lineHeight: 22 * skala }}>{bab.ringkasan}</Text>
        <Poin daftar={bab.poin} skala={skala} />
      </View>
      {bab.id === '3-sifat-shalat' && (
        <TouchableOpacity style={gaya.tombol} onPress={() => router.push('/rukun/shalat/tatacara' as never)}>
          <Text style={gaya.tombolTeks}>Lihat 18 langkah bergambar ›</Text>
        </TouchableOpacity>
      )}
      <DaftarDalil ids={bab.dalil} kamus={DALIL_SHALAT} skala={skala} />
      <HaditsLemahTerkait kunci={`shalat:${bab.id}`} skala={skala} />
      {berikut && (
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.replace(`/rukun/shalat/bab/${berikut.id}` as never)}>
          <Text style={gaya.tombolSekunderTeks}>Bab berikutnya: {berikut.judul} ›</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}
