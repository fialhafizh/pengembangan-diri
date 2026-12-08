import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { KartuDalil } from '../src/components/dalil';
import { KALENDER, LABEL_JENIS, type HariIbadah } from '../src/lib/kalender';
import { ayyamulBidhTahun, kejadianBerikut, kejadianTahun, kunciTgl, type Kejadian } from '../src/lib/kalender-waktu';
import { keHijriah } from '../src/lib/hijriah';
import { usePuasa } from '../src/lib/puasa';
import { gaya, warna } from '../src/ui';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tglPendek = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const rentang = (k: Kejadian) => (k.panjang > 1 ? `${tglPendek(k.mulai)} – ${tglPendek(k.akhir)}` : tglPendek(k.mulai));

function Baris({ k, hariIni }: { k: Kejadian<HariIbadah>; hariIni: string }) {
  const [buka, setBuka] = useState(false);
  const j = LABEL_JENIS[k.jenis];
  const lewat = k.akhir < hariIni;
  const sedang = k.mulai <= hariIni && k.akhir >= hariIni;
  return (
    <View style={[gaya.kartu, { gap: 8, opacity: lewat ? 0.55 : 1, borderColor: sedang ? j.warna : warna.garis, backgroundColor: sedang ? j.latar : warna.kartu }]}>
      <Pressable onPress={() => setBuka(!buka)} accessibilityRole="button" accessibilityState={{ expanded: buka }} style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text style={[gaya.judul, { fontSize: 16, flex: 1 }]}>{k.ikon} {k.judul}</Text>
          <Text style={{ color: warna.teksLemah, fontSize: 18 }}>{buka ? '▴' : '▾'}</Text>
        </View>
        <Text style={{ color: j.warna, fontWeight: '700', fontSize: 13 }}>{j.label} · {rentang(k)}{sedang ? ' · sedang berlangsung' : ''}</Text>
        <Text style={gaya.subjudul}>{k.ringkas}</Text>
      </Pressable>
      {buka && k.dalil.map((d) => <KartuDalil key={d.id} d={d} />)}
    </View>
  );
}

// Kalender ibadah tahunan: hanya hari yang memiliki dalil (korpus puasa & haji, dicocokkan ke sunnah.com).
export default function HalamanKalenderIbadah() {
  const router = useRouter();
  const p = usePuasa();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;
  const hariIni = kunciTgl(new Date());
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const daftar = useMemo(() => kejadianTahun(KALENDER.hari, tahun, koreksi), [tahun, koreksi]);
  const bidh = useMemo(() => ayyamulBidhTahun(tahun, koreksi), [tahun, koreksi]);
  const berikut = useMemo(() => kejadianBerikut(KALENDER.hari, hariIni, koreksi), [hariIni, koreksi]);
  const perBulan = BULAN.map((nama, i) => {
    const awalan = `${tahun}-${String(i + 1).padStart(2, '0')}`;
    return { nama, awalan, hari: daftar.filter((k) => k.mulai.startsWith(awalan)), bidh: bidh.filter((t) => t.startsWith(awalan)) };
  });
  const hHariIni = keHijriah(new Date(), koreksi);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: '#F0FDFA', borderColor: '#99F6E4', gap: 6 }]}>
        <Text style={[gaya.judul, { color: '#0F766E' }]}>🗓 Kalender Ibadah</Text>
        <Text style={gaya.subjudul}>Hanya hari yang memiliki dalil dari Al-Qur&apos;an dan hadits shahih/hasan. Ketuk satu hari untuk melihat dalilnya.</Text>
        <Text style={[gaya.label, { color: '#0F766E' }]}>Hari ini: {hHariIni.hari} {hHariIni.namaBulan} {hHariIni.tahun} H</Text>
      </View>

      {berikut && (
        <View style={[gaya.kartu, { backgroundColor: LABEL_JENIS[berikut.jenis].latar, borderColor: LABEL_JENIS[berikut.jenis].warna, gap: 4 }]}>
          <Text style={[gaya.label, { color: LABEL_JENIS[berikut.jenis].warna, fontWeight: '800' }]}>{berikut.berlangsung ? 'SEDANG BERLANGSUNG' : berikut.selisih === 1 ? 'BESOK' : `${berikut.selisih} HARI LAGI`}</Text>
          <Text style={[gaya.judul, { fontSize: 18 }]}>{berikut.ikon} {berikut.judul}</Text>
          <Text style={gaya.subjudul}>{rentang(berikut)}</Text>
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity style={[gaya.tombolSekunder, { paddingHorizontal: 16 }]} onPress={() => setTahun(tahun - 1)} accessibilityLabel="Tahun sebelumnya"><Text style={gaya.tombolSekunderTeks}>◀ {tahun - 1}</Text></TouchableOpacity>
        <Text style={[gaya.judul, { fontSize: 20 }]}>{tahun}</Text>
        <TouchableOpacity style={[gaya.tombolSekunder, { paddingHorizontal: 16 }]} onPress={() => setTahun(tahun + 1)} accessibilityLabel="Tahun berikutnya"><Text style={gaya.tombolSekunderTeks}>{tahun + 1} ▶</Text></TouchableOpacity>
      </View>

      {perBulan.filter((b) => b.hari.length || b.bidh.length).map((b) => (
        <View key={b.awalan} style={{ gap: 8 }}>
          <Text style={[gaya.label, { marginTop: 8, marginLeft: 4, fontWeight: '800' }]}>{b.nama.toUpperCase()} {tahun}</Text>
          {b.hari.map((k) => <Baris key={`${k.id}-${k.tahunHijriah}`} k={k} hariIni={hariIni} />)}
          {b.bidh.length > 0 && (
            <Text style={[gaya.subjudul, { marginLeft: 4 }]}>🌕 Ayyamul Bidh: {b.bidh.map((t) => Number(t.slice(8))).join(', ')} {b.nama}</Text>
          )}
        </View>
      ))}

      <Text style={[gaya.label, { marginTop: 8, marginLeft: 4, fontWeight: '800' }]}>SETIAP PEKAN & SETIAP BULAN</Text>
      {KALENDER.rutin.map((r) => (
        <View key={r.id} style={[gaya.kartu, { gap: 8 }]}>
          <Text style={[gaya.judul, { fontSize: 16 }]}>{r.ikon} {r.judul}</Text>
          <Text style={gaya.subjudul}>{r.ringkas}</Text>
          {r.dalil.map((d) => <KartuDalil key={d.id} d={d} />)}
        </View>
      ))}
      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/jumat' as never)}><Text style={gaya.tombolSekunderTeks}>🕌 Sunnah Hari Jumat (setiap pekan)</Text></TouchableOpacity>

      <View style={[gaya.kartu, { backgroundColor: warna.peringatanLatar, gap: 8 }]}>
        <Text style={[gaya.judul, { fontSize: 16, color: warna.peringatan }]}>ℹ️ Yang sengaja tidak dicantumkan</Text>
        <Text style={gaya.subjudul}>{KALENDER.tidakDimasukkan.ringkas}</Text>
        {KALENDER.tidakDimasukkan.dalil.map((d) => <KartuDalil key={d.id} d={d} />)}
      </View>

      <Text style={[gaya.label, { textAlign: 'center' }]}>Tanggal hijriah dihitung dengan hisab (koreksi {koreksi > 0 ? '+' : ''}{koreksi} hari). Awal Ramadhan, Syawal, dan Dzulhijjah mengikuti penetapan resmi pemerintah; atur koreksi di Puasa › Pengaturan.</Text>
    </ScrollView>
  );
}
