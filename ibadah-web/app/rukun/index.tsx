import { Text, TouchableOpacity, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';

import { gaya, warna } from '../../src/ui';

// Lima rukun Islam.
const RUKUN = [
  { id: 'syahadat', judul: 'Syahadat & Akidah', ket: 'Tsalatsatul Ushul, Ushul Sittah, syarat & pembatal', href: '/rukun/syahadat' },
  { id: 'shalat', judul: 'Thaharah & Shalat', ket: 'Thaharah, tata cara, Jumat, jenazah, sunnah', href: '/rukun/shalat' },
  { id: 'zakat', judul: 'Zakat', ket: 'Fikih zakat, 8 penerima, kalkulator zakat', href: '/rukun/zakat' },
  { id: 'puasa', judul: 'Puasa', ket: 'Fikih, puasa sunnah, qadha & fidyah', href: '/puasa' },
  { id: 'haji', judul: 'Haji & Umrah', ket: 'Manasik, timeline haji, larangan ihram, doa', href: '/rukun/haji' },
] as const;

export default function RukunIslam() {
  const router = useRouter();
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Text style={gaya.subjudul}>Lima rukun Islam, sesuai hadits Ibnu Umar.</Text>
      {RUKUN.map((r, i) => {
        const tersedia = r.href !== null;
        return (
          <TouchableOpacity
            key={r.id}
            style={[gaya.kartu, !tersedia && { opacity: 0.55 }]}
            disabled={!tersedia}
            onPress={() => r.href && router.push(r.href as never)}>
            <View style={gaya.baris}>
              <View style={{ flex: 1 }}>
                <Text style={gaya.judul}>{i + 1}. {r.judul}</Text>
                <Text style={gaya.subjudul}>{r.ket}</Text>
              </View>
              {tersedia && <Text style={{ color: warna.utama, fontSize: 20 }}>›</Text>}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
