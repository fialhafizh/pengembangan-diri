import { useCallback, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilLokasi, ambilMetode } from '../src/lib/storage';
import { jadwalkanPengingat } from '../src/lib/notifikasi';
import { jadwalHari, METODE_DEFAULT, type JadwalHari, type Lokasi, type MethodId } from '../src/lib/prayer';
import { gaya, warna } from '../src/ui';
import { formatHijriah, keHijriah } from '../src/lib/hijriah';
import { usePuasa } from '../src/lib/puasa';
import { muatBeranda, type DataBeranda } from '../src/lib/beranda';
import { KartuHariIni, useDetik } from '../src/components/shalat/HariIni';
import { KartuHabit, KartuHadits, KartuHafalan, KartuPuasa, KartuSedangBuka } from '../src/components/beranda/Kartu';
import { useLebar } from '../src/components/viz/dasar';
import { KartuIklanPD } from '../src/web/akun/KartuIklanPD';
import { KartuPelita } from '../src/components/beranda/KartuPelita';
import { KartuJumat } from '../src/components/beranda/KartuJumat';

function sapaan(d: Date) {
  const h = d.getHours();
  if (h < 4) return 'Selamat malam';
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export default function Beranda() {
  const router = useRouter();
  const puasa = usePuasa();
  const sekarang = useDetik();
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [metode, setMetode] = useState<MethodId>(METODE_DEFAULT);
  const [jadwal, setJadwal] = useState<{ hari: JadwalHari; besok: JadwalHari } | null>(null);
  const [data, setData] = useState<DataBeranda | null>(null);
  const [lebar, onLayout] = useLebar(360);
  const lebarDua = lebar >= 700;

  const muat = useCallback(async () => {
    const l = await ambilLokasi();
    const m = (await ambilMetode()) ?? METODE_DEFAULT;
    setLokasi(l);
    setMetode(m);
    setJadwal(l ? { hari: jadwalHari(new Date(), l, m), besok: jadwalHari(new Date(Date.now() + 86400_000), l, m) } : null);
    setData(await muatBeranda(l, m));
  }, []);

  useFocusEffect(
    useCallback(() => {
      muat();
      jadwalkanPengingat();
    }, [muat])
  );

  const kiri = (
    <>
      {jadwal && lokasi ? (
        <TouchableOpacity activeOpacity={0.95} onPress={() => router.push('/shalat')}>
          <KartuHariIni j={jadwal.hari} besok={jadwal.besok} judulLokasi={`${lokasi.kecamatan}, ${lokasi.kabupaten}`} />
        </TouchableOpacity>
      ) : (
        <View style={[gaya.kartu, { gap: 8 }]}>
          <Text style={gaya.judul}>Pilih lokasi dulu</Text>
          <Text style={gaya.subjudul}>Jadwal shalat, hitung mundur, busur matahari, dan jendela waktu habit dihitung dari lokasimu. Lokasi tidak dikirim ke mana pun.</Text>
          <TouchableOpacity style={gaya.tombol} onPress={() => router.push('/shalat/lokasi')}>
            <Text style={gaya.tombolTeks}>Pilih Lokasi</Text>
          </TouchableOpacity>
        </View>
      )}
      {data && <KartuSedangBuka d={data} sekarang={sekarang} onUbah={() => { muat(); jadwalkanPengingat(); }} />}
      {data && <KartuHabit d={data} />}
    </>
  );
  const kanan = (
    <>
      {data && <KartuPuasa d={data} />}
      {data && <KartuHafalan d={data} />}
    </>
  );

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View onLayout={onLayout} style={{ paddingHorizontal: 4 }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: warna.teks }}>{sapaan(sekarang)} 👋</Text>
        <Text style={gaya.label}>
          {sekarang.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={() => router.push('/hijriah')}>
          <Text style={{ color: warna.utama, fontWeight: '600', marginTop: 2 }}>
            {formatHijriah(keHijriah(sekarang, puasa?.pengaturan.koreksiHijriah ?? 0))} ›
          </Text>
        </TouchableOpacity>
      </View>

      <KartuJumat kini={sekarang} maghrib={jadwal?.hari.maghrib ?? null} />
      <KartuPelita kini={sekarang} />

      {lebarDua ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.15, gap: 12 }}>{kiri}</View>
          <View style={{ flex: 1, gap: 12 }}>{kanan}</View>
        </View>
      ) : (
        <>
          {kiri}
          {kanan}
        </>
      )}

      <Text style={[gaya.label, { marginTop: 8, marginLeft: 4, fontWeight: '700' }]}>MENU</Text>
      <View style={{ flexDirection: lebarDua ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}>
        {[
          { ikon: '🕌', judul: 'Agama', sub: "Rukun Islam, Juz 'Amma, dzikir, jadwal shalat, kiblat", warna: '#0F766E', latar: '#E6F2F0', rute: '/agama' },
          { ikon: '✅', judul: 'Habit Tracker', sub: 'Kebiasaan harian, laporan bulanan, dan capaian', warna: '#2563EB', latar: '#E8F0FE', rute: '/checklist' },
          { ikon: '📚', judul: 'Jelajah Dalil', sub: 'Cari ratusan ayat & hadits, lihat statistik sumbernya', warna: '#7C3AED', latar: '#EDE9FE', rute: '/dalil' },
          { ikon: '💸', judul: 'Catatan Keuangan', sub: 'Pemasukan, pengeluaran, dompet & e-wallet, statistik', warna: '#0F766E', latar: '#DCFCE7', rute: '/keuangan' },
          { ikon: '🌸', judul: 'Siklus', sub: 'Pelacak haid, gejala, dan kesehatan wanita', warna: '#F2577E', latar: '#FFE3EC', rute: '/siklus' },
          { ikon: '⚙️', judul: 'Pengaturan & Tentang', sub: 'Pengingat Telegram, cadangan data, sumber', warna: '#475569', latar: '#F1F5F9', rute: '/pengaturan' },
        ].map((m) => (
          <View key={m.rute} style={{ flexBasis: lebarDua ? '48%' : 'auto', flexGrow: 1 }}>
            <MenuBesar ikon={m.ikon} judul={m.judul} sub={m.sub} warna={m.warna} latar={m.latar} onPress={() => router.push(m.rute as never)} />
          </View>
        ))}
      </View>

      {/* Sengaja jauh dari Pelita & berbeda gaya: ini peringatan, bukan dalil. */}
      {data && (
        <View style={{ marginTop: 12 }}>
          <Text style={[gaya.label, { marginLeft: 4, marginBottom: 6, fontWeight: '700', color: '#B91C1C' }]}>WASPADA HADITS LEMAH & PALSU</Text>
          <KartuHadits d={data} />
        </View>
      )}

      <KartuIklanPD />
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
