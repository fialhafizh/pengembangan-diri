import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';

import { warna } from '../src/ui';
import { jadwalkanPengingat } from '../src/lib/notifikasi';
import { PenampungAlert } from '../src/web/alert';
import { daftarkanServiceWorker } from '../src/web/pwa';
import { tarikSelesai } from '../src/web/telegram';
import { pasangSinkronOtomatis, pastikanAkun } from '../src/web/akun/gerbang';

// Lebar maksimum isi di laptop/tablet, supaya tampilan tetap nyaman seperti di HP.
const LEBAR_MAKS = 820;

export default function Layout() {
  // Font Al-Qur'an dimuat di latar. Layar tetap tampil; teks Arab memakai font sistem sampai font siap.
  useFonts({ AmiriQuran_400Regular });
  // Wajib akun: tanpa sesi dialihkan ke halaman Masuk (situs Pengembangan Diri), lalu kembali ke sini.
  const [masuk] = useState(pastikanAkun);
  // Data perangkat ⇄ akun: saat dibuka, saat kembali dilihat, dan beberapa detik setelah data berubah.
  useEffect(() => (masuk ? pasangSinkronOtomatis() : undefined), [masuk]);

  // Versi web: pasang mode offline, lalu setiap situs dibuka/kembali dilihat, sinkron dua arah dengan bot
  // Telegram (habit & keuangan) dan kirim jadwal pengingat terbaru.
  useEffect(() => {
    daftarkanServiceWorker();
    const segarkan = async () => {
      if (document.visibilityState !== 'visible') return;
      if ((await tarikSelesai()) > 0) window.dispatchEvent(new Event('checklist-berubah'));
      jadwalkanPengingat();
    };
    segarkan();
    // Perubahan lokal (centang habit, transaksi) dikirim ke bot beberapa detik setelah berhenti mengubah.
    let tunda: ReturnType<typeof setTimeout> | undefined;
    const kirimNanti = () => {
      clearTimeout(tunda);
      tunda = setTimeout(async () => {
        if ((await tarikSelesai()) > 0) window.dispatchEvent(new Event('checklist-berubah'));
      }, 4000);
    };
    document.addEventListener('visibilitychange', segarkan);
    window.addEventListener('antrean-bot', kirimNanti);
    return () => {
      clearTimeout(tunda);
      document.removeEventListener('visibilitychange', segarkan);
      window.removeEventListener('antrean-bot', kirimNanti);
    };
  }, []);

  if (!masuk) return null;

  return (
    <View style={{ flex: 1, backgroundColor: '#E7EEEC' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: LEBAR_MAKS, alignSelf: 'center', backgroundColor: warna.latar }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: warna.utama,
          headerStyle: { backgroundColor: warna.latar },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: warna.latar },
        }}>
        <Stack.Screen name="index" options={{ title: 'Ibadah & Produktif' }} />
        <Stack.Screen name="dzikir/index" options={{ title: 'Dzikir Pagi dan Petang' }} />
        <Stack.Screen name="dzikir/dalil" options={{ title: 'Dalil & Keutamaan' }} />
        <Stack.Screen name="dzikir/[waktu]" options={{ title: 'Dzikir' }} />
        <Stack.Screen name="shalat/index" options={{ title: 'Jadwal Shalat' }} />
        <Stack.Screen name="shalat/lokasi" options={{ title: 'Pilih Lokasi' }} />
        <Stack.Screen name="kiblat" options={{ title: 'Arah Kiblat' }} />
        <Stack.Screen name="pengaturan" options={{ title: 'Pengaturan & Tentang' }} />
        <Stack.Screen name="agama/index" options={{ title: 'Agama' }} />
        <Stack.Screen name="dalil" options={{ title: 'Jelajah Dalil' }} />
        <Stack.Screen name="jumat" options={{ title: 'Sunnah Hari Jumat' }} />
        <Stack.Screen name="pelita" options={{ title: 'Pelita Hari Ini' }} />
        <Stack.Screen name="kalender-ibadah" options={{ title: 'Kalender Ibadah' }} />
        <Stack.Screen name="quran/kahfi" options={{ title: 'Surat Al-Kahfi' }} />
        <Stack.Screen name="siklus/index" options={{ headerShown: false }} />
        <Stack.Screen name="siklus/onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="siklus/catat" options={{ title: 'Catat' }} />
        <Stack.Screen name="siklus/kalender" options={{ title: 'Kalender' }} />
        <Stack.Screen name="siklus/siklusku" options={{ title: 'Siklusku' }} />
        <Stack.Screen name="siklus/pola" options={{ title: 'Pola Gejala' }} />
        <Stack.Screen name="siklus/kuis" options={{ title: 'Kuis' }} />
        <Stack.Screen name="siklus/edukasi" options={{ title: 'Edukasi' }} />
        <Stack.Screen name="siklus/pengaturan" options={{ title: 'Pengaturan Siklus' }} />
        <Stack.Screen name="siklus/pustaka" options={{ title: 'Pustaka Ilmiah' }} />
        <Stack.Screen name="quran/index" options={{ title: "Juz 'Amma" }} />
        <Stack.Screen name="quran/surah/[no]" options={{ title: 'Surah' }} />
        <Stack.Screen name="quran/hafal" options={{ title: 'Mode Hafal' }} />
        <Stack.Screen name="quran/murajaah" options={{ title: 'Murajaah' }} />
        <Stack.Screen name="quran/statistik" options={{ title: 'Statistik Hafalan' }} />
        <Stack.Screen name="quran/pengaturan" options={{ title: 'Qari & Unduhan' }} />
        <Stack.Screen name="checklist/index" options={{ title: 'Habit Tracker' }} />
        <Stack.Screen name="checklist/kelola" options={{ title: 'Kelola Habit' }} />
        <Stack.Screen name="checklist/bulanan" options={{ title: 'Laporan Bulanan' }} />
        <Stack.Screen name="checklist/statistik" options={{ title: 'Statistik & Capaian' }} />
        <Stack.Screen name="rukun/index" options={{ title: 'Rukun Islam' }} />
        <Stack.Screen name="rukun/shalat/index" options={{ title: 'Thaharah & Shalat' }} />
        <Stack.Screen name="rukun/shalat/tatacara" options={{ title: 'Tata Cara Shalat' }} />
        <Stack.Screen name="rukun/shalat/bab/[id]" options={{ title: 'Bab Shalat' }} />
        <Stack.Screen name="rukun/shalat/video" options={{ title: 'Referensi Video' }} />
        <Stack.Screen name="rukun/syahadat/index" options={{ title: 'Syahadat & Akidah' }} />
        <Stack.Screen name="rukun/syahadat/bab" options={{ title: 'Syahadat' }} />
        <Stack.Screen name="rukun/syahadat/ibadah" options={{ title: 'Macam-Macam Ibadah' }} />
        <Stack.Screen name="rukun/syahadat/syarat" options={{ title: 'Syarat La ilaha illallah' }} />
        <Stack.Screen name="rukun/syahadat/nawaqidh" options={{ title: 'Pembatal Keislaman' }} />
        <Stack.Screen name="rukun/syahadat/kuis" options={{ title: 'Kuis Pertanyaan Kubur' }} />
        <Stack.Screen name="rukun/syahadat/video" options={{ title: 'Video Kajian Akidah' }} />
        <Stack.Screen name="rukun/zakat/index" options={{ title: 'Zakat' }} />
        <Stack.Screen name="rukun/zakat/bab" options={{ title: 'Zakat' }} />
        <Stack.Screen name="rukun/zakat/kalkulator" options={{ title: 'Kalkulator Zakat' }} />
        <Stack.Screen name="rukun/zakat/video" options={{ title: 'Video Kajian Zakat' }} />
        <Stack.Screen name="rukun/haji/index" options={{ title: 'Haji & Umrah' }} />
        <Stack.Screen name="rukun/haji/bab" options={{ title: 'Haji & Umrah' }} />
        <Stack.Screen name="rukun/haji/manasik" options={{ title: 'Manasik Umrah' }} />
        <Stack.Screen name="rukun/haji/timeline" options={{ title: 'Timeline Haji' }} />
        <Stack.Screen name="rukun/haji/larangan" options={{ title: 'Larangan Ihram & Dam' }} />
        <Stack.Screen name="rukun/haji/doa" options={{ title: 'Doa & Dzikir Haji' }} />
        <Stack.Screen name="rukun/haji/nabi" options={{ title: 'Haji Nabi ﷺ' }} />
        <Stack.Screen name="rukun/haji/video" options={{ title: 'Video Kajian Haji' }} />
        <Stack.Screen name="puasa/index" options={{ title: 'Puasa' }} />
        <Stack.Screen name="puasa/bab" options={{ title: 'Puasa' }} />
        <Stack.Screen name="puasa/sunnah" options={{ title: 'Puasa Sunnah' }} />
        <Stack.Screen name="puasa/udzur" options={{ title: 'Qadha & Fidyah' }} />
        <Stack.Screen name="puasa/tracker" options={{ title: 'Utang & Catatan Puasa' }} />
        <Stack.Screen name="puasa/pengaturan" options={{ title: 'Pengingat Puasa' }} />
        <Stack.Screen name="puasa/ramadhan/index" options={{ title: 'Ramadhan' }} />
        <Stack.Screen name="puasa/ramadhan/bab" options={{ title: 'Ramadhan' }} />
        <Stack.Screen name="puasa/ramadhan/agenda" options={{ title: 'Agenda 24 Jam Ramadhan' }} />
        <Stack.Screen name="puasa/ramadhan/target" options={{ title: 'Target & Progres Ramadhan' }} />
        <Stack.Screen name="hijriah" options={{ title: 'Kalender Hijriah' }} />
        <Stack.Screen name="doa/index" options={{ title: 'Doa Harian' }} />
        <Stack.Screen name="hadits-lemah/index" options={{ title: 'Hadits Lemah & Palsu' }} />
        <Stack.Screen name="hadits-lemah/[id]" options={{ title: 'Hadits Lemah' }} />
        <Stack.Screen name="hadits-lemah/panduan" options={{ title: 'Panduan & Sumber' }} />
        <Stack.Screen name="keuangan/index" options={{ title: 'Catatan Keuangan' }} />
        <Stack.Screen name="keuangan/catat" options={{ title: 'Catat', presentation: 'modal' }} />
        <Stack.Screen name="keuangan/statistik" options={{ title: 'Statistik' }} />
        <Stack.Screen name="keuangan/filter" options={{ title: 'Filter statistik', presentation: 'modal' }} />
        <Stack.Screen name="keuangan/transaksi" options={{ title: 'Transaksi' }} />
        <Stack.Screen name="keuangan/dompet/index" options={{ title: 'Dompet' }} />
        <Stack.Screen name="keuangan/dompet/[id]" options={{ title: 'Dompet' }} />
        <Stack.Screen name="keuangan/kategori" options={{ title: 'Kategori & Label' }} />
        <Stack.Screen name="keuangan/anggaran" options={{ title: 'Anggaran' }} />
        <Stack.Screen name="keuangan/templat" options={{ title: 'Favorit & Rutin' }} />
        <Stack.Screen name="keuangan/pengaturan" options={{ title: 'Pengaturan Keuangan' }} />
      </Stack>
      </View>
      <PenampungAlert />
    </View>
  );
}
