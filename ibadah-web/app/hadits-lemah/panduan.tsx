import { ScrollView, Text, View } from 'react-native';

import { DATA_HL, EBOOK_HL, ISTILAH_HL, KAIDAH_HL, SUMBER_HL } from '../../src/lib/hadits-lemah';
import { DaftarSumber, Poin } from '../../src/components/ibadah';
import { ChipDerajat } from '../../src/components/hadits-lemah';
import { gaya } from '../../src/ui';

// Istilah derajat, kaidah menyikapi hadits lemah (termasuk khilaf fadha'ilul a'mal), sumber, dan kitab rujukan.
export default function PanduanHaditsLemah() {
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <Text style={[gaya.judul, { fontSize: 16 }]}>Kaidah menyikapi hadits lemah</Text>
        <Poin daftar={KAIDAH_HL} skala={1} />
      </View>
      <View style={gaya.kartu}>
        <Text style={[gaya.judul, { fontSize: 16 }]}>Arti istilah derajat</Text>
        {ISTILAH_HL.map((x) => (
          <View key={x.istilah} style={{ marginTop: 12, gap: 4 }}>
            <ChipDerajat derajat={x.istilah} kecil />
            <Text style={[gaya.subjudul, { lineHeight: 20 }]}>{x.arti}</Text>
          </View>
        ))}
      </View>
      <DaftarSumber sumber={SUMBER_HL} ebook={EBOOK_HL} />
      <Text style={[gaya.label, { textAlign: 'center' }]}>{DATA_HL.catatan}</Text>
    </ScrollView>
  );
}
