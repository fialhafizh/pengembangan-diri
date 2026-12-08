import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { terkaitDengan, warnaDerajat, type HaditsLemah } from '../lib/hadits-lemah';
import { gaya, warna } from '../ui';

// Label derajat berwarna: merah tua (palsu/tanpa asal), oranye (lemah), ungu (diperselisihkan).
export function ChipDerajat({ derajat, kecil }: { derajat: string; kecil?: boolean }) {
  const w = warnaDerajat(derajat);
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: kecil ? 8 : 10, paddingVertical: kecil ? 2 : 4, backgroundColor: w + '18', borderWidth: 1, borderColor: w + '55' }}>
      <Text style={{ color: w, fontSize: kecil ? 11 : 12, fontWeight: '700' }}>{derajat}</Text>
    </View>
  );
}

// Baris ringkas dalam daftar: judul populer + derajat; ditekan membuka penjelasan lengkap.
export function BarisHL({ h, dibaca, skala = 1 }: { h: HaditsLemah; dibaca?: boolean; skala?: number }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      onPress={() => router.push(`/hadits-lemah/${h.id}` as never)}
      style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis, gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <Text style={{ flex: 1, color: warna.teks, fontSize: 15 * skala, fontWeight: '600', lineHeight: 21 * skala }}>“{h.judul}”</Text>
        <Text style={{ color: dibaca ? warna.utama : warna.garis, fontSize: 14 }}>{dibaca ? '✓' : '›'}</Text>
      </View>
      <ChipDerajat derajat={h.derajat} kecil />
    </TouchableOpacity>
  );
}

// Bagian di akhir bab modul lain: "Hadits lemah yang beredar seputar bab ini". Tidak tampil bila kosong.
export function HaditsLemahTerkait({ kunci, skala = 1 }: { kunci: string; skala?: number }) {
  const daftar = terkaitDengan(kunci);
  const [buka, setBuka] = useState(false);
  if (!daftar.length) return null;
  return (
    <View style={[gaya.kartu, { borderColor: '#F3C9A8', backgroundColor: '#FFF8F1' }]}>
      <TouchableOpacity onPress={() => setBuka(!buka)} style={gaya.baris} accessibilityRole="button">
        <View style={{ flex: 1 }}>
          <Text style={[gaya.judul, { fontSize: 16 * skala, color: '#9A3412' }]}>⚠️ Hadits lemah yang beredar ({daftar.length})</Text>
          <Text style={[gaya.label, { marginTop: 2 }]}>Sering dikutip seputar bab ini, tetapi tidak shahih</Text>
        </View>
        <Text style={{ color: '#9A3412', fontSize: 16 }}>{buka ? '▴' : '▾'}</Text>
      </TouchableOpacity>
      {buka && daftar.map((h) => <BarisHL key={h.id} h={h} skala={skala} />)}
    </View>
  );
}
