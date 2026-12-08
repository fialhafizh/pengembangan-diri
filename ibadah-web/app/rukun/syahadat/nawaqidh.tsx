import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { DALIL_SYAHADAT, NAWAQIDH } from '../../../src/lib/syahadat';
import { KartuDalil } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { TeksArab } from '../../../src/components/quran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

export default function Nawaqidh() {
  const { skala, ubah } = useUkuran();
  const [buka, setBuka] = useState<number | null>(null);
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <View style={[gaya.kartu, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
        <Text style={{ color: '#991B1B', fontWeight: '800' }}>⚠️ Rambu penting</Text>
        <Text style={{ color: '#7F1D1D', lineHeight: 20, marginTop: 4 }}>
          Dipelajari untuk menjaga diri, bukan untuk memvonis orang. Mengkafirkan individu tertentu hanya dilakukan ulama setelah terpenuhi syarat (tahu, sengaja, tidak dipaksa) dan hilang penghalang (jahil, keliru, ta'wil). Orang yang dipaksa sementara hatinya tenang dengan iman tidak kafir (QS An-Nahl 106).
        </Text>
      </View>
      <Text style={gaya.subjudul}>Sepuluh pembatal keislaman — Syaikh Muhammad bin 'Abdil Wahhab, teks dari situs resmi Syaikh Ibnu Baz.</Text>
      {NAWAQIDH.map((n, i) => {
        const aktif = buka === i;
        return (
          <View key={n.no} style={{ gap: 8 }}>
            <TouchableOpacity style={[gaya.kartu, { gap: 6 }]} onPress={() => setBuka(aktif ? null : i)}>
              <Text style={{ color: '#B91C1C', fontWeight: '800' }}>Pembatal {n.no}</Text>
              <TeksArab teks={n.arab} ukuran={19 * skala} />
              <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{n.arti}</Text>
              <Text style={[gaya.label, { color: warna.utama }]}>{aktif ? 'Sembunyikan dalil' : 'Lihat dalil'}</Text>
            </TouchableOpacity>
            {aktif && n.dalil.filter((k) => DALIL_SYAHADAT[k]).map((k) => <KartuDalil key={k} d={DALIL_SYAHADAT[k]} skala={skala} terbukaAwal />)}
          </View>
        );
      })}
      <Text style={[gaya.label, { textAlign: 'center' }]}>
        Penutup matan: tidak ada beda antara yang bercanda, serius, atau takut — kecuali yang dipaksa.
      </Text>
    </ScrollView>
  );
}
