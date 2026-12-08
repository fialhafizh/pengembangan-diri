import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack } from 'expo-router';

import { DALIL_SYAHADAT, MACAM_IBADAH, SYARAT, type ItemDalil } from '../lib/syahadat';
import { KartuDalil } from './dalil';
import { HurufUkuran } from './ukuran';
import { TeksArab } from './quran';
import { useUkuran } from '../hooks/useUkuran';
import { gaya, warna } from '../ui';

// Satu layar untuk dua daftar: macam ibadah (Tsalatsatul Ushul) dan syarat La ilaha illallah.
// Dipakai oleh rute /rukun/syahadat/ibadah dan /rukun/syahadat/syarat.
export function DaftarItem({ jenis }: { jenis: 'ibadah' | 'syarat' }) {
  const { skala, ubah } = useUkuran();
  const [buka, setBuka] = useState<number | null>(null);
  const daftar: ItemDalil[] = jenis === 'ibadah' ? MACAM_IBADAH : SYARAT;
  const pengantar =
    jenis === 'ibadah'
      ? 'Semua ibadah ini milik Allah semata. Siapa yang memalingkan satu saja kepada selain-Nya, ia musyrik (Tsalatsatul Ushul; QS Al-Jinn 18).'
      : "La ilaha illallah adalah kunci surga; syarat-syarat ini adalah geriginya. Dirumuskan para ulama dari dalil-dalil berikut (Hafizh Al-Hakami).";

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: jenis === 'ibadah' ? 'Macam-Macam Ibadah' : 'Syarat La ilaha illallah' }} />
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <Text style={gaya.subjudul}>{pengantar}</Text>
      {daftar.map((x, i) => {
        const aktif = buka === i;
        return (
          <View key={x.nama} style={{ gap: 8 }}>
            <TouchableOpacity style={gaya.kartu} onPress={() => setBuka(aktif ? null : i)}>
              <View style={[gaya.baris, { gap: 8 }]}>
                <Text style={[gaya.judul, { flex: 1, fontSize: 16 * skala }]}>
                  {i + 1}. {x.nama}
                </Text>
                <TeksArab teks={x.arab} ukuran={18 * skala} />
              </View>
              <Text style={{ fontSize: 14 * skala, color: warna.teks, lineHeight: 21 * skala, marginTop: 4 }}>{x.makna}</Text>
              {x.lawan ? <Text style={{ color: '#B91C1C', fontSize: 13 * skala, marginTop: 4 }}>Lawannya: {x.lawan}</Text> : null}
              <Text style={[gaya.label, { color: warna.utama, marginTop: 6 }]}>{aktif ? 'Sembunyikan dalil' : `Lihat ${x.dalil.length} dalil`}</Text>
            </TouchableOpacity>
            {aktif && x.dalil.filter((k) => DALIL_SYAHADAT[k]).map((k) => <KartuDalil key={k} d={DALIL_SYAHADAT[k]} skala={skala} terbukaAwal />)}
          </View>
        );
      })}
    </ScrollView>
  );
}
