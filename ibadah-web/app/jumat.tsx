import { Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { JUMAT, useJumat } from '../src/lib/jumat';
import { KartuDalil } from '../src/components/dalil';
import { gaya, warna } from '../src/ui';

// Sunnah Hari Jumat: checklist pekan ini + dalil setiap amalan, keutamaan, dan hal yang perlu dihindari.
export default function HalamanJumat() {
  const router = useRouter();
  const j = useJumat();
  const tgl = new Date(`${j.kunci}T12:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE', gap: 6 }]}>
        <Text style={[gaya.judul, { color: '#1E3A8A' }]}>🕌 Sunnah Hari Jumat</Text>
        <Text style={gaya.subjudul}>Checklist untuk {tgl}. Hari Jumat dimulai sejak Maghrib hari Kamis sampai Maghrib hari Jumat.</Text>
        <Text style={{ color: '#1E3A8A', fontWeight: '800', marginTop: 4 }}>{j.cek.length}/{JUMAT.sunnah.length} dikerjakan</Text>
      </View>

      <TouchableOpacity style={gaya.tombol} onPress={() => router.push('/quran/kahfi' as never)}>
        <Text style={gaya.tombolTeks}>📖 Baca Al-Kahfi {j.ayatKahfi >= 110 ? '(selesai ✓)' : j.ayatKahfi ? `(lanjut ayat ${j.ayatKahfi + 1})` : ''}</Text>
      </TouchableOpacity>

      {JUMAT.sunnah.map((s) => {
        const ok = j.cek.includes(s.id);
        return (
          <View key={s.id} style={[gaya.kartu, { gap: 8, borderColor: ok ? '#86EFAC' : warna.garis, backgroundColor: ok ? '#F0FDF4' : warna.kartu }]}>
            <Pressable onPress={() => j.alihkan(s.id)} accessibilityRole="checkbox" accessibilityState={{ checked: ok }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: ok ? '#16A34A' : '#94A3B8', backgroundColor: ok ? '#16A34A' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {ok ? <Text style={{ color: '#FFF', fontWeight: '900' }}>✓</Text> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[gaya.judul, { fontSize: 16 }]}>{s.ikon} {s.judul}</Text>
                <Text style={gaya.subjudul}>{s.isi}</Text>
              </View>
            </Pressable>
            {s.dalil.map((d) => <KartuDalil key={d.id} d={d} />)}
          </View>
        );
      })}

      <Text style={[gaya.label, { marginTop: 8, marginLeft: 4, fontWeight: '700' }]}>KEUTAMAAN HARI JUMAT</Text>
      {JUMAT.keutamaan.map((d) => <KartuDalil key={d.rujukan} d={d} />)}
      <KartuDalil d={{ ...JUMAT.subuh, judul: `${JUMAT.subuh.judul} (dibaca imam)` }} />

      <Text style={[gaya.label, { marginTop: 8, marginLeft: 4, fontWeight: '700', color: warna.peringatan }]}>YANG PERLU DIHINDARI</Text>
      {JUMAT.peringatan.map((p) => (
        <View key={p.judul} style={[gaya.kartu, { backgroundColor: warna.peringatanLatar, gap: 8 }]}>
          <Text style={[gaya.judul, { fontSize: 16, color: warna.peringatan }]}>⚠️ {p.judul}</Text>
          <Text style={gaya.subjudul}>{p.isi}</Text>
          {p.dalil.map((d) => <KartuDalil key={d.rujukan} d={d} />)}
        </View>
      ))}
      <Text style={[gaya.label, { textAlign: 'center' }]}>Dalil dari korpus situs yang dicocokkan ke sunnah.com. Riwayat Al-Kahfi dicek 8 Desember 2026.</Text>
    </ScrollView>
  );
}
