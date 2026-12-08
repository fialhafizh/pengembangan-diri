import { useMemo } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import kahfi from '../../src/data/al-kahfi.json';
import { useJumat, JUMAT } from '../../src/lib/jumat';
import { KartuDalil } from '../../src/components/dalil';
import { TeksArab } from '../../src/components/quran';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

type Ayat = { n: number; ar: string; lt: string; id: string };
const AYAT = (kahfi as { ayat: Ayat[] }).ayat;

// Bacaan surat Al-Kahfi (110 ayat). Ketuk "tandai" di ayat terakhir yang dibaca; posisi disimpan per pekan Jumat.
export default function BacaKahfi() {
  const j = useJumat();
  const dalil = useMemo(() => JUMAT.sunnah.find((s) => s.id === 'kahfi')?.dalil ?? [], []);
  const persen = Math.round((Math.min(j.ayatKahfi, 110) / 110) * 100);
  return (
    <FlatList
      style={gaya.layar}
      contentContainerStyle={gaya.isi}
      data={AYAT}
      keyExtractor={(a) => String(a.n)}
      initialNumToRender={12}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <View style={[gaya.kartu, { gap: 8 }]}>
            <Text style={gaya.judul}>📖 Surat Al-Kahfi · 110 ayat</Text>
            <Text style={gaya.subjudul}>Dibaca sejak Maghrib Kamis sampai Maghrib Jumat. Ketuk “Tandai sampai sini” pada ayat terakhir yang kamu baca.</Text>
            <BarProgres nilai={persen / 100} />
            <Text style={{ color: warna.utama, fontWeight: '700' }}>{j.ayatKahfi >= 110 ? 'Selesai pekan ini ✓ — barakallahu fiik' : `${j.ayatKahfi}/110 ayat · ${persen}%`}</Text>
          </View>
          {dalil.map((d) => <KartuDalil key={d.id} d={d} />)}
          <TeksArab teks="بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ" ukuran={24} style={{ textAlign: 'center' }} />
        </View>
      }
      renderItem={({ item: a }) => {
        const dibaca = a.n <= j.ayatKahfi;
        return (
          <View style={[gaya.kartu, { gap: 8, borderColor: dibaca ? '#A7F3D0' : warna.garis }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: warna.utama, fontWeight: '800' }}>{a.n}</Text>
              <Pressable onPress={() => j.tandaiKahfi(a.n)} hitSlop={8}>
                <Text style={{ color: dibaca ? '#16A34A' : warna.utama, fontSize: 12, fontWeight: '700' }}>{dibaca ? '✓ Sudah dibaca' : 'Tandai sampai sini'}</Text>
              </Pressable>
            </View>
            <TeksArab teks={a.ar} ukuran={24} />
            <Text style={{ color: warna.utama, fontStyle: 'italic', fontSize: 13 }}>{a.lt}</Text>
            <Text style={{ color: warna.teks, fontSize: 14, lineHeight: 21 }}>{a.id}</Text>
          </View>
        );
      }}
      ListFooterComponent={<Text style={[gaya.label, { textAlign: 'center' }]}>{(kahfi as { sumber: string }).sumber}</Text>}
    />
  );
}
