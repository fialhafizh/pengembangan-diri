import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { BAB_HAJI, DALIL_HAJI, EBOOK_HAJI, kesalahanPerFase, RUKUN_HAJI, SUMBER_HAJI } from '../../../src/lib/haji';
import { DaftarDalil, DaftarSumber, KepalaBab, Poin } from '../../../src/components/ibadah';
import { HaditsLemahTerkait } from '../../../src/components/hadits-lemah';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

// Bab yang punya layar khusus selain teks & dalil.
const TAUTAN: Record<string, [string, string]> = {
  larangan: ['/rukun/haji/larangan', 'Buka tabel larangan ihram & fidyah'],
  dam: ['/rukun/haji/larangan', 'Buka tabel dam & fidyah'],
  'hari-haji': ['/rukun/haji/timeline', 'Buka timeline 8–13 Dzulhijjah'],
  jenis: ['/rukun/haji/nabi', 'Baca kisah haji Nabi ﷺ (hadits Jabir)'],
  thawaf: ['/rukun/haji/manasik', 'Buka langkah manasik umrah'],
  sai: ['/rukun/haji/manasik', 'Buka langkah manasik umrah'],
};

function KotakRukun({ skala }: { skala: number }) {
  const blok = (judul: string, r: typeof RUKUN_HAJI.haji) => (
    <View style={gaya.kartu}>
      <Text style={[gaya.judul, { fontSize: 17 * skala }]}>{judul}</Text>
      {(
        [
          ['Rukun', r.rukun, '#B91C1C', 'Tidak sah tanpanya; tidak bisa diganti dam'],
          ['Wajib', r.wajib, warna.peringatan, 'Ditinggalkan → dam'],
          ['Sunnah', r.sunnah, warna.utama, 'Berpahala; tanpa konsekuensi'],
        ] as [string, string[], string, string][]
      ).map(([n, d, w, k]) => (
        <View key={n} style={{ marginTop: 10 }}>
          <Text style={{ color: w, fontWeight: '800', fontSize: 15 * skala }}>
            {n} <Text style={[gaya.label, { fontWeight: '400' }]}>· {k}</Text>
          </Text>
          <Poin daftar={d} skala={skala} tanda="•" />
        </View>
      ))}
    </View>
  );
  return (
    <>
      {blok('Haji', RUKUN_HAJI.haji)}
      {blok('Umrah', RUKUN_HAJI.umrah)}
      <Text style={gaya.label}>{RUKUN_HAJI.catatan}</Text>
    </>
  );
}

export default function BabHaji() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { skala, ubah } = useUkuran();

  if (id === 'sumber') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Sumber Haji & Umrah' }} />
        <DaftarSumber sumber={SUMBER_HAJI} ebook={EBOOK_HAJI} />
      </ScrollView>
    );
  }

  const bab = BAB_HAJI.find((b) => b.id === id);
  if (!bab) return <View style={gaya.layar} />;
  const tautan = TAUTAN[bab.id];
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: bab.judul }} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <KepalaBab bab={bab} skala={skala} />
      {tautan && (
        <TouchableOpacity style={gaya.tombol} onPress={() => router.push(tautan[0] as never)}>
          <Text style={gaya.tombolTeks}>{tautan[1]} ›</Text>
        </TouchableOpacity>
      )}
      {bab.id === 'rukun-wajib' && <KotakRukun skala={skala} />}
      {bab.id === 'kesalahan' &&
        kesalahanPerFase().map((g) => (
          <View key={g.fase} style={[gaya.kartu, { gap: 4 }]}>
            <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{g.fase}</Text>
            {g.daftar.map((k, i) => (
              <View key={i} style={{ marginTop: 8, paddingTop: 8, borderTopWidth: i ? 1 : 0, borderColor: warna.garis }}>
                <Text style={{ color: '#B91C1C', fontSize: 14 * skala, lineHeight: 20 * skala }}>✗ {k.salah}</Text>
                <Text style={{ color: warna.utama, fontSize: 14 * skala, lineHeight: 20 * skala, marginTop: 4 }}>✓ {k.benar}</Text>
              </View>
            ))}
          </View>
        ))}
      <DaftarDalil ids={bab.dalil} kamus={DALIL_HAJI} skala={skala} />
      <HaditsLemahTerkait kunci={`haji:${bab.id}`} skala={skala} />
    </ScrollView>
  );
}
