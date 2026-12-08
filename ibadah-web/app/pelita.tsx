import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { KATEGORI_SUNNAH, PELITA, pelitaHari } from '../src/lib/pelita';
import { KartuDalil } from '../src/components/dalil';
import { gaya, warna } from '../src/ui';

function Chip({ aktif, label, onPress }: { aktif: boolean; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: aktif ? warna.utama : warna.utamaTerang }}>
      <Text style={{ color: aktif ? '#FFF' : warna.utama, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

// Pelita Hari Ini (lengkap) + pustaka sunnah kecil yang sering terlewat.
export default function HalamanPelita() {
  const p = useMemo(() => pelitaHari(new Date()), []);
  const [kat, setKat] = useState('semua');
  const [kata, setKata] = useState('');
  const q = kata.trim().toLowerCase();
  const daftar = PELITA.sunnah
    .filter((s) => kat === 'semua' || s.kat === kat)
    .filter((s) => !q || `${s.judul} ${s.isi}`.toLowerCase().includes(q))
    .sort((a, b) => KATEGORI_SUNNAH.findIndex((k) => k.id === a.kat) - KATEGORI_SUNNAH.findIndex((k) => k.id === b.kat));
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', gap: 4 }]}>
        <Text style={[gaya.judul, { color: '#047857' }]}>🪔 Pelita Hari Ini</Text>
        <Text style={gaya.subjudul}>Satu ayat, satu hadits shahih/hasan, dan satu sunnah kecil setiap hari — sama dengan pesan pagi bot Telegram.</Text>
      </View>
      <Text style={[gaya.label, { fontWeight: '700', marginLeft: 4 }]}>🌱 SUNNAH KECIL HARI INI</Text>
      <View style={[gaya.kartu, { gap: 8 }]}>
        <Text style={[gaya.judul, { fontSize: 17 }]}>{p.sunnah.judul}</Text>
        <Text style={gaya.subjudul}>{p.sunnah.isi}</Text>
        {p.sunnah.dalil.map((d) => <KartuDalil key={d.rujukan} d={d} terbukaAwal />)}
      </View>
      <Text style={[gaya.label, { fontWeight: '700', marginLeft: 4 }]}>📖 AYAT HARI INI</Text>
      <KartuDalil d={p.ayat} terbukaAwal />
      <Text style={[gaya.label, { fontWeight: '700', marginLeft: 4 }]}>💬 HADITS HARI INI</Text>
      <KartuDalil d={p.hadits} terbukaAwal />

      <Text style={[gaya.judul, { marginTop: 12 }]}>Pustaka sunnah kecil ({PELITA.sunnah.length})</Text>
      <Text style={gaya.subjudul}>Amalan ringan yang sering terlewat, masing-masing dengan dalil shahih/hasan. Ketuk dalil untuk arti dan sumber.</Text>
      <TextInput value={kata} onChangeText={setKata} placeholder="Cari, mis. sujud, makan, tidur" style={{ backgroundColor: warna.kartu, borderWidth: 1, borderColor: warna.garis, borderRadius: 12, padding: 12, fontSize: 15 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip aktif={kat === 'semua'} onPress={() => setKat('semua')} label="Semua" />
        {KATEGORI_SUNNAH.map((k) => <Chip key={k.id} aktif={kat === k.id} onPress={() => setKat(k.id)} label={`${k.ikon} ${k.nama}`} />)}
      </View>
      {daftar.map((s) => (
        <View key={s.id} style={[gaya.kartu, { gap: 8 }]}>
          <Text style={[gaya.judul, { fontSize: 16 }]}>{KATEGORI_SUNNAH.find((k) => k.id === s.kat)?.ikon} {s.judul}</Text>
          <Text style={gaya.subjudul}>{s.isi}</Text>
          {s.dalil.map((d) => <KartuDalil key={d.rujukan} d={d} />)}
        </View>
      ))}
      {!daftar.length && <Text style={gaya.subjudul}>Tidak ada yang cocok.</Text>}
      <Text style={[gaya.label, { textAlign: 'center' }]}>Dalil dari korpus situs (sunnah.com, Kemenag) dan pengecekan sunnah.com/Dorar.net 8 Desember 2026. Riwayat yang lemah tidak dimasukkan.</Text>
    </ScrollView>
  );
}
