import { useCallback, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilLokasi, ambilMetode } from '../src/lib/storage';
import { jadwalkanPengingat } from '../src/lib/notifikasi';
import { jadwalHari, METODE_DEFAULT, type JadwalHari, type Lokasi } from '../src/lib/prayer';
import { gaya, warna } from '../src/ui';
import { formatHijriah, keHijriah } from '../src/lib/hijriah';
import { usePuasa } from '../src/lib/puasa';

const LABEL = [
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
] as const;

const jam = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });

export default function Beranda() {
  const router = useRouter();
  const puasa = usePuasa();
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [jadwal, setJadwal] = useState<JadwalHari | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const l = await ambilLokasi();
        const m = (await ambilMetode()) ?? METODE_DEFAULT;
        setLokasi(l);
        setJadwal(l ? jadwalHari(new Date(), l, m) : null);
        jadwalkanPengingat();
      })();
    }, [])
  );

  const sekarang = new Date();
  const berikut = jadwal
    ? LABEL.map(([k, nama]) => ({ nama, waktu: jadwal[k] })).find((x) => x.waktu > sekarang)
    : undefined;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <Text style={gaya.label}>
          {sekarang.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={() => router.push('/hijriah')}>
          <Text style={{ color: warna.utama, fontWeight: '600', marginTop: 2 }}>
            {formatHijriah(keHijriah(sekarang, puasa?.pengaturan.koreksiHijriah ?? 0))} ›
          </Text>
        </TouchableOpacity>
        {jadwal && berikut ? (
          <>
            <Text style={[gaya.judul, { marginTop: 6 }]}>Menuju {berikut.nama}</Text>
            <Text style={{ fontSize: 32, fontWeight: '700', color: warna.utama, marginTop: 4 }}>{jam(berikut.waktu)}</Text>
          </>
        ) : (
          <Text style={[gaya.subjudul, { marginTop: 6 }]}>
            {lokasi ? 'Jadwal hari ini sudah lewat semua.' : 'Pilih lokasi untuk melihat jadwal shalat.'}
          </Text>
        )}
        {!lokasi && (
          <TouchableOpacity style={[gaya.tombol, { marginTop: 12 }]} onPress={() => router.push('/shalat/lokasi')}>
            <Text style={gaya.tombolTeks}>Pilih Lokasi</Text>
          </TouchableOpacity>
        )}
      </View>

      <MenuBesar
        ikon="🕌"
        judul="Agama"
        sub="Rukun Islam, Juz 'Amma, dzikir, jadwal shalat, kiblat"
        warna="#0F766E"
        latar="#E6F2F0"
        onPress={() => router.push('/agama')}
      />
      <MenuBesar
        ikon="✅"
        judul="Habit Tracker"
        sub="Kebiasaan harian, laporan bulanan, dan capaian"
        warna="#2563EB"
        latar="#E8F0FE"
        onPress={() => router.push('/checklist')}
      />
      <MenuBesar
        ikon="💸"
        judul="Catatan Keuangan"
        sub="Pemasukan, pengeluaran, dompet & e-wallet, statistik"
        warna="#0F766E"
        latar="#DCFCE7"
        onPress={() => router.push('/keuangan' as never)}
      />
      <MenuBesar
        ikon="🌸"
        judul="Siklus"
        sub="Pelacak haid, gejala, dan kesehatan wanita"
        warna="#F2577E"
        latar="#FFE3EC"
        onPress={() => router.push('/siklus')}
      />

      <TouchableOpacity style={gaya.kartu} onPress={() => router.push('/pengaturan')}>
        <Text style={gaya.judul}>Pengaturan & Tentang</Text>
        <Text style={gaya.subjudul}>Jam pengingat, status notifikasi, sumber data</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function MenuBesar({ ikon, judul, sub, warna: w, latar, onPress }: { ikon: string; judul: string; sub: string; warna: string; latar: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 20, borderLeftWidth: 5, borderLeftColor: w }]}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: latar, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 30 }}>{ikon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[gaya.judul, { fontSize: 20 }]}>{judul}</Text>
        <Text style={gaya.subjudul}>{sub}</Text>
      </View>
      <Text style={{ fontSize: 24, color: w }}>›</Text>
    </TouchableOpacity>
  );
}
