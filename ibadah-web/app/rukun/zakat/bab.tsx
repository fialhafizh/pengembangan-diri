import { Text, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { BAB_ZAKAT, DALIL_ZAKAT, DATA_ZAKAT } from '../../../src/lib/zakat';
import { DaftarDalil, DaftarSumber, KepalaBab, Tabel } from '../../../src/components/ibadah';
import { HaditsLemahTerkait } from '../../../src/components/hadits-lemah';
import { HurufUkuran } from '../../../src/components/ukuran';
import { TeksArab } from '../../../src/components/quran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

type BarisTernak = [number, number, string];
const T = DATA_ZAKAT.ternak as unknown as Record<string, BarisTernak[] | string>;

function TabelTernak({ skala }: { skala: number }) {
  const bagian: [string, string, string][] = [
    ['🐪 Unta (nishab 5)', 'unta', 'untaLebih'],
    ['🐄 Sapi / kerbau (nishab 30)', 'sapi', 'sapiLebih'],
    ['🐐 Kambing / domba (nishab 40)', 'kambing', 'kambingLebih'],
  ];
  return (
    <View style={[gaya.kartu, { gap: 10 }]}>
      <Text style={gaya.judul}>Tabel zakat ternak</Text>
      {bagian.map(([judul, k, lebih]) => (
        <View key={k} style={{ gap: 6 }}>
          <Text style={{ fontWeight: '700', color: warna.teks, fontSize: 15 * skala }}>{judul}</Text>
          <Tabel kepala={['Jumlah', 'Zakatnya']} baris={(T[k] as BarisTernak[]).map(([a, b, z]) => [`${a}–${b}`, z])} skala={skala} />
          <Text style={[gaya.label, { fontSize: 13 * skala }]}>{T[lebih] as string}</Text>
        </View>
      ))}
      <Text style={gaya.label}>{T.sumber as string}</Text>
    </View>
  );
}

function KartuAsnaf({ skala }: { skala: number }) {
  return (
    <View style={{ gap: 10 }}>
      {DATA_ZAKAT.asnaf.map((a, i) => (
        <View key={a.nama} style={[gaya.kartu, { flexDirection: 'row', gap: 12, alignItems: 'flex-start' }]}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: warna.utamaTerang, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: warna.utama, fontWeight: '800' }}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={gaya.baris}>
              <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{a.nama}</Text>
              <TeksArab teks={a.arab} ukuran={18 * skala} />
            </View>
            <Text style={{ fontSize: 14 * skala, color: warna.teksLemah, lineHeight: 20 * skala, marginTop: 2 }}>{a.isi}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function BabZakat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { skala, ubah } = useUkuran();

  if (id === 'sumber') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Sumber Zakat' }} />
        <DaftarSumber sumber={DATA_ZAKAT.sumber} ebook={DATA_ZAKAT.ebook} />
      </ScrollView>
    );
  }
  if (id === 'salah') {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: 'Kesalahpahaman Zakat' }} />
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
        {DATA_ZAKAT.kesalahpahaman.map((k, i) => (
          <View key={i} style={gaya.kartu}>
            <Text style={{ color: '#B91C1C', fontWeight: '700', fontSize: 15 * skala, lineHeight: 21 * skala }}>✗ {k.salah}</Text>
            <Text style={{ color: warna.utama, fontSize: 15 * skala, lineHeight: 22 * skala, marginTop: 6 }}>✓ {k.benar}</Text>
          </View>
        ))}
      </ScrollView>
    );
  }

  const bab = BAB_ZAKAT.find((b) => b.id === id);
  if (!bab) return <View style={gaya.layar} />;
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: bab.judul }} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <KepalaBab bab={bab} skala={skala} />
      {bab.id === 'ternak' && <TabelTernak skala={skala} />}
      {bab.id === 'penerima' && <KartuAsnaf skala={skala} />}
      {bab.id === 'fitri' && (
        <View style={gaya.peringatan}>
          <Text style={gaya.peringatanTeks}>Dalil & rincian zakat fitri lengkap ada di menu Puasa › Ramadhan › Zakat Fitri.</Text>
        </View>
      )}
      <DaftarDalil ids={bab.dalil} kamus={DALIL_ZAKAT} skala={skala} />
      <HaditsLemahTerkait kunci={`zakat:${bab.id}`} skala={skala} />
    </ScrollView>
  );
}
