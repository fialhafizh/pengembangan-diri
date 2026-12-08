import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { BAB_SYAHADAT, babPerKitab, DALIL_SYAHADAT, DATA_SYAHADAT, KITAB, KUIS, useSyahadat, VIDEO_SYAHADAT } from '../../../src/lib/syahadat';
import { TombolMenu } from '../../../src/components/ibadah';
import { TeksArab } from '../../../src/components/quran';
import { BarProgres } from '../../../src/components/bar-progres';
import { gaya, warna } from '../../../src/ui';

export default function MenuSyahadat() {
  const router = useRouter();
  const s = useSyahadat();
  const ke = (r: string) => () => router.push(r as never);
  const dibaca = s?.dibaca.length ?? 0;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#022C22', '#065F46', '#0F766E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#A7F3D0', fontSize: 13 }}>☝️ Rukun Islam pertama</Text>
        <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 6 }}>Syahadat & Akidah</Text>
        <View style={{ marginTop: 10 }}>
          <TeksArab teks="أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ" ukuran={22} style={{ color: '#FFF' }} />
        </View>
        <Text style={{ color: '#D1FAE5', marginTop: 8, lineHeight: 19, fontSize: 13 }}>
          Rujukan utama: Tsalatsatul Ushul dan Al-Ushul As-Sittah karya Syaikh Muhammad bin 'Abdil Wahhab, dilengkapi kitab-kitab akidah Ahlus Sunnah.
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {[`${Object.keys(DALIL_SYAHADAT).length} dalil`, `${BAB_SYAHADAT.length} bab`, `${VIDEO_SYAHADAT.length} video`].map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>{x}</Text>
            </View>
          ))}
        </View>
        <Text style={{ color: '#D1FAE5', fontSize: 12, marginTop: 12 }}>
          Sudah dibaca {dibaca}/{BAB_SYAHADAT.length} bab
        </Text>
        <View style={{ marginTop: 6 }}>
          <BarProgres nilai={dibaca / BAB_SYAHADAT.length} tinggi={6} isi="#FBBF24" />
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="⚰️" judul="Kuis Pertanyaan Kubur" ket={`${KUIS.length} soal · terbaik ${s?.skorTerbaik ?? 0}`} onPress={ke('/rukun/syahadat/kuis')} />
        <TombolMenu ikon="🔑" judul="Syarat La ilaha illallah" ket="8 syarat & dalilnya" onPress={ke('/rukun/syahadat/syarat')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🤲" judul="Macam Ibadah" ket="Tabel 12 ibadah & dalil" onPress={ke('/rukun/syahadat/ibadah')} />
        <TombolMenu ikon="⛔" judul="Pembatal Keislaman" ket="10 nawaqidh + rambu takfir" onPress={ke('/rukun/syahadat/nawaqidh')} />
      </View>

      {KITAB.map((k) => {
        const bab = babPerKitab(k.id);
        if (!bab.length) return null;
        return (
          <View key={k.id} style={[gaya.kartu, { gap: 6 }]}>
            <View style={[gaya.baris, { alignItems: 'flex-start', gap: 8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[gaya.label, { color: warna.utama, fontWeight: '700' }]}>{k.peran}</Text>
                <Text style={[gaya.judul, { fontSize: 17 }]}>{k.judul}</Text>
                <Text style={gaya.label}>{k.penulis}</Text>
              </View>
              <TeksArab teks={k.arab} ukuran={18} />
            </View>
            <Text style={{ color: warna.teksLemah, fontSize: 13, lineHeight: 19 }}>{k.ket}</Text>
            {bab.map((b) => {
              const sudah = s?.dibaca.includes(b.id);
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={ke(`/rukun/syahadat/bab?id=${b.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis }}>
                  <Text style={{ fontSize: 22 }}>{b.ikon}</Text>
                  <Text style={{ flex: 1, color: warna.teks, fontWeight: '600', fontSize: 15 }}>{b.judul}</Text>
                  <Text style={{ color: sudah ? warna.utama : warna.teksLemah, fontSize: 16 }}>{sudah ? '✓' : '›'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );
      })}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TombolMenu ikon="🎥" judul="Video Kajian" ket={`${VIDEO_SYAHADAT.length} kajian & playlist`} onPress={ke('/rukun/syahadat/video')} />
        <TombolMenu ikon="📚" judul="Sumber & Kitab" ket="Matan, syarah, artikel" onPress={ke('/rukun/syahadat/bab?id=sumber')} />
      </View>
      <Text style={[gaya.label, { textAlign: 'center' }]}>{DATA_SYAHADAT.catatanVerifikasi}</Text>
    </ScrollView>
  );
}
