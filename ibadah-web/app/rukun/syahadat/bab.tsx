import { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { BAB_SYAHADAT, DALIL_SYAHADAT, EBOOK_SYAHADAT, KITAB, SUMBER_SYAHADAT, tandaiDibaca, type Matan } from '../../../src/lib/syahadat';
import { DaftarDalil, DaftarSumber, Poin } from '../../../src/components/ibadah';
import { HaditsLemahTerkait } from '../../../src/components/hadits-lemah';
import { HurufUkuran } from '../../../src/components/ukuran';
import { TeksArab } from '../../../src/components/quran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

// Kotak matan: teks Arab kitab dan terjemahnya; terjemah bisa disembunyikan untuk latihan membaca.
function KotakMatan({ matan, skala }: { matan: Matan[]; skala: number }) {
  const [arti, setArti] = useState(true);
  return (
    <View style={[gaya.kartu, { backgroundColor: '#FFFBEB', borderColor: '#FCD34D', gap: 10 }]}>
      <View style={gaya.baris}>
        <Text style={{ color: '#92400E', fontWeight: '800' }}>📜 Matan kitab</Text>
        <TouchableOpacity onPress={() => setArti(!arti)}>
          <Text style={{ color: '#92400E', fontSize: 13 }}>{arti ? 'Sembunyikan terjemah' : 'Tampilkan terjemah'}</Text>
        </TouchableOpacity>
      </View>
      {matan.map((m, i) => (
        <View key={i} style={{ gap: 6, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderColor: '#FDE68A' }}>
          <TeksArab teks={m.arab} ukuran={21 * skala} />
          {arti && <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{m.arti}</Text>}
        </View>
      ))}
    </View>
  );
}

const TAUTAN: Record<string, [string, string]> = {
  'macam-ibadah': ['/rukun/syahadat/ibadah', 'Buka tabel macam ibadah & dalilnya'],
  'syarat-lailaha': ['/rukun/syahadat/syarat', 'Buka tabel 8 syarat & dalilnya'],
  nawaqidh: ['/rukun/syahadat/nawaqidh', 'Buka 10 pembatal keislaman'],
  'pertanyaan-kubur': ['/rukun/syahadat/kuis', 'Latihan: kuis tiga pertanyaan kubur'],
};

export default function BabSyahadat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { skala, ubah } = useUkuran();
  const bab = BAB_SYAHADAT.find((b) => b.id === id);

  useEffect(() => {
    if (bab) tandaiDibaca(bab.id);
  }, [bab]);

  if (id === 'sumber') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Sumber Syahadat & Akidah' }} />
        <DaftarSumber sumber={SUMBER_SYAHADAT} ebook={EBOOK_SYAHADAT} />
      </ScrollView>
    );
  }
  if (!bab) return <View style={gaya.layar} />;

  const kitab = KITAB.find((k) => k.id === bab.kitab);
  const urut = BAB_SYAHADAT.indexOf(bab);
  const berikut = BAB_SYAHADAT[urut + 1];
  const tautan = TAUTAN[bab.id];

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: kitab?.judul ?? 'Syahadat' }} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <View style={gaya.kartu}>
        <Text style={{ fontSize: 34 }}>{bab.ikon}</Text>
        <Text style={[gaya.judul, { fontSize: 19 * skala, marginTop: 4 }]}>{bab.judul}</Text>
        <Text style={{ fontSize: 15 * skala, color: warna.teksLemah, lineHeight: 22 * skala, marginTop: 4 }}>{bab.ringkas}</Text>
      </View>
      {bab.matan.length > 0 && <KotakMatan matan={bab.matan} skala={skala} />}
      <View style={gaya.kartu}>
        <Text style={[gaya.judul, { fontSize: 16 * skala }]}>Penjelasan (syarah ringkas)</Text>
        <Poin daftar={bab.poin} skala={skala} />
      </View>
      {tautan && (
        <TouchableOpacity style={gaya.tombol} onPress={() => router.push(tautan[0] as never)}>
          <Text style={gaya.tombolTeks}>{tautan[1]} ›</Text>
        </TouchableOpacity>
      )}
      <DaftarDalil ids={bab.dalil} kamus={DALIL_SYAHADAT} skala={skala} />
      <HaditsLemahTerkait kunci={`syahadat:${bab.id}`} skala={skala} />
      {berikut && (
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.replace(`/rukun/syahadat/bab?id=${berikut.id}` as never)}>
          <Text style={gaya.tombolSekunderTeks}>Bab berikutnya: {berikut.judul} ›</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}
