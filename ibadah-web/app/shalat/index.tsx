import { useCallback, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilLokasi, ambilMetode, simpanLokasi, simpanMetode } from '../../src/lib/storage';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import {
  DAFTAR_METODE,
  jadwalHari,
  koreksiDpl,
  METODE_DEFAULT,
  type JadwalHari,
  type Lokasi,
  type MethodId,
} from '../../src/lib/prayer';
import { gaya, warna } from '../../src/ui';
import { usePuasa } from '../../src/lib/puasa';
import { KartuHariIni, KartuJeda } from '../../src/components/shalat/HariIni';
import { JadwalBulan, JadwalTahun } from '../../src/components/shalat/Periode';
import { Chip, KartuViz } from '../../src/components/viz/dasar';

type Tab = 'hari' | 'bulan' | 'tahun';

const BARIS = [
  ['imsak', 'Imsak'],
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dhuhaMulai', 'Dhuha (mulai)'],
  ['dhuhaAkhir', 'Dhuha (berakhir)'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
] as const;

const jam = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });

export default function JadwalShalat() {
  const router = useRouter();
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [metode, setMetode] = useState<MethodId>(METODE_DEFAULT);
  const [jadwal, setJadwal] = useState<JadwalHari | null>(null);
  const [pilihMetode, setPilihMetode] = useState(false);
  const [teksElevasi, setTeksElevasi] = useState('');
  const [tab, setTab] = useState<Tab>('hari');
  const puasa = usePuasa();
  const besok = lokasi ? jadwalHari(new Date(Date.now() + 86400_000), lokasi, metode) : null;

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const l = await ambilLokasi();
        const m = (await ambilMetode()) ?? METODE_DEFAULT;
        setLokasi(l);
        setMetode(m);
        setTeksElevasi(l?.elevasi !== undefined ? String(l.elevasi) : '');
        setJadwal(l ? jadwalHari(new Date(), l, m) : null);
      })();
    }, [])
  );

  async function simpanElevasi() {
    if (!lokasi) return;
    const t = teksElevasi.trim();
    const n = Math.round(Number(t.replace(',', '.')));
    const baru: Lokasi = { ...lokasi, elevasi: t === '' || Number.isNaN(n) ? undefined : Math.max(0, n) };
    setTeksElevasi(baru.elevasi !== undefined ? String(baru.elevasi) : '');
    setLokasi(baru);
    setJadwal(jadwalHari(new Date(), baru, metode));
    await simpanLokasi(baru);
    jadwalkanPengingat();
  }

  const namaMetode = DAFTAR_METODE.find((x) => x.id === metode)?.nama ?? metode;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <Text style={gaya.label}>Lokasi</Text>
        <Text style={[gaya.judul, { marginTop: 2 }]}>{lokasi ? lokasi.kecamatan : 'Belum dipilih'}</Text>
        {lokasi && <Text style={gaya.subjudul}>{lokasi.kabupaten}, {lokasi.provinsi}</Text>}
        {lokasi?.sumber === 'kabupaten' && (
          <View style={[gaya.peringatan, { marginTop: 10 }]}>
            <Text style={gaya.peringatanTeks}>
              Koordinat kecamatan ini belum tersedia, jadi memakai koordinat kabupaten. Selisih waktu biasanya hanya beberapa menit.
            </Text>
          </View>
        )}
        <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={() => router.push('/shalat/lokasi')}>
          <Text style={gaya.tombolSekunderTeks}>Ganti lokasi</Text>
        </TouchableOpacity>
      </View>

      {lokasi && jadwal ? (
        <>
          <KartuHariIni j={jadwal} besok={besok} judulLokasi={`${lokasi.kecamatan}, ${lokasi.kabupaten}`} />

          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip teks="Hari ini" aktif={tab === 'hari'} onPress={() => setTab('hari')} />
            <Chip teks="Sebulan" aktif={tab === 'bulan'} onPress={() => setTab('bulan')} />
            <Chip teks="Pola setahun" aktif={tab === 'tahun'} onPress={() => setTab('tahun')} />
          </View>

          {tab === 'hari' && (
            <>
              <KartuViz judul="Jadwal lengkap hari ini" ket="Termasuk imsak dan rentang waktu dhuha.">
                {BARIS.map(([k, nama]) => (
                  <View key={k} style={[gaya.baris, { paddingVertical: 6 }]}>
                    <Text style={{ fontSize: 15, color: warna.teks }}>{nama}</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: warna.utama, fontVariant: ['tabular-nums'] }}>{jam(jadwal[k])}</Text>
                  </View>
                ))}
              </KartuViz>
              <KartuViz judul="Jeda antarshalat" ket="Berapa lama dari satu shalat wajib ke shalat berikutnya.">
                <KartuJeda j={jadwal} />
              </KartuViz>
            </>
          )}
          {tab === 'bulan' && (
            <KartuViz judul="Jadwal sebulan" ket="Geser ke samping untuk melihat semua kolom.">
              <JadwalBulan lokasi={lokasi} metode={metode} koreksiHijriah={puasa?.pengaturan.koreksiHijriah ?? 0} />
            </KartuViz>
          )}
          {tab === 'tahun' && (
            <KartuViz judul={`Pola setahun di ${lokasi.kecamatan}`} ket={`Dihitung untuk ${new Date().getFullYear()} dengan metode yang kamu pilih.`}>
              <JadwalTahun lokasi={lokasi} metode={metode} />
            </KartuViz>
          )}

          <View style={gaya.kartu}>
            <Text style={gaya.label}>Ketinggian lokasi (meter di atas permukaan laut)</Text>
            <View style={[gaya.baris, { marginTop: 6, gap: 8 }]}>
              <TextInput
                value={teksElevasi}
                onChangeText={setTeksElevasi}
                onEndEditing={simpanElevasi}
                placeholder="Belum diisi"
                keyboardType="number-pad"
                style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: warna.garis, fontSize: 16, color: warna.teks }}
              />
              <TouchableOpacity style={gaya.tombolSekunder} onPress={simpanElevasi}>
                <Text style={gaya.tombolSekunderTeks}>Simpan</Text>
              </TouchableOpacity>
            </View>
            <Text style={[gaya.label, { marginTop: 6 }]}>
              {lokasi.elevasi !== undefined
                ? `Koreksi: Maghrib +${koreksiDpl(lokasi.elevasi)} menit, Terbit −${koreksiDpl(lokasi.elevasi)} menit.`
                : 'Lokasi GPS mengisi ketinggian otomatis. Di bawah 250 m tidak ada koreksi.'}
            </Text>
          </View>

          <View style={gaya.kartu}>
            <TouchableOpacity onPress={() => setPilihMetode(!pilihMetode)}>
              <Text style={gaya.label}>Metode perhitungan</Text>
              <Text style={[gaya.judul, { marginTop: 2 }]}>{namaMetode}</Text>
            </TouchableOpacity>
            {pilihMetode &&
              DAFTAR_METODE.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[gaya.baris, { paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis }]}
                  onPress={() => {
                    setMetode(m.id);
                    simpanMetode(m.id);
                    jadwalkanPengingat();
                    setJadwal(jadwalHari(new Date(), lokasi, m.id));
                    setPilihMetode(false);
                  }}>
                  <Text style={{ fontSize: 15, color: warna.teks }}>{m.nama}</Text>
                  {m.status.startsWith('terverifikasi') ? (
                    <Text style={gaya.label}>terverifikasi</Text>
                  ) : (
                    <Text style={[gaya.label, { color: warna.peringatan }]}>belum diverifikasi</Text>
                  )}
                </TouchableOpacity>
              ))}
          </View>

          {jadwal.catatan.length > 0 && (
            <View style={gaya.peringatan}>
              {jadwal.catatan.map((c, i) => (
                <Text key={i} style={gaya.peringatanTeks}>• {c}</Text>
              ))}
            </View>
          )}
        </>
      ) : (
        <View style={gaya.kartu}>
          <Text style={gaya.subjudul}>Pilih lokasi dulu untuk menampilkan jadwal shalat.</Text>
        </View>
      )}

      <TouchableOpacity style={gaya.tombol} onPress={() => router.push('/kiblat')}>
        <Text style={gaya.tombolTeks}>Arah Kiblat</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
