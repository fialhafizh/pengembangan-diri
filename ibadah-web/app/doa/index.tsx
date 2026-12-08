import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import data from '../../src/data/doa-harian.json';
import { TeksArab } from '../../src/components/quran';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';
import { gaya, warna } from '../../src/ui';

type Doa = { id: string; kategori: string; judul: string; arab: string; latin: string; arti: string; kapan: string; rujukan: string; derajat: string; perawi: string };
const DOA = data.doa as Doa[];
const KATEGORI = data.kategori as { id: string; judul: string; ikon: string }[];

const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٟ']/g, '');

// Doa & dzikir harian yang shahih/hasan: cari, saring per kategori, ketuk kartu untuk teks Arab lengkap.
export default function DoaHarian() {
  const [kata, setKata] = useState('');
  const [kat, setKat] = useState('semua');
  const [buka, setBuka] = useState<string | null>(null);
  const { skala, ubah } = useUkuran();

  const hasil = useMemo(() => {
    const q = normal(kata.trim());
    return DOA.filter((d) => (kat === 'semua' || d.kategori === kat) && (!q || normal(`${d.judul} ${d.latin} ${d.arti} ${d.kapan}`).includes(q)));
  }, [kata, kat]);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={['#0F172A', '#134E4A', '#0F766E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#99F6E4', fontSize: 13 }}>🤲 Hisnul Muslim · shahih & hasan</Text>
        <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '800', marginTop: 6 }}>Doa Harian</Text>
        <Text style={{ color: '#CCFBF1', marginTop: 6, lineHeight: 20 }}>{DOA.length} doa dari tidur sampai safar, sakit, dan kesusahan. Setiap nomor hadits dicek di sunnah.com.</Text>
      </LinearGradient>

      <View style={gaya.baris}>
        <TextInput
          value={kata}
          onChangeText={setKata}
          placeholder="Cari: tidur, makan, hujan, utang…"
          placeholderTextColor={warna.teksLemah}
          style={{ flex: 1, backgroundColor: warna.kartu, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 15, color: warna.teks, marginRight: 8 }}
        />
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[{ id: 'semua', judul: 'Semua', ikon: '📋' }, ...KATEGORI].map((k) => (
          <TouchableOpacity key={k.id} onPress={() => setKat(k.id)}
            style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: kat === k.id ? warna.utama : warna.kartu, borderWidth: 1, borderColor: kat === k.id ? warna.utama : warna.garis }}>
            <Text style={{ color: kat === k.id ? '#FFF' : warna.teks, fontWeight: '600', fontSize: 13 }}>{k.ikon} {k.judul}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {KATEGORI.filter((k) => hasil.some((d) => d.kategori === k.id)).map((k) => (
        <View key={k.id} style={{ gap: 8 }}>
          <Text style={[gaya.label, { marginLeft: 4, marginTop: 4 }]}>{k.ikon} {k.judul.toUpperCase()}</Text>
          {hasil.filter((d) => d.kategori === k.id).map((d) => {
            const terbuka = buka === d.id;
            return (
              <TouchableOpacity key={d.id} activeOpacity={0.85} onPress={() => setBuka(terbuka ? null : d.id)} style={[gaya.kartu, { gap: 8 }]}>
                <Text style={{ fontSize: 15 * skala, fontWeight: '700', color: warna.teks }}>{d.judul}</Text>
                {terbuka ? (
                  <>
                    <TeksArab teks={d.arab} ukuran={24 * skala} />
                    {d.latin ? <Text style={{ fontSize: 14 * skala, color: warna.utama, fontStyle: 'italic', lineHeight: 21 * skala }}>{d.latin}</Text> : null}
                    <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>“{d.arti}”</Text>
                    {d.kapan ? (
                      <View style={{ backgroundColor: warna.latar, borderRadius: 10, padding: 10 }}>
                        <Text style={{ fontSize: 13 * skala, color: warna.teks, lineHeight: 19 * skala }}>🕒 {d.kapan}</Text>
                      </View>
                    ) : null}
                    <Text style={{ fontSize: 12, color: warna.teksLemah }}>
                      {d.rujukan} · {d.derajat}{d.perawi ? ` · dari ${d.perawi}` : ''}
                    </Text>
                  </>
                ) : (
                  <Text style={{ fontSize: 13, color: warna.teksLemah }} numberOfLines={1}>{d.latin || d.arti}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
      {!hasil.length && <Text style={[gaya.subjudul, { textAlign: 'center' }]}>Tidak ditemukan.</Text>}
      <Text style={[gaya.label, { textAlign: 'center' }]}>{data.catatan}</Text>
    </ScrollView>
  );
}
