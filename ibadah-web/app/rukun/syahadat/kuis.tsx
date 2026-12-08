import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { catatSkor, KUIS, nilaiKuis } from '../../../src/lib/syahadat';
import { gaya, warna } from '../../../src/ui';

// Kuis pemahaman: tiga pertanyaan kubur dan pokok-pokok akidah. Jawaban dan penjelasan muncul setelah memilih.
export default function KuisSyahadat() {
  const [jawab, setJawab] = useState<(number | null)[]>(KUIS.map(() => null));
  const { benar, dijawab } = nilaiKuis(jawab);
  const selesai = dijawab === KUIS.length;

  const pilih = (i: number, p: number) => {
    if (jawab[i] !== null) return;
    const baru = [...jawab];
    baru[i] = p;
    setJawab(baru);
    const n = nilaiKuis(baru);
    if (n.dijawab === KUIS.length) catatSkor(n.benar);
  };

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: warna.utamaTerang }]}>
        <Text style={[gaya.judul, { color: warna.utama }]}>⚰️ Siapkah menjawab di alam kubur?</Text>
        <Text style={{ color: warna.teks, marginTop: 4, lineHeight: 20 }}>
          Jawaban di kubur tidak bisa dihafal menjelang mati — ia lahir dari ilmu, keyakinan, dan amal selama hidup (QS Ibrahim 27).
        </Text>
        <Text style={[gaya.label, { marginTop: 6 }]}>
          Skor: {benar}/{dijawab} dijawab dari {KUIS.length}
        </Text>
      </View>
      {KUIS.map((q, i) => (
        <View key={i} style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 16 }]}>
            {i + 1}. {q.tanya}
          </Text>
          {q.pilihan.map((p, j) => {
            const dipilih = jawab[i] === j;
            const tampil = jawab[i] !== null;
            const benarIni = q.benar === j;
            const latar = tampil && benarIni ? '#DCFCE7' : dipilih ? '#FEE2E2' : warna.latar;
            return (
              <TouchableOpacity
                key={j}
                disabled={tampil}
                onPress={() => pilih(i, j)}
                style={{ marginTop: 8, padding: 12, borderRadius: 10, backgroundColor: latar, borderWidth: 1, borderColor: warna.garis }}>
                <Text style={{ color: warna.teks, lineHeight: 20 }}>
                  {tampil && benarIni ? '✓ ' : dipilih ? '✗ ' : ''}
                  {p}
                </Text>
              </TouchableOpacity>
            );
          })}
          {jawab[i] !== null && <Text style={{ color: warna.teksLemah, marginTop: 8, lineHeight: 19, fontSize: 13 }}>💡 {q.jelas}</Text>}
        </View>
      ))}
      {selesai && (
        <TouchableOpacity style={gaya.tombol} onPress={() => setJawab(KUIS.map(() => null))}>
          <Text style={gaya.tombolTeks}>Ulangi kuis ({benar}/{KUIS.length})</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}
