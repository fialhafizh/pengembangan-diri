import { useCallback, useState } from 'react';
import { Linking, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../src/web/alert';
import { useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { KartuCadangan, KartuTelegram } from '../src/web/KartuWeb';
import { KartuAkun } from '../src/web/akun/KartuAkun';
import { KartuKontak } from '../src/web/akun/KartuKontak';
import { KartuPush } from '../src/web/akun/KartuPush';

import { ambilJamAir, simpanJamAir, uraiDaftarJam } from '../src/lib/storage';
import { JAM_AIR_DEFAULT, jadwalkanPengingat } from '../src/lib/notifikasi';
import { gaya, warna } from '../src/ui';

// Sumber data dan pustaka yang wajib atau patut dicantumkan.
const ATRIBUSI = [
  {
    judul: 'GeoNames',
    url: 'https://www.geonames.org/',
    isi: 'Koordinat kecamatan berasal dari GeoNames (geonames.org), dipakai di bawah lisensi Creative Commons Attribution 4.0 (CC BY 4.0). Data dicocokkan dengan nama kecamatan; sebagian kecamatan memakai koordinat kabupaten.',
  },
  {
    judul: 'cahyadsn/wilayah',
    url: 'https://github.com/cahyadsn/wilayah',
    isi: 'Daftar provinsi, kabupaten/kota, dan kecamatan beserta koordinat kabupaten, mengikuti Kepmendagri 300.2.2-2138/2025. Lisensi MIT.',
  },
  {
    judul: 'Adhan',
    url: 'https://github.com/batoulapps/adhan-js',
    isi: 'Pustaka perhitungan waktu shalat. Lisensi MIT.',
  },
  {
    judul: 'Tanzil Project',
    url: 'https://tanzil.net/',
    isi: "Teks Al-Qur'an Utsmani dan nomor halaman Mushaf Madinah. Lisensi Creative Commons Attribution 3.0; teks tidak diubah. Satu-satunya penyesuaian: basmalah ditampilkan terpisah dari ayat pertama.",
  },
  {
    judul: 'Kementerian Agama RI',
    url: 'https://quran.kemenag.go.id/',
    isi: "Teks latin dan terjemahan Al-Qur'an bahasa Indonesia, diambil lewat equran.id.",
  },
  {
    judul: 'EveryAyah',
    url: 'https://everyayah.com/',
    isi: "Audio per ayat: Mahmud Khalil Al-Husary (Mu'allim), Misyari Rasyid Al-Afasy, dan Salah Bukhatir.",
  },
  {
    judul: 'Amiri Quran',
    url: 'https://fonts.google.com/specimen/Amiri+Quran',
    isi: "Huruf untuk teks Al-Qur'an. SIL Open Font License.",
  },
  {
    judul: "Metode Termudah dalam Menghafal Al-Qur'an",
    url: 'https://files.a-alqasim.com/books/ID/ID_ashalatariqaqm.pdf',
    isi: 'Karya Syaikh Dr. Abdul Muhsin Al-Qasim (Imam dan Khatib Masjid Nabawi). Dasar metode hafalan: 20× per potongan, 10× gabung, murajaah 5 hari terakhir dan setengah juz per hari.',
  },
  {
    judul: 'Sifat Shalat Nabi',
    url: null,
    isi: "Karya Syaikh Muhammad bin Shalih Al-'Utsaimin, ringkasan oleh Yusuf Abu Ubaidah As-Sidawi (cetakan pertama, Desember 2024). Dikutip untuk tujuan non-komersial tanpa mengubah isi.",
  },
  {
    judul: 'Hisnul Muslim',
    url: null,
    isi: "Karya Syaikh Sa'id bin Ali bin Wahf Al-Qahthani. Rujukan utama dzikir pagi dan petang. Terjemahan dalam aplikasi disusun sendiri.",
  },
  {
    judul: 'Sunnah.com',
    url: 'https://sunnah.com/',
    isi: 'Tempat pengecekan nomor dan derajat hadits.',
  },
];

export default function Pengaturan() {
  const [teksAir, setTeksAir] = useState('');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setTeksAir(((await ambilJamAir()) ?? JAM_AIR_DEFAULT).join(', '));
      })();
    }, [])
  );

  async function simpanAir() {
    const jam = uraiDaftarJam(teksAir);
    if (teksAir.trim() && jam.length === 0) {
      Alert.alert('Format jam belum benar', 'Tulis seperti 08:00, 11:00, 14:00');
      return;
    }
    await simpanJamAir(jam);
    setTeksAir(jam.join(', '));
    await jadwalkanPengingat();
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <Text style={[gaya.label, { marginLeft: 4 }]}>PENGINGAT</Text>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Jam pengingat air</Text>
        <Text style={gaya.subjudul}>Dipisahkan koma. Kosongkan untuk mematikan.</Text>
        <TextInput
          value={teksAir}
          onChangeText={setTeksAir}
          onEndEditing={simpanAir}
          keyboardType="numbers-and-punctuation"
          style={{ marginTop: 10, backgroundColor: warna.latar, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: warna.garis, fontSize: 16, color: warna.teks }}
        />
        <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 10 }]} onPress={simpanAir}>
          <Text style={gaya.tombolSekunderTeks}>Simpan</Text>
        </TouchableOpacity>
        <Text style={[gaya.label, { marginTop: 8 }]}>
          Isi pesan (jumlah yang sudah diminum) dihitung saat situs terakhir dibuka atau diubah.
        </Text>
      </View>

      <KartuAkun />
      <KartuPush />

      <KartuTelegram />
      <Text style={[gaya.label, { marginLeft: 4 }]}>
        Jam pengingat item lain (baca buku, ngaji, olahraga, vitamin) diatur lewat Habit Tracker › Kelola › Edit.
      </Text>

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>DATA</Text>
      <KartuCadangan />

      <KartuKontak />

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>TENTANG</Text>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Ibadah & Produktif</Text>
        <Text style={gaya.subjudul}>Versi {Constants.expoConfig?.version ?? '-'}</Text>
        <Text style={[gaya.label, { marginTop: 6 }]}>
          Versi web. Semua data tersimpan di browser perangkat ini, tanpa akun. Server hanya dipakai bila pengingat Telegram dihubungkan.
        </Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Sumber dan atribusi</Text>
        {ATRIBUSI.map((a) => (
          <View key={a.judul} style={{ marginTop: 12 }}>
            {a.url ? (
              <TouchableOpacity onPress={() => Linking.openURL(a.url!)}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: warna.utama }}>{a.judul}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>{a.judul}</Text>
            )}
            <Text style={[gaya.subjudul, { lineHeight: 20 }]}>{a.isi}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
