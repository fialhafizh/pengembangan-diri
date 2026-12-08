import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { DALIL_HAJI, MANASIK_UMRAH } from '../../../src/lib/haji';
import { KartuDalil } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

// Manasik umrah langkah demi langkah; ketuk langkah untuk melihat dalilnya.
export default function ManasikUmrah() {
  const { skala, ubah } = useUkuran();
  const [buka, setBuka] = useState<number | null>(0);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <Text style={gaya.subjudul}>Urutan umrah sesuai sunnah. Rukun: ihram, thawaf, sa'i. Wajib: ihram dari miqat dan mencukur.</Text>
      {MANASIK_UMRAH.map((l, i) => {
        const aktif = buka === i;
        return (
          <View key={l.judul} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: aktif ? warna.utama : warna.utamaTerang, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: aktif ? '#FFF' : warna.utama, fontWeight: '800' }}>{i + 1}</Text>
              </View>
              {i < MANASIK_UMRAH.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: warna.garis, marginTop: 4 }} />}
            </View>
            <View style={{ flex: 1, gap: 8, paddingBottom: 8 }}>
              <TouchableOpacity style={gaya.kartu} onPress={() => setBuka(aktif ? null : i)}>
                <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{l.judul}</Text>
                <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala, marginTop: 4 }}>{l.isi}</Text>
                {l.dalil.length > 0 && (
                  <Text style={[gaya.label, { color: warna.utama, marginTop: 6 }]}>{aktif ? 'Sembunyikan dalil' : `Lihat ${l.dalil.length} dalil`}</Text>
                )}
              </TouchableOpacity>
              {aktif && l.dalil.filter((x) => DALIL_HAJI[x]).map((x) => <KartuDalil key={x} d={DALIL_HAJI[x]} skala={skala} />)}
            </View>
          </View>
        );
      })}
      <View style={[gaya.kartu, { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' }]}>
        <Text style={{ color: '#065F46', fontWeight: '800', fontSize: 16 }}>Umrah selesai 🎉</Text>
        <Text style={{ color: '#065F46', marginTop: 4, lineHeight: 20 }}>
          Umrah ke umrah berikutnya menghapus dosa di antara keduanya (Bukhari 1773). Perbanyak thawaf sunnah dan shalat di Masjidil Haram selama di Makkah.
        </Text>
      </View>
    </ScrollView>
  );
}
