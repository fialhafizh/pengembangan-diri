import { useMemo } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { dariHijriah, formatHijriah } from '../../src/lib/hijriah';
import { hijriahDari, laranganPada, SUNNAH, sunnahPada, tanggalBerikut, usePuasa } from '../../src/lib/puasa';
import { gaya, warna } from '../../src/ui';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

const MENU: [string, string, string, string][] = [
  ['✨', 'Keutamaan & Hikmah Puasa', '18 dalil: perisai, Ar-Rayyan, dua kegembiraan, doa mustajab', '/puasa/bab?id=keutamaan'],
  ['🌙', 'Fikih Ramadhan', 'Hilal, sahur, berbuka, pembatal, safar, Lailatul Qadar, zakat fitri', '/puasa/bab?id=ramadhan'],
  ['📅', 'Puasa Sunnah', 'Senin-Kamis, ayyamul bidh, Arafah, Asyura, Syawal, dll.', '/puasa/sunnah'],
  ['⛔', 'Hari Terlarang Berpuasa', "Hari raya, tasyriq, Jumat, wishal, Sabtu, Rajab, nisfu Sya'ban", '/puasa/bab?id=larangan'],
  ['⚖️', 'Qadha & Fidyah', 'Tabel hamil, menyusui, nifas, haid, sakit, safar, dll.', '/puasa/udzur'],
  ['🧾', 'Utang Puasa & Catatan', 'Hitung otomatis dari data haid + qadha', '/puasa/tracker'],
  ['💡', 'Kesalahpahaman & Hadits Lemah', '17 hadits lemah/palsu populer, salah kaprah puasa', '/puasa/bab?id=salah'],
  ['🔔', 'Pengingat & Kalender', 'Atur pengingat puasa sunnah dan koreksi hijriah', '/puasa/pengaturan'],
  ['📚', 'Sumber', '34 artikel dari 15 situs + profil ustadz', '/puasa/bab?id=sumber'],
];

export default function Puasa() {
  const router = useRouter();
  const p = usePuasa();
  const hariIni = kunciHari();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;

  const info = useMemo(() => {
    const besok = geserHari(hariIni, 1);
    const hIni = hijriahDari(hariIni, koreksi);
    const hBesok = hijriahDari(besok, koreksi);
    const terdekat = ['arafah', 'asyura', 'tasua', 'ayyamul-bidh', 'syawal', 'senin', 'kamis']
      .map((id) => ({ s: SUNNAH.find((x) => x.id === id)!, tgl: tanggalBerikut(id, koreksi, besok) }))
      .filter((x) => x.tgl)
      .sort((a, b) => (a.tgl! < b.tgl! ? -1 : 1));
    const ramadhanBerikut = hIni.bulan >= 9 ? hIni.tahun + 1 : hIni.tahun;
    return {
      hIni,
      hBesok,
      sunnahIni: sunnahPada(hariIni, hIni),
      sunnahBesok: sunnahPada(besok, hBesok),
      laranganBesok: laranganPada(besok, hBesok),
      terdekat,
      ramadhan: kunciHari(dariHijriah(ramadhanBerikut, 9, 1, koreksi)),
    };
  }, [hariIni, koreksi]);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: warna.utama }]}>
        <Text style={{ color: '#CDE9E5' }}>{fmt(hariIni)}</Text>
        <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '800', marginTop: 2 }}>{formatHijriah(info.hIni)}</Text>
        <Text style={{ color: '#E6F2F0', marginTop: 8, lineHeight: 20 }}>
          {info.hIni.bulan === 9
            ? `Ramadhan hari ke-${info.hIni.hari}. Semoga Allah menerima puasa kita.`
            : info.sunnahIni.length
              ? `Hari ini: ${info.sunnahIni.map((s) => s.nama).join(', ')}`
              : 'Hari ini tidak ada puasa sunnah khusus.'}
        </Text>
        <Text style={{ color: '#E6F2F0', marginTop: 4, lineHeight: 20 }}>
          Besok:{' '}
          {info.laranganBesok?.haram
            ? `${info.laranganBesok.nama} (haram berpuasa)`
            : info.hBesok.bulan === 9
              ? `Ramadhan hari ke-${info.hBesok.hari}`
              : info.sunnahBesok.length
                ? info.sunnahBesok.map((s) => s.nama).join(', ')
                : 'tidak ada puasa sunnah khusus'}
        </Text>
        <Text style={{ color: '#B7DDD7', fontSize: 11, marginTop: 8 }}>
          Tanggal hijriah adalah perkiraan hisab MABIMS{koreksi ? ` (dikoreksi ${koreksi > 0 ? '+' : ''}${koreksi} hari)` : ''}. Ikuti penetapan pemerintah.
        </Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Puasa sunnah terdekat</Text>
        {info.terdekat.slice(0, 5).map(({ s, tgl }) => (
          <View key={s.id} style={[gaya.baris, { marginTop: 10 }]}>
            <Text style={{ fontSize: 15, color: warna.teks, flex: 1 }}>
              {s.ikon} {s.nama}
            </Text>
            <Text style={gaya.label}>{fmt(tgl!)}</Text>
          </View>
        ))}
        <Text style={[gaya.label, { marginTop: 10 }]}>Ramadhan berikutnya diperkirakan mulai {fmt(info.ramadhan)}.</Text>
      </View>

      <TouchableOpacity onPress={() => router.push('/puasa/ramadhan')} activeOpacity={0.85}>
        <LinearGradient colors={['#0B1F3A', '#1E3A8A', '#4338CA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Text style={{ fontSize: 36 }}>🌙</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFF', fontSize: 19, fontWeight: '800' }}>Ramadhan</Text>
            <Text style={{ color: '#C7D2FE', marginTop: 2, lineHeight: 19 }}>Keutamaan, tarawih, Lailatul Qadar, i'tikaf, agenda 24 jam, target khatam & sedekah</Text>
          </View>
          <Text style={{ color: '#FDE68A', fontSize: 24 }}>›</Text>
        </LinearGradient>
      </TouchableOpacity>

      {MENU.map(([ikon, judul, sub, rute]) => (
        <TouchableOpacity key={rute} style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} onPress={() => router.push(rute as never)}>
          <Text style={{ fontSize: 24 }}>{ikon}</Text>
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
