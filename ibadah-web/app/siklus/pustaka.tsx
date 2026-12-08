import { useMemo, useState } from 'react';
import { Linking, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { JENIS, SUMBER, sumberId, TOPIK, WAWASAN, type Sumber } from '../../src/lib/siklus/pustaka';
import { Chip, ws } from '../../src/components/siklus';

type Tab = 'wawasan' | 'paper';

export default function Pustaka() {
  const p = useLocalSearchParams<{ id?: string }>();
  const [tab, setTab] = useState<Tab>(p.id ? 'paper' : 'wawasan');
  const [topik, setTopik] = useState<string | null>(null);
  const [cari, setCari] = useState(p.id ? sumberId(p.id)?.singkat ?? '' : '');
  const [buka, setBuka] = useState<string | null>(WAWASAN[0]?.id ?? null);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return SUMBER.filter((x) => x.id !== 'umum')
      .filter((x) => !topik || x.topik === topik)
      .filter((x) => !q || `${x.singkat} ${x.judul} ${x.temuan} ${x.terbitan}`.toLowerCase().includes(q))
      .sort((a, b) => JENIS[a.jenis].urut - JENIS[b.jenis].urut || a.singkat.localeCompare(b.singkat));
  }, [cari, topik]);

  const hitung = Object.fromEntries(Object.keys(JENIS).map((j) => [j, SUMBER.filter((x) => x.jenis === j).length]));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Pustaka Ilmiah', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={[kartu, { backgroundColor: ws.terang }]}>
        <Text style={{ color: ws.utamaTua, fontWeight: '700', fontSize: 16 }}>{SUMBER.length - 1} sumber ilmiah</Text>
        <Text style={{ color: ws.utamaTua, marginTop: 4, lineHeight: 19 }}>
          {hitung.MA} meta-analisis · {hitung.RCT} uji acak · {hitung.P} pedoman · {hitung.K} kohort · {hitung.T} tinjauan · {hitung.I} info resmi. Setiap fakta di menu Siklus merujuk ke daftar ini.
        </Text>
      </View>

      <View style={{ flexDirection: 'row', backgroundColor: ws.terang, borderRadius: 14, padding: 4 }}>
        {(['wawasan', 'paper'] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={{ flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center', backgroundColor: tab === t ? ws.kartu : 'transparent' }}>
            <Text style={{ fontWeight: '700', color: tab === t ? ws.utama : ws.teksLemah }}>{t === 'wawasan' ? `Wawasan (${WAWASAN.length})` : 'Daftar paper'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'wawasan' ? (
        WAWASAN.map((w) => {
          const terbuka = buka === w.id;
          return (
            <View key={w.id} style={kartu}>
              <TouchableOpacity onPress={() => setBuka(terbuka ? null : w.id)} activeOpacity={0.8}>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                  <Text style={{ fontSize: 26 }}>{w.ikon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: ws.teks }}>{w.judul}</Text>
                    <Text style={{ color: ws.teksLemah, marginTop: 3, lineHeight: 19 }}>{w.ringkas}</Text>
                  </View>
                  <Text style={{ color: ws.utama }}>{terbuka ? '▴' : '▾'}</Text>
                </View>
              </TouchableOpacity>
              {terbuka && (
                <View style={{ marginTop: 10, gap: 8 }}>
                  {w.isi.map((par, i) => (
                    <Text key={i} style={{ color: ws.teks, lineHeight: 22, fontSize: 15 }}>
                      {par}
                    </Text>
                  ))}
                  <Text style={{ color: ws.teksLemah, fontWeight: '700', marginTop: 6 }}>Rujukan</Text>
                  {w.sumber.map((id) => {
                    const s = sumberId(id);
                    return s ? <KartuSumber key={id} s={s} kecil /> : null;
                  })}
                </View>
              )}
            </View>
          );
        })
      ) : (
        <>
          <TextInput
            value={cari}
            onChangeText={setCari}
            placeholder="Cari penulis, topik, atau temuan"
            placeholderTextColor="#B8AEB6"
            style={{ backgroundColor: ws.kartu, borderRadius: 14, padding: 12, fontSize: 15, borderWidth: 1, borderColor: ws.garis, color: ws.teks }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip label="Semua" dipilih={!topik} onPress={() => setTopik(null)} />
            {TOPIK.map((t) => (
              <Chip key={t} label={t} dipilih={topik === t} onPress={() => setTopik(topik === t ? null : t)} />
            ))}
          </ScrollView>
          <Text style={{ color: ws.teksLemah, fontSize: 13 }}>{daftar.length} sumber · diurutkan dari tingkat bukti tertinggi</Text>
          {daftar.map((s) => (
            <KartuSumber key={s.id} s={s} />
          ))}
        </>
      )}

      <Text style={{ color: ws.teksLemah, fontSize: 12, textAlign: 'center', lineHeight: 17 }}>
        Ringkasan temuan disusun sendiri dari abstrak atau ringkasan resmi. Rincian riset ada di folder riset/siklus proyek ini.
      </Text>
    </ScrollView>
  );
}

function KartuSumber({ s, kecil }: { s: Sumber; kecil?: boolean }) {
  const j = JENIS[s.jenis];
  return (
    <View style={[kecil ? { backgroundColor: ws.latar, borderRadius: 12, padding: 12 } : kartu]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: j.warna + '1A', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ color: j.warna, fontSize: 11, fontWeight: '700' }}>{j.label}</Text>
        </View>
        <Text style={{ color: ws.teksLemah, fontSize: 11 }}>
          [{s.id}] · {s.topik}
        </Text>
      </View>
      <Text style={{ color: ws.teks, fontWeight: '700', marginTop: 6 }}>{s.singkat}</Text>
      {!kecil && <Text style={{ color: ws.teksLemah, fontStyle: 'italic', marginTop: 2, lineHeight: 18 }}>{s.judul}</Text>}
      <Text style={{ color: ws.teksLemah, fontSize: 12, marginTop: 2 }}>{s.terbitan}</Text>
      <Text style={{ color: ws.teks, marginTop: 6, lineHeight: 20 }}>{s.temuan}</Text>
      {s.url && (
        <TouchableOpacity onPress={() => Linking.openURL(s.url!)} style={{ marginTop: 6 }}>
          <Text style={{ color: ws.utama, fontWeight: '600' }}>Buka sumber ↗</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
