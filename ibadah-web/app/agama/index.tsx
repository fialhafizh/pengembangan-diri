import { useCallback, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilLokasi } from '../../src/lib/storage';
import type { Lokasi } from '../../src/lib/prayer';
import { gaya, warna } from '../../src/ui';

// Satu pintu untuk semua fitur agama
export default function MenuAgama() {
  const router = useRouter();
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);

  useFocusEffect(
    useCallback(() => {
      ambilLokasi().then(setLokasi);
    }, [])
  );

  const MENU: [string, string, string, string][] = [
    ['📖', "Juz 'Amma", 'Hafalan, murajaah, dan bacaan dengan audio per ayat', '/quran'],
    ['🌙', 'Puasa & Ramadhan', 'Ramadhan, fikih, puasa sunnah, qadha & fidyah, utang puasa, pengingat', '/puasa'],
    ['🗓️', 'Kalender Hijriah', 'Tanggal hijriah, hari puasa sunnah, dan hari terlarang', '/hijriah'],
    ['🕋', 'Rukun Islam', 'Syahadat, shalat, zakat, puasa, dan haji', '/rukun'],
    ['🤲', 'Doa Harian', '58 doa shahih: tidur, makan, safar, sakit, kesusahan, dan lainnya', '/doa'],
    ['⚠️', 'Hadits Lemah & Palsu', 'Hadits populer yang tidak shahih, derajat, dan gantinya yang shahih', '/hadits-lemah'],
    ['📿', 'Dzikir Pagi dan Petang', 'Dalil & keutamaan, dzikir pagi, dan dzikir petang', '/dzikir'],
    ['🕰️', 'Jadwal Shalat', lokasi ? `${lokasi.kecamatan}, ${lokasi.kabupaten}` : 'Belum ada lokasi', '/shalat'],
    ['🧭', 'Arah Kiblat', "Kompas menuju Ka'bah", '/kiblat'],
  ];

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      {MENU.map(([ikon, judul, sub, rute]) => (
        <TouchableOpacity
          key={rute}
          style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}
          onPress={() => router.push(rute as never)}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: warna.utamaTerang, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 24 }}>{ikon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={gaya.judul}>{judul}</Text>
            <Text style={gaya.subjudul}>{sub}</Text>
          </View>
          <Text style={{ fontSize: 22, color: warna.utama }}>›</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
