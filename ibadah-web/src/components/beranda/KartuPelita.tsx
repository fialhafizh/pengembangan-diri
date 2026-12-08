import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { pelitaHari } from '../../lib/pelita';

function Bagian({ ikon, label, isi, rujukan }: { ikon: string; label: string; isi: string; rujukan: string }) {
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, padding: 12, gap: 4 }}>
      <Text style={{ color: '#D1FAE5', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 }}>{ikon} {label}</Text>
      <Text style={{ color: '#FFFFFF', fontSize: 15, lineHeight: 22 }}>{isi}</Text>
      <Text style={{ color: '#A7F3D0', fontSize: 12 }}>{rujukan}</Text>
    </View>
  );
}

// Kartu "Pelita Hari Ini" di puncak Beranda: hijau, menenangkan — sengaja kontras dengan kartu waspada hadits palsu di bawah.
export function KartuPelita({ kini }: { kini: Date }) {
  const router = useRouter();
  const tgl = kini.toDateString();
  const p = useMemo(() => pelitaHari(new Date(tgl)), [tgl]);
  const potong = (s = '', n = 170) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
  return (
    <Pressable onPress={() => router.push('/pelita' as never)} accessibilityRole="button" accessibilityLabel="Buka Pelita Hari Ini">
      <LinearGradient colors={['#047857', '#0F766E', '#115E59']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>🪔 Pelita Hari Ini</Text>
          <Text style={{ color: '#D1FAE5', fontSize: 12, fontWeight: '700' }}>Shahih & hasan ›</Text>
        </View>
        <Bagian ikon="🌱" label="SUNNAH KECIL YANG SERING TERLEWAT" isi={`${p.sunnah.judul}. ${p.sunnah.isi}`} rujukan={p.sunnah.dalil[0]?.rujukan ?? ''} />
        <Bagian ikon="📖" label="AYAT" isi={potong(p.ayat.arti)} rujukan={p.ayat.rujukan} />
        <Bagian ikon="💬" label="HADITS" isi={potong(p.hadits.arti)} rujukan={`${p.hadits.rujukan}${/^Shahih$/.test(p.hadits.derajat) ? '' : ` · ${p.hadits.derajat.split('.')[0]}`}`} />
        <Text style={{ color: '#D1FAE5', fontSize: 12 }}>Ketuk untuk teks Arab, dalil lengkap, dan 100+ sunnah kecil lainnya.</Text>
      </LinearGradient>
    </Pressable>
  );
}
