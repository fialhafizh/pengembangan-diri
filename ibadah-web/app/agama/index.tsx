import { useCallback, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilLokasi } from '../../src/lib/storage';
import type { Lokasi } from '../../src/lib/prayer';
import { gaya, warna } from '../../src/ui';
import { semuaDalil, statistik } from '../../src/lib/dalil-indeks';
import { HADITS_LEMAH } from '../../src/lib/hadits-lemah';
import { SURAH } from '../../src/lib/quran/data';
import { SEMUA_KUNCI } from '../../src/lib/quran/hafalan';
import { Ubin, useLebar } from '../../src/components/viz/dasar';

const ST = statistik(semuaDalil());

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
    ['🪔', 'Pelita & Sunnah Kecil', 'Ayat, hadits, dan sunnah kecil harian + pustaka 100+ sunnah yang sering terlewat', '/pelita'],
    ['🕌', 'Sunnah Hari Jumat', 'Checklist Jumat, dalil, dan bacaan Al-Kahfi', '/jumat'],
    ['🗓', 'Kalender Ibadah', 'Hari-hari berdalil sepanjang tahun: Ramadhan, Arafah, Asyura, Ayyamul Bidh, dan lainnya', '/kalender-ibadah'],
    ['📖', "Juz 'Amma", 'Hafalan, murajaah, dan bacaan dengan audio per ayat', '/quran'],
    ['🌙', 'Puasa & Ramadhan', 'Ramadhan, fikih, puasa sunnah, qadha & fidyah, utang puasa, pengingat', '/puasa'],
    ['🗓️', 'Kalender Hijriah', 'Tanggal hijriah, hari puasa sunnah, dan hari terlarang', '/hijriah'],
    ['🕋', 'Rukun Islam', 'Syahadat, shalat, zakat, puasa, dan haji', '/rukun'],
    ['📚', 'Jelajah Dalil', `Cari ${ST.total} ayat & hadits dari semua modul, lengkap dengan statistik sumbernya`, '/dalil'],
    ['🤲', 'Doa Harian', '58 doa shahih: tidur, makan, safar, sakit, kesusahan, dan lainnya', '/doa'],
    ['⚠️', 'Hadits Lemah & Palsu', 'Hadits populer yang tidak shahih, derajat, dan gantinya yang shahih', '/hadits-lemah'],
    ['📿', 'Dzikir Pagi dan Petang', 'Dalil & keutamaan, dzikir pagi, dan dzikir petang', '/dzikir'],
    ['🕰️', 'Jadwal Shalat', lokasi ? `${lokasi.kecamatan}, ${lokasi.kabupaten}` : 'Belum ada lokasi', '/shalat'],
    ['🧭', 'Arah Kiblat', "Kompas menuju Ka'bah", '/kiblat'],
  ];

  const [lebar, onLayout] = useLebar(360);
  const dua = lebar >= 700;
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View onLayout={onLayout} style={{ gap: 8 }}>
        <Text style={[gaya.label, { fontWeight: '700', marginLeft: 4 }]}>ISI APLIKASI DALAM ANGKA</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Ubin ikon="📚" label="Dalil" nilai={String(ST.total)} ket={`${ST.total - ST.hadits} ayat, ${ST.hadits} hadits`} />
          <Ubin ikon="📖" label="Juz 'Amma" nilai={`${SURAH.length} surah`} ket={`${SEMUA_KUNCI.length} ayat dengan audio per ayat`} aksen="#2563EB" />
          <Ubin ikon="⚠️" label="Hadits lemah dibahas" nilai={String(HADITS_LEMAH.length)} ket="beserta pengganti yang shahih" aksen="#EA580C" />
          <Ubin ikon="👤" label="Perawi" nilai={String(ST.perPerawi.length)} ket={`terbanyak ${ST.perPerawi[0]?.[0] ?? '-'}`} aksen="#7C3AED" />
        </View>
      </View>
      <View style={{ flexDirection: dua ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}>
      {MENU.map(([ikon, judul, sub, rute]) => (
        <TouchableOpacity
          key={rute}
          style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 14, flexBasis: dua ? '48%' : 'auto', flexGrow: 1 }]}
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
      </View>
    </ScrollView>
  );
}
