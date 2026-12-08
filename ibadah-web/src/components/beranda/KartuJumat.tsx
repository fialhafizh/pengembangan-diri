import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { fasePekanJumat } from '../../lib/jumat-waktu';
import { JUMAT, useJumat } from '../../lib/jumat';

// Kartu Hari Jumat: tampil sejak Maghrib Kamis sampai Maghrib Jumat.
export function KartuJumat({ kini, maghrib }: { kini: Date; maghrib: Date | null }) {
  const router = useRouter();
  const j = useJumat(kini);
  const fase = maghrib ? fasePekanJumat(kini, maghrib) : null;
  if (!fase) return null;
  const selesai = j.cek.length;
  const total = JUMAT.sunnah.length;
  return (
    <LinearGradient colors={['#1E3A8A', '#312E81']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 16, gap: 10 }}>
      <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{fase === 'malam' ? '🌙 Malam Jumat telah tiba' : '🕌 Jumat Mubarak'}</Text>
      <Text style={{ color: '#E0E7FF', fontSize: 14, lineHeight: 20 }}>
        {fase === 'malam'
          ? 'Hari Jumat dimulai sejak Maghrib tadi. Mulai baca Al-Kahfi dan perbanyak shalawat.'
          : 'Hari terbaik dalam sepekan. Mandi, wangi, berangkat awal, dan cari waktu mustajab menjelang Maghrib.'}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => router.push('/quran/kahfi' as never)} style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#1E3A8A', fontWeight: '800' }}>📖 Al-Kahfi</Text>
          <Text style={{ color: '#475569', fontSize: 12 }}>{j.ayatKahfi >= 110 ? 'Selesai ✓' : j.ayatKahfi ? `Sampai ayat ${j.ayatKahfi}` : 'Belum mulai'}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/jumat' as never)} style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#1E3A8A', fontWeight: '800' }}>✅ Sunnah Jumat</Text>
          <Text style={{ color: '#475569', fontSize: 12 }}>{selesai}/{total} dikerjakan</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}
