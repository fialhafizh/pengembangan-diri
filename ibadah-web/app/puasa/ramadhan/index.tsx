import { useMemo } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { kunciHari } from '../../../src/lib/checklist';
import { tanggalDari } from '../../../src/lib/statistik';
import { hijriahDari, usePuasa } from '../../../src/lib/puasa';
import { BAB_RAMADHAN, JUMLAH_AMALAN, rekapRamadhan, statusRamadhan, useRamadhan } from '../../../src/lib/ramadhan';
import { BarProgres } from '../../../src/components/bar-progres';
import { gaya, warna } from '../../../src/ui';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function MenuRamadhan() {
  const router = useRouter();
  const p = usePuasa();
  const r = useRamadhan();
  const hariIni = kunciHari();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;
  const st = useMemo(() => statusRamadhan(hariIni, hijriahDari(hariIni, koreksi), koreksi), [hariIni, koreksi]);
  const selesaiHariIni = r?.agenda[hariIni]?.length ?? 0;
  const rekap = r && st.jenis === 'ramadhan' ? rekapRamadhan(r, st.awal, hariIni) : null;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <LinearGradient colors={['#0B1F3A', '#1E3A8A', '#4338CA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#C7D2FE', fontSize: 13 }}>🌙 Ramadhan, bulan yang diberkahi</Text>
        {st.jenis === 'ramadhan' ? (
          <>
            <Text style={{ color: '#FFF', fontSize: 30, fontWeight: '800', marginTop: 6 }}>Hari ke-{st.hari}</Text>
            <Text style={{ color: '#E0E7FF', marginTop: 2 }}>{st.sisa > 0 ? `${st.sisa} hari lagi` : 'Hari terakhir'} · {fmt(hariIni)}</Text>
            <View style={{ marginTop: 12 }}>
              <BarProgres nilai={st.hari / 30} tinggi={8} isi="#FBBF24" />
            </View>
            {st.sepuluhAkhir && (
              <View style={{ marginTop: 14, backgroundColor: 'rgba(251,191,36,0.18)', borderRadius: 12, padding: 12 }}>
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>
                  {st.malamGanjil ? `✨ Malam nanti malam ke-${st.hari + 1} (ganjil)` : '✨ Sepuluh malam terakhir'}
                </Text>
                <Text style={{ color: '#FEF3C7', marginTop: 4, lineHeight: 19, fontSize: 13 }}>
                  Hidupkan malam, bangunkan keluarga, perbanyak doa: Allahumma innaka 'afuwwun kariim, tuhibbul 'afwa fa'fu 'anni.
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={{ color: '#FFF', fontSize: 30, fontWeight: '800', marginTop: 6 }}>{st.hariLagi} hari lagi</Text>
            <Text style={{ color: '#E0E7FF', marginTop: 2 }}>
              Menuju Ramadhan {st.tahun} H · perkiraan {fmt(st.mulai)}
            </Text>
            <Text style={{ color: '#C7D2FE', marginTop: 10, fontSize: 13, lineHeight: 19 }}>
              Persiapkan dengan ilmu, puasa dan tilawah di bulan Sya'ban, taubat, doa, dan target amal.
            </Text>
          </>
        )}
      </LinearGradient>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity style={[gaya.kartu, { flex: 1 }]} onPress={() => router.push('/puasa/ramadhan/agenda')}>
          <Text style={{ fontSize: 24 }}>🗓️</Text>
          <Text style={[gaya.judul, { fontSize: 15, marginTop: 4 }]}>Agenda 24 Jam</Text>
          <Text style={gaya.label}>
            {selesaiHariIni}/{JUMLAH_AMALAN} amalan hari ini
          </Text>
          <View style={{ marginTop: 6 }}>
            <BarProgres nilai={selesaiHariIni / JUMLAH_AMALAN} tinggi={6} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={[gaya.kartu, { flex: 1 }]} onPress={() => router.push('/puasa/ramadhan/target')}>
          <Text style={{ fontSize: 24 }}>🎯</Text>
          <Text style={[gaya.judul, { fontSize: 15, marginTop: 4 }]}>Target & Progres</Text>
          <Text style={gaya.label}>
            {rekap ? `${rekap.juz} juz · ${rekap.buka} porsi buka` : `Target khatam ${r?.target.khatam ?? 1}×`}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[gaya.judul, { marginTop: 4 }]}>Keutamaan, ibadah & panduan</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {BAB_RAMADHAN.map((b) => (
          <TouchableOpacity
            key={b.id}
            onPress={() => router.push(`/puasa/ramadhan/bab?id=${b.id}` as never)}
            style={[gaya.kartu, { width: '47%', flexGrow: 1, minHeight: 120 }]}>
            <Text style={{ fontSize: 26 }}>{b.ikon}</Text>
            <Text style={[gaya.judul, { fontSize: 15, marginTop: 6 }]}>{b.judul}</Text>
            <Text style={[gaya.label, { fontSize: 12, marginTop: 2 }]} numberOfLines={3}>
              {b.ringkas}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/puasa/bab?id=ramadhan')}>
        <Text style={gaya.tombolSekunderTeks}>Fikih puasa Ramadhan (niat, sahur, pembatal, safar…)</Text>
      </TouchableOpacity>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/puasa/bab?id=sumber')}>
        <Text style={gaya.tombolSekunderTeks}>Sumber & e-book rujukan</Text>
      </TouchableOpacity>
      <Text style={[gaya.label, { textAlign: 'center', marginTop: 4 }]}>
        Tanggal Ramadhan adalah perkiraan hisab; ikuti penetapan pemerintah. Koreksi di Puasa › Pengingat & Kalender.
      </Text>
    </ScrollView>
  );
}
