import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import edukasi from '../../src/data/siklus/edukasi.json';
import { TeksArab } from '../../src/components/quran';
import { WARNA_FASE, ws } from '../../src/components/siklus';
import { HaditsLemahTerkait } from '../../src/components/hadits-lemah';
import { SUMBER, WAWASAN } from '../../src/lib/siklus/pustaka';

export default function Edukasi() {
  const router = useRouter();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Edukasi', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <Text style={{ fontSize: 20, fontWeight: '800', color: ws.teks }}>Empat fase siklus</Text>
      {edukasi.fase.map((f, i) => (
        <View key={f.id} style={[kartu, { borderLeftWidth: 5, borderLeftColor: WARNA_FASE[f.id] }]}>
          <Text style={{ color: WARNA_FASE[f.id], fontWeight: '800', fontSize: 16 }}>
            {i + 1}. {f.nama}
          </Text>
          <Text style={{ color: ws.teks, marginTop: 6, lineHeight: 21 }}>{f.ringkas}</Text>
          <Text style={{ color: ws.teksLemah, marginTop: 6, lineHeight: 21 }}>{f.tubuh}</Text>
          <View style={{ marginTop: 8, gap: 3 }}>
            {f.tips.map((t) => (
              <Text key={t} style={{ color: ws.teks }}>• {t}</Text>
            ))}
          </View>
        </View>
      ))}

      <Text style={{ fontSize: 20, fontWeight: '800', color: ws.teks, marginTop: 8 }}>Batas normal (dewasa)</Text>
      <View style={kartu}>
        {[
          ['Panjang siklus', '24–38 hari (FIGO 2018) · umum disebut 21–35 hari'],
          ['Lama haid', '2–7 hari, rata-rata 5 · lebih dari 8 hari perlu diperiksakan'],
          ['Keteraturan', 'Selisih terpendek–terpanjang ≤ 7–9 hari, tergantung usia'],
          ['Jumlah darah', 'Sekitar 20–90 ml per haid (1–5 sendok makan)'],
          ['Remaja', 'Siklus 21–45 hari masih wajar; tahun pertama pola apa pun masih wajar'],
        ].map(([a, b]) => (
          <View key={a} style={{ marginBottom: 10 }}>
            <Text style={{ fontWeight: '700', color: ws.teks }}>{a}</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 2 }}>{b}</Text>
          </View>
        ))}
      </View>

      <Text style={{ fontSize: 20, fontWeight: '800', color: ws.teks, marginTop: 8 }}>Fikih haid ringkas</Text>
      <View style={kartu}>
        {(edukasi.fikih.poin ?? []).map((p, i) => (
          <Text key={i} style={{ color: ws.teks, lineHeight: 21, marginTop: i ? 8 : 0 }}>• {p}</Text>
        ))}
        <TouchableOpacity onPress={() => router.push('/rukun/shalat/bab/t9-haid-nifas' as never)} style={{ marginTop: 12 }}>
          <Text style={{ color: ws.utama, fontWeight: '700' }}>Bab lengkap: Thaharah › Haid, Nifas & Istihadhah ›</Text>
        </TouchableOpacity>
      </View>
      {edukasi.fikih.dalil.map((d) => (
        <View key={d.id} style={kartu}>
          <Text style={{ fontWeight: '800', color: ws.teks, fontSize: 16 }}>{d.judul}</Text>
          <View style={{ marginTop: 8 }}>
            <TeksArab teks={d.arab} ukuran={22} />
          </View>
          <Text style={{ color: ws.teks, marginTop: 6, lineHeight: 21 }}>{d.arti}</Text>
          <Text style={{ color: ws.teksLemah, marginTop: 6, fontSize: 12 }}>{d.rujukan}</Text>
        </View>
      ))}
      <Text style={{ color: ws.teksLemah, fontSize: 12, lineHeight: 17 }}>{edukasi.fikih.catatan}</Text>
      <HaditsLemahTerkait kunci="siklus" />

      <TouchableOpacity onPress={() => router.push('/siklus/pustaka')} style={[kartu, { backgroundColor: '#F2F7FF' }]}>
        <Text style={{ fontWeight: '800', color: ws.teks, fontSize: 16 }}>🔬 Ingin lebih dalam?</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 4, lineHeight: 20 }}>
          Buka Pustaka Ilmiah: {WAWASAN.length} artikel wawasan dari {SUMBER.length} sumber, dengan rujukan meta-analisis, uji klinis, dan pedoman internasional.
        </Text>
      </TouchableOpacity>

      <View style={[kartu, { backgroundColor: ws.terang }]}>
        <Text style={{ color: ws.utamaTua, lineHeight: 20 }}>{edukasi.penafian}</Text>
      </View>
    </ScrollView>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
