import { Linking, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { DALIL, DATA } from '../../src/lib/puasa';
import { KartuDalil, Disclaimer } from '../../src/components/dalil';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';
import { gaya, warna } from '../../src/ui';

// Satu layar untuk bab-bab teks puasa: keutamaan, fikih Ramadhan, larangan, kesalahpahaman, sumber.
export default function BabPuasa() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { skala, ubah } = useUkuran();

  const daftarDalil = (ids: string[]) => ids.filter((x) => DALIL[x]).map((x) => <KartuDalil key={x} d={DALIL[x]} skala={skala} />);
  const poin = (xs: string[]) =>
    xs.map((x, i) => (
      <Text key={i} style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala, marginTop: 6 }}>
        • {x}
      </Text>
    ));

  let judul = 'Puasa';
  let isi: React.ReactNode = null;

  if (id === 'keutamaan') {
    judul = DATA.keutamaan.judul;
    isi = (
      <>
        <View style={gaya.kartu}>
          <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{DATA.keutamaan.ringkasan}</Text>
          {poin(DATA.keutamaan.poin)}
        </View>
        {daftarDalil(DATA.keutamaan.dalil)}
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 17 * skala }]}>Hikmah puasa</Text>
          {poin(DATA.hikmah)}
          <Text style={[gaya.label, { marginTop: 8 }]}>{DATA.hikmahSumber}</Text>
        </View>
      </>
    );
  } else if (id === 'ramadhan') {
    judul = 'Fikih Ramadhan';
    isi = DATA.ramadhan.map((b) => (
      <View key={b.id} style={{ gap: 8 }}>
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 17 * skala }]}>{b.judul}</Text>
          {poin(b.poin)}
        </View>
        {daftarDalil(b.dalil)}
      </View>
    ));
  } else if (id === 'larangan') {
    judul = 'Hari Terlarang Berpuasa';
    isi = DATA.larangan.map((l) => (
      <View key={l.id} style={{ gap: 8 }}>
        <View style={gaya.kartu}>
          <View style={gaya.baris}>
            <Text style={[gaya.judul, { fontSize: 16 * skala, flex: 1 }]}>{l.nama}</Text>
          </View>
          <Text style={{ color: /haram/i.test(l.hukum) ? '#B91C1C' : warna.peringatan, fontWeight: '700', marginTop: 4 }}>{l.hukum}</Text>
          <Text style={{ fontSize: 14 * skala, color: warna.teksLemah, lineHeight: 20 * skala, marginTop: 4 }}>{l.ket}</Text>
        </View>
        {daftarDalil(l.dalil)}
      </View>
    ));
  } else if (id === 'salah') {
    judul = 'Kesalahpahaman seputar Puasa';
    isi = (
      <>
        <View style={gaya.kartu}>{poin(DATA.kesalahpahaman)}</View>
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 17 * skala }]}>Hadits lemah dan palsu yang populer</Text>
          <Text style={[gaya.label, { marginTop: 4 }]}>Jangan disandarkan kepada Nabi ﷺ. {DATA.haditsLemahSumber}</Text>
          {DATA.haditsLemah.map((h, i) => (
            <View key={i} style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: warna.garis }}>
              <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala, fontStyle: 'italic' }}>“{h.teks}”</Text>
              <Text style={{ color: '#B91C1C', fontWeight: '700', marginTop: 4 }}>{h.derajat}</Text>
              <Text style={gaya.label}>{h.rujukan}</Text>
            </View>
          ))}
          <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={() => router.push('/hadits-lemah?kategori=puasa' as never)}>
            <Text style={gaya.tombolSekunderTeks}>Versi lengkap: teks Arab, penilaian ulama & gantinya ›</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  } else if (id === 'sumber') {
    judul = 'Sumber';
    isi = (
      <View style={gaya.kartu}>
        {DATA.sumber.map((s) => (
          <TouchableOpacity key={s.url} onPress={() => Linking.openURL(s.url)} style={{ paddingVertical: 8 }}>
            <Text style={{ color: warna.utama, fontWeight: '600' }}>{s.nama} ↗</Text>
          </TouchableOpacity>
        ))}
        <Text style={[gaya.judul, { marginTop: 16 }]}>E-book rujukan (koleksi pribadi)</Text>
        {DATA.ebook.map((e) => (
          <View key={e.judul} style={{ paddingVertical: 6 }}>
            <Text style={{ color: warna.teks, fontWeight: '600' }}>{e.judul}</Text>
            <Text style={gaya.label}>
              {e.penulis} · {e.penerbit}
            </Text>
          </View>
        ))}
        <Text style={[gaya.judul, { marginTop: 16 }]}>Ustadz dan situs rujukan</Text>
        {DATA.ustadz.map((s) => (
          <TouchableOpacity key={s.url} onPress={() => Linking.openURL(s.url)} style={{ paddingVertical: 8 }}>
            <Text style={{ color: warna.utama, fontWeight: '600' }}>{s.nama} ↗</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: judul }} />
      <Disclaimer teks={DATA.catatan} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      {isi}
    </ScrollView>
  );
}
