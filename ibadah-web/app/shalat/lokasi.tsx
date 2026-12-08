import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';

import wil from '../../src/data/wilayah.json';
import { simpanLokasi } from '../../src/lib/storage';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import type { Lokasi } from '../../src/lib/prayer';
import { gaya, warna } from '../../src/ui';

type Provinsi = { kode: string; nama: string; lat: number; lng: number };
type Kabupaten = { kode: string; nama: string; lat: number; lng: number; prov: string };
type Kecamatan = { kode: string; nama: string; kab: string; lat: number; lng: number; sumber: 'geonames' | 'kabupaten' };

const PROV = wil.provinsi as Provinsi[];
const KAB = wil.kabupaten as Kabupaten[];
const KEC = wil.kecamatan as Kecamatan[];

// Pilihan bertingkat: provinsi -> kabupaten/kota -> kecamatan. Setiap pilihan mempersempit daftar berikutnya.
export default function PilihLokasi() {
  const router = useRouter();
  const [prov, setProv] = useState<Provinsi | null>(null);
  const [kab, setKab] = useState<Kabupaten | null>(null);
  const [cari, setCari] = useState('');

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const cocok = (n: string) => !q || n.toLowerCase().includes(q);
    if (!prov) return PROV.filter((p) => cocok(p.nama));
    if (!kab) return KAB.filter((k) => k.prov === prov.kode && cocok(k.nama));
    return KEC.filter((k) => k.kab === kab.kode && cocok(k.nama));
  }, [prov, kab, cari]);

  async function simpan(l: Lokasi) {
    await simpanLokasi(l);
    jadwalkanPengingat();
    router.back();
  }

  function pilih(item: Provinsi | Kabupaten | Kecamatan) {
    setCari('');
    if (!prov) return setProv(item as Provinsi);
    if (!kab) return setKab(item as Kabupaten);
    const kec = item as Kecamatan;
    simpan({
      kecamatan: kec.nama,
      kabupaten: kab.nama,
      provinsi: prov.nama,
      lat: kec.lat,
      lng: kec.lng,
      sumber: kec.sumber === 'geonames' ? 'geonames' : 'kabupaten',
    });
  }

  async function pakaiGps() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin lokasi ditolak', 'Silakan pilih lokasi secara manual.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({});
    simpan({
      kecamatan: 'Lokasi GPS',
      kabupaten: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
      provinsi: '',
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      sumber: 'gps',
      elevasi: pos.coords.altitude != null ? Math.max(0, Math.round(pos.coords.altitude)) : undefined,
    });
  }

  const langkah = !prov ? 'Pilih provinsi' : !kab ? 'Pilih kabupaten/kota' : 'Pilih kecamatan';

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <View style={gaya.kartu}>
        <Text style={gaya.label}>{langkah}</Text>
        <Text style={[gaya.subjudul, { marginTop: 2 }]}>
          {[prov?.nama, kab?.nama].filter(Boolean).join(' › ') || 'Mulai dari provinsi'}
        </Text>
        {(prov || kab) && (
          <View style={[gaya.baris, { marginTop: 10, gap: 8, justifyContent: 'flex-start' }]}>
            <TouchableOpacity
              style={gaya.tombolSekunder}
              onPress={() => {
                setCari('');
                if (kab) setKab(null);
                else setProv(null);
              }}>
              <Text style={gaya.tombolSekunderTeks}>Kembali</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TextInput
        value={cari}
        onChangeText={setCari}
        placeholder="Cari nama"
        style={{ backgroundColor: warna.kartu, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 16 }}
      />

      {!prov && (
        <TouchableOpacity style={gaya.tombolSekunder} onPress={pakaiGps}>
          <Text style={gaya.tombolSekunderTeks}>Gunakan lokasi GPS saat ini</Text>
        </TouchableOpacity>
      )}

      <View style={gaya.kartu}>
        {daftar.slice(0, 300).map((it) => (
          <TouchableOpacity
            key={'kode' in it ? it.kode : String(it)}
            onPress={() => pilih(it as Provinsi)}
            style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: warna.garis }}>
            <Text style={{ fontSize: 16, color: warna.teks }}>{it.nama}</Text>
          </TouchableOpacity>
        ))}
        {daftar.length > 300 && <Text style={gaya.label}>Menampilkan 300 pertama. Ketik nama untuk mempersempit.</Text>}
        {daftar.length === 0 && <Text style={gaya.label}>Tidak ada hasil.</Text>}
      </View>
    </ScrollView>
  );
}
