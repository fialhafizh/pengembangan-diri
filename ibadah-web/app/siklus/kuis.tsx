import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { kunciHari } from '../../src/lib/checklist';
import { useSiklus } from '../../src/lib/siklus/store';
import { jawab, pilihanAcak, soalHariIni, soalTambahan, statistikKuis, SOAL, type Soal } from '../../src/lib/siklus/kuis';
import { namaSumber, sumberId } from '../../src/lib/siklus/pustaka';
import { BarLangkah, Maskot, ws } from '../../src/components/siklus';


export default function Kuis() {
  const router = useRouter();
  const s = useSiklus();
  const hariIni = kunciHari();
  const [tambahan, setTambahan] = useState<Soal | null>(null);
  const [dikerjakan, setDikerjakan] = useState<string[]>([]);
  const [pilihanSaya, setPilihanSaya] = useState<Record<string, string>>({});

  const soal = useMemo(() => (s ? tambahan ?? soalHariIni(s, hariIni) : null), [s, tambahan, hariIni]);
  if (!s || !soal) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const st = statistikKuis(s, hariIni);
  const riwayat = s.kuis.dijawab[soal.id];
  const pilihan = pilihanAcak(soal);
  const terjawab = !!riwayat || !!pilihanSaya[soal.id];
  const saya = pilihanSaya[soal.id];

  async function pilih(teks: string, benar: boolean) {
    if (terjawab) return;
    setPilihanSaya((x) => ({ ...x, [soal!.id]: teks }));
    Haptics.notificationAsync(benar ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
    await jawab(soal!.id, benar);
  }

  function lanjut() {
    const berikut = soalTambahan(s!, [...dikerjakan, soal!.id]);
    setDikerjakan((x) => [...x, soal!.id]);
    setTambahan(berikut);
  }

  const benarTeks = soal.p[soal.b];
  const benarSaya = saya ? saya === benarTeks : riwayat?.benar;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Kuis Kewanitaan', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={[kartu, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
        <Maskot ukuran={64} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: ws.teks, fontWeight: '700' }}>
            {st.dijawab} dari {st.total} soal · {st.benar} benar
          </Text>
          <View style={{ flexDirection: 'row', marginTop: 6 }}>
            <BarLangkah nilai={st.dijawab / st.total} />
          </View>
          <Text style={{ color: ws.teksLemah, marginTop: 6, fontSize: 13 }}>🔥 Rantai {st.rantai} hari</Text>
        </View>
      </View>

      <View style={kartu}>
        <Text style={{ color: ws.folikular, fontWeight: '700', fontSize: 13 }}>
          {tambahan ? 'SOAL TAMBAHAN' : 'SOAL HARI INI'} · {soal.t.toUpperCase()}
        </Text>
        <Text style={{ fontSize: 21, fontWeight: '800', color: ws.teks, marginTop: 8, lineHeight: 28 }}>{soal.q}</Text>
        <View style={{ marginTop: 16, gap: 10 }}>
          {pilihan.map((x) => {
            const dipilih = saya === x.teks;
            const tampilkanBenar = terjawab && x.benar;
            const salahDipilih = terjawab && dipilih && !x.benar;
            return (
              <TouchableOpacity
                key={x.teks}
                disabled={terjawab}
                onPress={() => pilih(x.teks, x.benar)}
                style={{
                  borderRadius: 14,
                  padding: 16,
                  backgroundColor: tampilkanBenar ? '#E7F7EF' : salahDipilih ? '#FDECEC' : ws.abu,
                  borderWidth: tampilkanBenar || salahDipilih ? 2 : 0,
                  borderColor: tampilkanBenar ? '#15803D' : ws.bahaya,
                }}>
                <Text style={{ fontSize: 16, color: ws.teks }}>
                  {tampilkanBenar ? '✓ ' : salahDipilih ? '✗ ' : ''}
                  {x.teks}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {terjawab && (
          <View style={{ marginTop: 16, backgroundColor: ws.latar, borderRadius: 14, padding: 14 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: benarSaya ? '#15803D' : ws.bahaya }}>
              {benarSaya ? 'Benar! 🎉' : 'Belum tepat'}
            </Text>
            <Text style={{ color: ws.teks, marginTop: 6, lineHeight: 22, fontSize: 15 }}>{soal.e}</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 8, fontSize: 12 }}>Sumber: {namaSumber(soal.s)}</Text>
            {sumberId(soal.s) && soal.s !== 'umum' && (
              <TouchableOpacity onPress={() => router.push({ pathname: '/siklus/pustaka', params: { id: soal.s } })} style={{ marginTop: 6 }}>
                <Text style={{ color: ws.utama, fontWeight: '600', fontSize: 13 }}>Lihat di Pustaka Ilmiah ›</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {terjawab && st.dijawab < SOAL.length && (
        <TouchableOpacity onPress={lanjut} style={{ backgroundColor: ws.utama, borderRadius: 26, paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 16 }}>Soal berikutnya</Text>
        </TouchableOpacity>
      )}
      <Text style={{ color: ws.teksLemah, textAlign: 'center', fontSize: 12 }}>Satu soal baru setiap hari. Soal tambahan boleh dikerjakan kapan saja.</Text>
    </ScrollView>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
